"""Build the brain-atlas meshes from open MRI atlases, all in MNI152NLin2009cAsym space.

Sources (downloaded by fetch_atlases.sh into tools/atlas/raw, git-ignored):
  - ICBM 2009c template + tissue probability maps (TemplateFlow; McGill permissive licence)
  - CIT168 subcortical atlas v1.1.0, 2009c probabilistic maps (Pauli et al. 2018; CC BY 4.0)
  - Melbourne Subcortex Atlas, 3T scale II, 2009c (Tian et al. 2020; permissive licence, cite paper)

Writes public/meshes/brain.glb (one named mesh per structure) and data/meshes.json
(per-structure volume, centroid and provenance), which the app reads.

Run:  .venv/bin/python tools/atlas/build_meshes.py
"""

from __future__ import annotations

import json
from pathlib import Path

import fast_simplification
import nibabel as nib
import numpy as np
import trimesh
from scipy import ndimage as ndi
from skimage import measure

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / 'tools/atlas/raw'
TPL = 'tpl-MNI152NLin2009cAsym_res-01_'

ref = nib.load(RAW / f'{TPL}T1w.nii.gz')
AFF = ref.affine
SHAPE = ref.shape
VOX_ML = abs(np.linalg.det(AFF[:3, :3])) / 1000.0

ii, jj, kk = np.meshgrid(*[np.arange(s) for s in SHAPE], indexing='ij')
XMM = AFF[0, 0] * ii + AFF[0, 3]  # template affine is diagonal (checked below)
YMM = AFF[1, 1] * jj + AFF[1, 3]
ZMM = AFF[2, 2] * kk + AFF[2, 3]
assert np.allclose(AFF[:3, :3], np.diag(np.diag(AFF[:3, :3]))), 'expected a diagonal affine'


def load(name: str) -> np.ndarray:
    return np.asanyarray(nib.load(RAW / name).dataobj).astype(np.float32)


def resample_to_ref(img_path: Path, label: int) -> np.ndarray:
    """Fraction-of-voxel map of one label of a coarser atlas, linearly resampled onto the 1 mm grid."""
    img = nib.load(img_path)
    mask = (np.asanyarray(img.dataobj).round() == label).astype(np.float32)
    vox2vox = np.linalg.inv(img.affine) @ AFF
    coords = vox2vox @ np.vstack([ii.ravel(), jj.ravel(), kk.ravel(), np.ones(ii.size)])
    out = ndi.map_coordinates(mask, coords[:3], order=1, mode='constant', cval=0.0)
    return out.reshape(SHAPE)


# ---------------------------------------------------------------- inputs
cit_prob = load('CIT168_prob.nii.gz')            # (x, y, z, 16), bilateral
cit_names = [l.split()[1] for l in (RAW / 'CIT168_labels.txt').read_text().splitlines() if l.strip()]
gm = load(f'{TPL}label-GM_probseg.nii.gz')
wm = load(f'{TPL}label-WM_probseg.nii.gz')
csf = load(f'{TPL}label-CSF_probseg.nii.gz')
brain = load(f'{TPL}desc-brain_mask.nii.gz') > 0.5
tian2_names = (RAW / 'Tian_S2_label.txt').read_text().split()
tian1_names = (RAW / 'Tian_S1_label.txt').read_text().split()

LEFT = XMM < 0  # MNI x is negative on the left


def cit(name: str) -> np.ndarray:
    return cit_prob[..., cit_names.index(name)]


def tian(names: list[str], label: str, scale: int) -> np.ndarray:
    return resample_to_ref(RAW / f'Tian_S{scale}_2009c.nii.gz', names.index(label) + 1)


# ---------------------------------------------------------------- alignment check
# CIT168 and the Melbourne atlas were made independently; their putamen and caudate
# should overlap well if both really sit in 2009c space.
def dice(a, b):
    return float(2 * (a & b).sum() / (a.sum() + b.sum()))


alignment = {}
for cname, tname in [('Pu', 'PUT'), ('Ca', 'CAU')]:
    c = cit(cname) > 0.5
    t = (tian(tian1_names, f'{tname}-lh', 1) + tian(tian1_names, f'{tname}-rh', 1)) > 0.5
    com_c = np.array(ndi.center_of_mass(c))
    com_t = np.array(ndi.center_of_mass(t))
    alignment[cname] = {'dice': round(dice(c, t), 3), 'centroid_offset_mm': round(float(np.linalg.norm(com_c - com_t)), 2)}
print('alignment CIT168 vs Melbourne:', alignment)

# ---------------------------------------------------------------- structures
# Each entry: id -> (field in [0,1], iso level, hemisphere or None, source key)
fields: dict[str, tuple[np.ndarray, float, str]] = {}


def add_bilateral(base: str, field: np.ndarray, source: str, level: float = 0.5):
    fields[f'{base}-L'] = (np.where(LEFT, field, 0), level, source)
    fields[f'{base}-R'] = (np.where(~LEFT, field, 0), level, source)


add_bilateral('caudate', cit('Ca'), 'cit168')
add_bilateral('putamen', cit('Pu'), 'cit168')
add_bilateral('nucleus-accumbens', cit('NAC'), 'cit168')
add_bilateral('globus-pallidus-externus', cit('GPe'), 'cit168')
add_bilateral('globus-pallidus-internus', cit('GPi'), 'cit168')
add_bilateral('subthalamic-nucleus', cit('STH'), 'cit168', 0.4)
add_bilateral('substantia-nigra', cit('SNc') + cit('SNr') + cit('PBP'), 'cit168')
add_bilateral('red-nucleus', cit('RN'), 'cit168')

for side, hs in [('L', 'lh'), ('R', 'rh')]:
    for sub, label in [('dorsoanterior', 'THA-DA'), ('ventroanterior', 'THA-VA'),
                       ('ventroposterior', 'THA-VP'), ('dorsoposterior', 'THA-DP')]:
        fields[f'thalamus-{sub}-{side}'] = (tian(tian2_names, f'{label}-{hs}', 2), 0.5, 'melbourne')
    fields[f'hippocampus-{side}'] = (tian(tian1_names, f'HIP-{hs}', 1), 0.5, 'melbourne')
    fields[f'amygdala-{side}'] = (tian(tian1_names, f'AMY-{hs}', 1), 0.5, 'melbourne')

thal_any = sum(fields[f'thalamus-{s}-{h}'][0] for s in ['dorsoanterior', 'ventroanterior', 'ventroposterior', 'dorsoposterior'] for h in 'LR')

# Ventricular system: CSF voxels deep in the brain, kept only if connected to seeds
# placed in the lateral ventricles and third ventricle.
dist_from_surface = ndi.distance_transform_edt(brain)
deep_csf = (csf > 0.5) & (dist_from_surface > 6)
# The interhemispheric fissure and the basal cisterns are CSF too and touch the
# third ventricle at the midline. Allow midline CSF only inside a box around the
# third ventricle, which separates them from the ventricular system.
third_box = (YMM > -32) & (YMM < 6) & (ZMM > -12) & (ZMM < 16)
deep_csf &= (np.abs(XMM) > 4) | third_box
# below the third ventricle (cisterns around the midbrain) is never ventricle,
# except the temporal horns, which run lateral to |x| = 22
deep_csf &= (ZMM > -12) | (np.abs(XMM) > 22)
# quadrigeminal and ambient cisterns, behind and around the midbrain
deep_csf &= ~((np.abs(XMM) < 18) & (YMM < -30) & (ZMM < 12))
lab, _ = ndi.label(deep_csf)
seeds_mm = [(-12, 10, 20), (12, 10, 20), (-18, -30, 18), (18, -30, 18), (0, -10, 0)]
keep = set()
for x, y, z in seeds_mm:
    v = np.round(np.linalg.inv(AFF) @ [x, y, z, 1]).astype(int)[:3]
    # nearest component within 4 mm of the seed
    sl = tuple(slice(max(c - 4, 0), c + 5) for c in v)
    ids = np.unique(lab[sl])
    keep.update(int(i) for i in ids if i)
vent = np.isin(lab, list(keep))
# The temporal (inferior) horns are thin slits that partial-volume to CSF < 0.5.
# Grow from the atria into weaker CSF, lateral and below, to recover them.
horn_zone = (csf > 0.25) & (np.abs(XMM) > 22) & (ZMM < 14) & (ZMM > -32) & (dist_from_surface > 5)
vent = ndi.binary_propagation(vent & (np.abs(XMM) > 22), mask=horn_zone) | vent
fields['ventricles'] = (np.where(vent, csf, 0), 0.5, 'icbm2009c')

# Internal capsule: white matter lying between the lentiform nucleus and the
# caudate/thalamus (the definition used in every neuroanatomy text). Geometric
# rule: WM > 0.5, within 6 mm of the lentiform AND within 6 mm of caudate or
# thalamus, and medial to the putamen's lateral edge (which excludes the
# external capsule). Limbs are split by y relative to the front of the thalamus.
lentiform = (cit('Pu') + cit('GPe') + cit('GPi')) > 0.5
caudate = cit('Ca') > 0.5
thal = thal_any > 0.5
d_lent = ndi.distance_transform_edt(~lentiform)
d_cau = ndi.distance_transform_edt(~caudate)
d_thal = ndi.distance_transform_edt(~thal)
put = cit('Pu') > 0.5
capsule_all = {}
for side, hmask in [('L', LEFT), ('R', ~LEFT)]:
    put_side = put & hmask
    # medial-to-lateral edge of the putamen, per axial slice
    absx = np.abs(XMM)
    lat_edge = np.where(put_side, absx, 0).max(axis=(0, 1))  # per z
    med_ok = absx < lat_edge[None, None, :] - 4
    cap = ((wm > 0.5) & hmask & (d_lent <= 6) & ((d_cau <= 6) | (d_thal <= 6)) & med_ok
           & ~lentiform & ~caudate & ~thal & ~vent)
    # keep the largest connected piece
    lab, n = ndi.label(cap)
    if n:
        sizes = ndi.sum(cap, lab, range(1, n + 1))
        cap = lab == (1 + int(np.argmax(sizes)))
    thal_front = YMM[thal & hmask].max()
    genu_band = 4.0
    capsule_all[side] = cap
    soft = ndi.gaussian_filter(cap.astype(np.float32), 0.8)
    fields[f'internal-capsule-anterior-limb-{side}'] = (np.where(YMM > thal_front + genu_band, soft, 0), 0.5, 'derived')
    fields[f'internal-capsule-genu-{side}'] = (np.where(np.abs(YMM - thal_front) <= genu_band, soft, 0), 0.5, 'derived')
    fields[f'internal-capsule-posterior-limb-{side}'] = (np.where(YMM < thal_front - genu_band, soft, 0), 0.5, 'derived')

# Cerebral surface (pial): grey + white matter, split by hemisphere for cut-aways.
# The template is an average of 152 brains, so gyri are real but softened.
parenchyma = np.where(brain, gm + wm, 0)
parenchyma = ndi.gaussian_filter(parenchyma, 0.6)
fields['cortex-L'] = (np.where(XMM < -0.5, parenchyma, 0), 0.5, 'icbm2009c')
fields['cortex-R'] = (np.where(XMM > 0.5, parenchyma, 0), 0.5, 'icbm2009c')


# ---------------------------------------------------------------- meshing
def mni_to_scene(v: np.ndarray) -> np.ndarray:
    """MNI mm (x right, y anterior, z up) -> three.js (x right, y up, z posterior).

    (x, y, z) -> (x, z, -y) is a proper rotation, so left/right are never mirrored.
    A camera on the -z side therefore looks at the face of the brain."""
    return np.stack([v[:, 0], v[:, 2], -v[:, 1]], axis=1)


def mesh_from_field(f: np.ndarray, level: float, target_faces: int, smooth_sigma: float) -> trimesh.Trimesh:
    if smooth_sigma:
        f = ndi.gaussian_filter(f, smooth_sigma)
    f = np.pad(f, 1)
    verts, faces, _, _ = measure.marching_cubes(f, level=level, step_size=1, allow_degenerate=False)
    verts -= 1
    mm = (AFF @ np.c_[verts, np.ones(len(verts))].T).T[:, :3]
    m = trimesh.Trimesh(mni_to_scene(mm), faces[:, ::-1], process=True)
    if len(m.faces) > target_faces:
        v, fc = fast_simplification.simplify(m.vertices.astype(np.float32), m.faces.astype(np.int32),
                                             target_reduction=1 - target_faces / len(m.faces))
        m = trimesh.Trimesh(v, fc, process=True)
    trimesh.smoothing.filter_taubin(m, lamb=0.5, nu=-0.53, iterations=8)
    m.fix_normals()
    return m


SOURCES = {
    'icbm2009c': 'ICBM 152 Nonlinear Asymmetric 2009c template (Fonov et al. 2011), via TemplateFlow',
    'cit168': 'CIT168 subcortical atlas v1.1.0, MNI152-2009c probabilistic maps (Pauli, Nili & Tyszka 2018), CC BY 4.0',
    'melbourne': 'Melbourne Subcortex Atlas, 3T, MNI152NLin2009cAsym (Tian et al. 2020)',
    'derived': 'Derived in this repo from ICBM 2009c white matter + CIT168 + Melbourne (rule in tools/atlas/build_meshes.py)',
}

scene = trimesh.Scene()
meta = {}
for sid, (field, level, src) in fields.items():
    is_cortex = sid.startswith('cortex')
    vox = field >= level
    if vox.sum() == 0:
        print('EMPTY', sid)
        continue
    m = mesh_from_field(field, level, 140_000 if is_cortex else 9_000, 0 if is_cortex or src == 'derived' else 0.5)
    scene.add_geometry(m, node_name=sid, geom_name=sid)
    com = np.array(ndi.center_of_mass(vox))
    com_mm = (AFF @ np.r_[com, 1])[:3]
    meta[sid] = {
        'source': src,
        'volumeMl': round(float(vox.sum() * VOX_ML), 2),
        'centroidMni': [round(float(c), 1) for c in com_mm],
        'faces': int(len(m.faces)),
    }
    print(f'{sid:42s} {meta[sid]["volumeMl"]:7.2f} mL  {meta[sid]["faces"]:6d} faces  {meta[sid]["centroidMni"]}')

out = ROOT / 'public/meshes'
out.mkdir(parents=True, exist_ok=True)
scene.export(out / 'brain.glb')

# ---------------------------------------------------------------- volumes for the slice view
# The app samples these as 3D textures, so a slice plane shows the real MRI with the
# structures coloured in. Cropped to the brain; uint8; x varies fastest (Data3DTexture order).
t1 = load(f'{TPL}T1w.nii.gz')
head = ndi.binary_dilation(brain, iterations=2)
lo, hi = np.percentile(t1[brain], [0.5, 99.5])
# 0 is reserved for "outside the brain" so the slice shader can cut a clean edge;
# everything inside is at least 1, including dark CSF.
inside = brain
t1n = np.where(inside, np.maximum(np.clip((t1 - lo) / (hi - lo), 0, 1) * 255, 1), 0)
idx = np.argwhere(head)
c0 = np.maximum(idx.min(0) - 2, 0)
c1 = np.minimum(idx.max(0) + 3, SHAPE)
crop = tuple(slice(a, b) for a, b in zip(c0, c1))
deep_ids = [k for k in fields if not k.startswith('cortex')]
lab_vol = np.zeros(SHAPE, np.uint8)
for n, k in enumerate(deep_ids, start=1):
    f, lvl, _ = fields[k]
    lab_vol[(f >= lvl) & (lab_vol == 0)] = n


def c_order(a: np.ndarray) -> bytes:
    return np.ascontiguousarray(a[crop].astype(np.uint8).transpose(2, 1, 0)).tobytes()


vol_dir = ROOT / 'public/volumes'
vol_dir.mkdir(parents=True, exist_ok=True)
(vol_dir / 't1.bin').write_bytes(c_order(t1n))
(vol_dir / 'labels.bin').write_bytes(c_order(lab_vol))
volume_meta = {
    'dims': [int(b - a) for a, b in zip(c0, c1)],               # x, y, z voxels
    'originMni': [float(o) for o in (AFF @ np.r_[c0, 1])[:3]],  # MNI mm of voxel (0, 0, 0)
    'voxelMm': 1.0,
    'labels': deep_ids,                                         # label value n -> labels[n - 1]
}

(ROOT / 'data').mkdir(exist_ok=True)
(ROOT / 'data/meshes.json').write_text(json.dumps({
    'space': 'MNI152NLin2009cAsym',
    'sceneAxes': 'scene (x, y, z) = MNI (x, z, -y): x right, y up, -z anterior; units mm',
    'sources': SOURCES,
    'alignmentCheck': alignment,
    'structures': meta,
    'volume': volume_meta,
}, indent=2) + '\n')

# Same labels as a NIfTI, for tools/atlas/qc_slices.py (git-ignored).
(ROOT / 'tools/atlas/out').mkdir(exist_ok=True)
nib.save(nib.Nifti1Image(lab_vol.astype(np.int16), AFF), ROOT / 'tools/atlas/out/labels.nii.gz')
(ROOT / 'tools/atlas/out/labels.txt').write_text('\n'.join(deep_ids) + '\n')
print('wrote', out / 'brain.glb', round((out / 'brain.glb').stat().st_size / 1e6, 2), 'MB')

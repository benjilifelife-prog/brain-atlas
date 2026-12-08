"""Build the arteries and their territories, in MNI152NLin2009cAsym.

Inputs (made by register_nlin6.py from the raw downloads):
  vesselprob_2009c.nii.gz    Mouches & Forkert 2019 vessel occurrence probability (%), CC0
  vesselradius_2009c.nii.gz  mean vessel radius (mm), CC0
  territories_2009c.nii.gz   Liu et al. 2023 arterial territories, level 1, CC BY-SA 4.0

Outputs:
  data/vessels.json             centrelines (MNI mm) with radii, labelled by artery; coverage table
  public/meshes/territories.glb territory surfaces
  public/volumes/territories.bin territory labels on the same cropped grid as t1.bin

Two kinds of vessel come out:
  * atlas vessels: skeleton of the probability map (> 15 %), radius from the radius map.
    Segment names come from anchor polylines placed on that skeleton (ANCHORS below,
    read off tools/atlas/out/cow.png), then from regional rules for distal branches.
  * schematic perforators: far below MRA resolution in any atlas. Each starts on the
    atlas parent vessel and ends at points sampled inside its real territory (or
    target nucleus); only the course between is drawn, as a smooth curve.

Run after build_meshes.py:  .venv/bin/python tools/atlas/build_vessels.py
"""
from __future__ import annotations

import json
from pathlib import Path

import nibabel as nib
import numpy as np
import trimesh
import fast_simplification
from scipy import ndimage as ndi
from scipy.signal import savgol_filter
from skan import Skeleton
from skimage import measure
from skimage.morphology import skeletonize

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / 'tools/atlas/raw'
OUT = ROOT / 'tools/atlas/out'
rng = np.random.default_rng(7)

prob_img = nib.load(OUT / 'vesselprob_2009c.nii.gz')
P = prob_img.get_fdata().astype(np.float32)
A05 = prob_img.affine
RAD = nib.load(OUT / 'vesselradius_2009c.nii.gz').get_fdata().astype(np.float32)
terr_img = nib.load(OUT / 'territories_2009c.nii.gz')
TERR = np.asanyarray(terr_img.dataobj).round().astype(np.int16)
A1 = terr_img.affine
brain_img = nib.load(RAW / 'tpl-MNI152NLin2009cAsym_res-01_desc-brain_mask.nii.gz')
assert np.allclose(brain_img.affine, A1)
BRAIN = np.asanyarray(brain_img.dataobj) > 0
STRUCT = np.asanyarray(nib.load(OUT / 'labels.nii.gz').dataobj)
STRUCT_NAMES = (OUT / 'labels.txt').read_text().split()
meshes_meta = json.loads((ROOT / 'data/meshes.json').read_text())


def vox_to_mm(aff, ijk):
    ijk = np.atleast_2d(ijk)
    return (aff[:3, :3] @ ijk.T + aff[:3, 3:4]).T


def mm_to_vox(aff, xyz):
    xyz = np.atleast_2d(xyz)
    inv = np.linalg.inv(aff)
    return (inv[:3, :3] @ xyz.T + inv[:3, 3:4]).T


def sample(vol, aff, xyz, order=1):
    return ndi.map_coordinates(vol, mm_to_vox(aff, xyz).T, order=order, mode='nearest')


# ------------------------------------------------------------------ vessel mask
idx = np.indices(P.shape).reshape(3, -1)
X, Y, Z = [c.reshape(P.shape) for c in vox_to_mm(A05, idx.T).T]
brain05 = ndi.map_coordinates(BRAIN.astype(np.float32), mm_to_vox(A1, np.c_[X.ravel(), Y.ravel(), Z.ravel()]).T,
                              order=1).reshape(P.shape) > 0.5
depth = ndi.distance_transform_edt(brain05) * 0.5
mask = P > 15
# Keep vessels inside the brain or in the basal cisterns; drop the dural venous sinuses
# that time-of-flight MRA also shows (superior sagittal at the surface; transverse,
# sigmoid and the torcula behind and below).
mask &= (depth > 3) | (Z < -2)
mask &= ~((Y < -55) & (Z < 0))
mask &= Z > -48
mask &= ~((Z < -44) & (np.abs(X) > 20))
# deep veins on the midline behind the thalamus: vein of Galen, straight sinus, internal cerebral veins
mask &= ~((np.abs(X) < 4) & (Y < -32) & (Z > -12))
lab, n = ndi.label(mask)
sizes = ndi.sum(mask, lab, range(1, n + 1))
mask = np.isin(lab, 1 + np.where(sizes > 400)[0])
skel = Skeleton(skeletonize(mask), spacing=0.5)

# ------------------------------------------------------------------ naming
# Anchor polylines (MNI mm) on the skeleton, read off tools/atlas/out/cow.png.
ANCHORS: dict[str, list[tuple[float, float, float]]] = {
    'ica-L': [(-13, -5, -46), (-11, 5, -34), (-13, 3, -27), (-14, 3, -22)],
    'ica-R': [(13, -4, -45), (12, 6, -36), (10, 8, -32), (14, 6, -25), (16, 4, -20)],
    'm1-L': [(-14, 3, -22), (-22, 4, -21), (-29, 7, -21), (-34, 10, -22)],
    'm1-R': [(16, 4, -20), (22, 5, -18), (32, 12, -22), (37, 13, -22)],
    'a1-L': [(-14, 3, -22), (-7, 8, -20), (-1, 12, -19)],
    'a1-R': [(16, 4, -20), (8, 8, -19), (1, 12, -19)],
    'basilar': [(0, -10, -24), (1, -14, -41), (-1, -18, -46)],
    'p1-L': [(0, -10, -24), (-4, -9, -22), (-8, -8, -21)],
    'p1-R': [(0, -10, -24), (5, -10, -23), (11, -10, -22)],
    'p2-L': [(-8, -8, -21), (-14, -18, -16), (-17, -28, -11), (-12, -34, -5)],
    'p2-R': [(11, -10, -22), (17, -18, -15), (20, -27, -9), (12, -34, -4)],
}


def dist_to_polyline(pts, poly):
    poly = np.asarray(poly, float)
    best = np.full(len(pts), np.inf)
    for a, b in zip(poly[:-1], poly[1:]):
        ab = b - a
        t = np.clip(((pts - a) @ ab) / (ab @ ab), 0, 1)
        d = np.linalg.norm(pts - (a + t[:, None] * ab), axis=1)
        best = np.minimum(best, d)
    return best


def name_points(pts: np.ndarray) -> list[str]:
    d = np.stack([dist_to_polyline(pts, poly) for poly in ANCHORS.values()], axis=1)
    keys = list(ANCHORS)
    names = []
    for p, row in zip(pts, d):
        k = int(np.argmin(row))
        if row[k] <= 3.5:
            names.append(keys[k])
            continue
        x, y, z = p
        side = 'L' if x < 0 else 'R'
        if abs(x) <= 10 and y > -25 and z > -19:
            names.append('aca')                 # A2 and beyond: pericallosal, callosomarginal
        elif abs(x) < 30 and y < -5 and z < 0:
            # Behind the carotid ends, below the thalamus and medial to the insula: the
            # posterior cerebral artery wrapping the midbrain (P2 and beyond).
            names.append(f'p2-{side}')
        elif y < -25 and abs(x) < 30:
            names.append(f'p2-{side}')          # any distal posterior cerebral branch that survives
        elif abs(x) > 10:
            names.append(f'mca-{side}')         # M2 and beyond
        else:
            names.append('other')
    return names


def smooth(pts, w=7):
    if len(pts) < w + 2:
        return pts
    return savgol_filter(pts, w, 2, axis=0)


atlas_paths = []
for b in range(skel.n_paths):
    pts = vox_to_mm(A05, skel.path_coordinates(b))
    if len(pts) < 4:
        continue
    names = name_points(pts)
    # split the branch into runs of one name
    start = 0
    for i in range(1, len(pts) + 1):
        if i == len(pts) or names[i] != names[start]:
            run = pts[max(start - 1, 0):i + 1 if i < len(pts) else i]  # overlap by one point so runs join
            if len(run) >= 3 and names[start] != 'other':
                run = smooth(run)[::2] if len(run) > 9 else run
                r = sample(RAD, A05, run)
                r = np.clip(ndi.median_filter(r, size=3), 0.35, 2.6)
                atlas_paths.append({'artery': names[start], 'points': run, 'radii': r})
            start = i

# Posterior communicating arteries: below the 15 % threshold (they are often thin or
# absent), so trace the probability ridge between their two ends instead.
def ridge_path(a, b, steps=24, search=2.5):
    a, b = np.asarray(a, float), np.asarray(b, float)
    pts = [a]
    for t in np.linspace(0, 1, steps)[1:-1]:
        c = a + t * (b - a)
        grid = np.stack(np.meshgrid(*[np.arange(-search, search + 0.01, 0.5)] * 3, indexing='ij'), -1).reshape(-1, 3) + c
        pr = sample(P, A05, grid)
        pts.append(grid[int(np.argmax(pr))] if pr.max() > 1 else c)
    pts.append(b)
    pts = smooth(np.array(pts), 7)
    return pts, float(np.median(sample(P, A05, pts)))


pcomm_prob = {}
for side, ica_end, pjunction in [('L', (-14, 2, -23), (-8, -8, -21)), ('R', (15, 3, -21), (11, -10, -22))]:
    pts, pr = ridge_path(ica_end, pjunction)
    pcomm_prob[side] = round(pr, 1)
    atlas_paths.append({'artery': f'pcomm-{side}', 'points': pts, 'radii': np.full(len(pts), 0.6)})

# ------------------------------------------------------------------ territories
# Level-1 labels of Liu et al. 2023, grouped into the territories the app shows.
# Sides come from where each label actually lies (the published table has typos).
TERR_GROUPS = {
    'aca': [1, 2], 'mls': [3, 4], 'lls': [5, 6], 'mca': [7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
    'pca': [17, 18, 19, 20], 'pctp': [21, 22], 'actp': [23, 24], 'basilar': [25, 26],
    'sca': [27, 28], 'ica-cerebellar': [29, 30],
}
X1 = vox_to_mm(A1, np.indices(TERR.shape).reshape(3, -1).T)[:, 0].reshape(TERR.shape)
territory_masks: dict[str, np.ndarray] = {}
for key, labels in TERR_GROUPS.items():
    m = np.isin(TERR, labels)
    if key == 'ica-cerebellar':
        key = 'pica'   # "inferior cerebellar" in the atlas: posterior/anterior inferior cerebellar
    territory_masks[f'{key}-L'] = m & (X1 < 0)
    territory_masks[f'{key}-R'] = m & (X1 >= 0)

# What fraction of each deep structure lies in each territory: the data behind
# "this artery supplies ...". Computed on the 1 mm label volumes.
coverage: dict[str, dict[str, float]] = {}
for tkey, tm in territory_masks.items():
    row = {}
    for n, sname in enumerate(STRUCT_NAMES, start=1):
        s = STRUCT == n
        tot = int(s.sum())
        if tot == 0:
            continue
        f = (s & tm).sum() / tot
        if f >= 0.05:
            row[sname] = round(float(f), 2)
    coverage[tkey] = dict(sorted(row.items(), key=lambda kv: -kv[1]))

# ------------------------------------------------------------------ schematic perforators
def points_in(mask, k, extra=None):
    m = mask if extra is None else mask & extra
    ijk = np.argwhere(m)
    if len(ijk) == 0:
        return np.zeros((0, 3))
    sel = ijk[rng.choice(len(ijk), size=min(k, len(ijk)), replace=False)]
    return vox_to_mm(A1, sel + rng.uniform(-0.4, 0.4, size=sel.shape))


def struct_mask(name):
    return STRUCT == STRUCT_NAMES.index(name) + 1


def along(poly, t):
    """Point at fraction t along an anchor polyline."""
    poly = np.asarray(poly, float)
    seg = np.linalg.norm(np.diff(poly, axis=0), axis=1)
    s = t * seg.sum()
    for (a, b), L in zip(zip(poly[:-1], poly[1:]), seg):
        if s <= L:
            return a + (b - a) * (s / L)
        s -= L
    return poly[-1]


def bezier(p0, p1, p2, p3, n=28):
    t = np.linspace(0, 1, n)[:, None]
    return (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3


Zmm1 = vox_to_mm(A1, np.indices(TERR.shape).reshape(3, -1).T)[:, 2].reshape(TERR.shape)
perforators = []


def add(artery, origin, target, up=8.0, bow=(0, 0, 0), r0=0.42, r1=0.18):
    """A perforator leaves its parent upward (as they do through the perforated substance), then curves to the target."""
    o, t = np.asarray(origin, float), np.asarray(target, float)
    c1 = o + np.array([0, 0, up])
    c2 = t + np.asarray(bow, float) - np.array([0, 0, up * 0.4])
    pts = bezier(o, c1, c2, t)
    perforators.append({'artery': artery, 'points': pts, 'radii': np.linspace(r0, r1, len(pts))})


for side, sx in [('L', -1), ('R', 1)]:
    m1 = ANCHORS[f'm1-{side}']
    a1 = ANCHORS[f'a1-{side}']
    hemi = (X1 < 0) if side == 'L' else (X1 >= 0)
    # Lateral lenticulostriates: 8 from the lateral part of M1, fanning up through the
    # putamen and pallidum to the internal capsule and caudate body ("candelabra").
    # Targets inside the deep structures they feed, not the corona radiata above.
    deep_lls = sum(struct_mask(f'{n}-{side}') for n in ('putamen', 'globus-pallidus-externus', 'globus-pallidus-internus',
                                                        'internal-capsule-posterior-limb', 'internal-capsule-genu',
                                                        'caudate')) > 0
    lls = territory_masks[f'lls-{side}'] & deep_lls & (Zmm1 > -2) & (Zmm1 < 20)
    for k, tgt in enumerate(points_in(lls, 8)):
        o = along(m1, 0.35 + 0.08 * k) + np.array([0, 0, 0.8])
        add(f'lls-{side}', o, tgt, up=10, bow=(sx * 4, 0, 0))
    # Medial lenticulostriates: 3 from A1 and the start of M1 into the anterior striatum.
    deep_mls = sum(struct_mask(f'{n}-{side}') for n in ('caudate', 'internal-capsule-anterior-limb', 'putamen',
                                                        'nucleus-accumbens', 'globus-pallidus-externus')) > 0
    mls = territory_masks[f'mls-{side}'] & deep_mls & (Zmm1 > -6) & (Zmm1 < 16)
    for k, tgt in enumerate(points_in(mls, 3)):
        o = along(a1, 0.15 + 0.2 * k) + np.array([0, 0, 0.6])
        add(f'mls-{side}', o, tgt, up=7)
    # Recurrent artery of Heubner: from the A1-A2 junction it doubles back along A1 and
    # M1 before entering the caudate head and the anterior limb.
    o = np.asarray(a1[-1], float) + np.array([sx * 1.5, 1, 1])
    head = points_in(struct_mask(f'caudate-{side}'), 1, extra=(Zmm1 < 8) & (Zmm1 > 0))[0]
    back = along(m1, 0.15) + np.array([0, 2, 3])
    pts = np.vstack([bezier(o, o + [sx * 4, -1, 1], back + [-sx * 3, 1, 0], back, 16),
                     bezier(back, back + [0, 0, 6], head + [0, 0, -5], head, 16)[1:]])
    perforators.append({'artery': f'heubner-{side}', 'points': pts, 'radii': np.linspace(0.45, 0.2, len(pts))})
    # Anterior choroidal: from the ICA just below its end, back along the optic tract to the
    # lower posterior limb of the internal capsule, the pallidum and the temporal horn.
    ica = ANCHORS[f'ica-{side}']
    o = np.asarray(ica[-2], float) * 0.4 + np.asarray(ica[-1], float) * 0.6 + np.array([0, -1, 0])
    # Aim for the lower posterior limb inside the anterior choroidal territory; where the
    # registered territory misses the capsule, use the capsule's lower half.
    plic = struct_mask(f'internal-capsule-posterior-limb-{side}')
    targets = points_in(territory_masks[f'actp-{side}'] & plic, 2)
    if len(targets) < 2:
        targets = points_in(plic & (Zmm1 < 4), 2)
    for tgt in targets:
        mid = o + np.array([sx * 8, -14, 4])
        pts = np.vstack([bezier(o, o + [sx * 3, -5, 0], mid + [-sx * 2, 4, -2], mid, 14),
                         bezier(mid, mid + [0, -3, 3], tgt + [0, 0, -4], tgt, 14)[1:]])
        perforators.append({'artery': f'achoroidal-{side}', 'points': pts, 'radii': np.linspace(0.5, 0.2, len(pts))})
    # Thalamic perforators from the posterior circulation, to their classic targets.
    p1 = ANCHORS[f'p1-{side}']
    p2 = ANCHORS[f'p2-{side}']
    pcomm = next(v for v in atlas_paths if v['artery'] == f'pcomm-{side}')['points']
    medial = np.abs(X1) < 8
    for k, tgt in enumerate(points_in(struct_mask(f'thalamus-dorsoanterior-{side}'), 2, extra=medial)):
        add(f'paramedian-{side}', along(p1, 0.3 + 0.3 * k) + [0, 0, 0.5], tgt, up=6)
    for tgt in points_in(struct_mask(f'thalamus-ventroanterior-{side}'), 1):
        add(f'tuberothalamic-{side}', pcomm[len(pcomm) // 2] + [0, 0, 0.5], tgt, up=6)
    for k, tgt in enumerate(points_in(struct_mask(f'thalamus-ventroposterior-{side}'), 3)):
        add(f'thalamogeniculate-{side}', along(p2, 0.35 + 0.08 * k) + [0, 0, 0.6], tgt, up=5, bow=(sx * 2, 0, 0))
    for tgt in points_in(struct_mask(f'thalamus-dorsoposterior-{side}'), 2):
        o = along(p2, 0.75)
        add(f'pchoroidal-{side}', o, tgt, up=4, bow=(0, -3, 2), r0=0.4)

# ------------------------------------------------------------------ outputs
def pack(v, kind):
    return {
        'artery': v['artery'],
        'kind': kind,
        'points': [[round(float(c), 1) for c in p] for p in v['points']],
        'radii': [round(float(r), 2) for r in v['radii']],
    }


# Territory meshes.
scene = trimesh.Scene()
for tkey, tm in territory_masks.items():
    if tm.sum() < 50:
        continue
    f = ndi.gaussian_filter(np.pad(tm.astype(np.float32), 1), 1.0)
    verts, faces, _, _ = measure.marching_cubes(f, 0.5)
    mm = vox_to_mm(A1, verts - 1)
    m = trimesh.Trimesh(np.c_[mm[:, 0], mm[:, 2], -mm[:, 1]], faces[:, ::-1], process=True)
    target = 6000 if tkey.split('-')[0] in ('lls', 'mls', 'actp', 'pctp') else 12000
    if len(m.faces) > target:
        v, fc = fast_simplification.simplify(m.vertices.astype(np.float32), m.faces.astype(np.int32),
                                             target_reduction=1 - target / len(m.faces))
        m = trimesh.Trimesh(v, fc, process=True)
    m.fix_normals()
    scene.add_geometry(m, node_name=f'territory-{tkey}', geom_name=f'territory-{tkey}')
scene.export(ROOT / 'public/meshes/territories.glb')

# Territory labels on the slice grid used by the app.
vol = meshes_meta['volume']
c0 = np.round(mm_to_vox(A1, vol['originMni'])[0]).astype(int)
dims = vol['dims']
terr_keys = list(territory_masks)
tv = np.zeros(TERR.shape, np.uint8)
for n, k in enumerate(terr_keys, start=1):
    tv[territory_masks[k]] = n
crop = tv[c0[0]:c0[0] + dims[0], c0[1]:c0[1] + dims[1], c0[2]:c0[2] + dims[2]]
(ROOT / 'public/volumes/territories.bin').write_bytes(np.ascontiguousarray(crop.transpose(2, 1, 0)).tobytes())

out = {
    'space': 'MNI152NLin2009cAsym',
    'sources': {
        'vessels': 'Mouches & Forkert 2019, statistical atlas of cerebral arteries (544 MRAs), CC0; '
                   'registered from MNI152NLin6Asym with the TemplateFlow transform',
        'territories': 'Liu et al. 2023, Digital 3D Brain MRI Arterial Territories Atlas (1,298 stroke patients), '
                       'CC BY-SA 4.0; registered from MNI152NLin6Asym with the TemplateFlow transform',
    },
    'pcommMedianProbabilityPct': pcomm_prob,
    'territoryLabels': terr_keys,
    'coverage': coverage,
    'paths': [pack(v, 'atlas') for v in atlas_paths] + [pack(v, 'schematic') for v in perforators],
}
(ROOT / 'data/vessels.json').write_text(json.dumps(out, separators=(',', ':')) + '\n')
counts = {}
for v in out['paths']:
    counts[v['artery']] = counts.get(v['artery'], 0) + 1
print('paths per artery:', dict(sorted(counts.items())))
print('pcomm median probability %:', pcomm_prob)
print('territory sizes mL:', {k: round(int(m.sum()) / 1000, 1) for k, m in territory_masks.items()})
print('coverage lls-L:', coverage['lls-L'])
print('coverage pctp-L:', coverage['pctp-L'])

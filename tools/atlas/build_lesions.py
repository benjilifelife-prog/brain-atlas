"""Build the stroke lesions for data/strokes.json, and the simulated CT and DWI base images.

Every lesion is made from the atlas data already in the app:
  * lacunes: small vertical ovoids (perforator infarcts are elongated along the vessel),
    placed at a named spot inside the right nucleus or limb of the capsule;
  * perforator and large-vessel infarcts: the real territory (Liu et al. 2023), cut to the
    part the syndrome describes;
  * haemorrhages: an irregular ovoid of the chosen volume at the classic site, kept in brain
    tissue, plus blood in the nearby ventricles for the larger sizes.
For each lesion the script measures the fraction of every structure it destroys; the app's
deficit rules work from those numbers, not from the syndrome's name.

Outputs:
  data/lesions.json            per lesion: volume, centroid, coverage, culprit vessel and clot
  public/lesions/masks.bin     all lesion masks, run-length encoded (index in lesions.json)
  public/meshes/lesions.glb    one mesh per lesion component
  public/volumes/ct.bin, dwi.bin   simulated CT and diffusion images of the template brain

Run after build_vessels.py and build_tracts.py:  .venv/bin/python tools/atlas/build_lesions.py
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
OUT = ROOT / 'tools/atlas/out'
TPL = 'tpl-MNI152NLin2009cAsym_res-01_'
rng = np.random.default_rng(11)

ref = nib.load(RAW / f'{TPL}T1w.nii.gz')
A = ref.affine
SHAPE = ref.shape
STRUCT = np.asanyarray(nib.load(OUT / 'labels.nii.gz').dataobj)
NAMES = (OUT / 'labels.txt').read_text().split()
TERR = np.asanyarray(nib.load(OUT / 'territories_2009c.nii.gz').dataobj).round().astype(np.int16)
BRAIN = np.asanyarray(nib.load(RAW / f'{TPL}desc-brain_mask.nii.gz').dataobj) > 0
GM = np.asanyarray(nib.load(RAW / f'{TPL}label-GM_probseg.nii.gz').dataobj).astype(np.float32)
WM = np.asanyarray(nib.load(RAW / f'{TPL}label-WM_probseg.nii.gz').dataobj).astype(np.float32)
CSF = np.asanyarray(nib.load(RAW / f'{TPL}label-CSF_probseg.nii.gz').dataobj).astype(np.float32)
strokes = json.loads((ROOT / 'data/strokes.json').read_text())
vessels = json.loads((ROOT / 'data/vessels.json').read_text())
meta = json.loads((ROOT / 'data/meshes.json').read_text())

ii, jj, kk = np.indices(SHAPE)
X = A[0, 0] * ii + A[0, 3]
Y = A[1, 1] * jj + A[1, 3]
Z = A[2, 2] * kk + A[2, 3]
TISSUE = BRAIN & (CSF < 0.5)          # parenchyma: lesions do not fill the ventricles


def s_mask(name: str) -> np.ndarray:
    return STRUCT == NAMES.index(name) + 1


def side_mask(side: str) -> np.ndarray:
    return X < 0 if side == 'L' else X >= 0


TERR_GROUPS = {'aca': [1, 2], 'mls': [3, 4], 'lls': [5, 6], 'mca': list(range(7, 17)), 'pca': [17, 18, 19, 20],
               'pctp': [21, 22], 'actp': [23, 24], 'basilar': [25, 26]}


def territory(fam: str, side: str) -> np.ndarray:
    return np.isin(TERR, TERR_GROUPS[fam]) & side_mask(side)


def centroid(m: np.ndarray) -> np.ndarray:
    return np.array([X[m].mean(), Y[m].mean(), Z[m].mean()])


def ovoid(c, r) -> np.ndarray:
    return ((X - c[0]) / r[0]) ** 2 + ((Y - c[1]) / r[1]) ** 2 + ((Z - c[2]) / r[2]) ** 2 <= 1


# Fibre tracts (build_tracts.py): every streamline's voxels and its bundle. A lesion cuts a
# streamline if it contains any voxel the streamline passes through.
_tr = np.load(OUT / 'tracts.npz')
TR_IDX, TR_OFF, TR_CODE = _tr['idx'], _tr['off'], _tr['code']
TR_KEYS = [str(k) for k in _tr['keys']]
# Only cuts at the level of the internal capsule and above count: the atlas covers the forebrain, and brainstem strokes
# (where the same fibres run in the peduncles and pons) are outside it.
FIBRE_Z_MIN = -2.0
_keep = Z.ravel()[TR_IDX] >= FIBRE_Z_MIN
_seg = np.repeat(np.arange(len(TR_CODE)), np.diff(TR_OFF))[_keep]
TR_IDX = TR_IDX[_keep]
TR_OFF = np.r_[0, np.cumsum(np.bincount(_seg, minlength=len(TR_CODE)))]
TR_TOTAL = np.bincount(TR_CODE, minlength=len(TR_KEYS) + 1)


def density(prefixes, side) -> np.ndarray:
    """Streamline count per voxel for the bundles named."""
    out = np.zeros(int(np.prod(SHAPE)), np.float32)
    codes = [i + 1 for i, k in enumerate(TR_KEYS) if k.endswith(side) and any(k.startswith(p) for p in prefixes)]
    for s in np.where(np.isin(TR_CODE, codes))[0]:
        out[TR_IDX[TR_OFF[s]:TR_OFF[s + 1]]] += 1
    return out.reshape(SHAPE)


def fibre_centre(prefixes, side, within, q=70) -> np.ndarray:
    """Centre of the densest part of the bundles inside a region (the spot a lacune must hit)."""
    d = density(prefixes, side) * within
    return centroid(d >= np.percentile(d[d > 0], q))


def best_spot(side, zone, radii, score) -> np.ndarray:
    """Centre (on a 2 mm grid inside `zone`) where an ovoid lacune of `radii` best fits a
    fibre pattern. `score(f)` gets f[bundle] = fraction of that bundle's streamlines cut
    (bundle names without the side) and returns a number to maximise."""
    codes = {i + 1: k[:-2] for i, k in enumerate(TR_KEYS) if k.endswith(side)}
    sel = np.where(np.isin(TR_CODE, list(codes)))[0]
    vox = np.concatenate([TR_IDX[TR_OFF[q]:TR_OFF[q + 1]] for q in sel])
    owner = np.repeat(np.arange(len(sel)), [TR_OFF[q + 1] - TR_OFF[q] for q in sel])
    xyz = np.c_[X.ravel()[vox], Y.ravel()[vox], Z.ravel()[vox]]
    sl_code = TR_CODE[sel]
    cand = np.argwhere(zone & ((ii % 2) == 0) & ((jj % 2) == 0) & ((kk % 2) == 0))
    r = np.array(radii)
    lo = np.array([X[zone].min(), Y[zone].min(), Z[zone].min()]) - r
    hi = np.array([X[zone].max(), Y[zone].max(), Z[zone].max()]) + r
    box = np.all((xyz >= lo) & (xyz <= hi), axis=1)
    xyz, owner = xyz[box], owner[box]
    best, best_c = -1e9, None
    for v in cand:
        c = np.array([X[tuple(v)], Y[tuple(v)], Z[tuple(v)]])
        near = np.all(np.abs(xyz - c) <= r, axis=1)
        inside = (((xyz[near] - c) / r) ** 2).sum(1) <= 1
        cut = np.bincount(sl_code[np.unique(owner[near][inside])], minlength=len(TR_KEYS) + 1)
        f = {name: cut[code] / max(1, TR_TOTAL[code]) for code, name in codes.items()}
        sc = score(f)
        if sc > best:
            best, best_c = sc, c
    return best_c


def motor(f):
    return max(f['motor-face'], f['motor-arm'], f['motor-leg'])


def sensory(f):
    return max(f['sensory-face'], f['sensory-arm'], f['sensory-leg'])


# ------------------------------------------------------------------ lesion recipes
def lacune(center, radii):
    return {'infarct': ovoid(center, radii) & TISSUE}


def haematoma(center, volume_ml, stretch=(1.0, 1.35, 1.0), seed=0):
    """Irregular ovoid of the target volume, grown in brain tissue around the centre."""
    noise = ndi.gaussian_filter(np.random.default_rng(seed).standard_normal(SHAPE).astype(np.float32), 4)
    noise /= np.abs(noise).max()
    d = np.sqrt(((X - center[0]) / stretch[0]) ** 2 + ((Y - center[1]) / stretch[1]) ** 2 + ((Z - center[2]) / stretch[2]) ** 2)
    lo, hi = 2.0, 40.0
    for _ in range(30):                      # bisect the radius to hit the volume
        r = (lo + hi) / 2
        m = (d * (1 + 0.28 * noise) <= r) & TISSUE
        if m.sum() / 1000 < volume_ml:
            lo = r
        else:
            hi = r
    lab, n = ndi.label(m)
    if n > 1:
        m = lab == 1 + int(np.argmax(ndi.sum(m, lab, range(1, n + 1))))
    return m


def ventricle_blood(near: np.ndarray, side: str, reach_mm: float, third: bool) -> np.ndarray:
    vent = s_mask('ventricles') if 'ventricles' in NAMES else np.zeros(SHAPE, bool)
    lateral = vent & side_mask(side) & (np.abs(X) > 3)
    d = ndi.distance_transform_edt(~near)
    ivh = lateral & (d <= reach_mm)
    if third:
        ivh |= vent & (np.abs(X) <= 3)
    # blood settles: keep the dependent (lower, posterior) part of what it reaches
    return ivh


_spots: dict[str, np.ndarray] = {}


def mirrored(stroke_id: str, side: str, find) -> np.ndarray:
    """Lacunes placed by fibre targeting are found once on the left and mirrored to the
    right, so both sides show the same lesion (the population tracts are not perfectly
    symmetric, and a search on each side could land in different places)."""
    if stroke_id not in _spots:
        _spots[stroke_id] = find('L')
    c = _spots[stroke_id].copy()
    if side == 'R':
        c[0] = -c[0]
    return c


def recipe(stroke_id: str, side: str, size: str | None):
    """Return {component: mask} for one lesion."""
    S = side
    sides = ['L', 'R'] if side == 'both' else [side]
    sx = -1 if side == 'L' else 1
    if stroke_id == 'pure-motor':
        # the motor fibres of the posterior limb, in front of the sensory ones
        radii = (3.0, 5.0, 6.5)
        c = mirrored(stroke_id, S, lambda sd: best_spot(sd, s_mask(f'internal-capsule-posterior-limb-{sd}'), radii,
                                                        lambda f: f['motor-face'] + f['motor-arm'] + f['motor-leg'] - 3 * sensory(f)))
        return lacune(c, radii)
    if stroke_id == 'pure-sensory':
        c = centroid(s_mask(f'thalamus-ventroposterior-{S}'))
        return lacune(c, (3.0, 4.0, 5.0))
    if stroke_id == 'dejerine-roussy':
        c = centroid(s_mask(f'thalamus-ventroposterior-{S}'))
        return lacune(c, (3.5, 4.5, 5.5))
    if stroke_id == 'sensorimotor':
        a = centroid(s_mask(f'thalamus-ventroposterior-{S}'))
        b = fibre_centre(['sensory'], S, s_mask(f'internal-capsule-posterior-limb-{S}'))
        return lacune(0.4 * a + 0.6 * b, (5.0, 5.0, 6.5))
    if stroke_id == 'ataxic-hemiparesis':
        # top of the posterior limb and the corona radiata above it: the spot where a lacune
        # leaves the weakness mild (so the ataxia can show), involves the leg, spares the
        # sensory radiation, and cuts the most cerebro-cerebellar fibres
        radii = (3.0, 4.5, 6.0)

        def fit(f):
            limb = max(f['motor-arm'], f['motor-leg'])
            ok = sensory(f) < 0.15 and 0.15 <= f['motor-leg'] and limb < 0.6
            return (0 if ok else -10) + max(f['pontine'], f['dentate']) + 0.5 * f['motor-leg']

        def find(sd):
            plic = s_mask(f'internal-capsule-posterior-limb-{sd}')
            zt = np.percentile(Z[plic], 90)
            zone = side_mask(sd) & (Z > -4) & (Z < zt + 18) & TISSUE & (density(['motor-leg'], sd) > 0)
            return best_spot(sd, zone, radii, fit)
        return lacune(mirrored(stroke_id, S, find), radii)
    if stroke_id == 'dysarthria-clumsy-hand':
        # genu and the front of the posterior limb, where the corticobulbar (face) fibres run
        def find(sd):
            zone = s_mask(f'internal-capsule-genu-{sd}') | s_mask(f'internal-capsule-posterior-limb-{sd}')
            return fibre_centre(['motor-face'], sd, zone, q=80)
        return lacune(mirrored(stroke_id, S, find), (3.0, 3.5, 6.0))
    if stroke_id == 'hemiballismus':
        c = centroid(s_mask(f'subthalamic-nucleus-{S}'))
        return lacune(c, (3.0, 3.5, 3.0))
    if stroke_id == 'caudate-infarct':
        cau = s_mask(f'caudate-{S}')
        c = centroid(cau & (Y > np.percentile(Y[cau], 70)))
        return lacune(c + [-sx * 1.5, 0, 0], (6.0, 7.0, 8.0))
    if stroke_id == 'tuberothalamic':
        th = sum(s_mask(f'thalamus-{p}-{S}') for p in ('dorsoanterior', 'ventroanterior', 'ventroposterior', 'dorsoposterior')) > 0
        c = centroid(th & (Y > np.percentile(Y[th], 80)))
        return lacune(c, (5.0, 5.0, 5.5))
    if stroke_id == 'paramedian-thalamic':
        m = np.zeros(SHAPE, bool)
        for sd in sides:
            da = s_mask(f'thalamus-dorsoanterior-{sd}')
            c = centroid(da & (np.abs(X) < np.percentile(np.abs(X[da]), 30)))
            # medial strip of the thalamus next to the third ventricle
            m |= ovoid(c + [0, -1, -2], (3.0, 7.0, 7.0)) & (np.abs(X) < np.abs(c[0]) + 3)
        return {'infarct': m & TISSUE}
    if stroke_id == 'anterior-choroidal':
        plic = s_mask(f'internal-capsule-posterior-limb-{S}')
        zcut = np.percentile(Z[plic], 55)
        area = (territory('actp', S) | ndi.binary_dilation(plic & (Z < zcut), iterations=2)) & (Z < zcut + 2) & (Z > -14)
        area &= ~territory('pca', S)
        # the subthalamic nucleus, nigra and red nucleus belong to the posterior circulation
        mid = sum(s_mask(f'{n}-{S}') for n in ('subthalamic-nucleus', 'substantia-nigra', 'red-nucleus')) > 0
        area &= ~ndi.binary_dilation(mid, iterations=2)
        near = ndi.binary_dilation(plic | s_mask(f'globus-pallidus-internus-{S}'), iterations=6)
        return {'infarct': area & near & TISSUE}
    if stroke_id == 'striatocapsular':
        deep = territory('lls', S) & (Z < 24) & (Z > -10)
        return {'infarct': ndi.binary_opening(deep, iterations=1) & TISSUE}
    if stroke_id == 'mca-occlusion':
        return {'infarct': (territory('mca', S) | territory('lls', S)) & TISSUE}
    if stroke_id == 'aca-occlusion':
        return {'infarct': territory('aca', S) & TISSUE}
    if stroke_id == 'pca-occlusion':
        thal = (s_mask(f'thalamus-ventroposterior-{S}') | s_mask(f'thalamus-dorsoposterior-{S}'))
        return {'infarct': (territory('pca', S) | (territory('pctp', S) & ndi.binary_dilation(thal, iterations=2))) & TISSUE}
    if stroke_id == 'top-of-basilar':
        m = np.zeros(SHAPE, bool)
        for sd in 'LR':
            m |= territory('pctp', sd) | territory('pca', sd)
        return {'infarct': m & TISSUE}
    vols = {'S': 0, 'M': 1, 'L': 2}[size]
    if stroke_id == 'putaminal-haemorrhage':
        put = s_mask(f'putamen-{S}')
        c = centroid(put) + [-sx * 2.5, -2, 1]           # toward the posterior limb
        v = [8, 25, 50][vols]
        h = haematoma(c, v, seed=1 + (S == 'R'))
        out = {'haemorrhage': h}
        if vols >= 1:
            out['ivh'] = ventricle_blood(h, S, [0, 6, 30][vols], third=vols == 2) & ~h
        return out
    if stroke_id == 'thalamic-haemorrhage':
        th = sum(s_mask(f'thalamus-{p}-{S}') for p in ('dorsoanterior', 'ventroanterior', 'ventroposterior', 'dorsoposterior')) > 0
        c = centroid(th) + [sx * 1.5, -2, 0]
        v = [5, 12, 25][vols]
        h = haematoma(c, v, stretch=(1, 1.2, 1), seed=3 + (S == 'R'))
        return {'haemorrhage': h, 'ivh': ventricle_blood(h, S, [4, 10, 30][vols], third=True) & ~h}
    if stroke_id == 'caudate-haemorrhage':
        cau = s_mask(f'caudate-{S}')
        c = centroid(cau & (Y > np.percentile(Y[cau], 65)))
        v = [4, 10, 20][vols]
        h = haematoma(c, v, stretch=(0.9, 1.2, 1.1), seed=5 + (S == 'R'))
        return {'haemorrhage': h, 'ivh': ventricle_blood(h, S, [12, 25, 60][vols], third=vols == 2) & ~h}
    raise KeyError(stroke_id)


# ------------------------------------------------------------------ culprit vessel and clot
paths = vessels['paths']


def artery_paths(name):
    return [(i, np.array(p['points'])) for i, p in enumerate(paths) if p['artery'] == name]


def culprit(stroke, side, lesion_c):
    """The vessel to block or rupture, and where the clot sits (MNI mm)."""
    a = stroke['culprit']
    sd = 'L' if side == 'both' else side
    name = a if a in ('aca', 'basilar') else f'{a}-{sd}'
    cands = artery_paths(name)
    if not cands:
        return None
    if a in ('lls', 'mls', 'heubner', 'thalamogeniculate', 'paramedian', 'tuberothalamic', 'achoroidal', 'pchoroidal'):
        # the branch whose far end is nearest the lesion
        i, pts = min(cands, key=lambda c: np.linalg.norm(c[1][-1] - lesion_c))
        clot = pts[int(len(pts) * 0.3)]
        downstream = [name]
    elif a == 'm1':
        target = np.array([(-1 if sd == 'L' else 1) * 17, 4, -21])   # proximal M1, before the lenticulostriates
        i, pts = min(cands, key=lambda c: np.min(np.linalg.norm(c[1] - target, axis=1)))
        clot = pts[int(np.argmin(np.linalg.norm(pts - target, axis=1)))]
        downstream = [f'm1-{sd}', f'lls-{sd}'] + ([f'mca-{sd}'] if stroke['id'] == 'mca-occlusion' else [])
    elif a == 'aca':
        i, pts = min(cands, key=lambda c: np.min(np.linalg.norm(c[1] - [0, 22, -10], axis=1)))
        clot = pts[int(np.argmin(np.linalg.norm(pts - [0, 22, -10], axis=1)))]
        downstream = ['aca']
    elif a == 'basilar':
        i, pts = min(cands, key=lambda c: np.min(np.linalg.norm(c[1] - [0, -10, -25], axis=1)))
        clot = pts[int(np.argmin(np.linalg.norm(pts - [0, -10, -25], axis=1)))]
        downstream = [f'{b}-{s}' for b in ('p1', 'p2', 'paramedian', 'thalamogeniculate', 'pchoroidal') for s in 'LR']
    elif a == 'p2':
        i, pts = min(cands, key=lambda c: np.linalg.norm(c[1][0] - np.array([(-1 if sd == 'L' else 1) * 10, -9, -22])))
        clot = pts[min(2, len(pts) - 1)]
        downstream = [f'p2-{sd}', f'thalamogeniculate-{sd}', f'pchoroidal-{sd}']
    else:
        i, pts = cands[0]
        clot = pts[len(pts) // 2]
        downstream = [name]
    return {'path': i, 'artery': name, 'clotMni': [round(float(c), 1) for c in clot], 'downstream': downstream}


# ------------------------------------------------------------------ measure
REGIONS: dict[str, np.ndarray] = {n: s_mask(n) for n in NAMES}
SURFACE = ndi.distance_transform_edt(BRAIN) < 8
for fam in ('mca', 'aca', 'pca'):
    for sd in 'LR':
        # cortical part of the territory: grey matter near the surface
        REGIONS[f'cortex-{fam}-{sd}'] = territory(fam, sd) & (GM > 0.5) & SURFACE
REGION_SIZE = {k: int(v.sum()) for k, v in REGIONS.items()}


def coverage(lesion: np.ndarray) -> dict[str, float]:
    out = {}
    inside = np.r_[0, np.cumsum(lesion.ravel()[TR_IDX].astype(np.int32))]
    hit = inside[TR_OFF[1:]] - inside[TR_OFF[:-1]] > 0
    cut = np.bincount(TR_CODE[hit], minlength=len(TR_KEYS) + 1)
    for i, k in enumerate(TR_KEYS):
        if TR_TOTAL[i + 1] and cut[i + 1]:
            f = cut[i + 1] / TR_TOTAL[i + 1]
            if f >= 0.01:
                out[f'fib-{k}'] = round(float(f), 3)
    for k, m in REGIONS.items():
        if REGION_SIZE[k] == 0:
            continue
        f = (m & lesion).sum() / REGION_SIZE[k]
        if f >= 0.01:
            out[k] = round(float(f), 3)
    return out


vol = meta['volume']
c0 = np.round(np.linalg.inv(A) @ np.r_[vol['originMni'], 1]).astype(int)[:3]
dims = vol['dims']
crop = tuple(slice(a, a + d) for a, d in zip(c0, dims))
COMP_CODE = {'infarct': 1, 'haemorrhage': 2, 'ivh': 3}


def rle(mask_crop: np.ndarray) -> np.ndarray:
    """Runs over the flattened (x fastest) crop: [start, length, start, length, ...] as uint32."""
    flat = np.ascontiguousarray(mask_crop.transpose(2, 1, 0)).ravel()
    d = np.diff(np.r_[0, flat.astype(np.int8), 0])
    starts = np.where(d == 1)[0]
    ends = np.where(d == -1)[0]
    return np.c_[starts, ends - starts].astype(np.uint32).ravel()


lesions = []
blob = []
offset = 0
scene = trimesh.Scene()
for st in strokes['strokes']:
    sizes = ['S', 'M', 'L'] if st['type'] == 'haemorrhage' else [None]
    for side in st['sides']:
        for size in sizes:
            comps = recipe(st['id'], side, size)
            union = np.zeros(SHAPE, bool)
            for m in comps.values():
                union |= m
            key = f"{st['id']}|{side}" + (f'|{size}' if size else '')
            c = centroid(union)
            entry = {
                'key': key, 'stroke': st['id'], 'side': side, 'size': size,
                'volumeMl': {k: round(float(m.sum()) / 1000, 2) for k, m in comps.items()},
                'centroidMni': [round(float(v), 1) for v in c],
                'coverage': coverage(union),
                'culprit': culprit(st, side, c),
                'runs': {},
            }
            for comp, m in comps.items():
                r = rle(m[crop])
                entry['runs'][comp] = [offset, int(len(r))]
                blob.append(r)
                offset += len(r)
                # mesh
                if m.sum() < 20:
                    continue
                f = ndi.gaussian_filter(np.pad(m.astype(np.float32), 1), 0.9)
                verts, faces, _, _ = measure.marching_cubes(f, 0.5)
                mm = (A[:3, :3] @ (verts - 1).T + A[:3, 3:4]).T
                mesh = trimesh.Trimesh(np.c_[mm[:, 0], mm[:, 2], -mm[:, 1]], faces[:, ::-1], process=True)
                target = 9000
                if len(mesh.faces) > target:
                    v2, f2 = fast_simplification.simplify(mesh.vertices.astype(np.float32), mesh.faces.astype(np.int32),
                                                          target_reduction=1 - target / len(mesh.faces))
                    mesh = trimesh.Trimesh(v2, f2, process=True)
                trimesh.smoothing.filter_taubin(mesh, iterations=6)
                mesh.fix_normals()
                node = f'lesion-{key}-{comp}'.replace('|', '_')
                scene.add_geometry(mesh, node_name=node, geom_name=node)
            lesions.append(entry)
            print(f"{key:36s} {entry['volumeMl']}  top: {sorted(entry['coverage'].items(), key=lambda kv: -kv[1])[:4]}")

# Custom occlusions: block any artery in the app and its whole territory infarcts. The app
# draws those from territories.bin and the territory meshes; only the numbers are needed here.
arteries = json.loads((ROOT / 'data/arteries.json').read_text())['arteries']
TERR_ALL = dict(TERR_GROUPS, sca=[27, 28], pica=[29, 30])
custom = {}
for art in arteries:
    for sd in 'LR':
        m = np.zeros(SHAPE, bool)
        for fam in art['territories']:
            m |= np.isin(TERR, TERR_ALL[fam]) & side_mask(sd)
        m &= TISSUE
        custom[f"{art['id']}|{sd}"] = {'volumeMl': round(float(m.sum()) / 1000, 1), 'coverage': coverage(m),
                                        'centroidMni': [round(float(v), 1) for v in centroid(m)]}

(ROOT / 'public/lesions').mkdir(parents=True, exist_ok=True)
(ROOT / 'public/lesions/masks.bin').write_bytes(np.concatenate(blob).astype('<u4').tobytes())
scene.export(ROOT / 'public/meshes/lesions.glb')

# ------------------------------------------------------------------ simulated CT and DWI bases
# Pseudo-attenuation from tissue probabilities: CSF ~8 HU, white ~28, grey ~38, shown in a
# brain window (centre 40, width 80). DWI (b = 1000): CSF dark, grey a little brighter than
# white. Both get a fixed fine noise so they do not look like drawings. Simulations, labelled so.
g, w, c = (ndi.gaussian_filter(v, 0.6) for v in (GM, WM, CSF))
noise = ndi.gaussian_filter(rng.standard_normal(SHAPE).astype(np.float32), 0.7)
hu = 8 * c + 28 * w + 38 * g + 2.2 * noise
ct = np.clip(hu / 80, 0, 1)
dwi = np.clip(0.08 * c + 0.42 * w + 0.56 * g + 0.025 * noise, 0, 1)
inside = BRAIN
for name, img in (('ct', ct), ('dwi', dwi)):
    u8 = np.where(inside, np.maximum(img * 255, 1), 0).astype(np.uint8)
    (ROOT / f'public/volumes/{name}.bin').write_bytes(np.ascontiguousarray(u8[crop].transpose(2, 1, 0)).tobytes())

(ROOT / 'data/lesions.json').write_text(json.dumps({
    'grid': {'dims': dims, 'originMni': vol['originMni']},
    'componentCode': COMP_CODE,
    'fibreCoverage': "fib-<bundle>: fraction of the bundle's streamlines (data/tracts.json) the lesion cuts",
    'lesions': lesions,
    'custom': custom,
}, separators=(',', ':')) + '\n')
print('lesions:', len(lesions), ' masks.bin', round((ROOT / 'public/lesions/masks.bin').stat().st_size / 1e6, 2), 'MB')

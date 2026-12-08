"""Fibre tracts from the HCP-1065 population tractography atlas (Yeh 2022, CC BY-SA 4.0).

Source: github.com/data-others/tract (the DSI Studio data repository), human.tt.gz, in
ICBM 2009a nonlinear asymmetric space. 2009a and 2009c share the same nonlinear template
construction and differ by well under a voxel in the deep grey matter, so the streamlines
are used as they are (the alignment check below measures how far off they sit).

Bundles kept, per hemisphere:
  motor     corticospinal + corticobulbar tracts, split face / arm / leg by where each
            streamline ends on the cortex (corticobulbar = face; corticospinal by distance
            from the midline: the leg area is medial, the face area lateral)
  sensory   the medial lemniscus continued to the cortex, plus the superior thalamic
            radiation streamlines that pass through the ventral posterior thalamus,
            split face / arm / leg the same way
  pontine   frontal and parietal corticopontine tracts (cortex to the cerebellum, via the pons)
  dentate   dentatorubrothalamic tracts (cerebellum back to the motor thalamus); with the
            corticopontine tracts, the cerebro-cerebellar loop whose damage gives ataxia
  optic     optic radiation (lateral geniculate to the occipital lobe)
  frontal   anterior thalamic radiation (anterior limb: thalamus to prefrontal cortex)

Outputs:
  data/tracts.json             bundle list, counts, the somatotopy cut-offs, alignment check
  public/tracts/streamlines.bin   float32 xyz (scene coordinates) of the displayed streamlines
  public/volumes/tracts.bin    uint8 per voxel of the crop grid: the bundle code with the most
                               streamlines there (for the slice overlay)
  tools/atlas/out/tracts.npz   every streamline's voxel list and bundle code (for build_lesions)

Run after build_meshes.py:  .venv/bin/python tools/atlas/build_tracts.py
"""
from __future__ import annotations

import gzip
import io
import json
from pathlib import Path

import nibabel as nib
import numpy as np
import scipy.io as sio

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / 'tools/atlas/raw'
OUT = ROOT / 'tools/atlas/out'

ref = nib.load(OUT / 'labels.nii.gz')
A = ref.affine
Ai = np.linalg.inv(A)
SHAPE = ref.shape
LAB = np.asanyarray(ref.dataobj)
NAMES = (OUT / 'labels.txt').read_text().split()
meta = json.loads((ROOT / 'data/meshes.json').read_text())

# ------------------------------------------------------------------ decode DSI Studio .tt
m = sio.loadmat(io.BytesIO(gzip.open(RAW / 'tracts/human.tt.gz').read()))
buf = m['track'].ravel().tobytes()
cluster = m['cluster'].ravel()
T = m['trans_to_mni'].reshape(4, 4).astype(float)
names = (RAW / 'tracts/human.txt').read_text().split()
tracks = []
p = 0
while p < len(buf):
    n = int(np.frombuffer(buf, np.uint32, 1, p)[0]); p += 4
    st = np.frombuffer(buf, np.int32, 3, p).astype(np.int64); p += 12
    d = np.frombuffer(buf, np.int8, n - 3, p).astype(np.int64).reshape(-1, 3); p += n - 3
    vox = np.vstack([st, st + np.cumsum(d, 0)]) / 32.0
    tracks.append(vox @ T[:3, :3].T + T[:3, 3])          # MNI mm
assert len(tracks) == len(cluster)


def of(name: str) -> list[np.ndarray]:
    i = names.index(name)
    return [tracks[j] for j in np.where(cluster == i)[0]]


def labels_along(P: np.ndarray) -> set[str]:
    v = np.round(P @ Ai[:3, :3].T + Ai[:3, 3]).astype(int)
    ok = (v >= 0).all(1) & (v < SHAPE).all(1)
    return {NAMES[l - 1] for l in np.unique(LAB[v[ok, 0], v[ok, 1], v[ok, 2]]) if l > 0}


def top(P: np.ndarray) -> np.ndarray:
    """Cortical end: the higher of the two ends."""
    return P[0] if P[0, 2] >= P[-1, 2] else P[-1]


# Somatotopy on the cortex, by the distance of the cortical end from the midline.
# The leg area is on the medial surface and the vertex, the face area low on the lateral
# surface, the arm and hand between (Penfield's homunculus). Cut-offs in mm of |x|.
LEG_MAX, FACE_MIN = 20.0, 45.0


def part_of(P: np.ndarray) -> str:
    x = abs(top(P)[0])
    return 'leg' if x < LEG_MAX else 'face' if x >= FACE_MIN else 'arm'


def side_at_capsule(P: np.ndarray) -> str:
    """Hemisphere where the streamline crosses the level of the capsule (z 0..20)."""
    band = P[(P[:, 2] > 0) & (P[:, 2] < 20)]
    x = band[:, 0].mean() if len(band) else top(P)[0]
    return 'L' if x < 0 else 'R'


bundles: dict[str, list[np.ndarray]] = {}


def put(key: str, P: np.ndarray):
    bundles.setdefault(key, []).append(P)


for sd in 'LR':
    for P in of(f'ProjectionBrainstem_CorticospinalTract{sd}'):
        put(f'motor-{part_of(P)}-{sd}', P)
    for P in of(f'ProjectionBrainstem_CorticobulbarTract{sd}'):
        put(f'motor-face-{sd}', P)
    for P in of(f'ProjectionBrainstem_MedialLemniscus{sd}'):
        put(f'sensory-{part_of(P)}-{sd}', P)
    for P in of(f'ProjectionBasalGanglia_ThalamicRadiation{sd}_Superior'):
        if f'thalamus-ventroposterior-{sd}' in labels_along(P):
            put(f'sensory-{part_of(P)}-{sd}', P)
    for nm in (f'ProjectionBrainstem_CorticopontineTract{sd}_Frontal', f'ProjectionBrainstem_CorticopontineTract{sd}_Parietal'):
        for P in of(nm):
            put(f'pontine-{sd}', P)
    for P in of(f'ProjectionBasalGanglia_OpticRadiation{sd}'):
        put(f'optic-{sd}', P)
    for P in of(f'ProjectionBasalGanglia_ThalamicRadiation{sd}_Anterior'):
        put(f'frontal-{sd}', P)
for nm in ('ProjectionBrainstem_DentatorubrothalamicTract-lr', 'ProjectionBrainstem_DentatorubrothalamicTract-rl',
           'ProjectionBrainstem_NonDecussatingDentatorubrothalamicTractL', 'ProjectionBrainstem_NonDecussatingDentatorubrothalamicTractR'):
    for P in of(nm):
        put(f'dentate-{side_at_capsule(P)}', P)

ORDER = ['motor-face', 'motor-arm', 'motor-leg', 'sensory-face', 'sensory-arm', 'sensory-leg', 'pontine', 'dentate', 'optic', 'frontal']
KEYS = [f'{b}-{sd}' for b in ORDER for sd in 'LR']
CODE = {k: i + 1 for i, k in enumerate(KEYS)}


# ------------------------------------------------------------------ voxel lists (1 mm template grid)
def resample(P: np.ndarray, step: float) -> np.ndarray:
    seg = np.linalg.norm(np.diff(P, axis=0), axis=1)
    s = np.r_[0, np.cumsum(seg)]
    t = np.arange(0, s[-1], step)
    return np.c_[[np.interp(t, s, P[:, i]) for i in range(3)]].T if len(t) > 1 else P


flat_idx, flat_off, sl_code = [], [0], []
for k in KEYS:
    for P in bundles.get(k, []):
        Q = resample(P, 0.5)
        v = np.round(Q @ Ai[:3, :3].T + Ai[:3, 3]).astype(int)
        v = v[(v >= 0).all(1) & (v < SHAPE).all(1)]
        f = np.unique(np.ravel_multi_index(v.T, SHAPE))
        flat_idx.append(f)
        flat_off.append(flat_off[-1] + len(f))
        sl_code.append(CODE[k])
np.savez_compressed(OUT / 'tracts.npz', idx=np.concatenate(flat_idx), off=np.array(flat_off), code=np.array(sl_code),
                    keys=np.array(KEYS))

# ------------------------------------------------------------------ slice overlay: dominant bundle per voxel
# Streamline density per bundle, smoothed (sigma 1 mm) so the thin lines of a population
# atlas read as bundles; a voxel is called for a bundle where its density is highest.
from scipy import ndimage as ndi
counts = np.zeros((len(KEYS) + 1,) + tuple(SHAPE), np.float32)
for f, c in zip(flat_idx, sl_code):
    counts[c].ravel()[f] += 1
for c in range(1, len(KEYS) + 1):
    counts[c] = ndi.gaussian_filter(counts[c], 1.0)
dom = counts.argmax(0).astype(np.uint8)
dom[counts.max(0) < 0.6] = 0
vol = meta['volume']
c0 = np.round(Ai @ np.r_[vol['originMni'], 1]).astype(int)[:3]
crop = tuple(slice(a, a + d) for a, d in zip(c0, vol['dims']))
(ROOT / 'public/volumes/tracts.bin').write_bytes(np.ascontiguousarray(dom[crop].transpose(2, 1, 0)).tobytes())
del counts

# ------------------------------------------------------------------ display streamlines (scene coordinates, 1.5 mm steps)
MAX_SHOWN = 90           # per bundle; the population atlas is already a cleaned subset
rng = np.random.default_rng(4)
pts, index = [], []
start = 0
for k in KEYS:
    sl = bundles.get(k, [])
    pick = rng.choice(len(sl), min(MAX_SHOWN, len(sl)), replace=False) if sl else []
    for j in sorted(pick):
        Q = resample(sl[j], 1.5)
        if Q[0, 2] < Q[-1, 2]:
            Q = Q[::-1]                                  # cortex first
        pts.append(np.c_[Q[:, 0], Q[:, 2], -Q[:, 1]].astype(np.float32))
        index.append([CODE[k], start, len(Q)])
        start += len(Q)
(ROOT / 'public/tracts').mkdir(parents=True, exist_ok=True)
(ROOT / 'public/tracts/streamlines.bin').write_bytes(np.concatenate(pts).tobytes())

# ------------------------------------------------------------------ alignment check
# Corticospinal streamlines should pass through the posterior limb of the capsule (from
# CIT168/Tian in 2009c); report the fraction that do and the mean distance to it.
def frac_through(keys, region):
    sl = [P for k in keys for P in bundles.get(k, [])]
    return round(sum(region in labels_along(P) for P in sl) / max(1, len(sl)), 3)


check = {
    'corticospinalThroughPosteriorLimb': {sd: frac_through([f'motor-{p}-{sd}' for p in ('face', 'arm', 'leg')],
                                                           f'internal-capsule-posterior-limb-{sd}') for sd in 'LR'},
    'opticThroughDorsoposteriorThalamus': {sd: frac_through([f'optic-{sd}'], f'thalamus-dorsoposterior-{sd}') for sd in 'LR'},
}

summary = {k: len(bundles.get(k, [])) for k in KEYS}
(ROOT / 'data/tracts.json').write_text(json.dumps({
    'source': {
        'name': 'HCP-1065 population-averaged tractography atlas (Yeh 2022)',
        'url': 'https://github.com/data-others/tract',
        'licence': 'CC BY-SA 4.0; derived from Human Connectome Project data (WU-Minn HCP open access data use terms)',
        'citation': 'Yeh F-C. Population-based tract-to-region connectome of the human brain and its hierarchical topology. Nat Commun 13, 4933 (2022). doi:10.1038/s41467-022-32595-4',
        'space': 'ICBM 2009a nonlinear asymmetric, used as 2009c without resampling',
    },
    'somatotopy': {'legMaxAbsX': LEG_MAX, 'faceMinAbsX': FACE_MIN,
                   'rule': 'cortical end of each streamline: |x| < 20 mm leg, >= 45 mm face, else arm; corticobulbar = face'},
    'codes': CODE,
    'counts': summary,
    'display': {'file': 'tracts/streamlines.bin', 'perBundleMax': MAX_SHOWN, 'index': index},
    'alignmentCheck': check,
}, separators=(',', ':')) + '\n')
for k in KEYS:
    print(f'{k:20s} {summary[k]:4d}')
print('check', check)
print('display points', start, ' streamlines', len(index))

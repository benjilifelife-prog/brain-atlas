"""Bring the two FSL-space (MNI152NLin6Asym) atlases into MNI152NLin2009cAsym, where the meshes live.

Uses TemplateFlow's published ANTs transform (from-MNI152NLin6Asym to MNI152NLin2009cAsym).
Writes to tools/atlas/out (git-ignored):
  territories_2009c.nii.gz   Liu et al. 2023 arterial territories, level 1 (nearest neighbour), 1 mm
  vesselprob_2009c.nii.gz    Mouches & Forkert 2019 vessel probability (%), 0.5 mm
  vesselradius_2009c.nii.gz  mean vessel radius (mm), 0.5 mm

The territory atlas ships with a broken header (identity affine). Its grid is FSL's standard
182x218x182 1 mm MNI152, so the standard FSL affine is restored before resampling. The
ventricle labels it contains are compared with our 2009c ventricles as a check.
"""
from pathlib import Path

import ants
import nibabel as nib
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / 'tools/atlas/raw'
OUT = ROOT / 'tools/atlas/out'
OUT.mkdir(exist_ok=True)
XFM = str(RAW / 'xfm_NLin6_to_2009c.h5')
FSL_1MM = np.array([[-1, 0, 0, 90], [0, 1, 0, -126], [0, 0, 1, -72], [0, 0, 0, 1]], float)

ref1 = ants.image_read(str(RAW / 'tpl-MNI152NLin2009cAsym_res-01_T1w.nii.gz'))
ref05 = ants.resample_image(ref1, (0.5, 0.5, 0.5), use_voxels=False, interp_type=0)

# Territories: fix the header, then nearest-neighbour into 2009c.
terr = nib.load(RAW / 'ArterialAtlas.nii')
data = np.asanyarray(terr.dataobj).squeeze().astype(np.float32)
fixed_path = OUT / 'territories_nlin6.nii.gz'
nib.save(nib.Nifti1Image(data, FSL_1MM), fixed_path)
terr_2009c = ants.apply_transforms(ref1, ants.image_read(str(fixed_path)), [XFM], interpolator='genericLabel')
ants.image_write(terr_2009c, str(OUT / 'territories_2009c.nii.gz'))

for name, interp in [('vesselProbabilities', 'linear'), ('vesselRadius', 'linear')]:
    img = ants.image_read(str(RAW / f'{name}.nii.gz'))
    out = ants.apply_transforms(ref05, img, [XFM], interpolator=interp)
    ants.image_write(out, str(OUT / ('vesselprob_2009c.nii.gz' if 'Prob' in name else 'vesselradius_2009c.nii.gz')))

# Check: territory atlas ventricles (labels 31, 32) vs ours, before and after the transform.
ours = np.asanyarray(nib.load(OUT / 'labels.nii.gz').dataobj)
names = (OUT / 'labels.txt').read_text().split()
ours_v = ours == names.index('ventricles') + 1
after = np.asanyarray(nib.load(OUT / 'territories_2009c.nii.gz').dataobj)
before = ants.resample_image_to_target(ants.image_read(str(fixed_path)), ref1, interp_type='genericLabel').numpy()


def dice(a, b):
    return 2 * (a & b).sum() / (a.sum() + b.sum())


print('ventricle Dice vs ours: without transform %.3f, with transform %.3f'
      % (dice(np.isin(before, [31, 32]), ours_v), dice(np.isin(after, [31, 32]), ours_v)))

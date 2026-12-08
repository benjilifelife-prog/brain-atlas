# Needs review

Everything below was produced by the build and has not been checked by hand.
Every entry in `structures.json` ships `verified: false`.

## Anatomy text (`data/structures.json`)

All 19 entries: summary, function, "when damaged" and blood supply. Written from standard
neuroanatomy and stroke teaching. No citations are attached yet. Worth checking hardest:

- **Thalamus subdivisions.** The four parts come from the Melbourne Subcortex Atlas, which divides
  the thalamus by resting-state connectivity, not by histology. Each entry says which classic
  nuclei it *roughly* overlaps (for example ventroposterior ≈ VPL/VPM). That correspondence is
  approximate and should be checked against a nuclear atlas before it is taught.
- **Blood supply lines**, especially GPe vs GPi (lateral vs medial lenticulostriates and the
  anterior choroidal artery) and the genu (lenticulostriates vs direct ICA branches). Textbooks
  differ; M2 will turn these into real vessels, so settle them first.
- **Caudate head supply**: Heubner's artery plus medial lenticulostriates.
- **Dysarthria–clumsy hand** placed in the anterior limb/genu (it is also classically pontine).

## Meshes (`tools/atlas/build_meshes.py` → `data/meshes.json`)

- **Volumes look large** against typical adult MRI volumetry: putamen ~6.7 mL and caudate ~5.8 mL
  per side, thalamus ~11 mL per side (4 parts summed). Causes: the 0.5 iso-level on probabilistic
  maps, and the Melbourne thalamus coming from a 2 mm grid. Shapes and positions are what the app
  is for; quote volumes only after checking.
- **Alignment check**: CIT168 and Melbourne putamen Dice 0.83, caudate 0.64, centroids within
  1.9 mm. The caudate Dice is lower because the caudate is thin and Melbourne is 2 mm.
- **Internal capsule** is derived, not from an atlas: white matter (ICBM WM > 0.5) within 6 mm of the
  lentiform nucleus *and* within 6 mm of caudate or thalamus, medial to the putamen's lateral edge
  minus 4 mm. Limbs are split at ±4 mm around the front of the thalamus. Compare with a DTI
  atlas (for example JHU ICBM-DTI-81) by eye.
- **Ventricles**: CSF > 0.5 deeper than 6 mm, with the interhemispheric fissure and the basal,
  quadrigeminal and ambient cisterns cut out by hand-set boxes (MNI mm, in the script). 18.4 mL.
  The temporal horns are missing (collapsed in this young-adult template).
- **Substantia nigra** = CIT168 SNc + SNr + PBP summed.
- **Subthalamic nucleus** is drawn at iso 0.4 rather than 0.5 (small structure).

## Display conventions

- Slices use the radiological convention (decided 2026-12-07): axial seen from the feet and coronal
  from the front, so the patient's left is on the screen's right; sagittal has anterior on the left.
- Structure colours follow the FreeSurfer look-up table where FreeSurfer has the structure.

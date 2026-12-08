# Deep Brain Atlas

An interactive 3D atlas of the deep brain, where deep strokes strike: the basal ganglia, internal
capsule and thalamus. Every shape is built from published MRI atlases (none is hand-sculpted),
and the MRI slice view samples the real template image.

## Run

```sh
npm install
npm run dev
```

## What's here (M1)

- Real-atlas meshes for 19 structures, both sides where paired: caudate, putamen, nucleus accumbens, GPe, GPi,
  four thalamic parts, internal capsule (anterior limb, genu, posterior limb), subthalamic nucleus,
  substantia nigra, red nucleus, hippocampus, amygdala, ventricles, and a glass cortex.
- Click a structure (or its L/R chip) to fly to it and read what it does, what happens when it is
  damaged, and its blood supply.
- Axial, coronal and sagittal MRI slices: the meshes are cut at the plane and the cut face shows the
  ICBM 2009c T1 image with the structures tinted.
- Glass, solid or hidden cortex; either hemisphere can be hidden.

## Rebuilding the meshes

```sh
python3 -m venv .venv && .venv/bin/pip install nibabel scikit-image scipy numpy trimesh fast-simplification matplotlib
tools/atlas/fetch_atlases.sh       # downloads the atlases into tools/atlas/raw (git-ignored)
npm run atlas                      # writes public/meshes/brain.glb, public/volumes/*.bin, data/meshes.json
.venv/bin/python tools/atlas/qc_slices.py   # outlines over the MRI, for checking by eye
```

## Data and credits

| Structures | Source | Licence |
| --- | --- | --- |
| Striatum, pallidum, STN, SN, red nucleus | CIT168 subcortical atlas v1.1.0 (Pauli, Nili & Tyszka, *Scientific Data* 2018) | CC BY 4.0 |
| Thalamus, hippocampus, amygdala | Melbourne Subcortex Atlas (Tian et al., *Nature Neuroscience* 2020) | Free use with citation |
| Cortex, ventricles, MRI slices | ICBM 152 Nonlinear Asymmetric 2009c (Fonov et al., *NeuroImage* 2011), via TemplateFlow | Permissive, with the McGill copyright notice |
| Internal capsule | Derived here from the above (see `tools/atlas/build_meshes.py`) | — |

ICBM 2009c: Copyright (C) 1993–2004 Louis Collins, McConnell Brain Imaging Centre, Montreal
Neurological Institute, McGill University.

All anatomy and clinical text is in `data/structures.json`, unverified until checked by hand. See
`data/NEEDS_REVIEW.md`. For learning only, not for diagnosis or treatment.

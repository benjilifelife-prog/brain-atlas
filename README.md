# Deep Brain Atlas

[![Test, build and publish](https://github.com/benjilifelife-prog/brain-atlas/actions/workflows/pages.yml/badge.svg)](https://github.com/benjilifelife-prog/brain-atlas/actions/workflows/pages.yml)

**[Open the live atlas](https://benjilifelife-prog.github.io/brain-atlas/)** (a laptop or desktop
with a recent browser works best; it also runs on phones; nothing to install).

![A left pure motor lacune in the internal capsule, with the corticospinal fibres it cuts lit up and the computed deficits](docs/screenshots/stroke-fibres.jpg)

An interactive 3D atlas of the deep brain, where deep strokes strike: the basal ganglia, internal
capsule and thalamus. Every shape is built from published MRI atlases (none is hand-sculpted),
the arteries and fibre tracts come from population imaging studies, and the clinical signs of
each stroke are **computed from what the lesion destroys**, not looked up. Pick one of 19 stroke
syndromes, or click any artery to block it, and read the simulated CT or diffusion MRI over time.

![An M1 occlusion: bright on diffusion MRI within the hour, invisible on CT at first, dark on CT by 24 hours](docs/screenshots/stroke-timecourse.gif)

| | |
| --- | --- |
| ![The lateral lenticulostriate territory and the nuclei inside it](docs/screenshots/blood-supply.jpg) **Blood supply**: real arterial centrelines and stroke-derived territories, with the share of each nucleus an artery feeds. | ![The corticospinal tract coloured by body part](docs/screenshots/tracts.jpg) **Fibre tracts**: population tractography; face, arm and leg fibres fall into the textbook order in the capsule on their own. |
| ![A left putaminal haemorrhage on simulated CT](docs/screenshots/ct-haemorrhage.jpg) **Strokes**: 19 syndromes on simulated CT and DWI, with a body map and the reason for every sign. | ![A read-the-scan quiz question](docs/screenshots/quiz.jpg) **Quiz**: read the scan, patient to lesion, find it on the MRI, which artery; generated from the data. |

**How it works:** [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md) (atlases and registration, the
somatotopy result, the deficit engine, shipping). **For reviewers:** [docs/REVIEW_SHEET.md](docs/REVIEW_SHEET.md).

## About

I'm Brandon Cunningham, a molecular, cell and developmental biology student at UC Santa Cruz.
I designed and directed this project; the code was written with an AI coding assistant (Claude
Code), one milestone at a time, and the commit history records that.

> **Status:** a teaching tool, not a clinical one. Every text, rule and threshold is marked
> `verified: false` until checked by hand or by a clinician;
> [docs/REVIEW_SHEET.md](docs/REVIEW_SHEET.md) lays out everything to check, and
> `data/NEEDS_REVIEW.md` lists the known limits.

## Run

```sh
npm install
npm run dev        # http://localhost:5191
npm test           # deficit rules, tracts, quiz, links, review sheet in sync
npm run build      # type-check and production build into dist/
```

Five layers, chosen at the top: **Anatomy**, **Blood supply**, **Tracts**, **Stroke**, and **Quiz**.

## Anatomy (M1)

- Real-atlas meshes for 19 structures, both sides where paired: caudate, putamen, nucleus accumbens, GPe, GPi,
  four thalamic parts, internal capsule (anterior limb, genu, posterior limb), subthalamic nucleus,
  substantia nigra, red nucleus, hippocampus, amygdala, ventricles, and a glass cortex.
- Click a structure (or its L/R chip) to fly to it and read what it does, what happens when it is
  damaged, and its blood supply.
- Axial, coronal and sagittal MRI slices: the meshes are cut at the plane and the cut face shows the
  ICBM 2009c T1 image with the structures tinted.
- Glass, solid or hidden cortex; either hemisphere can be hidden.
- Slices follow the radiological convention (patient's left on screen right), with R/L/A/P/S/I marks,
  and a status bar shows the MNI coordinate and structure under the pointer.

## Blood supply (M2)

- **Arteries** from a statistical MRA atlas of 544 healthy people: both internal carotids, A1 and
  the anterior cerebral arteries, M1 and the middle cerebral branches, posterior communicating,
  basilar, P1 and P2. These are real centrelines with the mean radius at each point.
- **Deep perforators** (lateral and medial lenticulostriates, Heubner, anterior choroidal, the
  thalamic perforators) are far below MRA resolution. They are drawn as schematic courses from the
  real parent vessel into the real territory, and labelled as such.
- Click an artery to see its **territory** (from a map of where strokes landed in 1,298 patients) and
  the deep structures inside it, with the percentage of each.
- On an MRI slice, the Blood supply layer shows the classic **territory map** on the real scan.

## Strokes (M3)

- **19 syndromes**, each on either side: Fisher's five lacunar syndromes, Dejerine–Roussy,
  paramedian thalamic (including the artery of Percheron), tuberothalamic, anterior choroidal,
  caudate, hemiballismus, striatocapsular; putaminal, thalamic and caudate haemorrhage (three
  sizes, with ventricular spread); and M1, ACA, top-of-the-basilar and P2 occlusions for contrast.
  Or click any artery in the Stroke layer to block it.
- **Lesions come from the atlas data**: lacunes are small vertical ovoids inside the right nucleus or
  limb of the capsule, territorial infarcts use the stroke-derived territories, and haematomas
  are irregular ovoids of the chosen volume in brain tissue.
- **Deficits are computed** from the fraction of each structure the lesion destroys, using
  standard localisation rules (`src/stroke/deficits.ts`), and shown on a body map with the reason
  for every sign. Since M4, weakness, numbness, ataxia and hemianopia come from the fibre tracts
  the lesion cuts. The few signs that still need structures not modelled (vertical gaze centres,
  late pain, raised pressure) come from the syndrome's definition and are marked as such.
- **Simulated DWI and CT** on the template brain with a time slider from onset to 3 months: DWI
  bright within the hour, CT normal for hours then dark; blood bright on CT at once, fading over
  weeks.

## Fibre tracts (M4)

- **Six pathways** from the HCP-1065 population tractography atlas (Yeh 2022): corticospinal and
  corticobulbar, thalamocortical sensory radiation, corticopontine and dentatorubrothalamic (the
  cerebro-cerebellar loop), optic radiation, anterior thalamic radiation. Tracts layer: click a
  bundle or a row; colour by body part, by pathway, or by direction (red left–right, green
  front–back, blue up–down); the MRI slice shows which bundle dominates each voxel.
- **Somatotopy from the data**: motor and sensory streamlines are split face / arm / leg by where
  they end on the cortex. In the posterior limb they then fall in the textbook order without
  being told to: face (y −10), arm (−13), leg (−14), sensory radiation (−19), optic radiation (−25).
- **Strokes cut fibres**: every lesion records the fraction of each bundle's streamlines it cuts;
  in 3D the cut ones light up (Stroke layer, Fibres on). Which parts are weak or numb follows from
  which fibres are cut. An ACA occlusion cuts the leg fibres at the medial cortex and spares the
  face; a pure motor lacune misses the sensory radiation behind it.
- The pure motor and ataxic hemiparesis lacunes are placed by a search for the spot whose cut
  matches the syndrome, found on the left and mirrored to the right.

## Quiz (M5)

Four kinds of question, mixed or one at a time, all generated from the app's own data (no new
facts are written for the quiz):

- **Read the scan**: a lesion on simulated DWI or CT at 24 h; pick the syndrome.
- **Patient to lesion**: only the deficits and the body map; pick the syndrome. The reasons for
  each sign appear after answering.
- **Find it on the MRI**: a structure is named; click it on the slice with the atlas colours off.
- **Which artery?**: the culprit artery of a syndrome, or the artery feeding a deep structure.

Look-alikes are never offered as wrong answers: lesions of the same type within 6 mm on a scan
(the pure sensory stroke and Dejerine–Roussy are the same thalamic lacune), the same set of
signs at the bedside, or a branch downstream of the blocked artery. Supply questions are asked
only where the territory atlas (at least 90 %) and the structure's own blood-supply text agree;
six structures qualify. Keys: 1–4 to answer, Enter for the next question.

## Links and small screens (M5)

- **Shareable links**: the view lives in the URL hash, e.g.
  `#l=stroke&s=putaminal-haemorrhage.R.L&t=2&i=ct&sl=axial.12` (layer, stroke, time, imaging,
  slice, selection, tract colouring). Copy the address bar to share what is on screen. The hash is
  not updated during a quiz, so a link never gives an answer away.
- **Phones and tablets** (under 760 px wide): the sidebar becomes a drawer (☰), the toolbar
  scrolls sideways, cards become a bottom sheet, and the camera steps back and lifts the picture
  above the sheet.

## Code map

| Path | What |
| --- | --- |
| `tools/atlas/` | Python pipeline: atlases in, meshes, volumes, tracts and lesions out |
| `data/*.json` | Text (hand-written, unverified) and pipeline outputs |
| `src/scene/` | The 3D scene: meshes, slice shader, vessels, tracts, lesions, camera |
| `src/stroke/` | Deficit rules, current-stroke logic, simulated imaging text |
| `src/quiz/` | Question generator, quiz state, quiz panel |
| `src/state/` | Store and the URL link sync |
| `src/ui/` | Sidebar lists, cards, toolbar, status bar, theme |

## Rebuilding the meshes

```sh
python3 -m venv .venv && .venv/bin/pip install nibabel scikit-image scipy numpy trimesh fast-simplification matplotlib
tools/atlas/fetch_atlases.sh       # downloads the atlases into tools/atlas/raw (git-ignored)
.venv/bin/pip install antspyx skan # for the arteries
npm run atlas                      # ~20 min (slow lacune search): meshes, volumes, registration,
                                   # arteries, territories, tracts, lesions; then packs public/ (meshopt + gzip)
.venv/bin/python tools/atlas/qc_slices.py   # outlines over the MRI, for checking by eye
```

## Data and credits

| Structures | Source | Licence |
| --- | --- | --- |
| Striatum, pallidum, STN, SN, red nucleus | CIT168 subcortical atlas v1.1.0 (Pauli, Nili & Tyszka, *Scientific Data* 2018) | CC BY 4.0 |
| Thalamus, hippocampus, amygdala | Melbourne Subcortex Atlas (Tian et al., *Nature Neuroscience* 2020) | Free use with citation |
| Cortex, ventricles, MRI slices | ICBM 152 Nonlinear Asymmetric 2009c (Fonov et al., *NeuroImage* 2011), via TemplateFlow | Permissive, with the McGill copyright notice |
| Internal capsule | Derived here from the above (see `tools/atlas/build_meshes.py`) | — |
| Arteries | Statistical atlas of cerebral arteries (Mouches & Forkert, *Scientific Data* 2019) | CC0 |
| Arterial territories | Digital 3D Brain MRI Arterial Territories Atlas (Liu et al., *Scientific Data* 2023) | CC BY-SA 4.0 |
| Fibre tracts | HCP-1065 population-averaged tractography atlas (Yeh, *Nature Communications* 2022), derived from Human Connectome Project data (WU-Minn HCP Consortium) | CC BY-SA 4.0 |

The territory meshes and `public/volumes/territories.bin` are adapted from the Liu et al. atlas
and are shared under the same CC BY-SA 4.0 licence. Both arterial atlases were moved from
MNI152NLin6Asym into 2009c with TemplateFlow's ANTs transform (`tools/atlas/register_nlin6.py`).
The streamline and tract-volume files in `public/` are adapted from the HCP-1065 atlas and shared
under CC BY-SA 4.0, and, as data derived from the Human Connectome Project, under the
[WU-Minn HCP open access data use terms](https://www.humanconnectome.org/study/hcp-young-adult/document/wu-minn-hcp-consortium-open-access-data-use-terms).

Data were provided in part by the Human Connectome Project, WU-Minn Consortium (Principal
Investigators: David Van Essen and Kamil Ugurbil; 1U54MH091657) funded by the 16 NIH Institutes
and Centers that support the NIH Blueprint for Neuroscience Research; and by the McDonnell Center
for Systems Neuroscience at Washington University.

ICBM 2009c: Copyright (C) 1993–2004 Louis Collins, McConnell Brain Imaging Centre, Montreal
Neurological Institute, McGill University.

All anatomy and clinical text is in `data/structures.json`, unverified until checked by hand. See
`data/NEEDS_REVIEW.md`. For learning only, not for diagnosis or treatment.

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

## Blood supply (M2)

### Arteries text (`data/arteries.json`)

All 17 entries are unverified. Worth checking hardest:

- **Tuberothalamic artery "absent in about a third of people"**: from memory of the thalamic
  stroke literature (Schmahmann 2003); confirm the figure.
- **Charcot's "artery of cerebral haemorrhage"** attributed to a lenticulostriate.
- **Anterior choroidal syndrome triad** (hemiparesis, hemianaesthesia, hemianopia).
- **The thalamic perforator targets** (paramedian → dorsoanterior part, tuberothalamic →
  ventroanterior, thalamogeniculate → ventroposterior, posterior choroidal → dorsoposterior)
  map classic nuclei onto the Melbourne connectivity subdivisions. They are approximate.

### Vessels (`tools/atlas/build_vessels.py` → `data/vessels.json`)

- **Atlas vessels** are the skeleton of the Mouches & Forkert probability map at > 15 %, with
  their mean radius. Segment names come from hand-placed anchor polylines (`ANCHORS`) and
  regional rules. Check by eye in the Blood supply layer, especially where the ICA ends and M1 and
  A1 begin, and the P1/P2 boundary.
- **Venous structures removed by rule**: the superior sagittal sinus (surface), the transverse and
  sigmoid sinuses and torcula (behind and below), and the vein of Galen and straight sinus
  (midline, |x| < 4 mm, behind y = −32). A few venous pieces may remain, and a few arterial pieces
  may have been cut.
- **PComm** is below the threshold, so it is traced along the probability ridge between the ICA
  end and the P1/P2 junction (median probability 22–27 %).
- **The PCA's cortical branches** fade out of the 544-scan average (checked down to 5 %), so P2
  shows only the course around the midbrain.
- **Perforators are schematic**: 8 lateral and 3 medial lenticulostriates per side, Heubner, 2
  anterior choroidals, thalamic perforators. Origins sit on the real parent vessel and endpoints
  are sampled inside the real territory (lenticulostriates limited to the deep nuclei below
  z = 20 mm, rather than the corona radiata). The curves between are invented. Counts are textbook
  ballpark figures, not data.

### Territories (Liu et al. 2023)

- Registered from FSL MNI152 with TemplateFlow's transform after restoring the standard FSL
  affine (the file's header is an identity). Check: the atlas's own ventricle labels against our
  ventricles give Dice 0.58 before and 0.61 after the transform, and the sides come out right.
- **The coverage percentages describe this lesion-derived atlas**, not textbook teaching. The
  lateral lenticulostriate territory covers 99 % of GPi, though the GPi is classically
  medial lenticulostriate and anterior choroidal. The thalamic perforator territory covers the
  subthalamic nucleus, red nucleus and substantia nigra at about 100 %.
- The atlas lumps all thalamic perforators into one territory, and its "anterior choroidal" label
  also includes some thalamic perforator territory.
- The level-1 table in the atlas download has typos in the side labels; sides are taken from where
  each label actually lies.

## Strokes (M3)

### Syndrome text (`data/strokes.json`)

All 19 entries are unverified. Worth checking: the haematoma volume thresholds used for "eyes
toward the lesion" (15 mL) and raised pressure (25 mL); the "down and in" eyes of thalamic
haemorrhage (from 10 mL); the hemispheric memory split for anterior thalamic infarcts.

### Lesions (`tools/atlas/build_lesions.py`)

- Lacune sizes and positions are chosen by rule (ovoid radii in the script). Volumes 0.13–0.7 mL;
  real lacunes are up to about 1.5 cm across.
- Haematoma sizes: putaminal 8/25/50 mL, thalamic 5/12/25, caudate 4/10/20. Ventricular blood
  is the ventricle within a set distance of the haematoma (a rule, not a simulation of flow).
- The posterior-limb front/back split of M3 is gone; motor and sensory now come from the tracts (M4).
- Cortical coverage counts grey matter within 8 mm of the brain surface inside each territory.
- The anterior choroidal lesion is the atlas territory plus the lower posterior limb, with the
  subthalamic nucleus, nigra and red nucleus excluded by rule.

### Deficit rules (`src/stroke/deficits.ts`)

Thresholds: fibre bundles by the fraction of streamlines cut (weakness of a part 15 %, "plainly
weak" 60 %, numbness 20 %, cerebro-cerebellar loop 20 %, optic radiation 20 %); nuclei by the
fraction destroyed (ventral posterior thalamus 10 %, cortex 30 %). Ataxia is reported only when
the limb is less than plainly weak and the loop cut exceeds the sensory cut. Check the rule list itself as clinical localisation. The
patient is assumed right-handed with left-hemisphere language.

### Simulated imaging (`src/stroke/imaging.ts`, `public/volumes/ct.bin`, `dwi.bin`)

The CT and DWI bases are synthesised from tissue probabilities (CSF ~8, white ~28, grey ~38
HU). Lesion grey levels over time follow the textbook course (DWI bright from minutes and
pseudonormalising at 10–14 days; CT infarct visible from about 6 h and darkest at days 2–5, with
fogging around 2 weeks; blood hyperdense acutely and isodense by about 2 weeks). These are
illustrations, not measurements.

## Fibre tracts (M4)

### Pathway text (`data/pathways.json`)

All six entries are unverified, as is the somatotopy description.

### Tracts (`tools/atlas/build_tracts.py` → `data/tracts.json`)

- Source: HCP-1065 (Yeh 2022), CC BY-SA 4.0, from github.com/data-others/tract, the DSI Studio
  data repository (frankyeh/data-atlas redirects there). Check the licence page once more before
  any public release; HCP data use terms also apply (acknowledgement).
- Space: ICBM 2009**a** nonlinear asymmetric, used as 2009c without resampling. Check: 100 % of
  corticospinal streamlines pass through the CIT168/Tian-derived posterior limb on both sides;
  82 % (L) and 100 % (R) of optic radiation streamlines pass through the dorsoposterior thalamus.
- **Somatotopy split is a rule**: cortical end |x| < 20 mm = leg, ≥ 45 mm = face, else arm;
  corticobulbar = face. Check the cut-offs against a motor-cortex map.
- **Sensory radiation is thin for face and arm** (L: 9 face, 7 arm, 165 leg streamlines). Built
  from the atlas's medial lemniscus (which the atlas continues to the cortex) plus superior
  thalamic radiation streamlines through the ventral posterior thalamus. Population tractography
  under-samples lateral fibres; numbness of face and arm from capsular lesions rests on few lines.
- Dentatorubrothalamic tract: side assigned by where it crosses the capsule level; treated as
  crossed (a minority do not cross).
- Only cuts at z ≥ −2 mm count (capsule and above): the cerebral peduncles and pons are brainstem,
  outside this atlas. Even so, top-of-the-basilar and P2 lesions (Liu territories) reach the back
  of the posterior limb and give some leg weakness. Possible clinically, but check.
- Slice overlay: per-bundle streamline density smoothed with a 1 mm Gaussian; a voxel shows the
  densest bundle above 0.6.

### Lesions placed by fibres (`tools/atlas/build_lesions.py`)

- Pure motor: the spot in the posterior limb that cuts the most motor fibres and the fewest
  sensory ones. Ataxic hemiparesis: the spot (capsule level up to 18 mm above the posterior limb)
  with mild limb weakness, the leg involved, the sensory radiation spared, and the most
  cerebro-cerebellar fibres cut. Dysarthria–clumsy hand: the densest corticobulbar spot in the
  genu and posterior limb. All three are found on the left and mirrored to the right.
- Results to check: ataxic hemiparesis also cuts the face fibres (dysarthria appears); on the
  right it shows mild numbness of the arm. Dysarthria–clumsy hand on the right shows a mildly
  weak, clumsy hand without the ataxia sign.
- Signs now computed instead of taken from the definition: ataxia, clumsy hand, hemianopia in
  the anterior choroidal syndrome. Still from the definition: vertical gaze palsies, central pain
  (from 3 months), perseveration, hypoperfusion aphasia/neglect, gaze toward a bleed, raised
  pressure, "down and in" eyes, meningism.

## Quiz (M5)

- Questions reuse the data above; nothing new to verify, but the quiz makes any error in it
  more visible: check `strokes.json` names, summaries, teaching points and culprits first.
- Supply questions cover six structures where the territory atlas and the text agree: putamen
  and GPe (lateral lenticulostriates), and the four thalamic parts (paramedian, tuberothalamic,
  thalamogeniculate, posterior choroidal). The pinned list is in `src/quiz/__snapshots__/`.
- Syndromes that a question cannot tell apart are excluded as distractors (rules in
  `src/quiz/questions.ts`). At 24 h the pure sensory stroke and Dejerine–Roussy are identical, so
  they are never offered against each other.

## Display conventions

- Slices use the radiological convention (decided 2026-12-07): axial seen from the feet and coronal
  from the front, so the patient's left is on the screen's right; sagittal has anterior on the left.
- Structure colours follow the FreeSurfer look-up table where FreeSurfer has the structure.

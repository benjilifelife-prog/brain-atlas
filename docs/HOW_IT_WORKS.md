# How the Deep Brain Atlas works

A short tour of the design decisions, for anyone reading the code or wondering how far to trust
what the app shows. The short answer to the second question: every shape comes from published
MRI data, every clinical sign is computed rather than typed in, and every piece of text is still
waiting for a clinician's review (see [REVIEW_SHEET.md](REVIEW_SHEET.md)).

## 1. One coordinate space, six atlases

Deep strokes are small: a lacune is a few millimetres across, and whether it causes weakness or
numbness depends on which side of the posterior limb of the internal capsule it sits. A teaching
model that is off by a few millimetres teaches the wrong thing, so nothing is drawn by hand.

| Layer | Source | How it got into the shared space |
| --- | --- | --- |
| Striatum, pallidum, STN, nigra, red nucleus | CIT168 (CC BY 4.0) | native MNI152NLin2009cAsym |
| Thalamus, hippocampus, amygdala | Melbourne Subcortex Atlas | native 2009c |
| Cortex, ventricles, MRI image | ICBM 2009c template | native |
| Arteries | Mouches & Forkert MRA atlas (CC0) | ANTs transform NLin6 → 2009c |
| Arterial territories | Liu et al. 2023, 1,298 stroke patients (CC BY-SA) | ANTs transform NLin6 → 2009c |
| Fibre tracts | HCP-1065 tractography, Yeh 2022 (CC BY-SA) | 2009a, sub-voxel from 2009c |

Alignment is measured, not assumed: the putamen from two independent atlases overlaps with a
Dice of 0.83 and centroids under 2 mm apart, and every corticospinal streamline passes through
the posterior limb computed from the other atlases.

Meshes are marching cubes on the label volumes, smoothed and decimated; the MRI slice is the real
template image sampled in a shader, with the meshes clipped at the same plane.

## 2. Somatotopy that nobody drew

Textbooks show the posterior limb of the internal capsule with the face fibres in front, then
the arm, then the leg, and the sensory radiation behind. The atlas does not encode that order.

Instead, each corticospinal streamline is labelled by one fact: where it ends on the cortex. The
leg area is near the midline, the face area low and lateral (Penfield's homunculus), so the label
is a distance from the midline (`tools/atlas/build_tracts.py`). Then the streamlines are followed
down into the capsule, and their average positions along the front-to-back axis come out as:

| Bundle | y in the posterior limb |
| --- | --- |
| Face (corticobulbar) | −10 mm |
| Arm and hand | −13 mm |
| Leg | −14 mm |
| Sensory radiation | −19 mm |
| Optic radiation | −25 mm |

The textbook order falls out of real diffusion data from 1,065 people. That order is what makes
the stroke model work: a lacune in front of the posterior limb cuts motor fibres and spares
sensation (pure motor stroke); a lacune further back does the opposite.

## 3. Deficits computed from damage, not looked up

The tempting design is a table: "pure motor stroke → weakness of face, arm, leg". It would always
be right for the 19 textbook cases and wrong for everything else, including any artery a student
blocks by clicking it.

Instead, each lesion is a real volume (a lacune ovoid in the right place, a territory from the
stroke atlas, or a haematoma grown in brain tissue) and the pipeline measures two things:

- the fraction of each structure it destroys (ventral posterior thalamus 15 %, ...);
- the fraction of each fibre bundle's streamlines it cuts (corticospinal arm fibres 90 %, ...).

`src/stroke/deficits.ts` turns those numbers into signs with standard localisation rules, and
says why for each one ("Corticospinal fibres cut ... arm 90 %, leg 45 %"). Nothing in it is keyed
to a syndrome's name. Automated tests check that every syndrome produces its textbook picture from
geometry alone, for example that an anterior cerebral occlusion cuts the leg fibres at the medial
cortex and spares the face, and that Dejerine–Roussy pain appears only at three months.

Where a rule needs a structure the atlas does not have (the vertical gaze centres, for example),
the sign comes from the syndrome's definition and is marked as such on screen.

## 4. Placing a lacune where its syndrome arises

For most syndromes the classic site is enough. For ataxic hemiparesis it is not: the leg fibres
and the cerebro-cerebellar fibres overlap in population tractography, and a lacune at the
textbook spot cut the face fibres too. So the pipeline searches the capsule and corona radiata on
a 2 mm grid for the place where a lacune leaves the weakness mild, involves the leg, spares
sensation and cuts the most cerebro-cerebellar fibres; that is, where the syndrome actually
arises. The spot is found on the left and mirrored, so both sides show the same lesion.

## 5. Simulated imaging

CT and diffusion MRI are synthesised from the template's tissue probabilities (CSF, grey, white)
with fixed noise, then the lesion is drawn with a time course: an infarct is bright on DWI within
an hour but invisible on CT for hours; blood is white on CT at once and fades over weeks. The
images are labelled as simulations, never presented as real scans.

## 6. Shipping it

- The Python pipeline writes about 45 MB of meshes and volumes. A packing step meshopt-compresses
  the meshes and gzips the volumes (label volumes shrink up to 200×), so the browser downloads
  about 9 MB, fetched only when a layer needs it.
- The JavaScript is split so the large, rarely changing libraries cache separately from the app.
- The view lives in the URL, so any screen can be shared as a link; a quiz never writes it, so a
  link cannot give an answer away.
- GitHub Actions runs the tests and the build on every push and publishes to GitHub Pages.

## Known limits

Listed in full in [`data/NEEDS_REVIEW.md`](../data/NEEDS_REVIEW.md). The main ones: population
tractography has few face and hand sensory streamlines; the body-part split is a rule on the
cortical endpoint; brainstem strokes are outside the atlas; the perforating arteries are below
MRA resolution and drawn schematically between a real origin and a real territory.

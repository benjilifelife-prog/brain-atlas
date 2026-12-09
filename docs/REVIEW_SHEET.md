# Deep Brain Atlas: review sheet

For a neurologist, neuroradiologist or neuroanatomy teacher. Each entry shows what the app tells a student.
Tick or annotate; corrections go back into `data/*.json` and the entry is marked verified. Generated from the
data by `npm run review-sheet`; do not edit by hand.

Signs are computed at 24 hours for a medium-sized lesion on the left (or both sides), patient right-handed.
Thresholds: weakness of a body part when 15% of its corticospinal streamlines are cut (plain weakness from 60%), numbness 20%, ataxia 20% of the cerebro-cerebellar loop, hemianopia 20% of the optic radiation; cortex 30% of its territory.

## Syndromes

### Pure motor hemiparesis

Infarct, left, 0.39 mL. Culprit: Lateral lenticulostriate arteries.

**Summary.** The commonest lacunar syndrome: weakness of the opposite face, arm and leg in roughly equal measure, with nothing else. A single lateral lenticulostriate branch, narrowed by years of high blood pressure, closes and infarcts a few millimetres of the posterior limb of the internal capsule, where the motor fibres are packed tightest.

**Teaching point.** No aphasia, neglect, visual-field loss or sensory loss: the cortex and the sensory pathway are spared, which is what points to a small deep infarct rather than a cortical stroke. The same syndrome can come from the base of the pons.

**Signs the app shows:**

- Weakness of the arm, milder in the leg (right side). _Corticospinal fibres cut in the left hemisphere, by where they start on the motor cortex: arm 90%, leg 45%._
- Weakness of the lower face and tongue; slurred speech (dysarthria) (right side). _Corticobulbar fibres from the face area of the left motor cortex: 75% cut. The upper face is spared because it gets fibres from both hemispheres._

- [ ] correct  - [ ] needs change: ______________________________

### Pure sensory stroke

Infarct, left, 0.25 mL. Culprit: Thalamogeniculate (inferolateral) arteries.

**Summary.** Numbness of the opposite face, arm and leg with no weakness, from a lacune in the ventral posterior thalamus, the relay for body sensation. A thalamogeniculate branch of the posterior cerebral artery is blocked.

**Teaching point.** The face, arm and leg are all affected because VPM (face) and VPL (body) sit side by side, so one small infarct takes out all three. It often splits exactly at the midline of the face and trunk.

**Signs the app shows:**

- Numbness of the face, arm, leg and trunk (right side). _Ventral posterior thalamus (VPM for the face, VPL for the body), the relay for touch, pain and temperature: 15% destroyed._

- [ ] correct  - [ ] needs change: ______________________________

### Sensorimotor stroke

Infarct, left, 0.68 mL. Culprit: Thalamogeniculate (inferolateral) arteries.

**Summary.** Weakness and numbness of the same side, from a lacune that straddles the ventral posterior thalamus and the neighbouring posterior limb of the internal capsule, at the border of the thalamogeniculate and lenticulostriate territories.

**Teaching point.** The largest lacunar syndrome and the one most easily mistaken for a cortical stroke; the absence of cortical signs still gives it away.

**Signs the app shows:**

- Mild weakness of the leg (right side). _Corticospinal fibres cut in the left hemisphere, by where they start on the motor cortex: arm 0%, leg 35%._
- Numbness of the face, arm, leg and trunk (right side). _Ventral posterior thalamus (VPM for the face, VPL for the body), the relay for touch, pain and temperature: 29% destroyed._

- [ ] correct  - [ ] needs change: ______________________________

### Ataxic hemiparesis

Infarct, left, 0.34 mL. Culprit: Lateral lenticulostriate arteries.

**Summary.** Weakness, usually worse in the leg, together with clumsiness out of proportion to the weakness on the same side. A lacune high in the posterior limb or the corona radiata above it cuts both corticospinal fibres and the corticopontine fibres that feed the cerebellum.

**Teaching point.** The ataxia is not cerebellar damage: the cerebellum has lost its input from the cortex. The same syndrome comes from the pons.

**Signs the app shows:**

- Mild weakness of the arm and leg: a clumsy hand, poor at fine movements (right side). _Corticospinal fibres cut in the left hemisphere, by where they start on the motor cortex: arm 32%, leg 36%._
- Weakness of the lower face and tongue; slurred speech (dysarthria) (right side). _Corticobulbar fibres from the face area of the left motor cortex: 100% cut. The upper face is spared because it gets fibres from both hemispheres._
- Ataxia: clumsy, poorly aimed movements of the arm and leg, more than the weakness explains (right side). _The cerebro-cerebellar loop is cut on the left: 42% of the dentatorubrothalamic fibres (cerebellum to thalamus)._

- [ ] correct  - [ ] needs change: ______________________________

### Dysarthria–clumsy hand

Infarct, left, 0.25 mL. Culprit: Lateral lenticulostriate arteries.

**Summary.** Slurred speech and a clumsy, slightly weak hand, often with weakness of the lower face. The lacune lies at the genu of the internal capsule, where the corticobulbar fibres to the face and tongue bend round.

**Teaching point.** The mildest lacunar syndrome, and the one most often missed. It is also classically pontine.

**Signs the app shows:**

- Mild weakness of the arm and leg: a clumsy hand, poor at fine movements (right side). _Corticospinal fibres cut in the left hemisphere, by where they start on the motor cortex: arm 40%, leg 36%._
- Weakness of the lower face and tongue; slurred speech (dysarthria) (right side). _Corticobulbar fibres from the face area of the left motor cortex: 94% cut. The upper face is spared because it gets fibres from both hemispheres._
- Ataxia: clumsy, poorly aimed movements of the arm and leg, more than the weakness explains (right side). _The cerebro-cerebellar loop is cut on the left: 27% of the dentatorubrothalamic fibres (cerebellum to thalamus)._

- [ ] correct  - [ ] needs change: ______________________________

### Dejerine–Roussy syndrome (central post-stroke pain)

Infarct, left, 0.37 mL. Culprit: Thalamogeniculate (inferolateral) arteries.

**Summary.** A ventral posterior thalamic infarct first causes numbness of the opposite side. Weeks to months later, in a minority of patients, the numb side develops burning or aching pain, and light touch can hurt (allodynia). Move the time slider to 3 months to see it appear.

**Teaching point.** The pain comes from the injured sensory system itself, not from the body, so ordinary painkillers help little.

**Signs the app shows:**

- Numbness of the face, arm, leg and trunk (right side). _Ventral posterior thalamus (VPM for the face, VPL for the body), the relay for touch, pain and temperature: 21% destroyed._

- [ ] correct  - [ ] needs change: ______________________________

### Paramedian thalamic infarct (artery of Percheron)

Infarct, left, 0.48 mL. Culprit: Paramedian thalamic (thalamoperforating) arteries.

**Summary.** Infarction of the medial thalamus from a paramedian (thalamoperforating) artery off P1. Choose 'both' for the artery of Percheron, a single trunk that supplies both medial thalami, so one clot infarcts both.

**Teaching point.** Sudden coma or deep sleepiness in a young patient with a normal-looking CT should raise the question of bilateral paramedian thalamic infarcts; MRI with DWI shows them.

**Signs the app shows:**

- Memory loss (mostly for words) and apathy. _Medial and anterior thalamus (mediodorsal and anterior nuclei, memory and frontal circuits): 14% destroyed._

- [ ] correct  - [ ] needs change: ______________________________

### Tuberothalamic (anterior thalamic) infarct

Infarct, left, 0.58 mL. Culprit: Tuberothalamic (polar) artery.

**Summary.** Infarction of the anterior thalamus from the tuberothalamic (polar) artery off the posterior communicating artery. Mostly cognitive and behavioural, with little weakness.

**Teaching point.** Can look like a sudden dementia: apathy, poor memory, perseveration and personality change. Left-sided lesions affect verbal memory more, right-sided visual memory.

**Signs the app shows:**

- Apathy and poor memory. _Anterior pole of the thalamus: 12% of the ventroanterior part destroyed._
- Perseveration and personality change *(from the syndrome definition)*. _Disconnection of the anterior and mediodorsal thalamus from the prefrontal cortex._

- [ ] correct  - [ ] needs change: ______________________________

### Anterior choroidal artery syndrome

Infarct, left, 3.0 mL. Culprit: Anterior choroidal artery.

**Summary.** Infarction of the lower posterior limb of the internal capsule, the pallidum and the start of the optic radiation. The classic triad is weakness, numbness and loss of the opposite half of the visual field.

**Teaching point.** Sometimes the triad is incomplete; weakness alone can mimic a lenticulostriate lacune.

**Signs the app shows:**

- Weakness of the arm and leg (right side). _Corticospinal fibres cut in the left hemisphere, by where they start on the motor cortex: arm 100%, leg 100%._
- Weakness of the lower face and tongue; slurred speech (dysarthria) (right side). _Corticobulbar fibres from the face area of the left motor cortex: 100% cut. The upper face is spared because it gets fibres from both hemispheres._
- Numbness of the leg (right side). _Thalamocortical sensory radiation cut on its way to the left sensory cortex: leg 52%._
- Loss of the opposite half of the visual field (homonymous hemianopia) (right side). _Optic radiation from the left lateral geniculate nucleus to the visual cortex: 94% cut._

- [ ] correct  - [ ] needs change: ______________________________

### Caudate infarct

Infarct, left, 1.24 mL. Culprit: Recurrent artery of Heubner.

**Summary.** Infarction of the caudate head and anterior limb of the internal capsule from the recurrent artery of Heubner or the medial lenticulostriates. Behavioural rather than motor.

**Teaching point.** Abulia, a striking loss of drive and spontaneous speech and action, is the hallmark. Mild weakness can come from involvement of the anterior limb.

**Signs the app shows:**

- Abulia: loss of drive, slow and sparse speech and action. _Caudate nucleus (frontal–striatal loops for motivation): 19% destroyed._

- [ ] correct  - [ ] needs change: ______________________________

### Hemiballismus

Infarct, left, 0.13 mL. Culprit: Paramedian thalamic (thalamoperforating) arteries.

**Summary.** A small infarct in the subthalamic nucleus releases the opposite limbs into large, flinging, involuntary movements.

**Teaching point.** The subthalamic nucleus drives the brake of the basal ganglia (the internal pallidum); without it, the thalamus is released. Usually improves over weeks.

**Signs the app shows:**

- Hemiballismus: violent flinging movements (right side). _Subthalamic nucleus, the driver of the basal ganglia's brake: 45% destroyed._

- [ ] correct  - [ ] needs change: ______________________________

### Striatocapsular infarct

Infarct, left, 24.6 mL. Culprit: Middle cerebral artery, M1 segment.

**Summary.** A large comma-shaped infarct of the putamen, caudate and internal capsule, from a clot in M1 that covers the origins of all the lenticulostriates at once while the cortex survives on collateral flow.

**Teaching point.** Unlike a lacune, it often comes with cortical signs (aphasia or neglect), because the cortex above is underperfused even though it does not infarct.

**Signs the app shows:**

- Weakness of the arm and leg (right side). _Corticospinal fibres cut in the left hemisphere, by where they start on the motor cortex: arm 100%, leg 100%._
- Weakness of the lower face and tongue; slurred speech (dysarthria) (right side). _Corticobulbar fibres from the face area of the left motor cortex: 100% cut. The upper face is spared because it gets fibres from both hemispheres._
- Numbness of the face, arm and leg (right side). _Thalamocortical sensory radiation cut on its way to the left sensory cortex: face 78%, arm 71%, leg 100%._
- Aphasia from cortical hypoperfusion *(from the syndrome definition)*. _The middle cerebral cortex is underperfused but not infarcted, so these signs often recover._
- Loss of the opposite half of the visual field (homonymous hemianopia) (right side). _Optic radiation from the left lateral geniculate nucleus to the visual cortex: 60% cut._
- Apathy and slowed thinking. _Fibres linking the frontal lobe and the thalamus in the left anterior limb: 60% destroyed._
- Apathy and poor memory. _Anterior pole of the thalamus: 10% of the ventroanterior part destroyed._
- Abulia: loss of drive, slow and sparse speech and action. _Caudate nucleus (frontal–striatal loops for motivation): 77% destroyed._

- [ ] correct  - [ ] needs change: ______________________________

### Putaminal haemorrhage

Haemorrhage, left, 25.0 mL. Culprit: Lateral lenticulostriate arteries.

**Summary.** The commonest site of hypertensive intracerebral haemorrhage. A lateral lenticulostriate artery ruptures and the haematoma spreads from the putamen into the posterior limb of the internal capsule.

**Teaching point.** Symptoms grow over minutes as the haematoma expands, with headache and vomiting; a large one deviates the eyes toward the side of the bleed. CT shows it at once, so CT comes first in every acute stroke, before any clot-busting treatment.

**Signs the app shows:**

- Weakness of the arm and leg (right side). _Corticospinal fibres cut in the left hemisphere, by where they start on the motor cortex: arm 100%, leg 100%._
- Weakness of the lower face and tongue; slurred speech (dysarthria) (right side). _Corticobulbar fibres from the face area of the left motor cortex: 100% cut. The upper face is spared because it gets fibres from both hemispheres._
- Numbness of the face, arm, leg and trunk (right side). _Ventral posterior thalamus (VPM for the face, VPL for the body), the relay for touch, pain and temperature: 10% destroyed._
- Eyes deviated toward the side of the bleed (to the left) *(from the syndrome definition)*. _Frontal eye field fibres in the internal capsule; seen with larger haematomas._
- Apathy and slowed thinking. _Fibres linking the frontal lobe and the thalamus in the left anterior limb: 66% destroyed._
- Apathy and poor memory. _Anterior pole of the thalamus: 25% of the ventroanterior part destroyed._
- Abulia: loss of drive, slow and sparse speech and action. _Caudate nucleus (frontal–striatal loops for motivation): 25% destroyed._
- Blood in the ventricles: risk of acute hydrocephalus. _Blood can block the narrow channels that drain cerebrospinal fluid._
- Headache, vomiting and falling consciousness *(from the syndrome definition)*. _Mass effect: the haematoma raises the pressure inside the skull._

- [ ] correct  - [ ] needs change: ______________________________

### Thalamic haemorrhage

Haemorrhage, left, 12.0 mL. Culprit: Thalamogeniculate (inferolateral) arteries.

**Summary.** The second commonest hypertensive haemorrhage. Sensory loss dominates, with weakness when it spreads to the internal capsule, and it often breaks into the third and lateral ventricles.

**Teaching point.** Blood in the ventricles can block the outflow of cerebrospinal fluid and cause acute hydrocephalus, which may need an external ventricular drain.

**Signs the app shows:**

- Weakness of the arm and leg (right side). _Corticospinal fibres cut in the left hemisphere, by where they start on the motor cortex: arm 92%, leg 94%._
- Weakness of the lower face and tongue; slurred speech (dysarthria) (right side). _Corticobulbar fibres from the face area of the left motor cortex: 83% cut. The upper face is spared because it gets fibres from both hemispheres._
- Numbness of the face, arm, leg and trunk (right side). _Ventral posterior thalamus (VPM for the face, VPL for the body), the relay for touch, pain and temperature: 98% destroyed._
- Loss of the opposite half of the visual field (homonymous hemianopia) (right side). _Optic radiation from the left lateral geniculate nucleus to the visual cortex: 100% cut._
- Inattention to the opposite side of vision (right side). _Pulvinar (visual attention): 73% destroyed._
- Eyes deviated down and in, as if looking at the tip of the nose; small pupils *(from the syndrome definition)*. _Pressure on the vertical gaze centres of the upper midbrain._
- Hemiballismus: violent flinging movements (right side). _Subthalamic nucleus, the driver of the basal ganglia's brake: 23% destroyed._
- Memory loss (mostly for words) and apathy. _Medial and anterior thalamus (mediodorsal and anterior nuclei, memory and frontal circuits): 94% destroyed._
- Blood in the ventricles: risk of acute hydrocephalus. _Blood can block the narrow channels that drain cerebrospinal fluid._

- [ ] correct  - [ ] needs change: ______________________________

### Caudate haemorrhage

Haemorrhage, left, 10.0 mL. Culprit: Recurrent artery of Heubner.

**Summary.** Bleeding into the caudate head, which forms the wall of the frontal horn, so it almost always ruptures into the lateral ventricle.

**Teaching point.** Sudden headache, vomiting, neck stiffness and confusion with little weakness: it can look like a subarachnoid haemorrhage.

**Signs the app shows:**

- Apathy and slowed thinking. _Fibres linking the frontal lobe and the thalamus in the left anterior limb: 65% destroyed._
- Abulia: loss of drive, slow and sparse speech and action. _Caudate nucleus (frontal–striatal loops for motivation): 57% destroyed._
- Blood in the ventricles: risk of acute hydrocephalus. _Blood can block the narrow channels that drain cerebrospinal fluid._
- Sudden headache, vomiting and neck stiffness *(from the syndrome definition)*. _Blood in the ventricles and cerebrospinal fluid._

- [ ] correct  - [ ] needs change: ______________________________

### Middle cerebral artery (M1) occlusion

Infarct, left, 441.5 mL. Culprit: Middle cerebral artery, M1 segment.

**Summary.** A clot in M1 infarcts the lateral cortex of the hemisphere and the deep structures fed by the lenticulostriates.

**Teaching point.** Compare it with a lacune: the same weakness, but now with aphasia (left) or neglect (right), gaze deviation and a visual-field cut. This is the stroke that mechanical thrombectomy treats.

**Signs the app shows:**

- Weakness of the arm and leg (right side). _Corticospinal fibres cut in the left hemisphere, by where they start on the motor cortex: arm 100%, leg 100%._
- Weakness of the lower face and tongue; slurred speech (dysarthria) (right side). _Corticobulbar fibres from the face area of the left motor cortex: 100% cut. The upper face is spared because it gets fibres from both hemispheres._
- Numbness of the face, arm and leg (right side). _Thalamocortical sensory radiation cut on its way to the left sensory cortex: face 100%, arm 100%, leg 100%._
- Aphasia: loss of language. _Language cortex of the left hemisphere (Broca and Wernicke areas): 100% of the middle cerebral cortex infarcted._
- Loss of the opposite half of the visual field (homonymous hemianopia) (right side). _Optic radiation from the left lateral geniculate nucleus to the visual cortex: 96% cut._
- Eyes deviated toward the left (the side of the lesion). _The frontal eye field, which turns the eyes to the other side, is lost._
- Apathy and slowed thinking. _Fibres linking the frontal lobe and the thalamus in the left anterior limb: 100% destroyed._
- Apathy and poor memory. _Anterior pole of the thalamus: 10% of the ventroanterior part destroyed._
- Abulia: loss of drive, slow and sparse speech and action. _Caudate nucleus (frontal–striatal loops for motivation): 86% destroyed._

- [ ] correct  - [ ] needs change: ______________________________

### Anterior cerebral artery occlusion

Infarct, left, 175.7 mL. Culprit: Anterior cerebral artery, A2 and beyond.

**Summary.** A clot beyond the anterior communicating artery infarcts the medial frontal and parietal lobe.

**Teaching point.** The leg is weaker than the arm because the leg area of the motor cortex hangs over the medial surface, in the anterior cerebral territory.

**Signs the app shows:**

- Weakness of the leg, milder in the arm (right side). _Corticospinal fibres cut in the left hemisphere, by where they start on the motor cortex: arm 54%, leg 100%._
- Numbness of the arm and leg (right side). _Thalamocortical sensory radiation cut on its way to the left sensory cortex: arm 29%, leg 100%._
- Abulia and urinary incontinence. _Medial frontal lobe and the cortical control of the bladder._

- [ ] correct  - [ ] needs change: ______________________________

### Top of the basilar syndrome

Infarct, both sides, 265.9 mL. Culprit: Basilar artery.

**Summary.** A clot at the tip of the basilar artery blocks the perforators to both thalami and the midbrain, and often both posterior cerebral arteries.

**Teaching point.** Drowsiness or coma, vertical gaze palsy, pupil changes, memory loss and sometimes cortical blindness. Emergency treatment is the same as for other large-vessel strokes.

**Signs the app shows:**

- Mild weakness of the leg (right side). _Corticospinal fibres cut in the left hemisphere, by where they start on the motor cortex: arm 12%, leg 49%._
- Weakness of the leg, milder in the arm (left side). _Corticospinal fibres cut in the right hemisphere, by where they start on the motor cortex: arm 18%, leg 87%._
- Weakness of the lower face and tongue; slurred speech (dysarthria) (left side). _Corticobulbar fibres from the face area of the right motor cortex: 20% cut. The upper face is spared because it gets fibres from both hemispheres._
- Numbness of the face, arm, leg and trunk (right side). _Ventral posterior thalamus (VPM for the face, VPL for the body), the relay for touch, pain and temperature: 98% destroyed._
- Numbness of the face, arm, leg and trunk (left side). _Ventral posterior thalamus (VPM for the face, VPL for the body), the relay for touch, pain and temperature: 98% destroyed._
- Inattention to the opposite side of vision (right side). _Pulvinar (visual attention): 95% destroyed._
- Loss of the opposite half of the visual field, usually sparing central vision (right side). _Visual cortex along the calcarine fissure: 100% of the posterior cerebral cortex infarcted._
- Inattention to the opposite side of vision (left side). _Pulvinar (visual attention): 94% destroyed._
- Loss of the opposite half of the visual field, usually sparing central vision (left side). _Visual cortex along the calcarine fissure: 100% of the posterior cerebral cortex infarcted._
- Cortical blindness (both visual fields lost). _Visual cortex of both occipital lobes._
- Vertical gaze palsy and abnormal pupils *(from the syndrome definition)*. _Rostral midbrain centres for vertical gaze and the third nerve nuclei; not modelled as structures._
- Tremor and clumsiness of the limbs (right side). _Red nucleus and the cerebellar outflow passing through it: 100% destroyed._
- Tremor and clumsiness of the limbs (left side). _Red nucleus and the cerebellar outflow passing through it: 100% destroyed._
- Memory loss (mostly for words) and apathy. _Medial and anterior thalamus (mediodorsal and anterior nuclei, memory and frontal circuits): 94% destroyed._
- Memory loss (mostly visual and spatial) and apathy. _Medial and anterior thalamus (mediodorsal and anterior nuclei, memory and frontal circuits): 88% destroyed._
- Deep sleepiness or coma. _Both medial thalami, including the intralaminar nuclei that keep the cortex awake._

- [ ] correct  - [ ] needs change: ______________________________

### Posterior cerebral artery (P2) occlusion

Infarct, left, 118.9 mL. Culprit: Posterior cerebral artery, P2 and beyond.

**Summary.** A clot in P2 infarcts the occipital lobe and, because it is upstream of the thalamogeniculate and posterior choroidal branches, the lateral and posterior thalamus too.

**Teaching point.** The main sign is loss of the opposite half of the visual field, usually sparing central vision because the occipital pole also receives middle cerebral blood. With the thalamus involved, sensory loss is added.

**Signs the app shows:**

- Mild weakness of the leg (right side). _Corticospinal fibres cut in the left hemisphere, by where they start on the motor cortex: arm 0%, leg 37%._
- Numbness of the face, arm, leg and trunk (right side). _Ventral posterior thalamus (VPM for the face, VPL for the body), the relay for touch, pain and temperature: 98% destroyed._
- Inattention to the opposite side of vision (right side). _Pulvinar (visual attention): 95% destroyed._
- Loss of the opposite half of the visual field, usually sparing central vision (right side). _Visual cortex along the calcarine fissure: 100% of the posterior cerebral cortex infarcted._
- Memory loss (mostly for words) and apathy. _Medial and anterior thalamus (mediodorsal and anterior nuclei, memory and frontal circuits): 21% destroyed._

- [ ] correct  - [ ] needs change: ______________________________

## Fibre pathways

### Corticospinal and corticobulbar tracts (CST)

The voluntary motor pathway. Axons of the motor cortex funnel through the corona radiata into the posterior limb of the internal capsule, then run down the cerebral peduncle and pons; corticobulbar fibres stop at the cranial nerve nuclei (face, tongue, throat), corticospinal fibres cross at the lower medulla and descend to the spinal cord.

**Somatotopy.** On the cortex the leg is on the medial surface, the arm and hand on the convexity, the face low and lateral. In the posterior limb the order becomes front to back: face, arm, leg. Here that order emerges from the streamlines themselves, grouped by where each ends on the cortex.

**When damaged.** Weakness of the opposite side. Because the fibres for the whole half body are packed into a few millimetres of the posterior limb, a lacune there can paralyse face, arm and leg together (pure motor stroke); a cortical stroke usually spares one part.

- [ ] correct  - [ ] needs change: ______________________________

### Thalamocortical sensory radiation (STR)

The last relay of touch, position sense, pain and temperature. The medial lemniscus and spinothalamic tract end in the ventral posterior thalamus (VPM for the face, VPL for the body); from there the radiation runs through the back of the posterior limb to the postcentral gyrus.

**Somatotopy.** Lies behind the motor fibres in the posterior limb, which is why a small capsular lacune can be purely motor. In the population atlas most sensory streamlines reach the medial (leg) cortex; face and hand fibres are under-represented, a known limit of tractography.

**When damaged.** Numbness of the opposite face, arm and leg. Damage in the thalamus itself can later give central post-stroke pain (Dejerine–Roussy).

- [ ] correct  - [ ] needs change: ______________________________

### Corticopontine tracts (CPT)

Frontal and parietal cortex to the pontine nuclei, which relay to the opposite cerebellar hemisphere: the cortex telling the cerebellum what movement is planned. The frontopontine fibres run in the anterior limb and genu, the parietopontine fibres behind the corticospinal tract.

**When damaged.** Ataxia of the opposite limbs, usually mixed with some weakness because the fibres run alongside the corticospinal tract (ataxic hemiparesis).

- [ ] correct  - [ ] needs change: ______________________________

### Dentatorubrothalamic tract (DRTT)

Output of the cerebellum: from the dentate nucleus through the superior cerebellar peduncle, across the midline in the midbrain, past and through the red nucleus to the motor thalamus (ventral lateral and ventral anterior nuclei), which projects on to the motor cortex. Closes the loop the corticopontine tracts open.

**When damaged.** Ataxia and tremor of the limbs on the side opposite the thalamus (the same side as the cerebellum it came from). A small number of fibres do not cross; the app treats the tract as crossed.

- [ ] correct  - [ ] needs change: ______________________________

### Optic radiation (OR)

From the lateral geniculate nucleus of the thalamus, through the retrolenticular part of the internal capsule, around the temporal horn (Meyer's loop) and along the lateral ventricle to the visual cortex of the occipital lobe.

**When damaged.** Loss of the opposite half of the visual field in both eyes (homonymous hemianopia). It is the third sign of the anterior choroidal syndrome and part of a large middle or posterior cerebral stroke.

- [ ] correct  - [ ] needs change: ______________________________

### Anterior thalamic radiation (ATR)

Mediodorsal and anterior thalamus to the prefrontal and cingulate cortex, through the anterior limb of the internal capsule.

**When damaged.** Apathy, slowed thinking and poor memory: part of why tuberothalamic, caudate and anterior-limb strokes look cognitive rather than motor. Shown for orientation; the app's deficit rules for these strokes use the nuclei, not this tract.

- [ ] correct  - [ ] needs change: ______________________________

## Blood supply facts used by the quiz

- Putamen ← Lateral lenticulostriate arteries  [ ] correct
- Globus pallidus, external segment (GPe) ← Lateral lenticulostriate arteries  [ ] correct
- Thalamus, dorsoanterior part ← Paramedian thalamic (thalamoperforating) arteries  [ ] correct
- Thalamus, ventroanterior part ← Tuberothalamic (polar) artery  [ ] correct
- Thalamus, ventroposterior part ← Thalamogeniculate (inferolateral) arteries  [ ] correct
- Thalamus, dorsoposterior part ← Posterior choroidal arteries  [ ] correct

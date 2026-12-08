import type { BodyPart, ExtraSign } from '../data/schema'

/**
 * Deficits from what a lesion destroys.
 *
 * The input is the fraction of each region the lesion covers (computed from the atlas
 * by tools/atlas/build_lesions.py); the rules below are standard clinical localisation.
 * Nothing here is keyed to a syndrome's name, so a custom occlusion gets the same
 * treatment as a textbook case. Signs that depend on structures not yet modelled
 * (fibre tracts, gaze centres, the optic radiation) come from the syndrome's own
 * `extraSigns` and say so.
 *
 * The patient is assumed right-handed with language in the left hemisphere.
 */

export type Hemi = 'L' | 'R'
export type SignKind = 'motor' | 'sensory' | 'movement' | 'visual' | 'language' | 'cognitive' | 'eye' | 'other'

export interface Sign {
  id: string
  text: string
  kind: SignKind
  /** Body side affected (patient's side), if lateralised. */
  bodySide: Hemi | 'both' | null
  parts: BodyPart[]
  because: string
  /** The coverage that triggered it, for display ("22% of ..."). */
  evidence?: { region: string; fraction: number }
  /** From the syndrome definition rather than computed from the lesion. */
  fromDefinition?: boolean
}

export interface DeficitInput {
  coverage: Record<string, number>
  /** Hemispheres the lesion lies in. */
  hemis: Hemi[]
  type: 'infarct' | 'haemorrhage'
  volumeMl: number
  hasIvh: boolean
  extraSigns?: ExtraSign[]
  /** Time id; signs with `from` appear only at or after it. */
  time?: string
  timeOrder?: string[]
}

export interface DeficitResult {
  signs: Sign[]
  /** True when nothing cortical is hit: the localising clue of a deep stroke. */
  noCorticalSigns: boolean
  silent: boolean
}

const other = (h: Hemi): Hemi => (h === 'L' ? 'R' : 'L')
const pct = (f: number) => `${Math.round(f * 100)}%`

/** Thresholds are fractions of the region. Capsule fibres are packed densely, so small fractions matter. */
export const T = {
  plicFront: 0.05,
  plicBack: 0.08,
  plicWhole: 0.05,
  genu: 0.08,
  alic: 0.15,
  vpThalamus: 0.1,
  daThalamus: 0.1,
  vaThalamus: 0.08,
  dpThalamus: 0.3,
  caudate: 0.15,
  stn: 0.2,
  redNucleus: 0.3,
  hippocampus: 0.3,
  cortex: 0.3,
  cortexAny: 0.05,
}

export function computeDeficits(input: DeficitInput): DeficitResult {
  const c = (k: string) => input.coverage[k] ?? 0
  const signs: Sign[] = []
  const add = (s: Sign) => signs.push(s)

  for (const h of input.hemis) {
    const body = other(h)
    const sideWord = h === 'L' ? 'left' : 'right'

    // --- internal capsule
    const front = c(`plic-front-${h}`)
    const back = c(`plic-back-${h}`)
    const plic = c(`internal-capsule-posterior-limb-${h}`)
    if (front >= T.plicFront || back >= T.plicBack || plic >= T.plicWhole) {
      const [region, fraction] = front >= back ? ['front of the posterior limb', front] : ['back of the posterior limb', back]
      add({
        id: `weak-${h}`,
        text: 'Weakness of the face, arm and leg',
        kind: 'motor',
        bodySide: body,
        parts: ['face', 'arm', 'leg'],
        because: `Corticospinal and corticobulbar fibres packed in the ${sideWord} internal capsule: ${pct(fraction)} of the ${region} destroyed.`,
        evidence: { region: `internal-capsule-posterior-limb-${h}`, fraction },
      })
    }
    if (back >= T.plicBack) {
      add({
        id: `numb-capsule-${h}`,
        text: 'Numbness of the face, arm and leg',
        kind: 'sensory',
        bodySide: body,
        parts: ['face', 'arm', 'leg'],
        because: `Thalamocortical sensory radiation in the back of the ${sideWord} posterior limb: ${pct(back)} destroyed.`,
        evidence: { region: `internal-capsule-posterior-limb-${h}`, fraction: back },
      })
    }
    const genu = c(`internal-capsule-genu-${h}`)
    if (genu >= T.genu) {
      add({
        id: `genu-${h}`,
        text: 'Weakness of the lower face and tongue; slurred speech (dysarthria)',
        kind: 'motor',
        bodySide: body,
        parts: ['face'],
        because: `Corticobulbar fibres to the face and tongue at the ${sideWord} genu: ${pct(genu)} destroyed.`,
        evidence: { region: `internal-capsule-genu-${h}`, fraction: genu },
      })
    }
    const alic = c(`internal-capsule-anterior-limb-${h}`)
    if (alic >= T.alic) {
      add({
        id: `alic-${h}`,
        text: 'Apathy and slowed thinking',
        kind: 'cognitive',
        bodySide: null,
        parts: [],
        because: `Fibres linking the frontal lobe and the thalamus in the ${sideWord} anterior limb: ${pct(alic)} destroyed.`,
        evidence: { region: `internal-capsule-anterior-limb-${h}`, fraction: alic },
      })
    }

    // --- thalamus
    const vp = c(`thalamus-ventroposterior-${h}`)
    if (vp >= T.vpThalamus) {
      add({
        id: `numb-thal-${h}`,
        text: 'Numbness of the face, arm, leg and trunk',
        kind: 'sensory',
        bodySide: body,
        parts: ['face', 'arm', 'leg', 'trunk'],
        because: `Ventral posterior thalamus (VPM for the face, VPL for the body), the relay for touch, pain and temperature: ${pct(vp)} destroyed.`,
        evidence: { region: `thalamus-ventroposterior-${h}`, fraction: vp },
      })
    }
    const da = c(`thalamus-dorsoanterior-${h}`)
    if (da >= T.daThalamus) {
      add({
        id: `memory-${h}`,
        text: h === 'L' ? 'Memory loss (mostly for words) and apathy' : 'Memory loss (mostly visual and spatial) and apathy',
        kind: 'cognitive',
        bodySide: null,
        parts: [],
        because: `Medial and anterior thalamus (mediodorsal and anterior nuclei, memory and frontal circuits): ${pct(da)} destroyed.`,
        evidence: { region: `thalamus-dorsoanterior-${h}`, fraction: da },
      })
    }
    const va = c(`thalamus-ventroanterior-${h}`)
    if (va >= T.vaThalamus && da < T.daThalamus) {
      add({
        id: `anterior-thal-${h}`,
        text: 'Apathy and poor memory',
        kind: 'cognitive',
        bodySide: null,
        parts: [],
        because: `Anterior pole of the thalamus: ${pct(va)} of the ventroanterior part destroyed.`,
        evidence: { region: `thalamus-ventroanterior-${h}`, fraction: va },
      })
    }
    const dp = c(`thalamus-dorsoposterior-${h}`)
    if (dp >= T.dpThalamus) {
      add({
        id: `pulvinar-${h}`,
        text: 'Inattention to the opposite side of vision',
        kind: 'visual',
        bodySide: body,
        parts: [],
        because: `Pulvinar (visual attention): ${pct(dp)} destroyed.`,
        evidence: { region: `thalamus-dorsoposterior-${h}`, fraction: dp },
      })
    }

    // --- basal ganglia and midbrain
    const cau = c(`caudate-${h}`)
    if (cau >= T.caudate) {
      add({
        id: `abulia-${h}`,
        text: 'Abulia: loss of drive, slow and sparse speech and action',
        kind: 'cognitive',
        bodySide: null,
        parts: [],
        because: `Caudate nucleus (frontal–striatal loops for motivation): ${pct(cau)} destroyed.`,
        evidence: { region: `caudate-${h}`, fraction: cau },
      })
    }
    const stn = c(`subthalamic-nucleus-${h}`)
    if (stn >= T.stn && input.hemis.length === 1) {
      add({
        id: `ballism-${h}`,
        text: 'Hemiballismus: violent flinging movements',
        kind: 'movement',
        bodySide: body,
        parts: ['arm', 'leg'],
        because: `Subthalamic nucleus, the driver of the basal ganglia's brake: ${pct(stn)} destroyed.`,
        evidence: { region: `subthalamic-nucleus-${h}`, fraction: stn },
      })
    }
    const rn = c(`red-nucleus-${h}`)
    if (rn >= T.redNucleus) {
      add({
        id: `rubral-${h}`,
        text: 'Tremor and clumsiness of the limbs',
        kind: 'movement',
        bodySide: body,
        parts: ['arm', 'leg'],
        because: `Red nucleus and the cerebellar outflow passing through it: ${pct(rn)} destroyed.`,
        evidence: { region: `red-nucleus-${h}`, fraction: rn },
      })
    }
    const hip = c(`hippocampus-${h}`)
    if (hip >= T.hippocampus) {
      add({
        id: `hippo-${h}`,
        text: 'Trouble forming new memories',
        kind: 'cognitive',
        bodySide: null,
        parts: [],
        because: `Hippocampus: ${pct(hip)} destroyed.`,
        evidence: { region: `hippocampus-${h}`, fraction: hip },
      })
    }

    // --- cortex
    const mca = c(`cortex-mca-${h}`)
    if (mca >= T.cortex) {
      add(
        h === 'L'
          ? {
              id: 'aphasia',
              text: 'Aphasia: loss of language',
              kind: 'language',
              bodySide: null,
              parts: [],
              because: `Language cortex of the left hemisphere (Broca and Wernicke areas): ${pct(mca)} of the middle cerebral cortex infarcted.`,
              evidence: { region: `cortex-mca-${h}`, fraction: mca },
            }
          : {
              id: 'neglect',
              text: 'Neglect: ignores the left side of space and of the body',
              kind: 'cognitive',
              bodySide: null,
              parts: [],
              because: `Right parietal attention network: ${pct(mca)} of the middle cerebral cortex infarcted.`,
              evidence: { region: `cortex-mca-${h}`, fraction: mca },
            },
      )
      add({
        id: `cortical-weak-${h}`,
        text: 'Weakness and numbness of the face and arm more than the leg',
        kind: 'motor',
        bodySide: body,
        parts: ['face', 'arm'],
        because: `Face and arm areas of the motor and sensory cortex lie on the lateral surface, in the middle cerebral territory: ${pct(mca)} infarcted.`,
        evidence: { region: `cortex-mca-${h}`, fraction: mca },
      })
      add({
        id: `gaze-${h}`,
        text: `Eyes deviated toward the ${sideWord} (the side of the lesion)`,
        kind: 'eye',
        bodySide: null,
        parts: [],
        because: 'The frontal eye field, which turns the eyes to the other side, is lost.',
        evidence: { region: `cortex-mca-${h}`, fraction: mca },
      })
      if (mca >= 0.6) {
        add({
          id: `hemianopia-mca-${h}`,
          text: 'Loss of the opposite half of the visual field',
          kind: 'visual',
          bodySide: body,
          parts: [],
          because: 'The optic radiation runs through the deep middle cerebral territory.',
          evidence: { region: `cortex-mca-${h}`, fraction: mca },
        })
      }
    }
    const aca = c(`cortex-aca-${h}`)
    if (aca >= T.cortex) {
      add({
        id: `leg-${h}`,
        text: 'Weakness and numbness of the leg more than the arm',
        kind: 'motor',
        bodySide: body,
        parts: ['leg'],
        because: `The leg area of the motor and sensory cortex lies on the medial surface, in the anterior cerebral territory: ${pct(aca)} infarcted.`,
        evidence: { region: `cortex-aca-${h}`, fraction: aca },
      })
      add({
        id: `frontal-${h}`,
        text: 'Abulia and urinary incontinence',
        kind: 'cognitive',
        bodySide: null,
        parts: [],
        because: 'Medial frontal lobe and the cortical control of the bladder.',
        evidence: { region: `cortex-aca-${h}`, fraction: aca },
      })
    }
    const pca = c(`cortex-pca-${h}`)
    if (pca >= T.cortex) {
      add({
        id: `hemianopia-${h}`,
        text: 'Loss of the opposite half of the visual field, usually sparing central vision',
        kind: 'visual',
        bodySide: body,
        parts: [],
        because: `Visual cortex along the calcarine fissure: ${pct(pca)} of the posterior cerebral cortex infarcted.`,
        evidence: { region: `cortex-pca-${h}`, fraction: pca },
      })
    }
  }

  // --- bilateral patterns
  if (input.hemis.length === 2) {
    if (c('thalamus-dorsoanterior-L') >= T.daThalamus && c('thalamus-dorsoanterior-R') >= T.daThalamus) {
      add({
        id: 'hypersomnolence',
        text: 'Deep sleepiness or coma',
        kind: 'other',
        bodySide: null,
        parts: [],
        because: 'Both medial thalami, including the intralaminar nuclei that keep the cortex awake.',
      })
    }
    if (c('cortex-pca-L') >= T.cortex && c('cortex-pca-R') >= T.cortex) {
      add({
        id: 'cortical-blindness',
        text: 'Cortical blindness (both visual fields lost)',
        kind: 'visual',
        bodySide: 'both',
        parts: [],
        because: 'Visual cortex of both occipital lobes.',
      })
    }
  }

  if (input.hasIvh) {
    add({
      id: 'ivh',
      text: 'Blood in the ventricles: risk of acute hydrocephalus',
      kind: 'other',
      bodySide: null,
      parts: [],
      because: 'Blood can block the narrow channels that drain cerebrospinal fluid.',
    })
  }

  // --- signs from the syndrome definition
  const order = input.timeOrder ?? []
  const atOrAfter = (from?: string) => !from || !input.time || order.indexOf(input.time) >= order.indexOf(from)
  for (const e of input.extraSigns ?? []) {
    if (!atOrAfter(e.from)) continue
    if (e.minVolumeMl && input.volumeMl < e.minVolumeMl) continue
    if (e.bilateralOnly && input.hemis.length < 2) continue
    const h = input.hemis[0]
    let text = e.text
    if (e.id === 'hypoperfusion-aphasia') text = h === 'L' ? 'Aphasia from cortical hypoperfusion' : 'Neglect from cortical hypoperfusion'
    if (e.side === 'toward') text = `${e.text} (to the ${h === 'L' ? 'left' : 'right'})`
    const bodySide = e.side === 'contra' ? other(h) : e.side === 'ipsi' ? h : e.side === 'both' ? 'both' : null
    add({ id: e.id, text, kind: e.kind, bodySide, parts: e.parts, because: e.because, fromDefinition: true })
  }

  // One weakness line per side: a cortical one and a capsular one say the same thing to the patient.
  const seen = new Set<string>()
  const merged = signs.filter((s) => {
    const k = s.id.replace(/-[LR]$/, '')
    if (seen.has(s.id)) return false
    seen.add(s.id)
    return k !== 'cortical-weak' || !signs.some((o) => o.id.startsWith('weak-') && o.bodySide === s.bodySide)
  })

  // Motor and sensory first, then the signs that tell a cortical stroke from a deep one.
  const kindOrder: SignKind[] = ['motor', 'sensory', 'language', 'visual', 'eye', 'movement', 'cognitive', 'other']
  merged.sort((x, y) => kindOrder.indexOf(x.kind) - kindOrder.indexOf(y.kind))

  const cortical = Object.entries(input.coverage).some(([k, f]) => k.startsWith('cortex-') && f >= T.cortexAny)
  return { signs: merged, noCorticalSigns: !cortical, silent: merged.length === 0 }
}

/** Body map: for each side and part, the kinds of deficit present. */
export function bodyMap(signs: Sign[]): Record<Hemi, Record<BodyPart, Set<SignKind>>> {
  const empty = () => ({ face: new Set<SignKind>(), arm: new Set<SignKind>(), leg: new Set<SignKind>(), trunk: new Set<SignKind>() })
  const map = { L: empty(), R: empty() }
  for (const s of signs) {
    if (!s.bodySide || s.parts.length === 0) continue
    const sides: Hemi[] = s.bodySide === 'both' ? ['L', 'R'] : [s.bodySide]
    for (const sd of sides) for (const p of s.parts) map[sd][p].add(s.kind)
  }
  return map
}

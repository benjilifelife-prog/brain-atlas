import { meshMeta, meshName, sidesOf, structureById } from '../data/atlas'
import { lesionFor, strokeById, strokeData, timeIds } from '../data/strokes'
import { arteryById, arteryData, suppliedStructures } from '../data/vessels'
import { computeDeficits, type DeficitResult } from '../stroke/deficits'

/**
 * Quiz questions, generated from the data already in the app; nothing here adds a fact.
 *  - scan:    a lesion on the simulated scan, name the syndrome
 *  - patient: only the deficits and the body map, name the syndrome
 *  - find:    a structure named, click it on the MRI slice
 *  - artery:  a syndrome or a structure named, pick its artery
 */
export type QuizKind = 'scan' | 'patient' | 'find' | 'artery'

export const QUIZ_KINDS: { id: QuizKind; name: string; hint: string }[] = [
  { id: 'scan', name: 'Read the scan', hint: 'A lesion on DWI or CT: which syndrome?' },
  { id: 'patient', name: 'Patient to lesion', hint: 'Only the deficits: which syndrome?' },
  { id: 'find', name: 'Find it on the MRI', hint: 'Click the named structure on the slice.' },
  { id: 'artery', name: 'Which artery?', hint: 'Name the artery that is blocked, or that feeds it.' },
]

type Side = 'L' | 'R'

export interface Choice {
  id: string
  label: string
}

interface Base {
  /** For de-duplicating consecutive questions. */
  key: string
  prompt: string
  /** Shown after answering. */
  explain: string
}

export interface ChoiceQuestion extends Base {
  kind: 'scan' | 'patient' | 'artery'
  choices: Choice[]
  answer: string
  /** The stroke to put on screen (scan) or to offer as "show me" afterwards. */
  stroke?: { id: string; side: Side | 'both' }
  /** Supply questions: the structure to light up. */
  structure?: { id: string; side: Side }
  /** Patient questions: the deficits to show. */
  deficits?: DeficitResult
}

export interface FindQuestion extends Base {
  kind: 'find'
  target: { id: string; side: Side | null }
  /** Axial slice through the target, MNI z (mm). */
  z: number
}

export type Question = ChoiceQuestion | FindQuestion

/** Small seeded generator, so tests are repeatable. */
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return (s >>> 0) / 4294967296
  }
}

const pick = <T,>(r: () => number, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]
function shuffle<T>(r: () => number, xs: T[]): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const sideWord = (s: Side | 'both' | null) => (s === 'L' ? 'left' : s === 'R' ? 'right' : s === 'both' ? 'both sides' : '')

const deficitsFor = (id: string, side: Side | 'both', time = '24h') => {
  const st = strokeById.get(id)!
  const les = lesionFor(id, side, 'M')!
  const vol = Object.entries(les.volumeMl).filter(([k]) => k !== 'ivh').reduce((a, [, v]) => a + v, 0)
  return computeDeficits({
    coverage: les.coverage,
    hemis: side === 'both' ? ['L', 'R'] : [side],
    type: st.type,
    volumeMl: vol,
    hasIvh: (les.volumeMl.ivh ?? 0) > 0.5,
    extraSigns: st.extraSigns,
    time,
    timeOrder: timeIds,
  })
}

/** A side the syndrome is drawn on, preferring one hemisphere. */
function strokeSide(r: () => number, id: string): Side | 'both' {
  const sides = strokeById.get(id)!.sides.filter((s): s is Side => s !== 'both')
  return sides.length ? pick(r, sides) : 'both'
}

const dist = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

/**
 * Syndromes that cannot be told apart by what the question shows are never offered as
 * distractors: on a scan, a lesion of the same type within 6 mm (Dejerine–Roussy and the
 * pure sensory stroke are the same thalamic lacune); from the bedside, the same set of signs.
 */
function confusable(kind: 'scan' | 'patient', a: string, b: string, side: Side | 'both'): boolean {
  const sa = strokeById.get(a)!
  const sb = strokeById.get(b)!
  const sideB = sb.sides.includes(side) ? side : sb.sides[0]
  if (kind === 'scan') {
    if (sa.type !== sb.type) return false
    return dist(lesionFor(a, side, 'M')!.centroidMni, lesionFor(b, sideB, 'M')!.centroidMni) < 6
  }
  const ids = (d: DeficitResult) => d.signs.map((s) => s.id.replace(/-[LR]$/, '')).sort().join(',')
  return ids(deficitsFor(a, side)) === ids(deficitsFor(b, sideB))
}

function syndromeChoices(r: () => number, kind: 'scan' | 'patient', answer: string, side: Side | 'both'): Choice[] {
  const st = strokeById.get(answer)!
  const others = strokeData.strokes.filter((s) => s.id !== answer && !confusable(kind, answer, s.id, side))
  // Prefer distractors from the same group: telling lacunes apart is the skill.
  const same = shuffle(r, others.filter((s) => s.group === st.group))
  const rest = shuffle(r, others.filter((s) => s.group !== st.group))
  const picked = [...same.slice(0, 2), ...rest].slice(0, 3)
  return shuffle(r, [st, ...picked]).map((s) => ({ id: s.id, label: s.name }))
}

function scanQuestion(r: () => number): ChoiceQuestion {
  const st = pick(r, strokeData.strokes)
  const side = strokeSide(r, st.id)
  return {
    kind: 'scan',
    key: `scan:${st.id}:${side}`,
    prompt: `${st.type === 'haemorrhage' ? 'CT' : 'Diffusion MRI'} at 24 hours. Which syndrome is this?`,
    choices: syndromeChoices(r, 'scan', st.id, side),
    answer: st.id,
    stroke: { id: st.id, side },
    explain: st.summary,
  }
}

function patientQuestion(r: () => number): ChoiceQuestion {
  const st = pick(r, strokeData.strokes)
  const side = strokeSide(r, st.id)
  return {
    kind: 'patient',
    key: `patient:${st.id}:${side}`,
    prompt: 'A patient 24 hours after onset has these signs. Which syndrome is it?',
    choices: syndromeChoices(r, 'patient', st.id, side),
    answer: st.id,
    stroke: { id: st.id, side },
    deficits: deficitsFor(st.id, side),
    explain: st.teaching,
  }
}

/** Structures worth finding on an axial slice (the cortex and ventricles are too easy). */
const FINDABLE = [...structureById.keys()].filter((id) => id !== 'cortex' && id !== 'ventricles')

function findQuestion(r: () => number): FindQuestion {
  const id = pick(r, FINDABLE)
  const sides = sidesOf(id)
  const side = pick(r, sides)
  const meta = meshMeta.structures[meshName(id, side)]
  const s = structureById.get(id)!
  return {
    kind: 'find',
    key: `find:${id}:${side}`,
    prompt: `Click the ${side ? `${sideWord(side)} ` : ''}${s.name.charAt(0).toLowerCase()}${s.name.slice(1)} on the slice.`,
    target: { id, side },
    z: Math.round(meta.centroidMni[2]),
    explain: s.summary,
  }
}

/** Arteries a deep structure can be asked about, with the words its own text must use for it. */
const SUPPLY_ARTERIES: Record<string, string> = {
  lls: 'lateral lenticulostriate',
  mls: 'medial lenticulostriate',
  achoroidal: 'anterior choroidal',
  paramedian: 'paramedian',
  tuberothalamic: 'tuberothalamic',
  thalamogeniculate: 'thalamogeniculate',
  pchoroidal: 'posterior choroidal',
}

/**
 * Structure -> artery questions, only where the territory atlas (at least 90 % of the
 * structure, or the artery's named target) and the structure's own blood-supply text agree.
 * Where they disagree (the atlas puts the internal pallidum in the lateral lenticulostriate
 * territory, the text says medial lenticulostriate and anterior choroidal) no question is asked.
 */
export const SUPPLY_FACTS: { structure: string; artery: string; fraction: number | null }[] = (() => {
  const out: { structure: string; artery: string; fraction: number | null }[] = []
  for (const s of structureById.values()) {
    const text = s.bloodSupply.toLowerCase()
    for (const [aid, words] of Object.entries(SUPPLY_ARTERIES)) {
      const a = arteryById.get(aid)
      if (!a || !text.includes(words)) continue
      if (a.targets) {
        if (a.targets.includes(s.id)) out.push({ structure: s.id, artery: aid, fraction: null })
        continue
      }
      const f = suppliedStructures(aid, 'L').find((x) => x.mesh === meshName(s.id, 'L'))?.fraction ?? 0
      if (f >= 0.9) out.push({ structure: s.id, artery: aid, fraction: f })
    }
  }
  // one answer per structure
  return out.filter((f, i) => out.findIndex((g) => g.structure === f.structure) === i)
})()

function arteryQuestion(r: () => number): ChoiceQuestion {
  const useSupply = SUPPLY_FACTS.length > 0 && r() < 0.4
  if (useSupply) {
    const f = pick(r, SUPPLY_FACTS)
    const s = structureById.get(f.structure)!
    const distract = shuffle(r, Object.keys(SUPPLY_ARTERIES).filter((a) => a !== f.artery)).slice(0, 3)
    return {
      kind: 'artery',
      key: `supply:${f.structure}`,
      structure: { id: f.structure, side: pick(r, ['L', 'R'] as const) },
      prompt: `Which artery supplies the ${s.name.charAt(0).toLowerCase()}${s.name.slice(1)}?`,
      choices: shuffle(r, [f.artery, ...distract]).map((id) => ({ id, label: arteryById.get(id)!.name })),
      answer: f.artery,
      explain: `${s.bloodSupply}${f.fraction != null ? ` In the territory atlas, ${Math.round(f.fraction * 100)} % of it lies in this artery's territory.` : ''}`,
    }
  }
  const st = pick(r, strokeData.strokes)
  const answer = st.culprit
  const side = strokeSide(r, st.id)
  // Distractors: other culprits in the data, but never a branch downstream of the blocked
  // artery (lenticulostriates when M1 is blocked, P2 when the basilar is): those are blocked too.
  const downstream = new Set((lesionFor(st.id, side, 'M')?.culprit?.downstream ?? []).map((d) => d.replace(/-[LR]$/, '')))
  const pool = [...new Set(strokeData.strokes.map((s) => s.culprit))].filter((a) => a !== answer && arteryById.has(a) && !downstream.has(a))
  const distract = shuffle(r, pool).slice(0, 3)
  const verb = st.type === 'haemorrhage' ? 'ruptures' : 'is blocked'
  return {
    kind: 'artery',
    key: `culprit:${st.id}`,
    prompt: `${st.name}: which artery ${verb}?`,
    choices: shuffle(r, [answer, ...distract]).map((id) => ({ id, label: arteryById.get(id)?.name ?? id })),
    answer,
    stroke: { id: st.id, side },
    explain: arteryById.get(answer)?.[st.type === 'haemorrhage' ? 'summary' : 'occlusion'] ?? '',
  }
}

export function makeQuestion(kinds: QuizKind[], r: () => number, avoidKey?: string): Question {
  for (let tries = 0; tries < 20; tries++) {
    const kind = pick(r, kinds)
    const q = kind === 'scan' ? scanQuestion(r) : kind === 'patient' ? patientQuestion(r) : kind === 'find' ? findQuestion(r) : arteryQuestion(r)
    if (q.key !== avoidKey) return q
  }
  return scanQuestion(r)
}

/** Every artery named in the quiz exists in the artery data (used by the tests). */
export const quizArteryIds = () => [...new Set([...Object.keys(SUPPLY_ARTERIES), ...strokeData.strokes.map((s) => s.culprit)])].filter((a) => !arteryData.arteries.some((x) => x.id === a))

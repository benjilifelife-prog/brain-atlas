import { meshMeta } from '../data/atlas'
import type { Lesion } from '../data/schema'
import { lesionData, lesionFor, strokeById, timeIds } from '../data/strokes'
import { arteryById } from '../data/vessels'
import type { StrokeChoice } from '../state/useBrainStore'
import { computeDeficits, type DeficitResult, type Hemi } from './deficits'

/** Everything the UI needs about the stroke on screen, whichever way it was chosen. */
export interface CurrentStroke {
  title: string
  type: 'infarct' | 'haemorrhage'
  hemis: Hemi[]
  lesion: Lesion | null
  customKey: string | null
  coverage: Record<string, number>
  centroidMni: [number, number, number]
  volumeMl: number
  ivhMl: number
  deficits: DeficitResult
}

export function currentStroke(choice: StrokeChoice | null, timeIndex: number): CurrentStroke | null {
  if (!choice) return null
  const time = timeIds[timeIndex]
  if (choice.kind === 'custom') {
    const key = `${choice.artery}|${choice.side}`
    const c = lesionData.custom[key]
    const a = arteryById.get(choice.artery)
    if (!c || !a) return null
    return {
      title: `${a.name} occluded`,
      type: 'infarct',
      hemis: [choice.side],
      lesion: null,
      customKey: key,
      coverage: c.coverage,
      centroidMni: c.centroidMni,
      volumeMl: c.volumeMl,
      ivhMl: 0,
      deficits: computeDeficits({ coverage: c.coverage, hemis: [choice.side], type: 'infarct', volumeMl: c.volumeMl, hasIvh: false, time, timeOrder: timeIds }),
    }
  }
  const st = strokeById.get(choice.id)
  const les = lesionFor(choice.id, choice.side, choice.size)
  if (!st || !les) return null
  const main = Object.entries(les.volumeMl).filter(([k]) => k !== 'ivh').reduce((a, [, v]) => a + v, 0)
  const ivh = les.volumeMl.ivh ?? 0
  const hemis: Hemi[] = choice.side === 'both' ? ['L', 'R'] : [choice.side]
  return {
    title: st.name,
    type: st.type,
    hemis,
    lesion: les,
    customKey: null,
    coverage: les.coverage,
    centroidMni: les.centroidMni,
    volumeMl: main,
    ivhMl: ivh,
    deficits: computeDeficits({
      coverage: les.coverage,
      hemis,
      type: st.type,
      volumeMl: main,
      hasIvh: ivh > 0.5,
      extraSigns: st.extraSigns,
      time,
      timeOrder: timeIds,
    }),
  }
}

/** Decode one lesion's run-length masks into a label volume on the slice grid (1 infarct, 2 blood, 3 ventricular blood). */
export function decodeLesion(runs: Uint32Array, lesion: Lesion, codes: Record<string, number>): Uint8Array {
  const [dx, dy, dz] = meshMeta.volume.dims
  const out = new Uint8Array(dx * dy * dz)
  for (const [comp, [offset, length]] of Object.entries(lesion.runs)) {
    const code = codes[comp]
    for (let i = offset; i < offset + length; i += 2) out.fill(code, runs[i], runs[i] + runs[i + 1])
  }
  return out
}

const coverageCache = new Map<string, Record<string, number>>()

/** Just the coverage of the current stroke (cheap, cached): for lighting the hit structures. */
export function coverageOf(choice: StrokeChoice | null): Record<string, number> | null {
  if (!choice) return null
  const key = JSON.stringify(choice)
  let c = coverageCache.get(key)
  if (!c) {
    if (choice.kind === 'custom') c = lesionData.custom[`${choice.artery}|${choice.side}`]?.coverage
    else c = lesionFor(choice.id, choice.side, choice.size)?.coverage
    if (!c) return null
    coverageCache.set(key, c)
  }
  return c
}

/** Arteries with no flow beyond the clot. Perforator strokes block a single branch, handled separately. */
export function blockedArteries(choice: StrokeChoice | null): { groups: Set<string>; branchPath: number | null; clotMni: [number, number, number] | null; rupture: boolean } {
  const none = { groups: new Set<string>(), branchPath: null, clotMni: null, rupture: false }
  if (!choice) return none
  if (choice.kind === 'custom') {
    const a = arteryById.get(choice.artery)
    if (!a) return none
    const name = a.id === 'aca' || a.id === 'basilar' ? a.id : `${a.id}-${choice.side}`
    return { groups: new Set([name]), branchPath: null, clotMni: null, rupture: false }
  }
  const les = lesionFor(choice.id, choice.side, choice.size)
  const st = strokeById.get(choice.id)
  if (!les?.culprit || !st) return none
  const parent = arteryById.get(les.culprit.artery.replace(/-[LR]$/, ''))
  const single = parent?.kind === 'schematic'
  return {
    groups: single ? new Set() : new Set(les.culprit.downstream),
    branchPath: single ? les.culprit.path : null,
    clotMni: les.culprit.clotMni,
    rupture: st.type === 'haemorrhage',
  }
}

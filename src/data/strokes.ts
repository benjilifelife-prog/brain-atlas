import lesionsJson from '@data/lesions.json'
import strokesJson from '@data/strokes.json'
import { LesionsSchema, StrokesSchema, type Lesion, type Stroke } from './schema'

export const strokeData = StrokesSchema.parse(strokesJson)
export const lesionData = LesionsSchema.parse(lesionsJson)

export const strokeById = new Map<string, Stroke>(strokeData.strokes.map((s) => [s.id, s]))
const lesionByKey = new Map<string, Lesion>(lesionData.lesions.map((l) => [l.key, l]))

export type StrokeSide = 'L' | 'R' | 'both'
export type HaemSize = 'S' | 'M' | 'L'

export function lesionFor(id: string, side: StrokeSide, size: HaemSize): Lesion | undefined {
  const s = strokeById.get(id)
  if (!s) return undefined
  return lesionByKey.get(s.type === 'haemorrhage' ? `${id}|${side}|${size}` : `${id}|${side}`)
}

export const timeIds = strokeData.times.map((t) => t.id)

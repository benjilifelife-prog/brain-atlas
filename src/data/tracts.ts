import pathwaysJson from '@data/pathways.json'
import tractsJson from '@data/tracts.json'
import { PathwaysSchema, TractsSchema, type Pathway } from './schema'

export const tracts = TractsSchema.parse(tractsJson)
export const pathwayData = PathwaysSchema.parse(pathwaysJson)
export const pathwayById = new Map<string, Pathway>(pathwayData.pathways.map((p) => [p.id, p]))
export const partById = new Map(pathwayData.parts.map((p) => [p.id, p]))

/** "motor-arm-L" -> { bundle: "motor-arm", side: "L" }. */
export function parseBundleKey(key: string): { bundle: string; side: 'L' | 'R' } {
  return { bundle: key.slice(0, -2), side: key.endsWith('-L') ? 'L' : 'R' }
}

/** Pathway that owns a bundle ("motor-arm" -> motor). */
export const pathwayOfBundle = new Map<string, Pathway>(pathwayData.pathways.flatMap((p) => p.bundles.map((b) => [b, p] as const)))

/** Body part of a somatotopic bundle ("motor-arm" -> "arm"), or null. */
export function partOf(bundle: string): 'face' | 'arm' | 'leg' | null {
  const m = /-(face|arm|leg)$/.exec(bundle)
  return m ? (m[1] as 'face' | 'arm' | 'leg') : null
}

/** Code (1-based, as in tracts.bin) -> bundle key. */
export const keyByCode: string[] = (() => {
  const out: string[] = []
  for (const [k, c] of Object.entries(tracts.codes)) out[c] = k
  return out
})()

/** Streamline count for a pathway, one side or both. */
export function pathwayCount(p: Pathway, side: 'L' | 'R' | null): number {
  const sides = side ? [side] : ['L', 'R']
  return p.bundles.flatMap((b) => sides.map((s) => tracts.counts[`${b}-${s}`] ?? 0)).reduce((a, b) => a + b, 0)
}

export type TractColour = 'pathway' | 'somatotopy' | 'direction'

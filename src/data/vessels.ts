import arteriesJson from '@data/arteries.json'
import vesselsJson from '@data/vessels.json'
import { parseMeshName, type Side } from './atlas'
import { ArteriesSchema, VesselsSchema, type Artery } from './schema'

export const arteryData = ArteriesSchema.parse(arteriesJson)
export const vessels = VesselsSchema.parse(vesselsJson)

export const arteryById = new Map<string, Artery>(arteryData.arteries.map((a) => [a.id, a]))
export const familyById = new Map(arteryData.territoryFamilies.map((f) => [f.id, f]))

/** Path names are "<artery id>-L", "<artery id>-R", or a bare id for midline vessels (ACA, basilar). */
export const parseArteryName = parseMeshName

export function arterySides(id: string): (Side | null)[] {
  const names = new Set(vessels.paths.map((p) => p.artery))
  if (names.has(id)) return [null]
  return (['L', 'R'] as const).filter((s) => names.has(`${id}-${s}`))
}

/** Territory keys ("lls-L", ...) an artery feeds; a midline artery feeds both sides. */
export function territoryKeys(id: string, side: Side | null): string[] {
  const a = arteryById.get(id)
  if (!a) return []
  const sides = side ? [side] : (['L', 'R'] as const)
  return a.territories.flatMap((t) => sides.map((s) => `${t}-${s}`))
}

/**
 * Deep structures inside an artery's territory, with the fraction of each that lies there,
 * from the stroke-derived territory atlas. Where an artery feeds several territories, a
 * structure's best fraction is kept.
 */
export function suppliedStructures(id: string, side: Side | null): { mesh: string; fraction: number }[] {
  const best = new Map<string, number>()
  for (const key of territoryKeys(id, side)) {
    for (const [mesh, f] of Object.entries(vessels.coverage[key] ?? {})) best.set(mesh, Math.max(best.get(mesh) ?? 0, f))
  }
  return [...best.entries()].map(([mesh, fraction]) => ({ mesh, fraction })).sort((a, b) => b.fraction - a.fraction)
}

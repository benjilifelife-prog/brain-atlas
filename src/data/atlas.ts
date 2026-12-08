import meshJson from '@data/meshes.json'
import structuresJson from '@data/structures.json'
import { AtlasSchema, MeshMetaSchema, type Structure } from './schema'

export const atlas = AtlasSchema.parse(structuresJson)
export const meshMeta = MeshMetaSchema.parse(meshJson)

export type Side = 'L' | 'R'

/** A mesh in brain.glb is "<structure id>-L", "<structure id>-R", or a bare id for midline structures. */
export function parseMeshName(name: string): { id: string; side: Side | null } {
  const m = /^(.*)-([LR])$/.exec(name)
  return m ? { id: m[1], side: m[2] as Side } : { id: name, side: null }
}

export function meshName(id: string, side: Side | null): string {
  return side ? `${id}-${side}` : id
}

export const structureById = new Map<string, Structure>(atlas.structures.map((s) => [s.id, s]))
export const groupById = new Map(atlas.groups.map((g) => [g.id, g]))

export function structuresInGroup(groupId: string): Structure[] {
  return atlas.structures.filter((s) => s.group === groupId)
}

/** Sides a structure has meshes for: ['L', 'R'] for paired structures, [null] for midline ones. */
export function sidesOf(id: string): (Side | null)[] {
  const names = Object.keys(meshMeta.structures)
  if (names.includes(id)) return [null]
  return (['L', 'R'] as const).filter((s) => names.includes(`${id}-${s}`))
}

/** Volume in mL from the atlas, both sides summed for paired structures. */
export function volumeMl(id: string, side: Side | null): number {
  const sides = side ? [side] : sidesOf(id)
  return sides.reduce((sum, s) => sum + (meshMeta.structures[meshName(id, s)]?.volumeMl ?? 0), 0)
}

/** Scene coordinates -> MNI millimetres, rounded to 0.1 mm. */
export function sceneToMni(x: number, y: number, z: number): [number, number, number] {
  const r = (v: number) => Math.round(v * 10) / 10 + 0
  return [r(x), r(-z), r(y)]
}

/** MNI millimetres -> scene coordinates (see data/meshes.json "sceneAxes"). */
export function mniToScene([x, y, z]: readonly number[]): [number, number, number] {
  return [x, z, -y]
}

import { z } from 'zod'

const hex = z.string().regex(/^#[0-9a-f]{6}$/i)

export const GroupSchema = z.object({
  id: z.string(),
  name: z.string(),
  summary: z.string(),
})

export const StructureSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** Short code used in the sidebar and labels, as in atlas figures. */
  abbr: z.string(),
  group: z.string(),
  color: hex,
  summary: z.string(),
  function: z.string(),
  whenDamaged: z.string(),
  bloodSupply: z.string(),
  /** Set to true only by the author, after checking the entry by hand. */
  verified: z.boolean(),
})

export const AtlasSchema = z.object({
  groups: z.array(GroupSchema),
  structures: z.array(StructureSchema),
})

export const MeshMetaSchema = z.object({
  space: z.string(),
  sceneAxes: z.string(),
  sources: z.record(z.string(), z.string()),
  alignmentCheck: z.record(z.string(), z.object({ dice: z.number(), centroid_offset_mm: z.number() })),
  structures: z.record(
    z.string(),
    z.object({ source: z.string(), volumeMl: z.number(), centroidMni: z.tuple([z.number(), z.number(), z.number()]), faces: z.number() }),
  ),
  volume: z.object({
    dims: z.tuple([z.number(), z.number(), z.number()]),
    originMni: z.tuple([z.number(), z.number(), z.number()]),
    voxelMm: z.number(),
    labels: z.array(z.string()),
  }),
})

export type Group = z.infer<typeof GroupSchema>
export type Structure = z.infer<typeof StructureSchema>
export type MeshMeta = z.infer<typeof MeshMetaSchema>

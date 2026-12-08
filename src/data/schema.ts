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

export const ArteriesSchema = z.object({
  territoryFamilies: z.array(z.object({ id: z.string(), name: z.string(), color: hex })),
  groups: z.array(z.object({ id: z.string(), name: z.string() })),
  arteries: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      abbr: z.string(),
      group: z.string(),
      /** "atlas": centreline from the MRA atlas. "schematic": course drawn between a real origin and a real territory. */
      kind: z.enum(['atlas', 'schematic']),
      territories: z.array(z.string()),
      targets: z.array(z.string()).optional(),
      summary: z.string(),
      occlusion: z.string(),
      verified: z.boolean(),
    }),
  ),
})

export const VesselsSchema = z.object({
  space: z.string(),
  sources: z.record(z.string(), z.string()),
  pcommMedianProbabilityPct: z.record(z.string(), z.number()),
  territoryLabels: z.array(z.string()),
  coverage: z.record(z.string(), z.record(z.string(), z.number())),
  paths: z.array(
    z.object({
      artery: z.string(),
      kind: z.enum(['atlas', 'schematic']),
      points: z.array(z.tuple([z.number(), z.number(), z.number()])),
      radii: z.array(z.number()),
    }),
  ),
})

export type Artery = z.infer<typeof ArteriesSchema>['arteries'][number]
export type VesselPath = z.infer<typeof VesselsSchema>['paths'][number]

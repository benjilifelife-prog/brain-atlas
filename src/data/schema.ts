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

const Part = z.enum(['face', 'arm', 'leg', 'trunk'])
export const SignKind = z.enum(['motor', 'sensory', 'movement', 'visual', 'language', 'cognitive', 'eye', 'other'])

export const ExtraSignSchema = z.object({
  id: z.string(),
  text: z.string(),
  kind: SignKind,
  /** contra / ipsi / both / toward (eyes toward the lesion) / none (not lateralised) */
  side: z.enum(['contra', 'ipsi', 'both', 'toward', 'none']),
  parts: z.array(Part),
  because: z.string(),
  /** Only from this time point on (a time id). */
  from: z.string().optional(),
  minVolumeMl: z.number().optional(),
  bilateralOnly: z.boolean().optional(),
})

export const StrokesSchema = z.object({
  groups: z.array(z.object({ id: z.string(), name: z.string() })),
  times: z.array(z.object({ id: z.string(), label: z.string() })),
  strokes: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      group: z.string(),
      type: z.enum(['infarct', 'haemorrhage']),
      sides: z.array(z.enum(['L', 'R', 'both'])),
      culprit: z.string(),
      summary: z.string(),
      teaching: z.string(),
      extraSigns: z.array(ExtraSignSchema),
      verified: z.boolean(),
    }),
  ),
})

const Culprit = z.object({ path: z.number(), artery: z.string(), clotMni: z.tuple([z.number(), z.number(), z.number()]), downstream: z.array(z.string()) })

export const LesionsSchema = z.object({
  grid: z.object({ dims: z.tuple([z.number(), z.number(), z.number()]), originMni: z.tuple([z.number(), z.number(), z.number()]) }),
  componentCode: z.record(z.string(), z.number()),
  fibreCoverage: z.string(),
  lesions: z.array(
    z.object({
      key: z.string(),
      stroke: z.string(),
      side: z.enum(['L', 'R', 'both']),
      size: z.enum(['S', 'M', 'L']).nullable(),
      volumeMl: z.record(z.string(), z.number()),
      centroidMni: z.tuple([z.number(), z.number(), z.number()]),
      coverage: z.record(z.string(), z.number()),
      culprit: Culprit.nullable(),
      runs: z.record(z.string(), z.tuple([z.number(), z.number()])),
    }),
  ),
  custom: z.record(
    z.string(),
    z.object({ volumeMl: z.number(), coverage: z.record(z.string(), z.number()), centroidMni: z.tuple([z.number(), z.number(), z.number()]) }),
  ),
})

export type Stroke = z.infer<typeof StrokesSchema>['strokes'][number]
export type ExtraSign = z.infer<typeof ExtraSignSchema>
export type Lesion = z.infer<typeof LesionsSchema>['lesions'][number]
export type BodyPart = z.infer<typeof Part>

export const TractsSchema = z.object({
  source: z.object({ name: z.string(), url: z.string(), licence: z.string(), citation: z.string(), space: z.string() }),
  somatotopy: z.object({ legMaxAbsX: z.number(), faceMinAbsX: z.number(), rule: z.string() }),
  /** Bundle key ("motor-arm-L") -> code used in tracts.bin and the display index. */
  codes: z.record(z.string(), z.number()),
  counts: z.record(z.string(), z.number()),
  display: z.object({ file: z.string(), perBundleMax: z.number(), index: z.array(z.tuple([z.number(), z.number(), z.number()])) }),
  alignmentCheck: z.record(z.string(), z.record(z.string(), z.number())),
})

export const PathwaysSchema = z.object({
  parts: z.array(z.object({ id: Part, name: z.string(), color: hex })),
  groups: z.array(z.object({ id: z.string(), name: z.string() })),
  pathways: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      abbr: z.string(),
      group: z.string(),
      color: hex,
      somatotopic: z.boolean(),
      /** Bundle names without the side ("motor-arm"). */
      bundles: z.array(z.string()),
      summary: z.string(),
      somatotopy: z.string().optional(),
      whenDamaged: z.string(),
      verified: z.boolean(),
    }),
  ),
})

export type Pathway = z.infer<typeof PathwaysSchema>['pathways'][number]

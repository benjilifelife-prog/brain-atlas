import { create } from 'zustand'
import type { Side } from '../data/atlas'
import type { TractColour } from '../data/tracts'

/** Which story the scene tells: the nuclei, the arteries that feed them, the fibres that pass, or a stroke. */
export type Layer = 'anatomy' | 'vessels' | 'tracts' | 'stroke'

export type Imaging = 't1' | 'dwi' | 'ct'

/** A syndrome from the list, or a custom occlusion of any artery. */
export type StrokeChoice =
  | { kind: 'syndrome'; id: string; side: 'L' | 'R' | 'both'; size: 'S' | 'M' | 'L' }
  | { kind: 'custom'; artery: string; side: 'L' | 'R' }

export type SliceMode = 'off' | 'axial' | 'coronal' | 'sagittal'
export type ViewPreset = 'home' | 'front' | 'left' | 'top' | 'right' | 'bottom'

export interface Selection {
  id: string
  side: Side | null
}

interface BrainState {
  layer: Layer
  stroke: StrokeChoice | null
  /** Index into strokes.json "times". */
  strokeTime: number
  imaging: Imaging
  /** The selected or hovered artery (blood-supply layer). Same shape as a structure selection. */
  artery: Selection | null
  arteryHover: Selection | null
  /** Territory key ("lls-L", ...) under the pointer on the slice, blood-supply layer. */
  territoryHover: string | null
  selected: Selection | null
  hovered: Selection | null
  /** Fibre pathway selected or hovered (tracts layer); side null = both. */
  pathway: Selection | null
  pathwayHover: Selection | null
  tractColour: TractColour
  /** Show the fibre tracts over a stroke, with the cut ones marked. */
  fibres: boolean
  /** Bumped to ask the camera to fly to a preset even when the preset is unchanged. */
  viewRequest: { preset: ViewPreset; n: number }
  slice: SliceMode
  /** Slice position, MNI millimetres along the slice axis. */
  slicePos: Record<Exclude<SliceMode, 'off'>, number>
  cortex: 'glass' | 'solid' | 'hidden'
  /** Hide the cortex of one hemisphere to look in from the side. */
  cortexHidden: { L: boolean; R: boolean }
  labels: boolean
  /** MNI mm under the pointer, for the status bar readout. */
  cursor: [number, number, number] | null
  setLayer: (layer: Layer) => void
  setStroke: (s: StrokeChoice | null) => void
  setStrokeTime: (t: number) => void
  setImaging: (m: Imaging) => void
  selectArtery: (s: Selection | null) => void
  hoverArtery: (s: Selection | null) => void
  hoverTerritory: (t: string | null) => void
  select: (s: Selection | null) => void
  selectPathway: (s: Selection | null) => void
  hoverPathway: (s: Selection | null) => void
  setTractColour: (c: TractColour) => void
  toggleFibres: () => void
  hover: (s: Selection | null) => void
  requestView: (preset: ViewPreset) => void
  setSlice: (mode: SliceMode) => void
  setSlicePos: (mode: Exclude<SliceMode, 'off'>, mm: number) => void
  setCortex: (c: BrainState['cortex']) => void
  toggleHemisphere: (side: Side) => void
  toggleLabels: () => void
  setCursor: (c: [number, number, number] | null) => void
}

export const useBrainStore = create<BrainState>((set) => ({
  layer: 'anatomy',
  stroke: null,
  strokeTime: 3,
  imaging: 'dwi',
  artery: null,
  arteryHover: null,
  territoryHover: null,
  selected: null,
  hovered: null,
  pathway: null,
  pathwayHover: null,
  tractColour: 'somatotopy',
  fibres: true,
  viewRequest: { preset: 'home', n: 0 },
  slice: 'off',
  // Defaults: the classic levels where a radiologist looks for deep strokes.
  slicePos: { axial: 6, coronal: -8, sagittal: -22 },
  cortex: 'glass',
  cortexHidden: { L: false, R: false },
  labels: true,
  cursor: null,
  setLayer: (layer) => set({ layer, selected: null, hovered: null, artery: null, arteryHover: null, stroke: null, pathway: null, pathwayHover: null }),
  setStroke: (stroke) => set({ stroke }),
  setStrokeTime: (strokeTime) => set({ strokeTime }),
  setImaging: (imaging) => set({ imaging }),
  selectArtery: (artery) => set({ artery }),
  hoverArtery: (arteryHover) => set({ arteryHover }),
  hoverTerritory: (territoryHover) => set({ territoryHover }),
  select: (selected) => set({ selected }),
  selectPathway: (pathway) => set({ pathway }),
  hoverPathway: (pathwayHover) => set({ pathwayHover }),
  setTractColour: (tractColour) => set({ tractColour }),
  toggleFibres: () => set((s) => ({ fibres: !s.fibres })),
  hover: (hovered) => set({ hovered }),
  requestView: (preset) => set((s) => ({ selected: null, viewRequest: { preset, n: s.viewRequest.n + 1 } })),
  setSlice: (slice) => set({ slice }),
  setSlicePos: (mode, mm) => set((s) => ({ slicePos: { ...s.slicePos, [mode]: mm } })),
  setCortex: (cortex) => set({ cortex }),
  toggleHemisphere: (side) => set((s) => ({ cortexHidden: { ...s.cortexHidden, [side]: !s.cortexHidden[side] } })),
  toggleLabels: () => set((s) => ({ labels: !s.labels })),
  setCursor: (cursor) => set({ cursor }),
}))

export function sameSelection(a: Selection | null, b: Selection | null): boolean {
  return !!a && !!b && a.id === b.id && a.side === b.side
}

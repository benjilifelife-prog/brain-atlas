import type { Imaging } from '../state/useBrainStore'

/**
 * How a lesion looks on simulated CT and diffusion MRI over time.
 *
 * Values are display grey levels (0–1) on the same scale as public/volumes/ct.bin and
 * dwi.bin. "delta" is added to the normal brain underneath (an infarct changes the
 * tissue it is in); "abs" replaces it (blood looks like blood whatever it lands in).
 * These follow the textbook time course and are a simulation, not real scans.
 */
export interface Look {
  op: 'delta' | 'abs'
  value: number
}

type Table = Record<string, Look>
const d = (value: number): Look => ({ op: 'delta', value })
const a = (value: number): Look => ({ op: 'abs', value })

const CT_INFARCT: Table = { onset: d(0), '1h': d(0), '6h': d(-0.035), '24h': d(-0.1), '3d': d(-0.14), '2w': d(-0.05), '3m': d(-0.27) }
const CT_BLOOD: Table = { onset: a(0.84), '1h': a(0.86), '6h': a(0.86), '24h': a(0.85), '3d': a(0.78), '2w': a(0.48), '3m': a(0.14) }
const CT_IVH: Table = { onset: a(0.7), '1h': a(0.72), '6h': a(0.7), '24h': a(0.66), '3d': a(0.5), '2w': a(0.2), '3m': a(0.1) }
const DWI_INFARCT: Table = { onset: d(0), '1h': d(0.32), '6h': d(0.4), '24h': d(0.44), '3d': d(0.42), '2w': d(0.1), '3m': d(-0.3) }
const DWI_BLOOD: Table = { onset: a(0.34), '1h': a(0.26), '6h': a(0.22), '24h': a(0.2), '3d': a(0.18), '2w': a(0.36), '3m': a(0.08) }
const DWI_IVH: Table = { onset: a(0.2), '1h': a(0.18), '6h': a(0.18), '24h': a(0.16), '3d': a(0.14), '2w': a(0.1), '3m': a(0.08) }

export function looks(mode: Imaging, time: string): { infarct: Look; blood: Look; ivh: Look } {
  if (mode === 'ct') return { infarct: CT_INFARCT[time], blood: CT_BLOOD[time], ivh: CT_IVH[time] }
  if (mode === 'dwi') return { infarct: DWI_INFARCT[time], blood: DWI_BLOOD[time], ivh: DWI_IVH[time] }
  // T1 mode shows the lesion as a coloured map, not an appearance.
  return { infarct: d(0), blood: d(0), ivh: d(0) }
}

/** What a radiologist would say about the image on screen. */
export function readImage(mode: Imaging, type: 'infarct' | 'haemorrhage', time: string): string {
  if (mode === 't1') return 'Lesion drawn as a coloured map on the template T1 image; switch to DWI or CT to see how it would look on a scan.'
  if (type === 'haemorrhage') {
    if (mode === 'ct') {
      if (time === '2w') return 'CT: the blood fades from the edges inward and is now almost the same grey as brain (isodense).'
      if (time === '3m') return 'CT: only a dark slit or small cavity remains where the haematoma was.'
      return 'CT: bright (hyperdense) blood, visible from the first minute. This is why every acute stroke gets a CT first: clot-dissolving drugs must not be given into a bleed.'
    }
    return 'Diffusion MRI: blood gives a mixed, mostly dark signal. MRI sequences sensitive to iron (gradient echo, SWI; not simulated here) show it best.'
  }
  if (mode === 'ct') {
    switch (time) {
      case 'onset':
      case '1h':
        return 'CT: normal. An infarct is not yet visible. The scan is still essential, to rule out a bleed before thrombolysis.'
      case '6h':
        return 'CT: early signs only: a subtle darkening and blurring of the grey–white boundary.'
      case '24h':
        return 'CT: a clear dark (hypodense) area in the territory of the blocked artery.'
      case '3d':
        return 'CT: darkest, with swelling at its peak (days 2–5).'
      case '2w':
        return "CT: the infarct can briefly look almost normal again (the 'fogging' effect)."
      default:
        return 'CT: a shrunken scar with fluid density (encephalomalacia).'
    }
  }
  switch (time) {
    case 'onset':
      return 'Diffusion MRI: still normal in the first minutes.'
    case '2w':
      return 'Diffusion MRI: fading back toward normal (pseudonormalisation).'
    case '3m':
      return 'Diffusion MRI: dark, now a fluid-filled scar.'
    default:
      return 'Diffusion MRI: bright (restricted diffusion). It appears within minutes, hours before CT changes: the most sensitive test for acute infarction.'
  }
}

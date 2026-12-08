import { useEffect, useMemo, useState } from 'react'
import type { Data3DTexture } from 'three'
import { lesionData } from '../data/strokes'
import { territoryKeys, vessels } from '../data/vessels'
import { loadLesionMasks, loadVolume, makeVolumeTexture } from '../scene/volumes'
import { useBrainStore } from '../state/useBrainStore'
import { currentStroke, decodeLesion } from './current'

/**
 * The current stroke as a label volume on the slice grid: 1 infarct, 2 haemorrhage,
 * 3 ventricular blood. Syndromes decode their stored masks; a custom occlusion takes
 * every voxel of the artery's territories.
 */
export function useLesionTexture(): Data3DTexture | null {
  const choice = useBrainStore((s) => (s.layer === 'stroke' ? s.stroke : null))
  const strokeTime = useBrainStore((s) => s.strokeTime)
  const cur = useMemo(() => currentStroke(choice, strokeTime), [choice, strokeTime])
  const lesionKey = cur?.lesion?.key ?? cur?.customKey ?? null
  const [tex, setTex] = useState<{ key: string; tex: Data3DTexture } | null>(null)

  useEffect(() => {
    if (!lesionKey || !cur) return
    let cancelled = false
    const build = async () => {
      if (cur.lesion) {
        const runs = await loadLesionMasks()
        return decodeLesion(runs, cur.lesion, lesionData.componentCode)
      }
      const [artery, side] = lesionKey.split('|') as [string, 'L' | 'R']
      const terr = await loadVolume('territories')
      const wanted = new Set(territoryKeys(artery, side).map((k) => vessels.territoryLabels.indexOf(k) + 1))
      const src = terr.image.data as Uint8Array
      const out = new Uint8Array(src.length)
      for (let i = 0; i < src.length; i++) if (wanted.has(src[i])) out[i] = 1
      return out
    }
    build()
      .then((data) => {
        if (!cancelled) setTex({ key: lesionKey, tex: makeVolumeTexture(data, false) })
      })
      .catch((err) => console.error('[brain-atlas] lesion volume', err))
    return () => {
      cancelled = true
    }
    // `cur` is derived from the key; rebuilding on the key alone is enough.
  }, [lesionKey])

  useEffect(() => () => tex?.tex.dispose(), [tex])
  return tex && tex.key === lesionKey ? tex.tex : null
}

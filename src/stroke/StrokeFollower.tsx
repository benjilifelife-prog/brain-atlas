import { useEffect } from 'react'
import { strokeById } from '../data/strokes'
import { useBrainStore } from '../state/useBrainStore'
import { currentStroke } from './current'
import { opening } from '../state/urlState'

/**
 * When a stroke is chosen, bring its image up the way it would be read: an axial slice
 * through the lesion, seen from the feet, on CT for a bleed and on DWI for an infarct.
 */
export function StrokeFollower() {
  const choice = useBrainStore((s) => (s.layer === 'stroke' ? s.stroke : null))
  const key = choice ? JSON.stringify(choice.kind === 'syndrome' ? { ...choice, size: undefined } : choice) : null
  useEffect(() => {
    if (!choice) return
    // A shared link already says where to look; follow only once the user picks another stroke.
    const linked = opening.stroke
    if (linked && JSON.stringify({ ...linked, size: undefined }) === key) return
    opening.stroke = null
    const st = useBrainStore.getState()
    const cur = currentStroke(choice, st.strokeTime)
    if (!cur) return
    const [x, y, z] = cur.centroidMni
    if (st.slice === 'off') {
      st.setSlice('axial')
      st.requestView('bottom')
    }
    st.setSlicePos('axial', Math.round(z))
    st.setSlicePos('coronal', Math.round(y))
    st.setSlicePos('sagittal', Math.round(x))
    const type = choice.kind === 'syndrome' ? strokeById.get(choice.id)?.type : 'infarct'
    if (st.imaging !== 't1') st.setImaging(type === 'haemorrhage' ? 'ct' : 'dwi')
    // Re-run only when a different lesion is chosen, not when the bleed size changes.
  }, [key])
  return null
}

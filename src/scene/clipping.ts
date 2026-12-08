import { useMemo } from 'react'
import { Plane, Vector3 } from 'three'
import { useBrainStore } from '../state/useBrainStore'

/**
 * The clipping plane for the active slice, in scene coordinates (see mniToScene).
 * Three.js keeps the side where dot(normal, p) + constant >= 0.
 *
 * Slices follow the radiological convention used on clinical CT and MRI:
 *  - axial at MNI z = p keeps everything above (scene y > p) and is seen from the feet,
 *    so the patient's left is on the right of the screen;
 *  - coronal at MNI y = p keeps everything behind (scene z > -p), seen from the front,
 *    so again the patient's left is on the right;
 *  - sagittal at MNI x = p keeps everything to the right (x > p), seen from the left,
 *    so anterior is on the left of the screen.
 */
export function useClipPlanes(): Plane[] {
  const slice = useBrainStore((s) => s.slice)
  const pos = useBrainStore((s) => (s.slice === 'off' ? 0 : s.slicePos[s.slice]))
  return useMemo(() => {
    switch (slice) {
      case 'axial':
        return [new Plane(new Vector3(0, 1, 0), -pos)]
      case 'coronal':
        return [new Plane(new Vector3(0, 0, 1), pos)]
      case 'sagittal':
        return [new Plane(new Vector3(1, 0, 0), -pos)]
      default:
        return []
    }
  }, [slice, pos])
}

/**
 * Whether a scene-space point lies in the cut-away part. Ray picking ignores clipping
 * planes, so pointer handlers use this to let events pass through hidden geometry.
 */
export function isClipped(p: { x: number; y: number; z: number }): boolean {
  const { slice, slicePos } = useBrainStore.getState()
  if (slice === 'off') return false
  const pos = slicePos[slice]
  if (slice === 'axial') return p.y < pos - 0.01
  if (slice === 'coronal') return p.z < -pos - 0.01
  return p.x < pos - 0.01
}

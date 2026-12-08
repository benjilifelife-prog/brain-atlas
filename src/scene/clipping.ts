import { useMemo } from 'react'
import { Plane, Vector3 } from 'three'
import { useBrainStore } from '../state/useBrainStore'

/**
 * The clipping plane for the active slice, in scene coordinates (see mniToScene).
 * Three.js keeps the side where dot(normal, p) + constant >= 0, so:
 *  - axial at MNI z = p keeps everything below (scene y < p), seen from above;
 *  - coronal at MNI y = p keeps everything behind (scene z > -p), seen from the front;
 *  - sagittal at MNI x = p keeps everything to the left (x < p), seen from the right.
 */
export function useClipPlanes(): Plane[] {
  const slice = useBrainStore((s) => s.slice)
  const pos = useBrainStore((s) => (s.slice === 'off' ? 0 : s.slicePos[s.slice]))
  return useMemo(() => {
    switch (slice) {
      case 'axial':
        return [new Plane(new Vector3(0, -1, 0), pos)]
      case 'coronal':
        return [new Plane(new Vector3(0, 0, 1), pos)]
      case 'sagittal':
        return [new Plane(new Vector3(-1, 0, 0), pos)]
      default:
        return []
    }
  }, [slice, pos])
}

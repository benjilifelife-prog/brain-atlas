import { Html } from '@react-three/drei'
import { mniToScene } from '../data/atlas'
import { useBrainStore, type SliceMode } from '../state/useBrainStore'

type Mark = { text: string; mni: [number, number, number] }

/** Letters at the edges of the cut face (R, L, A, P, S, I), as printed on clinical images. */
function marksFor(slice: SliceMode, p: number): Mark[] {
  switch (slice) {
    case 'axial':
      return [
        { text: 'R', mni: [80, -18, p] },
        { text: 'L', mni: [-80, -18, p] },
        { text: 'A', mni: [0, 80, p] },
        { text: 'P', mni: [0, -116, p] },
      ]
    case 'coronal':
      return [
        { text: 'R', mni: [80, p, 18] },
        { text: 'L', mni: [-80, p, 18] },
        { text: 'S', mni: [0, p, 86] },
        { text: 'I', mni: [0, p, -58] },
      ]
    case 'sagittal':
      return [
        { text: 'A', mni: [p, 82, 10] },
        { text: 'P', mni: [p, -118, 10] },
        { text: 'S', mni: [p, -18, 86] },
        { text: 'I', mni: [p, -18, -58] },
      ]
    default:
      return []
  }
}

/**
 * Always mounted, four slots that move and hide: drei's Html owns its own React root, and
 * unmounting one mid-render throws in React 19.
 */
export function OrientationMarks() {
  const slice = useBrainStore((s) => s.slice)
  const pos = useBrainStore((s) => (s.slice === 'off' ? 0 : s.slicePos[s.slice]))
  const marks = marksFor(slice, pos)
  return (
    <>
      {[0, 1, 2, 3].map((i) => {
        const m = marks[i]
        return (
          <Html
            key={i}
            position={m ? mniToScene(m.mni) : [0, 0, 0]}
            center
            zIndexRange={[15, 0]}
            style={{ display: m ? 'block' : 'none', pointerEvents: 'none' }}
          >
            <span className="orient">{m?.text}</span>
          </Html>
        )
      })}
    </>
  )
}

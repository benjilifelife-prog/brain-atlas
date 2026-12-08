import { Html } from '@react-three/drei'
import { meshName, mniToScene } from '../data/atlas'
import { arteryById, vessels } from '../data/vessels'
import { sameSelection, useBrainStore, type Selection } from '../state/useBrainStore'

/** Where to pin an artery's label: the middle of its longest drawn path. */
const anchor = new Map<string, [number, number, number]>()
const longest = new Map<string, (typeof vessels.paths)[number]>()
for (const p of vessels.paths) {
  const prev = longest.get(p.artery)
  if (!prev || p.points.length > prev.points.length) longest.set(p.artery, p)
}
for (const [name, p] of longest) anchor.set(name, mniToScene(p.points[Math.floor(p.points.length / 2)]))

const KEY: Selection[] = [
  { id: 'ica', side: 'L' },
  { id: 'm1', side: 'R' },
  { id: 'aca', side: null },
  { id: 'basilar', side: null },
  { id: 'p2', side: 'L' },
  { id: 'pcomm', side: 'R' },
  { id: 'lls', side: 'L' },
  { id: 'achoroidal', side: 'R' },
  { id: 'thalamogeniculate', side: 'L' },
]

/** Same always-mounted pattern as the structure labels (see Labels.tsx). */
function Tag({ sel, strong, visible }: { sel: Selection | null; strong: boolean; visible: boolean }) {
  const pos = sel ? anchor.get(meshName(sel.id, sel.side)) : undefined
  const a = sel ? arteryById.get(sel.id) : undefined
  return (
    <Html
      position={pos ?? [0, 0, 0]}
      center
      zIndexRange={[20, 0]}
      style={{ pointerEvents: 'none', display: visible && pos && a ? 'block' : 'none' }}
    >
      {a && (
        <div className={strong ? 'label label--strong' : 'label'} style={{ ['--dot' as string]: '#d6455a' }}>
          {a.abbr}
          {sel?.side && <span className="label__side"> {sel.side}</span>}
        </div>
      )}
    </Html>
  )
}

export function VesselLabels() {
  const layer = useBrainStore((s) => s.layer)
  const show = useBrainStore((s) => s.labels)
  const slice = useBrainStore((s) => s.slice)
  const artery = useBrainStore((s) => s.artery)
  const hover = useBrainStore((s) => s.arteryHover)
  const on = layer === 'vessels'
  const hov = hover && !sameSelection(hover, artery) ? hover : null
  return (
    <>
      {KEY.map((k) => (
        <Tag key={`${k.id}-${k.side}`} sel={k} strong={false} visible={on && show && !artery && slice === 'off' && !sameSelection(k, hov)} />
      ))}
      <Tag sel={artery} strong visible={on} />
      <Tag sel={hov} strong visible={on} />
    </>
  )
}

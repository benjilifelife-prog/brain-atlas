import { useQuiz } from '../quiz/useQuiz'
import { Html } from '@react-three/drei'
import { meshMeta, meshName, mniToScene, structureById } from '../data/atlas'
import { sameSelection, useBrainStore, type Selection } from '../state/useBrainStore'

/** The structures named when labels are on: a few, spread over both sides so they do not collide. */
const KEY: Selection[] = [
  { id: 'caudate', side: 'L' },
  { id: 'putamen', side: 'L' },
  { id: 'globus-pallidus-externus', side: 'R' },
  { id: 'thalamus-ventroanterior', side: 'R' },
  { id: 'thalamus-dorsoposterior', side: 'L' },
  { id: 'internal-capsule-posterior-limb', side: 'L' },
  { id: 'internal-capsule-anterior-limb', side: 'R' },
  { id: 'subthalamic-nucleus', side: 'R' },
  { id: 'ventricles', side: null },
]

function shortName(id: string): string {
  return structureById.get(id)?.abbr ?? id
}

/**
 * One label in the scene. It stays mounted and is hidden with CSS instead: drei's Html
 * owns a separate React root, and unmounting it in the middle of a render throws in React 19.
 */
function Label({ sel, strong, visible }: { sel: Selection | null; strong: boolean; visible: boolean }) {
  const meta = sel ? meshMeta.structures[meshName(sel.id, sel.side)] : undefined
  const show = visible && !!sel && !!meta
  const color = sel ? structureById.get(sel.id)?.color : undefined
  return (
    <Html
      position={meta ? mniToScene(meta.centroidMni) : [0, 0, 0]}
      center
      zIndexRange={[20, 0]}
      style={{ pointerEvents: 'none', display: show ? 'block' : 'none' }}
    >
      {sel && (
        <div className={strong ? 'label label--strong' : 'label'} style={{ ['--dot' as string]: color }}>
          {shortName(sel.id)}
          {sel.side && <span className="label__side"> {sel.side}</span>}
        </div>
      )}
    </Html>
  )
}

export function Labels() {
  const show = useBrainStore((s) => s.labels)
  const slice = useBrainStore((s) => s.slice)
  const hovered = useBrainStore((s) => s.hovered)
  const selected = useBrainStore((s) => s.selected)
  const sel = selected && selected.id !== 'cortex' ? selected : null
  const hov = hovered && !sameSelection(hovered, sel) ? hovered : null
  const layer = useBrainStore((s) => s.layer)
  // In the quiz the names stay hidden until the question is answered.
  const quiz = useQuiz((q) => q.active)
  const answered = useQuiz((q) => q.given !== null)
  const keyVisible = show && !sel && slice === 'off' && layer === 'anatomy' && !quiz
  return (
    <>
      {KEY.map((k) => (
        <Label key={`${k.id}-${k.side}`} sel={k} strong={false} visible={keyVisible && !sameSelection(k, hov)} />
      ))}
      <Label sel={sel} strong visible={!quiz || answered} />
      <Label sel={hov} strong visible={!quiz} />
    </>
  )
}

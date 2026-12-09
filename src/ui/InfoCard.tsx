import { useQuiz } from '../quiz/useQuiz'
import { groupById, meshMeta, meshName, sidesOf, structureById, volumeMl } from '../data/atlas'
import { useBrainStore } from '../state/useBrainStore'

const fmt = (v: number) => (v > 0 ? `+${v.toFixed(1)}` : v.toFixed(1))

export function InfoCard() {
  const quiz = useQuiz((q) => q.active)
  const selected = useBrainStore((s) => s.selected)
  const select = useBrainStore((s) => s.select)
  if (quiz) return null
  if (!selected) return null
  const s = structureById.get(selected.id)
  if (!s) return null
  const group = groupById.get(s.group)
  const meta = meshMeta.structures[meshName(s.id, selected.side ?? sidesOf(s.id)[0])]
  const source = meta ? meshMeta.sources[meta.source] : undefined
  const vol = volumeMl(s.id, selected.side)
  return (
    <aside className="info panel" aria-live="polite">
      <header className="info__head" style={{ ['--tone' as string]: s.color }}>
        <span className="info__bar" aria-hidden />
        <div>
          <p className="caps" style={{ margin: 0 }}>
            {group?.name}
            {selected.side && <> · {selected.side === 'L' ? 'left' : 'right'}</>}
          </p>
          <h2>
            {s.name} <span className="info__abbr">({s.abbr})</span>
          </h2>
        </div>
        <button type="button" className="icon-button" aria-label="Close" onClick={() => select(null)}>
          ×
        </button>
      </header>
      <div className="info__body">
        <p className="lede">{s.summary}</p>
        <dl>
          <dt className="caps">Function</dt>
          <dd>{s.function}</dd>
          <dt className="caps dt--alert">When damaged</dt>
          <dd>{s.whenDamaged}</dd>
          <dt className="caps">Blood supply</dt>
          <dd>{s.bloodSupply}</dd>
        </dl>
        <dl className="measures">
          <dt>volume</dt>
          <dd>
            {vol.toFixed(vol < 1 ? 2 : 1)} mL{!selected.side && sidesOf(s.id).length === 2 ? ' (L+R)' : ''}
          </dd>
          {meta && (
            <>
              <dt>centroid</dt>
              <dd>
                ({meta.centroidMni.map(fmt).join(', ')}) mm
              </dd>
            </>
          )}
          <dt>space</dt>
          <dd>{meshMeta.space}</dd>
        </dl>
        <p className="provenance">Source: {source}</p>
        {!s.verified && <span className="badge">UNVERIFIED · awaiting hand check</span>}
      </div>
    </aside>
  )
}

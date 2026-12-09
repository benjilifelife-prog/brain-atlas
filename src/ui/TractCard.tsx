import { useQuiz } from '../quiz/useQuiz'
import { partById, pathwayById, pathwayCount, tracts } from '../data/tracts'
import { useBrainStore } from '../state/useBrainStore'

export function TractCard() {
  const quiz = useQuiz((q) => q.active)
  const sel = useBrainStore((s) => (s.layer === 'tracts' ? s.pathway : null))
  const select = useBrainStore((s) => s.selectPathway)
  if (quiz) return null
  if (!sel) return null
  const p = pathwayById.get(sel.id)
  if (!p) return null
  const side = sel.side
  return (
    <aside className="info panel" aria-live="polite">
      <header className="info__head" style={{ ['--tone' as string]: p.color }}>
        <span className="info__bar" aria-hidden />
        <div>
          <p className="caps" style={{ margin: 0 }}>
            Fibre pathway{side && <> · {side === 'L' ? 'left' : 'right'}</>}
          </p>
          <h2>
            {p.name} <span className="info__abbr">({p.abbr})</span>
          </h2>
        </div>
        <button type="button" className="icon-button" aria-label="Close" onClick={() => select(null)}>
          ×
        </button>
      </header>
      <div className="info__body">
        <p className="lede">{p.summary}</p>
        <dl>
          {p.somatotopy && (
            <>
              <dt className="caps">Somatotopy</dt>
              <dd>{p.somatotopy}</dd>
            </>
          )}
          <dt className="caps dt--alert">When damaged</dt>
          <dd>{p.whenDamaged}</dd>
        </dl>
        <dl className="measures">
          <dt>streamlines</dt>
          <dd>
            {pathwayCount(p, side)}
            {p.somatotopic && (
              <>
                {' '}
                (
                {p.bundles
                  .map((b) => {
                    const part = b.split('-').pop() as 'face' | 'arm' | 'leg'
                    const n = (side ? [side] : ['L', 'R']).reduce((a, s) => a + (tracts.counts[`${b}-${s}`] ?? 0), 0)
                    return `${partById.get(part)?.name.toLowerCase()} ${n}`
                  })
                  .join(', ')}
                )
              </>
            )}
          </dd>
          {p.somatotopic && (
            <>
              <dt>body part</dt>
              <dd>cortical end |x| &lt; {tracts.somatotopy.legMaxAbsX} mm leg, ≥ {tracts.somatotopy.faceMinAbsX} mm face</dd>
            </>
          )}
          <dt>space</dt>
          <dd>{tracts.source.space}</dd>
        </dl>
        <p className="provenance">
          Source: {tracts.source.name}, {tracts.source.licence}.
        </p>
        {!p.verified && <span className="badge">UNVERIFIED · awaiting hand check</span>}
      </div>
    </aside>
  )
}

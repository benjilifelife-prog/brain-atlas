import { useQuiz } from '../quiz/useQuiz'
import { parseMeshName, structureById } from '../data/atlas'
import { arteryById, familyById, suppliedStructures, vessels } from '../data/vessels'
import { useBrainStore } from '../state/useBrainStore'

export function ArteryCard() {
  const quiz = useQuiz((q) => q.active)
  const sel = useBrainStore((s) => s.artery)
  const select = useBrainStore((s) => s.selectArtery)
  if (quiz) return null
  if (!sel) return null
  const a = arteryById.get(sel.id)
  if (!a) return null
  const supplied = suppliedStructures(a.id, sel.side)
  const sideText = sel.side ? (sel.side === 'L' ? 'left' : 'right') : 'midline'
  return (
    <aside className="info panel" aria-live="polite">
      <header className="info__head" style={{ ['--tone' as string]: '#b3202c' }}>
        <span className="info__bar" aria-hidden />
        <div>
          <p className="caps" style={{ margin: 0 }}>
            Artery · {sideText}
          </p>
          <h2>
            {a.name} <span className="info__abbr">({a.abbr})</span>
            <span className="kind">{a.kind === 'atlas' ? 'ATLAS CENTRELINE' : 'SCHEMATIC COURSE'}</span>
          </h2>
        </div>
        <button type="button" className="icon-button" aria-label="Close" onClick={() => select(null)}>
          ×
        </button>
      </header>
      <div className="info__body">
        <p className="lede">{a.summary}</p>
        <dl>
          <dt className="caps dt--alert">When it is blocked</dt>
          <dd>{a.occlusion}</dd>
          <dt className="caps">Territory</dt>
          <dd>
            <div className="terr-chips">
              {a.territories.map((t) => {
                const f = familyById.get(t)
                return (
                  <span key={t} className="terr-chip" style={{ ['--c' as string]: f?.color }}>
                    <i aria-hidden />
                    {f?.name}
                  </span>
                )
              })}
            </div>
          </dd>
          {a.targets && (
            <>
              <dt className="caps">Target</dt>
              <dd>{a.targets.map((t) => structureById.get(t)?.name).join(', ')}</dd>
            </>
          )}
          <dt className="caps">Deep structures in its territory</dt>
          <dd>
            {supplied.length === 0 ? (
              <p className="note">None of the modelled deep structures.</p>
            ) : (
              <table className="supply">
                <tbody>
                  {supplied.map(({ mesh, fraction }) => {
                    const { id, side } = parseMeshName(mesh)
                    const s = structureById.get(id)
                    return (
                      <tr key={mesh}>
                        <td>
                          {s?.abbr} {side}
                        </td>
                        <td>
                          <div className="supply__bar" style={{ ['--c' as string]: s?.color }}>
                            <span style={{ width: `${fraction * 100}%` }} />
                          </div>
                        </td>
                        <td className="supply__num">{Math.round(fraction * 100)}%</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
            <p className="note">
              Share of each structure's volume inside the territory, from a map of where strokes landed in 1,298 patients.
              Territories overlap between people; this is the most likely owner, not a rule.
            </p>
          </dd>
        </dl>
        <p className="provenance">
          Vessel: {a.kind === 'atlas' ? vessels.sources.vessels : 'schematic course drawn between the real parent vessel and the real territory'}
        </p>
        <p className="provenance">Territory: {vessels.sources.territories}</p>
        {!a.verified && <span className="badge">UNVERIFIED · awaiting hand check</span>}
      </div>
    </aside>
  )
}

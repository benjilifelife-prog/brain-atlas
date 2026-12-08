import { strokeData } from '../data/strokes'
import { useBrainStore } from '../state/useBrainStore'

export function StrokeList() {
  const choice = useBrainStore((s) => s.stroke)
  const setStroke = useBrainStore((s) => s.setStroke)
  const size = choice?.kind === 'syndrome' ? choice.size : 'M'
  return (
    <>
      {strokeData.groups.map((g) => (
        <section key={g.id} className="group">
          <h2 className="caps">{g.name}</h2>
          <ul>
            {strokeData.strokes
              .filter((s) => s.group === g.id)
              .map((s) => (
                <li key={s.id} className="row row--stroke" title={s.name}>
                  <span className={`row__swatch row__swatch--${s.type}`} aria-hidden />
                  <span className="row__name">{s.name}</span>
                  <span className="row__sides">
                    {s.sides.map((side) => {
                      const active = choice?.kind === 'syndrome' && choice.id === s.id && choice.side === side
                      return (
                        <button
                          key={side}
                          type="button"
                          className={`chip${active ? ' chip--active' : ''}`}
                          aria-pressed={active}
                          aria-label={`${s.name}, ${side === 'both' ? 'both sides' : side === 'L' ? 'left' : 'right'}`}
                          onClick={() => setStroke(active ? null : { kind: 'syndrome', id: s.id, side, size })}
                        >
                          {side === 'both' ? 'L+R' : side}
                        </button>
                      )
                    })}
                  </span>
                </li>
              ))}
          </ul>
        </section>
      ))}
      <section className="group legend">
        <h2 className="caps">Or make your own</h2>
        <p>Click any artery in the 3D view to block it: its whole territory infarcts.</p>
      </section>
    </>
  )
}

import { arteryData, arterySides } from '../data/vessels'
import { sameSelection, useBrainStore } from '../state/useBrainStore'

export function ArteryList() {
  const artery = useBrainStore((s) => s.artery)
  const hovered = useBrainStore((s) => s.arteryHover)
  const select = useBrainStore((s) => s.selectArtery)
  const hover = useBrainStore((s) => s.hoverArtery)
  return (
    <>
      {arteryData.groups.map((g) => (
        <section key={g.id} className="group">
          <h2 className="caps">{g.name}</h2>
          <ul>
            {arteryData.arteries
              .filter((a) => a.group === g.id)
              .map((a) => (
                <li key={a.id} className="row" title={a.name}>
                  <span className={`row__swatch row__swatch--${a.kind}`} aria-hidden />
                  <span className="row__abbr">{a.abbr}</span>
                  <span className="row__name">{a.name}</span>
                  <span className="row__sides">
                    {arterySides(a.id).map((side) => {
                      const sel = { id: a.id, side }
                      const active = sameSelection(artery, sel)
                      return (
                        <button
                          key={String(side)}
                          type="button"
                          className={`chip${active ? ' chip--active' : ''}${sameSelection(hovered, sel) ? ' chip--hot' : ''}`}
                          aria-pressed={active}
                          aria-label={`${a.name}${side ? (side === 'L' ? ', left' : ', right') : ''}`}
                          onMouseEnter={() => hover(sel)}
                          onMouseLeave={() => hover(null)}
                          onClick={() => select(active ? null : sel)}
                        >
                          {side ?? '·'}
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
        <h2 className="caps">Key</h2>
        <p>
          <span className="row__swatch row__swatch--atlas" /> centreline from the MRA atlas
        </p>
        <p>
          <span className="row__swatch row__swatch--schematic" /> schematic course: real origin, real territory
        </p>
      </section>
    </>
  )
}

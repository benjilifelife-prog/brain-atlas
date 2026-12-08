import { atlas, sidesOf, structuresInGroup } from '../data/atlas'
import { sameSelection, useBrainStore } from '../state/useBrainStore'

export function Sidebar() {
  const selected = useBrainStore((s) => s.selected)
  const hovered = useBrainStore((s) => s.hovered)
  const select = useBrainStore((s) => s.select)
  const hover = useBrainStore((s) => s.hover)
  return (
    <nav className="sidebar panel" aria-label="Structures">
      <header className="brand">
        <span className="brand__mark" aria-hidden />
        <div>
          <h1>Deep Brain Atlas</h1>
          <p>Basal ganglia, internal capsule and thalamus</p>
        </div>
      </header>
      <div className="sidebar__scroll">
        {atlas.groups.map((g) => (
          <section key={g.id} className="group">
            <h2>{g.name}</h2>
            <ul>
              {structuresInGroup(g.id).map((s) => (
                <li key={s.id} className="row">
                  <span className="row__dot" style={{ background: s.color }} aria-hidden />
                  <span className="row__name">{s.name}</span>
                  <span className="row__sides">
                    {sidesOf(s.id).map((side) => {
                      const sel = { id: s.id, side }
                      const active = sameSelection(selected, sel)
                      const hot = sameSelection(hovered, sel)
                      return (
                        <button
                          key={String(side)}
                          type="button"
                          className={`chip${active ? ' chip--active' : ''}${hot ? ' chip--hot' : ''}`}
                          aria-pressed={active}
                          aria-label={`${s.name}${side ? (side === 'L' ? ', left' : ', right') : ''}`}
                          onMouseEnter={() => hover(sel)}
                          onMouseLeave={() => hover(null)}
                          onClick={() => select(active ? null : sel)}
                        >
                          {side ?? 'view'}
                        </button>
                      )
                    })}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </nav>
  )
}

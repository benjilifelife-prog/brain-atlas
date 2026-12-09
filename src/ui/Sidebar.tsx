import { useEffect, useState } from 'react'
import { atlas, sidesOf, structuresInGroup } from '../data/atlas'
import { sameSelection, useBrainStore } from '../state/useBrainStore'
import { ArteryList } from './ArteryList'
import { StrokeList } from './StrokeList'
import { TractList } from './TractList'
import { QuizSidebar } from '../quiz/QuizSidebar'
import { useQuiz } from '../quiz/useQuiz'

export function Sidebar() {
  const selected = useBrainStore((s) => s.selected)
  const hovered = useBrainStore((s) => s.hovered)
  const select = useBrainStore((s) => s.select)
  const hover = useBrainStore((s) => s.hover)
  const layer = useBrainStore((s) => s.layer)
  const quiz = useQuiz((q) => q.active)
  // Narrow screens: the sidebar is a drawer, closed once something is picked.
  const [open, setOpen] = useState(false)
  const picked = useBrainStore((s) => `${s.selected?.id}${s.selected?.side}${s.artery?.id}${s.artery?.side}${JSON.stringify(s.stroke)}${s.pathway?.id}${s.pathway?.side}`)
  useEffect(() => setOpen(false), [picked, layer, quiz])
  return (
    <>
    <button type="button" className="drawer-toggle panel" aria-expanded={open} aria-controls="sidebar" onClick={() => setOpen(!open)}>
      {open ? '×' : '☰'}
    </button>
    <nav id="sidebar" className={`sidebar panel${open ? ' is-open' : ''}`} aria-label="Structures">
      <header className="brand">
        <h1>Deep Brain Atlas</h1>
        <p>basal ganglia · internal capsule · thalamus</p>
      </header>
      <div className="sidebar__scroll">
        {quiz ? (
          <QuizSidebar />
        ) : layer === 'vessels' ? (
          <ArteryList />
        ) : layer === 'tracts' ? (
          <TractList />
        ) : layer === 'stroke' ? (
          <StrokeList />
        ) : (
          atlas.groups.map((g) => (
          <section key={g.id} className="group">
            <h2 className="caps">{g.name}</h2>
            <ul>
              {structuresInGroup(g.id).map((s) => (
                <li key={s.id} className="row" title={s.name}>
                  <span className="row__swatch" style={{ background: s.color }} aria-hidden />
                  <span className="row__abbr">{s.abbr}</span>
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
                          {side ?? '·'}
                        </button>
                      )
                    })}
                  </span>
                </li>
              ))}
            </ul>
          </section>
          ))
        )}
      </div>
    </nav>
    </>
  )
}

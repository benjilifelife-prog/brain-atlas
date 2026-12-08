import { pathwayCount, pathwayData } from '../data/tracts'
import { sameSelection, useBrainStore } from '../state/useBrainStore'

export function TractList() {
  const pathway = useBrainStore((s) => s.pathway)
  const hovered = useBrainStore((s) => s.pathwayHover)
  const select = useBrainStore((s) => s.selectPathway)
  const hover = useBrainStore((s) => s.hoverPathway)
  const mode = useBrainStore((s) => s.tractColour)
  return (
    <>
      {pathwayData.groups.map((g) => (
        <section key={g.id} className="group">
          <h2 className="caps">{g.name}</h2>
          <ul>
            {pathwayData.pathways
              .filter((p) => p.group === g.id)
              .map((p) => (
                <li key={p.id} className="row" title={p.name}>
                  <span className="row__swatch" style={{ background: p.color }} aria-hidden />
                  <span className="row__abbr">{p.abbr}</span>
                  <span className="row__name">{p.name}</span>
                  <span className="row__sides">
                    {(['L', 'R'] as const).map((side) => {
                      const sel = { id: p.id, side }
                      const active = sameSelection(pathway, sel)
                      const hot = sameSelection(hovered, sel)
                      return (
                        <button
                          key={side}
                          type="button"
                          className={`chip${active ? ' chip--active' : ''}${hot ? ' chip--hot' : ''}`}
                          aria-pressed={active}
                          aria-label={`${p.name}, ${side === 'L' ? 'left' : 'right'} (${pathwayCount(p, side)} streamlines)`}
                          onMouseEnter={() => hover(sel)}
                          onMouseLeave={() => hover(null)}
                          onClick={() => select(active ? null : sel)}
                        >
                          {side}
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
        <h2 className="caps">Colour key</h2>
        {mode === 'somatotopy' && (
          <ul className="key">
            {pathwayData.parts.map((p) => (
              <li key={p.id}>
                <span className="row__swatch" style={{ background: p.color }} aria-hidden /> {p.name}
              </li>
            ))}
            <li className="key__note">Motor and sensory fibres by where they end on the cortex; other pathways in their own colour.</li>
          </ul>
        )}
        {mode === 'pathway' && <p>Each pathway in its swatch colour.</p>}
        {mode === 'direction' && (
          <ul className="key">
            <li>
              <span className="row__swatch" style={{ background: '#e5484d' }} aria-hidden /> left–right
            </li>
            <li>
              <span className="row__swatch" style={{ background: '#46a758' }} aria-hidden /> front–back
            </li>
            <li>
              <span className="row__swatch" style={{ background: '#4da3ff' }} aria-hidden /> up–down
            </li>
            <li className="key__note">The diffusion-MRI convention for fibre direction.</li>
          </ul>
        )}
        <p>Population tractography, HCP-1065 (Yeh 2022). Click a bundle or a row.</p>
      </section>
    </>
  )
}

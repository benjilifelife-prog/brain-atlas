import { groupById, meshMeta, meshName, structureById, volumeMl } from '../data/atlas'
import { useBrainStore } from '../state/useBrainStore'

export function InfoCard() {
  const selected = useBrainStore((s) => s.selected)
  const select = useBrainStore((s) => s.select)
  if (!selected) return null
  const s = structureById.get(selected.id)
  if (!s) return null
  const group = groupById.get(s.group)
  const meta = meshMeta.structures[meshName(s.id, selected.side)]
  const source = meta ? meshMeta.sources[meta.source] : undefined
  const vol = volumeMl(s.id, selected.side)
  return (
    <aside className="info panel" aria-live="polite">
      <header className="info__head" style={{ ['--tone' as string]: s.color }}>
        <div>
          <p className="eyebrow">
            {group?.name}
            {selected.side && <> · {selected.side === 'L' ? 'left' : 'right'} hemisphere</>}
          </p>
          <h2>{s.name}</h2>
        </div>
        <button type="button" className="icon-button" aria-label="Close" onClick={() => select(null)}>
          ×
        </button>
      </header>
      <div className="info__body">
        <p className="lede">{s.summary}</p>
        <dl>
          <dt>What it does</dt>
          <dd>{s.function}</dd>
          <dt className="dt--alert">When it is damaged</dt>
          <dd>{s.whenDamaged}</dd>
          <dt>Blood supply</dt>
          <dd>{s.bloodSupply}</dd>
        </dl>
        <p className="measure">
          <strong>{vol.toFixed(vol < 1 ? 2 : 1)} mL</strong> in this atlas
          {meta && <> · centroid MNI ({meta.centroidMni.join(', ')}) mm</>}
        </p>
        <p className="provenance">
          Shape: {source}
          {!s.verified && <span className="badge">not yet checked by hand</span>}
        </p>
      </div>
    </aside>
  )
}

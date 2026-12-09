import { useQuiz } from '../quiz/useQuiz'
import { useMemo } from 'react'
import { strokeById, strokeData } from '../data/strokes'
import { arteryById } from '../data/vessels'
import { useBrainStore } from '../state/useBrainStore'
import { currentStroke } from '../stroke/current'
import type { SignKind } from '../stroke/deficits'
import { readImage } from '../stroke/imaging'
import { BodyMap } from './BodyMap'

const KIND_COLOR: Record<SignKind, string> = {
  motor: '#ef5b5b',
  sensory: '#4da3ff',
  movement: '#e8c547',
  visual: '#46a758',
  language: '#c77dff',
  cognitive: '#c77dff',
  eye: '#2ec4b6',
  other: '#8b939e',
}

/** Which haemorrhage scenario a ruptured perforator gives. */
const RUPTURE: Record<string, string> = {
  lls: 'putaminal-haemorrhage',
  thalamogeniculate: 'thalamic-haemorrhage',
  paramedian: 'thalamic-haemorrhage',
  heubner: 'caudate-haemorrhage',
  mls: 'caudate-haemorrhage',
}

export function StrokeCard() {
  const quiz = useQuiz((q) => q.active)
  const choice = useBrainStore((s) => (s.layer === 'stroke' ? s.stroke : null))
  const time = useBrainStore((s) => s.strokeTime)
  const imaging = useBrainStore((s) => s.imaging)
  const setStroke = useBrainStore((s) => s.setStroke)
  const cur = useMemo(() => currentStroke(choice, time), [choice, time])
  if (quiz) return null
  if (!choice || !cur) return null

  const st = choice.kind === 'syndrome' ? strokeById.get(choice.id) : undefined
  const customArtery = choice.kind === 'custom' ? arteryById.get(choice.artery) : undefined
  const culprit = cur.lesion?.culprit
  const culpritArtery = culprit ? arteryById.get(culprit.artery.replace(/-[LR]$/, '')) : customArtery
  const culpritSide = culprit ? (culprit.artery.endsWith('-L') ? 'left' : culprit.artery.endsWith('-R') ? 'right' : '') : choice.side === 'L' ? 'left' : 'right'
  const sideText = choice.side === 'both' ? 'both sides' : choice.side === 'L' ? 'left hemisphere' : 'right hemisphere'
  const timeLabel = strokeData.times[time].label
  const rupture = choice.kind === 'custom' ? RUPTURE[choice.artery] : undefined

  return (
    <aside className="info panel info--stroke" aria-live="polite">
      <header className="info__head" style={{ ['--tone' as string]: cur.type === 'haemorrhage' ? '#a3111d' : '#8f5bff' }}>
        <span className="info__bar" aria-hidden />
        <div>
          <p className="caps" style={{ margin: 0 }}>
            {cur.type === 'haemorrhage' ? 'Haemorrhage' : 'Infarct'} · {sideText} · {timeLabel}
          </p>
          <h2>{cur.title}</h2>
        </div>
        <button type="button" className="icon-button" aria-label="Close" onClick={() => setStroke(null)}>
          ×
        </button>
      </header>
      <div className="info__body">
        {st?.type === 'haemorrhage' && choice.kind === 'syndrome' && (
          <div className="sizes">
            <span className="caps">Haematoma</span>
            <div className="seg">
              {(['S', 'M', 'L'] as const).map((z) => (
                <button key={z} type="button" className={choice.size === z ? 'is-on' : ''} aria-pressed={choice.size === z} onClick={() => setStroke({ ...choice, size: z })}>
                  {z === 'S' ? 'Small' : z === 'M' ? 'Medium' : 'Large'}
                </button>
              ))}
            </div>
          </div>
        )}
        <p className="lede">{st?.summary ?? customArtery?.occlusion}</p>

        <dl className="measures">
          <dt>{cur.type === 'haemorrhage' ? 'ruptured' : 'blocked'}</dt>
          <dd>
            {culpritArtery?.name ?? '—'}
            {culpritSide && ` (${culpritSide})`}
            {culpritArtery?.kind === 'schematic' && choice.kind === 'syndrome' ? ' · one branch' : ''}
          </dd>
          <dt>volume</dt>
          <dd>
            {cur.volumeMl.toFixed(cur.volumeMl < 2 ? 2 : 1)} mL{cur.ivhMl > 0.05 ? ` + ${cur.ivhMl.toFixed(1)} mL in the ventricles` : ''}
          </dd>
          {cur.volumeMl < 2 && cur.type === 'infarct' && (
            <>
              <dt>size</dt>
              <dd>lacune (under 1.5 cm across)</dd>
            </>
          )}
        </dl>
        {rupture && (
          <button type="button" className="text-button" onClick={() => setStroke({ kind: 'syndrome', id: rupture, side: choice.side as 'L' | 'R', size: 'M' })}>
            Rupture this artery instead →
          </button>
        )}

        <h3 className="caps section">Deficits</h3>
        <div className="deficits">
          <BodyMap signs={cur.deficits.signs} />
          <ul className="signs">
            {cur.deficits.silent && <li className="sign sign--none">No deficit expected: a lesion here can be clinically silent.</li>}
            {cur.deficits.signs.map((s) => (
              <li key={s.id} className="sign">
                <span className="sign__dot" style={{ background: KIND_COLOR[s.kind] }} aria-hidden />
                <div>
                  <p className="sign__text">
                    {s.text}
                    {s.bodySide && s.bodySide !== 'both' && <span className="sign__side"> · {s.bodySide === 'L' ? 'left' : 'right'} side</span>}
                  </p>
                  <p className="sign__why">
                    {s.because}
                    {s.fromDefinition && <span className="sign__def"> from the syndrome definition</span>}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        {cur.deficits.noCorticalSigns && cur.type === 'infarct' && (
          <p className="clue">
            <strong>Localising clue:</strong> no aphasia, neglect, gaze deviation or visual-field loss. The cortex is spared, which points to a
            small deep infarct rather than a cortical stroke.
          </p>
        )}

        <h3 className="caps section">Imaging · {imaging.toUpperCase()} · {timeLabel}</h3>
        <p>{readImage(imaging, cur.type, strokeData.times[time].id)}</p>
        {imaging !== 't1' && <p className="note">Simulated appearance on the template brain, not a real scan.</p>}

        {st && (
          <>
            <h3 className="caps section">Teaching point</h3>
            <p>{st.teaching}</p>
          </>
        )}
        <p className="provenance">
          Deficits are worked out from what the lesion destroys (fractions measured on the atlas) using standard localisation rules in
          src/stroke/deficits.ts; patient assumed right-handed with left-hemisphere language.
        </p>
        {(st ? !st.verified : !customArtery?.verified) && <span className="badge">UNVERIFIED · awaiting hand check</span>}
      </div>
    </aside>
  )
}

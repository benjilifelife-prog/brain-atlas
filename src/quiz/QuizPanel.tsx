import { useEffect } from 'react'
import { structureById } from '../data/atlas'
import { useBrainStore } from '../state/useBrainStore'
import { BodyMap } from '../ui/BodyMap'
import { QUIZ_KINDS } from './questions'
import { findKey, isCorrect, useQuiz } from './useQuiz'

/** The question card (right). */
export function QuizPanel() {
  const { active, q, given, right, total, answer, next, stop } = useQuiz()

  // Keys: 1–4 answer, Enter or N for the next question.
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return
      const st = useQuiz.getState()
      if (!st.q) return
      if (st.given && (e.key === 'Enter' || e.key.toLowerCase() === 'n')) st.next()
      const n = Number(e.key)
      if (!st.given && st.q.kind !== 'find' && n >= 1 && n <= st.q.choices.length) st.answer(st.q.choices[n - 1].id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active])

  if (!active || !q) return null
  const kind = QUIZ_KINDS.find((k) => k.id === q.kind)!
  const ok = given !== null && isCorrect(q, given)
  const givenStructure = q.kind === 'find' && given ? structureById.get(given.split('|')[0]) : undefined

  const showInAtlas = () => {
    const stroke = q.kind !== 'find' ? q.stroke : undefined
    stop()
    const b = useBrainStore.getState()
    if (stroke) {
      b.setLayer('stroke')
      b.setStroke({ kind: 'syndrome', id: stroke.id, side: stroke.side, size: 'M' })
    }
  }

  return (
    <aside className="info panel info--quiz" aria-live="polite">
      <header className="info__head" style={{ ['--tone' as string]: '#4da3ff' }}>
        <span className="info__bar" aria-hidden />
        <div>
          <p className="caps" style={{ margin: 0 }}>
            Quiz · {kind.name} · <span className="mono">{right}/{total}</span>
          </p>
          <h2>{q.prompt}</h2>
        </div>
        <button type="button" className="icon-button" aria-label="End quiz" onClick={stop}>
          ×
        </button>
      </header>
      <div className="info__body">
        {q.kind === 'patient' && q.deficits && (
          <div className="deficits">
            <BodyMap signs={q.deficits.signs} />
            <ul className="signs">
              {q.deficits.silent && <li className="sign sign--none">No deficit.</li>}
              {q.deficits.signs.map((s) => (
                <li key={s.id} className="sign">
                  <span className="sign__dot" aria-hidden />
                  <div>
                    <p className="sign__text">
                      {s.text}
                      {s.bodySide && s.bodySide !== 'both' && <span className="sign__side"> · {s.bodySide === 'L' ? 'left' : 'right'} side</span>}
                    </p>
                    {given && <p className="sign__why">{s.because}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {q.kind === 'find' ? (
          !given ? (
            <>
              <p>Click it on the MRI slice (or on its 3D shape below the cut). Move the slice with the slider if you need to; the atlas colours are off.</p>
              <button type="button" className="text-button" onClick={() => answer('')}>
                Show me →
              </button>
            </>
          ) : null
        ) : (
          <ol className="choices">
            {q.choices.map((c, i) => {
              const state = !given ? '' : c.id === q.answer ? ' is-right' : c.id === given ? ' is-wrong' : ' is-dim'
              return (
                <li key={c.id}>
                  <button type="button" className={`choice${state}`} disabled={given !== null} onClick={() => answer(c.id)}>
                    <span className="choice__n mono">{i + 1}</span>
                    {c.label}
                  </button>
                </li>
              )
            })}
          </ol>
        )}

        {given !== null && (
          <>
            <p className={`verdict ${ok ? 'verdict--right' : 'verdict--wrong'}`}>
              {ok
                ? 'Correct.'
                : q.kind === 'find'
                  ? given
                    ? `Not quite: that was the ${givenStructure?.name.toLowerCase() ?? 'wrong structure'}${given.split('|')[1] ? ` (${given.split('|')[1]})` : ''}. The target is lit now.`
                    : 'The target is lit now.'
                  : `Not quite. It is ${q.choices.find((c) => c.id === q.answer)?.label}.`}
            </p>
            {q.explain && <p className="lede">{q.explain}</p>}
            <div className="quiz__actions">
              <button type="button" className="primary-button" onClick={next} autoFocus>
                Next question ↵
              </button>
              {q.kind !== 'find' && q.stroke && (
                <button type="button" className="text-button" onClick={showInAtlas}>
                  Open in the atlas →
                </button>
              )}
            </div>
          </>
        )}
        <p className="provenance">Questions are generated from the app's own data (unverified, like the rest).</p>
      </div>
    </aside>
  )
}

/** Turns a click on a structure (slice or 3D) into the answer of a find question. */
export function QuizController() {
  const selected = useBrainStore((s) => s.selected)
  useEffect(() => {
    const st = useQuiz.getState()
    if (!st.active || !st.q || st.q.kind !== 'find' || st.given || !selected) return
    st.answer(findKey(selected.id, selected.side))
  }, [selected])
  return null
}

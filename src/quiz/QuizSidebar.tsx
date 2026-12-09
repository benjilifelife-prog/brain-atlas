import { QUIZ_KINDS } from './questions'
import { useQuiz } from './useQuiz'

export function QuizSidebar() {
  const { kinds, setKinds, right, total, start, active } = useQuiz()
  return (
    <>
      <section className="group">
        <h2 className="caps">Question types</h2>
        <ul className="quiz-kinds">
          {QUIZ_KINDS.map((k) => {
            const on = kinds.includes(k.id)
            return (
              <li key={k.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => setKinds(on ? kinds.filter((x) => x !== k.id) : [...kinds, k.id])}
                  />
                  <span>
                    <strong>{k.name}</strong>
                    <small>{k.hint}</small>
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
      </section>
      <section className="group legend">
        <h2 className="caps">Score</h2>
        <p className="mono score">
          {right} / {total}
          {total > 0 && ` · ${Math.round((100 * right) / total)} %`}
        </p>
        {!active && (
          <button type="button" className="primary-button" onClick={start}>
            Start
          </button>
        )}
        <p>Keys: 1–4 to answer, Enter for the next question.</p>
      </section>
    </>
  )
}

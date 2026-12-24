import { useState } from 'react'
import { Rich } from '../problem/Rich.jsx'

// Why never scored: it only makes the reader say what they think before they read why
export function LessonCheck({ check }) {
  const [picked, setPicked] = useState(null)
  const chosen = picked === null ? null : check.options[picked]
  return (
    <section className="quick" aria-labelledby="qc-h">
      <h2 id="qc-h">Quick check</h2>
      <p>
        <Rich text={check.question} />
      </p>
      <div className="choices">
        {check.options.map((option, i) => {
          // a word beside the colour says right or wrong
          const verdict = picked === i ? (option.right ? 'right' : 'wrong') : ''
          return (
            <button key={i} type="button" className={`choice ${verdict}`} aria-pressed={picked === i} onClick={() => setPicked(i)}>
              <span>
                <Rich text={option.text} />
              </span>
              <em>{verdict && (verdict === 'right' ? 'Right' : 'Not this one')}</em>
            </button>
          )
        })}
      </div>
      <p className="why" role="status">
        {chosen && <Rich text={chosen.why} />}
      </p>
    </section>
  )
}

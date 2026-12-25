import { useState } from 'react'

// Why never scored: it only helps the reader notice where the traffic is
export function QuickCheck({ check, bare }) {
  const [picked, setPicked] = useState(null)
  return (
    // Why bare in a fold: the fold already has the title and the box
    <section className={bare ? undefined : 'quick'} aria-labelledby={bare ? undefined : 'qc-h'}>
      {!bare && <h3 id="qc-h">Quick check</h3>}
      <p>Which request is most of the traffic?</p>
      <div className="choices">
        {check.options.map((title, i) => {
          // a word beside the colour says right or wrong
          const verdict = picked === i ? (i === check.answer ? 'right' : 'wrong') : ''
          return (
            <button key={i} type="button" className={`choice ${verdict}`} aria-pressed={picked === i} onClick={() => setPicked(i)}>
              <span>{title}</span>
              <em role="status">{verdict && (verdict === 'right' ? 'Right' : 'Not this one')}</em>
            </button>
          )
        })}
      </div>
    </section>
  )
}

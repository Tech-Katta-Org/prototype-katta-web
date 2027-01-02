// Why this file: the Load tab: a curve for each measure, most full first, then the cards of facts
import { useState } from 'react'
import { amount, byFullness, pathOf, peakWords, placeOf, spoken, stateOf, topOf, valueAt } from './curve.js'
import { capital, STATE_WORDS } from './read.js'

// the drawing's own size; the card stretches it
const W = 300
const H = 100
// Why 8: a part with many handlers would bury the facts under curves
const FIRST = 8

function Curve({ measure, test, trouble }) {
  const { until, judged } = test
  // Why the judged time where the judge names one: the fullest is often one of the warm-up, and readers took its requests for the judged ones
  const strip = judged ?? (measure.at === null ? null : [Math.floor(measure.at), Math.floor(measure.at) + 1])
  // the second being read, or null
  const [at, setAt] = useState(null)
  const state = stateOf(measure)
  const title = capital(`${measure.name}${measure.one ? `, ${measure.one}` : ''}`)
  const last = Math.max(0, Math.ceil(until) - 1)
  const x = (second) => placeOf(measure, until, second) * W
  // Why at least 2 wide: a mark on the last second, or a very short trouble, must still be seen
  const band = (from, to) => {
    const left = Math.min(x(from), W - 2)
    return { x: left, width: Math.max(2, x(to) - left) }
  }
  const pointed = (event) => {
    const box = event.currentTarget.getBoundingClientRect()
    const share = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
    setAt(Math.min(last, Math.round(share * (measure.holds ? until : Math.max(1, until - 1)))))
  }
  const keys = (event) => {
    const from = at ?? Math.floor(measure.at ?? 0)
    const next = { ArrowLeft: from - 1, ArrowDown: from - 1, ArrowRight: from + 1, ArrowUp: from + 1, Home: 0, End: last }[event.key]
    if (next === undefined) return
    event.preventDefault()
    setAt(Math.min(last, Math.max(0, next)))
  }
  const read = at === null ? null : `Second ${at}: ${amount(valueAt(measure, at))}`
  const limit = measure.limit && H - (measure.limit / topOf(measure)) * H
  return (
    <li className={`in-card in-${state}`}>
      <div className="in-head">
        <b>{title}</b>
        <span className="in-value">
          {amount(measure.peak)}
          {measure.limit ? ` of ${amount(measure.limit)}${measure.guess ? ' (a guess)' : ''}` : ''}
          {state === 'full' || state === 'near' ? ` · ${STATE_WORDS[state].toLowerCase()}` : ''}
        </span>
      </div>
      <p className="in-what">{peakWords(measure)}</p>
      {measure.refused > 0 && <p className="in-refused">{amount(measure.refused)} refused</p>}
      {/* Why a slider: the keys and a screen reader then read one second at a time */}
      <div className="in-curve" tabIndex={0} role="slider" aria-label={spoken(measure)} aria-valuemin={0} aria-valuemax={last} aria-valuenow={at ?? Math.floor(measure.at ?? 0)} aria-valuetext={read ?? spoken(measure)}
        onKeyDown={keys} onPointerDown={pointed} onPointerMove={pointed} onPointerLeave={(event) => event.pointerType === 'mouse' && setAt(null)} onBlur={() => setAt(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          {trouble.map((t, i) => (
            <rect key={i} className="in-trouble" y="0" height={H} {...band(t.at, t.until)} />
          ))}
          {strip !== null && <rect className="in-peak" y="0" height={H} {...band(...strip)} />}
          <path className="in-area" d={pathOf(measure, until, W, H, true)} />
          <path className="in-line" d={pathOf(measure, until, W, H)} />
          {measure.limit !== null && <line className="in-limit" x1="0" x2={W} y1={limit} y2={limit} />}
          {at !== null && <line className="in-at" x1={x(at)} x2={x(at)} y1="0" y2={H} />}
        </svg>
      </div>
      <p className="in-axis">
        <span>0 s</span>
        <span>{read}</span>
        <span>{amount(Math.round(until))} s</span>
      </p>
    </li>
  )
}

export function Load({ test, part }) {
  const [all, setAll] = useState(false)
  const measures = byFullness(part.measures)
  const shown = all ? measures : measures.slice(0, FIRST)
  return (
    <>
      {!measures.length && !part.facts.length && <p className="quiet">Nothing was measured for this part.</p>}
      {shown.length > 0 && (
        <>
          <ul className="in-cards">
            {shown.map((measure, i) => (
              <Curve key={i} measure={measure} test={test} trouble={part.trouble} />
            ))}
          </ul>
          {measures.length > FIRST && (
            <button type="button" className="btn" onClick={() => setAll(!all)}>
              {all ? `Show the first ${FIRST}` : `Show all ${measures.length}`}
            </button>
          )}
          <p className="quiet small">Each card has its own seconds, so its numbers don’t add up with another’s. The dashed line is the limit. The light strip is {test.judged === null ? 'the fullest second' : 'when the judged requests were sent'}.{part.trouble.length ? ' The striped time is when something was wrong here.' : ''}</p>
        </>
      )}
      {/* Why only its own: the trouble of another part stands on that one's page */}
      {part.trouble.length > 0 && (
        <ul className="in-troubles">
          {part.trouble.map((t, i) => (
            <li key={i}>
              {/* Why two forms: "2 s to 2 s" read as a mistake of the page */}
              {t.until > t.at ? `${amount(t.at)} s to ${amount(t.until)} s` : `At ${amount(t.at)} s`}: {t.words}
            </li>
          ))}
        </ul>
      )}
      {part.facts.length > 0 && (
        <ul className="in-cards">
          {part.facts.map((fact, i) => (
            <li key={i} className="in-card">
              <b>{fact.name}</b>
              <dl>
                {fact.rows.map((row, j) => (
                  <div key={j}>
                    <dt>{row.words}</dt>
                    <dd className={row.tone ? `tone-${row.tone}` : undefined}>{row.value}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

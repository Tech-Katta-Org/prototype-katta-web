// Why three: the promise with a design to break, where to start, and the one thing to do next; more was too much to scroll
import { useRef } from 'react'
import { PROBLEMS } from '../data/problems.js'
import { Link } from '../Link.jsx'
import { PATH } from '../plan/plan.js'

const FIRST = `/problems/${PROBLEMS.find((p) => p.number === PATH[0]).slug}`
const SWITCHES = [['traffic', '10x the traffic'], ['server', 'Lose a server'], ['zone', 'Lose a zone']]
// Why shortened: "Design a" on every line is noise where all of them are design problems
const short = (title) => title.replace(/^Design (a |an |the )?/, '').replace(/^./, (c) => c.toUpperCase())
const FLAT = [['Client', 70], ['Load balancer', 240], ['App server', 420], ['SQL database', 620]]

// Why: without the 3D the same state is drawn flat, so the switches still show something
function Flat({ d }) {
  const bad = (i) => (i === 2 && (d.app === 'down' || d.app === 'full')) || (d.zone === 'lost' && i > 1)
  return (
    <svg className="flatbox" viewBox="0 0 700 80" role="img" aria-label="The design: client, load balancer, app server, SQL database">
      <path d="M70 40H620" />
      {FLAT.map(([name, x], i) => (
        <g key={name} className={bad(i) ? 'bad' : ''} transform={`translate(${x} 40)`}>
          <rect x="-66" y="-20" width="132" height="40" rx="8" />
          <text y="5">{bad(i) ? '✕ ' : ''}{name}</text>
        </g>
      ))}
    </svg>
  )
}

export function Hero({ test, result, fixedAny, onTest, onFix, onReset }) {
  const switches = useRef(null)
  // Why: Fix and Start over vanish once used, so focus goes to a switch that stays
  const focus = (key) => switches.current.querySelector(`[data-test=${key}]`).focus()
  return (
    <>
      <div className="t l-pitch">
        <h1>Practise system design by building it.</h1>
        <p className="sub">Draw the architecture in 3D. Press Run. See what breaks at peak load, and fix it.</p>
        <div className="cta">
          <Link className="btn primary big" to={FIRST}>Start solving</Link>
          <Link className="btn big" to="/problems">Browse {PROBLEMS.length} problems</Link>
        </div>
      </div>
      <Flat d={result.d} />
      <div className="console" role="group" aria-label="Break this design">
        <div className="switches" ref={switches}>
          {SWITCHES.map(([key, label]) => (
            <button key={key} className="sw" type="button" role="switch" aria-checked={test === key} data-test={key} onClick={() => onTest(test === key ? null : key)}>
              <i aria-hidden="true" />
              {label}
            </button>
          ))}
          {fixedAny && <button className="reset" type="button" onClick={() => { onReset(); focus('traffic') }}>Start over</button>}
        </div>
        <p className={`l-verdict ${test ? (result.pass ? 'pass' : 'fail') : ''}`} aria-live="polite" aria-atomic="true">
          {result.head && <b><span aria-hidden="true">{result.pass ? '✓' : '✕'}</span> {result.head}</b>}
          <span>{result.text}</span>
        </p>
        {!result.pass && <button className="btn primary fix" type="button" onClick={() => { onFix(); focus(test) }}>Fix it</button>}
      </div>
    </>
  )
}

// Why three groups: the visitor finds their level, and each of the load balancer's arrows ends at one
export function Levels() {
  return (
    <>
      <div className="t head">
        <h2>Start where you are.</h2>
        <p className="sub">There is no single right answer: a design is judged only on whether it meets the requirements.</p>
        <Link className="all" to="/problems">Browse all {PROBLEMS.length} problems</Link>
      </div>
      {['easy', 'medium', 'hard'].map((level) => {
        const list = PROBLEMS.filter((p) => p.difficulty === level)
        return (
          <div key={level} className={`t group g-${level}`}>
            <h3 className={level}>{short(level)} <b>{list.length}</b></h3>
            <ul>
              {list.slice(0, 4).map((p) => (
                <li key={p.slug}><Link to={`/problems/${p.slug}`}>{short(p.title)}</Link></li>
              ))}
            </ul>
          </div>
        )
      })}
    </>
  )
}

// Why: the last screen asks for one thing and says what company names are doing here
export function Turn() {
  return (
    <>
      <div className="t">
        <h2>Your turn.</h2>
        <Link className="btn primary big" to={FIRST}>Solve your first problem</Link>
      </div>
      <footer>
        <Link to="/problems">Problems</Link>
        <Link to="/plan">Study plan</Link>
        <span>Company names appear in problems as examples. Not affiliated with any company named here.</span>
      </footer>
    </>
  )
}

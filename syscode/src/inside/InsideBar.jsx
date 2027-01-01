// Why this file: what stands with the drawing and the result: the choice of the test, what the colours mean, and the ways into a part
import { ABOUT_WEB_ADDRESS, namedIn, STATE_WORDS, testTitle, WEB_ADDRESS } from './read.js'
import './inside.css'

export function TestChoice({ inside }) {
  // Why the same words with one test or many: the states of the parts belong to one test, and the reader must see which
  if (inside.tests.length < 2)
    return (
      <span className="in-test">
        <span>Parts show this test:</span> <b>{testTitle(inside.test)}</b>
      </span>
    )
  return (
    <label className="in-test">
      <span>Parts show this test (change it here):</span>
      <select value={inside.at} onChange={(e) => inside.choose(Number(e.target.value))}>
        {inside.tests.map((test, i) => (
          <option key={i} value={i}>
            {testTitle(test)}
          </option>
        ))}
      </select>
    </label>
  )
}

// under the drawing's tools; after a change it says why the states are gone
export function InsideBar({ inside }) {
  if (!inside) return null
  if (inside.stale) {
    return (
      <p className="in-bar quiet" role="status">
        You changed the design after the run, so the parts no longer show how full they were. Run again to see it.
      </p>
    )
  }
  return (
    <div className="in-bar">
      <ul className="in-legend" aria-label="What the colours of the parts mean">
        {Object.entries(STATE_WORDS).map(([state, word]) => (
          <li key={state} className={`in-${state}`}>
            {word}
          </li>
        ))}
      </ul>
      <TestChoice inside={inside} />
    </div>
  )
}

// a link to each part that a sentence of the result names
export function PartLinks({ inside, words, tests }) {
  if (!inside || inside.stale) return null
  const named = namedIn(words, inside.parts)
  if (!named.length) return null
  return (
    <p className="in-links">
      {named.map((name) => (
        <button key={name} type="button" className="link" onClick={() => inside.open(name, tests)}>
          Look inside {name}
        </button>
      ))}
    </p>
  )
}

// in the result, under the verdict
export function LookInside({ inside }) {
  if (!inside || inside.stale) return null
  return (
    <div className="in-look">
      {/* Why here too: the states below are of one test, and the drawing with its choice may be out of sight */}
      <TestChoice inside={inside} />
      <button type="button" className="btn" onClick={() => inside.open()}>
        Look inside the parts
      </button>
      {inside.test.parts.map((part) => (
        <button key={part.name} type="button" className={`in-chip in-${part.state}`} onClick={() => inside.open(part.name)}>
          <b>{part.name}</b>
          {part.state && <span>{STATE_WORDS[part.state]}</span>}
        </button>
      ))}
      {inside.test.parts.some((part) => part.name === WEB_ADDRESS) && <p className="quiet in-about">{ABOUT_WEB_ADDRESS}</p>}
    </div>
  )
}

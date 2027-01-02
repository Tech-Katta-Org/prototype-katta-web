// Why this file: the short description (S24): a few sentences, examples, the calls, the rules and the numbers. Everything else waits in a fold
import { catalog } from '../canvas/catalog.js'
import { Fields } from './Endpoint.jsx'
import { Rich } from './Rich.jsx'
import { INSIDE_LIMITS } from './statement.js'
import { capLines, noteLines, numberLines, oneLine, rateLines, returned } from './sheet.js'

// Why seconds too: a rule such as "shows within 10 seconds" needs an example that waits that long, not a day
function after({ later_days: days, later_seconds: seconds }) {
  const [n, unit] = days ? [days, 'day'] : [seconds, 'second']
  return n && `${n} ${unit}${n === 1 ? '' : 's'}`
}

// Why the body on the request's own line: one example is then three short lines
function Example({ n, example }) {
  const { given, request, response, why } = example
  const later = after(example)
  return (
    <section className="example">
      <h3>Example {n}</h3>
      <div>
        {given && (
          <p>
            <Rich text={given} />
          </p>
        )}
        <p>
          <b>Input:</b> {later && `${later} later, `}
          <code>
            {request.method} {request.path}
            {request.body && ` ${oneLine(request.body)}`}
          </code>
        </p>
        <p>
          <b>Output:</b>{' '}
          <code>
            {response.status} {oneLine(response.body)}
          </code>
        </p>
        {why && (
          <p>
            <b>Why:</b> <Rich text={why} />
          </p>
        )}
      </div>
    </section>
  )
}

const Errors = ({ errors }) =>
  errors.map((e) => (
    <code key={`${e.status} ${e.code}`}>
      {e.status} {e.code}
    </code>
  ))

// Why the caller once when all calls have the same one: the reader draws each caller, but need not read it four times
function Api({ endpoints }) {
  const callers = (e) => e.calledBy.join(', ')
  const shared = new Set(endpoints.map(callers)).size === 1 && callers(endpoints[0])
  return (
    <>
      <h3>API</h3>
      {shared && <p className="who">Called by {shared}.</p>}
      <ul className="api">
        {endpoints.map((e) => (
          <li key={e.key}>
            <code className="line">{e.key}</code>
            <p>
              {e.title}
              {!shared && <span className="quiet">, from {callers(e)}</span>}
            </p>
            <p>
              {e.response.status}:{' '}
              {returned(e).map((name, i) => (
                <span key={name}>
                  {i > 0 && ', '}
                  <code>{name}</code>
                </span>
              ))}
            </p>
            {e.errors.length > 0 && (
              <p className="errs">
                <Errors errors={e.errors} />
              </p>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}

// Why one fold for all calls: whoever needs one field's limit opens it once and searches one place
function Details({ callers, endpoints, lld }) {
  return (
    <>
      <ul>
        {callers.map((c) => (
          <li key={c.id}>
            <b>{c.name}:</b> {c.description}
          </li>
        ))}
      </ul>
      {/* Why two texts: LLD's main.py checks every request; the judge of a drawing hands it to the code unchecked */}
      {lld ? (
        <p>
          A missing field or one of the wrong type is refused with <code>422</code> before your code runs.
        </p>
      ) : (
        <p>
          Nothing is checked before your code runs: a missing or wrong value is yours to refuse. What comes in the address (query and path) is text: <code>int(...)</code> makes it a number.
        </p>
      )}
      {endpoints.map((e) => (
        <section key={e.key} className="endpoint">
          <h3>
            <code>{e.key}</code>
          </h3>
          {/* Why: LLD's list says "a request marked safe to retry", so the mark must be on the page. A GET is safe anyway */}
          {e.safeToRetry && e.method !== 'GET' && <p>Safe to retry.</p>}
          <h4>Request</h4>
          {e.request.length ? <Fields rows={e.request} /> : <p>Nothing to send.</p>}
          <h4>Response {e.response.status}</h4>
          <Fields rows={e.response.rows} />
          {e.errors.length > 0 && (
            <>
              <h4>Errors</h4>
              <ul>
                {e.errors.map((x) => (
                  <li key={`${x.status} ${x.code}`}>
                    <code>
                      {x.status} {x.code}
                    </code>{' '}
                    <Rich text={x.when} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      ))}
    </>
  )
}

// Why keyed by the mode: HLD starts with the numbers open and LLD with the fields, also after a switch
export function Sheet({ description, mode }) {
  const { sheet, endpoints, callers, caps } = description
  const lld = mode === 'lld'
  return (
    <>
      <p>
        <Rich text={sheet.brief} />
      </p>
      {sheet.examples.map((example, i) => (
        <Example key={i} n={i + 1} example={example} />
      ))}
      <Api endpoints={endpoints} />
      <details key={`fields ${mode}`} className="fold" open={lld}>
        <summary>Fields and errors</summary>
        <div>
          <Details callers={callers} endpoints={endpoints} lld={lld} />
        </div>
      </details>
      {/* Why only with the new judge: the old pages have a card for it. Why open: no design is accepted without it */}
      {sheet.company && mode === 'engine' && (
        <details className="fold" open>
          <summary>{sheet.company.name}</summary>
          <div>
            <ul className="bullets">
              {sheet.company.says.map((line) => (
                <li key={line}>
                  <Rich text={line} />
                </li>
              ))}
            </ul>
            <pre className="howcode">{sheet.company.call.trim()}</pre>
          </div>
        </details>
      )}
      <h3>Rules</h3>
      <ol className="bullets">
        {sheet.rules.map((rule) => (
          <li key={rule}>
            <Rich text={rule} />
          </li>
        ))}
      </ol>
      <details key={`numbers ${mode}`} className="fold" open={!lld}>
        <summary>Constraints</summary>
        <div>
          <ul className="bullets">
            {numberLines(mode === 'engine' ? { ...description, targets: null, holds: null } : description).map((line) => (
              <li key={line}>{line}</li>
            ))}
            {/* what the new judge breaks, in the place of the old one's sums */}
            {/* Why the seconds here: the new judge fails a design that is not well again in this time, and only a failed verdict said it */}
            {mode === 'engine' && (
              <li>
                While requests come, machines stop, services fail and messages arrive twice.{description.targets?.recoverWithinS ? ` After something breaks, the design has ${description.targets.recoverWithinS} seconds to be well again.` : ''} No answered write may be lost, unless a rule allows it.
              </li>
            )}
            <li>{INSIDE_LIMITS}</li>
          </ul>
        </div>
      </details>
      {noteLines(description).length > 0 && (
        <details className="fold">
          <summary>Notes on traffic and data</summary>
          <div>
            <ul className="bullets">
              {noteLines(description).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        </details>
      )}
      {/* Why not on the new judge: these numbers are the old one's, and a part there has its own settings */}
      {caps && mode !== 'engine' && (
        <details className="fold">
          <summary>Limits per part</summary>
          <div>
            <ul className="bullets">
              {capLines(caps).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            {/* why under the counts: how many is only half of a size, the other half is what one does */}
            <h4>What each can do</h4>
            <ul className="bullets">
              {rateLines(description.unitRates, (block) => catalog.byId.get(block)?.title ?? block).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        </details>
      )}
    </>
  )
}

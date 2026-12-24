import { Rich } from './Rich.jsx'
import { count } from './statement.js'

// Why a list and not a table: the statement panel is narrow
function Fields({ rows }) {
  return (
    <ul className="fields">
      {rows.map((r) => (
        <li key={`${r.where} ${r.name}`}>
          <code>{r.name}</code>
          <em>{[r.type, r.where !== 'body' && r.where, r.optional && 'optional'].filter(Boolean).join(', ')}</em>
          {(r.description || r.limits.length > 0) && (
            <span>
              <Rich text={[r.description, r.limits.join(', ')].filter(Boolean).join('. ')} />
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}

// Why everything a client sees: a design is judged on these calls, their traffic and their limits
export function Endpoint({ ep }) {
  return (
    <section className="endpoint">
      <h3>
        {ep.title}
        {ep.p99Ms && <small>{count(ep.p99Ms)} ms p99</small>}
      </h3>
      <code className="line">
        {ep.method} {ep.path}
      </code>
      <p className="who">
        {ep.calledBy.length > 0 && `Called by ${ep.calledBy.join(', ')}. `}
        {ep.share} of requests, {count(ep.rps)} a second.
      </p>
      <h4>Request</h4>
      {ep.request.length ? <Fields rows={ep.request} /> : <p>Nothing to send.</p>}
      <h4>Response {ep.response.status}</h4>
      <Fields rows={ep.response.rows} />
      {ep.errors.length > 0 && (
        <>
          <h4>Errors</h4>
          <ul>
            {ep.errors.map((e) => (
              <li key={`${e.status} ${e.code}`}>
                <code>
                  {e.status} {e.code}
                </code>{' '}
                <Rich text={e.when} />
              </li>
            ))}
          </ul>
        </>
      )}
      {ep.rules.length > 0 && (
        <>
          <h4>Rules</h4>
          <ul className="bullets">
            {ep.rules.map((rule) => (
              <li key={rule}>
                <Rich text={rule} />
              </li>
            ))}
          </ul>
        </>
      )}
      {ep.examples.length > 0 && (
        <details className="fold">
          <summary>Examples</summary>
          <div>
            {ep.examples.map((x, i) => (
              <div key={i}>
                {x.name && <p>{x.name}</p>}
                <pre>{x.request}</pre>
                <pre>{x.response}</pre>
              </div>
            ))}
          </div>
        </details>
      )}
    </section>
  )
}

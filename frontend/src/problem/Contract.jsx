// Contract: the table of functions the design must provide, in the problem's Description (FRONTEND.md 4.3, 6). Each row says who
// calls the function, how much of the traffic it takes and the latency it is held to. A function no service file defines yet is
// red (and says so in words, since colour alone is not enough); it turns normal as soon as a file defines it. The check reads
// the files in the browser, so it follows the typing and needs no run.
import { Fragment } from 'react'
import { contractStatus } from './files.js'
import { hasLld } from './lld.js'

// K5: `paths` are the live path rows (pathCheck.js functionPaths, by function name); hovering a row lights its route on the canvas (`onHover` gets the row, then
// null), and the ✗ button selects the part where the path stops (`onStop`). Without rows (the core still loading, no canvas) the column is left out.
export const Contract = ({ judge, files, servicePaths, paths = [], onHover, onStop }) => {
  if (!judge || !Array.isArray(judge.functions) || judge.functions.length === 0) return null
  const clientTitle = new Map((judge.clients || []).map((c) => [c.id, c.title]))
  const rows = contractStatus(judge, files, servicePaths)
  const pathOf = new Map(paths.map((p) => [p.name, p]))
  const showPath = pathOf.size > 0
  // Why mouse and focus both: a keyboard reader tabbing through the ✗ buttons sees the same route light up as a mouse reader
  // Why a second table: a problem with endpoints is read as routes (method, path, request, response, errors), not as function calls
  const lld = hasLld(judge)
  const hover = (p) => (onHover ? { onMouseEnter: () => onHover(p), onMouseLeave: () => onHover(null) } : {})
  return (
    <section data-testid="contract">
      <h2>{lld ? 'Endpoints' : 'Functions to build'}</h2>
      <p className="muted small">{lld ? 'Write each endpoint in a server file. A red one is not defined yet.' : 'Write each function in a service file. A red one is not defined yet.'}{showPath ? ' Path checks the canvas as you draw: hover a row to see its route.' : ''}</p>
      <table className="contract">
        <thead>
          <tr><th>{lld ? 'Endpoint' : 'Function'}</th><th>Called by</th><th>Traffic</th><th>{lld ? 'Time limit' : 'Target'}</th></tr>
        </thead>
        <tbody>
          {rows.map((fn) => {
            const p = pathOf.get(fn.name)
            // Why the Path sits on its own full-width row under the function, not in a fifth column: a route like "Web app → API gateway →
            // Orders service → orders_db" made the panel scroll sideways at its default 38% width; a row spanning the table lets it wrap.
            // Hovering either row lights the route, so the pair still reads as one function.
            const rowHover = p ? hover(p) : {}
            const cls = fn.defined ? '' : 'missing'
            return (
            <Fragment key={fn.name}>
            <tr className={`${cls}${showPath ? ' has-path' : ''}`} data-defined={fn.defined ? 'yes' : 'no'} {...rowHover}>
              <td>
                {lld
                  ? <><code>{fn.http.method.toUpperCase()} {fn.http.path}</code><div className="muted small">{fn.name}</div></>
                  : <><code>{fn.name}({(fn.params || []).join(', ')})</code>{fn.returns && <div className="muted small">returns {fn.returns}</div>}</>}
                {!fn.defined && <div className="small">Not defined yet</div>}
              </td>
              <td>{clientTitle.get(fn.client) || fn.client}</td>
              <td>{Math.round(fn.share * 100)}%</td>
              <td>{fn.latencyMs} ms</td>
            </tr>
            {lld && (
              <tr className={`ep-row ${cls}`} {...rowHover}>
                <td colSpan={4}><EndpointFields fn={fn} types={judge.types} /></td>
              </tr>
            )}
            {showPath && (
              <tr className={`path-row ${cls}`} {...rowHover}>
                <td colSpan={4} className={`path-cell ${p && p.ok ? 'path-ok' : 'path-bad'}`} data-testid="path-cell">
                  <span className="path-label">Path </span>{p && <PathCell p={p} onHover={onHover} onStop={onStop} />}
                </td>
              </tr>
            )}
            </Fragment>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}

// What goes in and out of one endpoint, as small labelled lines under its row: the request fields, the response fields and the errors with their status
const EndpointFields = ({ fn, types }) => {
  const fields = fn.returns && types && types[fn.returns] ? Object.entries(types[fn.returns]).map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`) : []
  const errors = Array.isArray(fn.http.errors) ? fn.http.errors : []
  return (
    <dl className="ep-fields small">
      <dt>Request</dt>
      <dd>{(fn.params || []).length ? fn.params.join(', ') : 'no fields'}</dd>
      <dt>Response {Number.isFinite(fn.http.status) ? fn.http.status : 200}</dt>
      <dd>{fn.returns ? `${fn.returns}${fields.length ? ` (${fields.join(', ')})` : ''}` : 'no body'}</dd>
      <dt>Errors</dt>
      <dd>{errors.length ? errors.map((e) => `${e.status} ${e.code}`).join(', ') : 'none'}</dd>
    </dl>
  )
}

// One Path cell: ✓ and the route in the reader's names, or ✗ and the one reason, as a button that selects the part where the path stops. Why words beside the
// mark: colour and a symbol alone are not enough (the same rule as the red "Not defined yet").
const PathCell = ({ p, onHover, onStop }) => {
  if (p.ok) return <span><span aria-hidden="true">✓ </span><span className="sr-only">Reaches what it needs: </span>{p.route}</span>
  const label = <><span aria-hidden="true">✗ </span><span className="sr-only">Not carried: </span>{p.reason}</>
  if (!p.stopAt || !onStop) return <span>{label}</span>
  return (
    <button type="button" className="link-btn path-stop" onClick={() => onStop(p.stopAt)} onFocus={onHover ? () => onHover(p) : undefined} onBlur={onHover ? () => onHover(null) : undefined} title="Select the part where the path stops">
      {label}
    </button>
  )
}

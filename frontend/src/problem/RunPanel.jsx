// RunPanel: what the last Run found. The same result also colours the canvas (CanvasEditor); this lists the issues and
// lets a click jump to the part or arrow an issue is about.
import { Loading } from '../ui.jsx'

const ms = (v) => (v === null || v === undefined ? 'overloaded' : `${Math.round(v * 10) / 10} ms`)

// the text for a failed run: the API's own words for a refused canvas, and a clear wait time for the rate limit (429)
export const runErrorText = (err) => {
  if (err && err.status === 429) return err.retryAfter ? `Try again in ${err.retryAfter} s` : 'Try again in a moment'
  return (err && err.error) || 'The run failed'
}

export const RunPanel = ({ run, doc, onSelect }) => {
  if (run.phase === 'idle') return null
  if (run.phase === 'running') return <div className="run-panel"><Loading what="Running" /></div>
  if (run.phase === 'error') return <div className="run-panel"><p className="error" role="alert">{runErrorText(run.error)}</p></div>

  const { issues, clients } = run.result
  const nodeIds = new Set(doc.nodes.map((n) => n.id))
  const open = (issue) => {
    if (issue.edge) onSelect({ type: 'edge', from: issue.edge.from, to: issue.edge.to })
    else if (issue.node && nodeIds.has(issue.node)) onSelect({ type: 'node', id: issue.node })
  }
  return (
    <div className="run-panel" data-testid="run-panel">
      {Object.entries(clients).map(([id, c]) => (
        <p key={id} className="small">
          <strong>{doc.nodes.find((n) => n.id === id)?.label || id}</strong>: read {ms(c.readMs)}, write {ms(c.writeMs)}
        </p>
      ))}
      {issues.length === 0 ? (
        <p className="small ok-text">No issues found.</p>
      ) : (
        <ul className="issues">
          {issues.map((issue, i) => (
            <li key={i}>
              <button className="issue" onClick={() => open(issue)}>
                <span className={`sev sev-${issue.severity}`}>{issue.severity}</span>
                {issue.message}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// Trace: the "Trace" sub-tab of the Test Result console (FRONTEND.md 7.2). For a visible correctness test, each step with the requests it caused: the path through the parts and
// every operation (call, read by key, index or scan, write, cache hit or miss, publish, outside call) in the order it happened. It reads the trace Run records in the worker;
// a Submit has none (a hidden input's trace would show what it does), and a hidden test is never listed.
import { useMemo, useState } from 'react'
import { MARKS, requestsOf, traceTests } from './trace.js'

// One request: the function that was run, the route as a chain of part names, then its operations. Each operation has a mark and its words, so its type is not told by colour alone.
const Request = ({ req, nameOf }) => (
  <li className={`tr-req ${req.ok ? '' : 'tr-fail'}`}>
    <p className="small">
      <code>{nameOf(req.part)}.{req.fn}</code> <span className="muted">{req.kind === 'call' ? 'called' : req.kind}</span>
      {!req.ok && <span className="bad-text"> ✗ raised an error</span>}
    </p>
    <p className="tr-path small" aria-label={`Path: ${req.path.map(nameOf).join(', then ')}`}>
      {req.path.map((p, i) => (
        <span key={i}>{i > 0 && <span className="muted" aria-hidden="true"> → </span>}<span className="tr-part">{nameOf(p)}</span></span>
      ))}
    </p>
    {req.ops.length > 0 && (
      <ol className="tr-ops">
        {req.ops.map((o, i) => (
          <li key={i} className={`tr-op op-${o.kind}`}>
            <span className="tr-mark" aria-hidden="true">{MARKS[o.kind] || MARKS.other}</span> {req.events[i].part !== req.part ? <span className="muted">{nameOf(req.events[i].part)}: </span> : null}{o.text}
          </li>
        ))}
      </ol>
    )}
  </li>
)

// `stems` maps a file's stem (what the trace names a part by) to the part's label on the canvas; a name it does not know (an outside service, a topic) is shown as it is
export const Trace = ({ result, stems }) => {
  const tests = useMemo(() => traceTests(result), [result])
  const [pick, setPick] = useState(null)
  const current = tests.find((x) => x.id === pick) || tests.find((x) => x.status === 'failed') || tests[0] || null
  if (!current) return <div className="trace-view" data-testid="trace"><p className="muted small">The trace of each step appears here after a Run that judges your code.</p></div>
  const nameOf = (stem) => stems.get(stem) || stem
  const { trace } = current
  const groups = tests.reduce((acc, x) => ((acc[x.group] = acc[x.group] || []).push(x), acc), {})
  return (
    <div className="trace-view" data-testid="trace">
      <label>
        <span className="small muted">Test </span>
        <select value={current.id} onChange={(e) => setPick(e.target.value)} aria-label="Test to trace">
          {Object.entries(groups).map(([g, list]) => (
            <optgroup key={g} label={g === 'generic' ? 'Generic' : 'Problem'}>
              {list.map((x) => <option key={x.id} value={x.id}>{x.title}{x.status === 'failed' ? ' (failed)' : ''}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      {trace.dropped > 0 && <p className="small muted">The trace was cut: {trace.dropped} more operations are not shown.</p>}
      <ol className="tr-steps">
        {trace.steps.map((s, i) => {
          const reqs = requestsOf(trace, i)
          return (
            <li key={i} className="tr-step">
              <p className="small"><span className="muted">Step {i + 1}:</span> <code>{s.label || '(step)'}</code></p>
              {reqs.length === 0 ? <p className="muted small">No requests: this step only checks.</p> : <ol className="tr-reqs">{reqs.map((r) => <Request key={r.root} req={r} nameOf={nameOf} />)}</ol>}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

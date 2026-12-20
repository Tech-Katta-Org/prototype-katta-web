// CallGuide: the small "How to call" box under the code screen's tabs (first-user test, pain 1). Closed, it is the old "can call: ..." line; open, it lists the
// exact call to write for each part this file may reach, and the few calls any file may use. Why a box that opens: a reader who knows the calls should not pay
// for the lines every time, and one who does not has them one click away.
import { useMemo } from 'react'
import { ALWAYS, callExamples } from './callGuide.js'

export const CallGuide = ({ calls, layout, path, files, externals }) => {
  // the lines are worked out once per change of the canvas or the files, not per keystroke elsewhere
  const examples = useMemo(() => callExamples({ layout, path, files, externals }), [layout, path, files, externals])
  return (
    <details className="call-guide small" data-testid="call-guide">
      <summary>
        <span className="call-guide-title">How to call</span>
        <span className="muted" data-testid="lld-calls">can call: {calls.length ? calls.join(', ') : 'nothing'}</span>
      </summary>
      <div className="call-guide-body">
        {examples.length === 0 && <p className="muted">No arrow leaves this part yet. Draw one on the canvas to a database, a cache or a service, then its calls show here.</p>}
        {examples.map((e) => (
          <div key={e.name} className="call-guide-row">
            <span className="call-guide-name">{e.name} <span className="muted">({e.kind})</span></span>
            {e.lines.map((l) => <code key={l}>{l}</code>)}
          </div>
        ))}
        <div className="call-guide-row">
          <span className="call-guide-name">Any file</span>
          {ALWAYS.map((a) => <code key={a.code} title={a.note}>{a.code}</code>)}
        </div>
        <p className="muted call-guide-note">Parts talk over the network, so you call them by name; you do not import them.</p>
      </div>
    </details>
  )
}

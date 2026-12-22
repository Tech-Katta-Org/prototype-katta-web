// HldPanes: the three places the page shows the HLD judge's answers: the console's Test Result pane (a Run), the left panel's Result tab (a Submit) and its Submissions tab
// (the newest Submit). Each only chooses what to say for the state the useHld hook is in and hands a finished result to HldResult, so the wording of waiting, failing and
// "not yet" lives in one file. Props `doc`, `catalog`, `roles`, `onSelect` are the canvas and its part naming, as for HldResult.
// Why a result is named from the canvas it was sent with (`run.doc`, `submit.doc`, `latestDoc`): deleting a part afterwards must not turn its name into an id or
// renumber the others. The live `doc` only says which parts can still be selected.
import { Loading } from '../../ui.jsx'
import { HldResult } from './HldResult.jsx'
import { SUBMIT_LIMITS_TEXT } from './submitText.js'

// "12 Dec, 14:05" for when a Submit was stored; empty when the server gave no usable date
const when = (iso) => {
  const d = iso ? new Date(iso) : null
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''
}

// What the console shows for a Run. Why a hint while idle: the first step is to draw what serves the callers, and Run checks it against the visible tests.
export const HldRunPane = ({ run, stale = false, doc, catalog, roles, onSelect, hasParts }) => {
  if (run.phase === 'idle') {
    return <p className="muted small">{hasParts ? 'The canvas starts with the apps that call your system. Add the parts that serve them, connect them, then Run.' : 'Run your design to see results here.'}</p>
  }
  if (run.phase === 'running') return <div className="result"><Loading what="Judging your design" /></div>
  if (run.phase === 'error') return <div className="result"><p className="error" role="alert">Run could not finish: {(run.error && run.error.message) || 'the judge stopped'}. Try again.</p></div>
  return (
    <>
      {stale && <p className="note small hld2-stale" data-testid="run-stale">You changed the design since this Run. Run again to judge the new one.</p>}
      <HldResult result={run.result} doc={run.doc ?? doc} liveDoc={doc} catalog={catalog} roles={roles} onSelect={onSelect} />
    </>
  )
}

// The Result tab: a Submit in flight, its answer, or (before any Submit this visit) the reader's newest one read from the server.
export const HldResultTab = ({ hld, signedIn, doc, catalog, roles, onSelect, judged = null }) => {
  if (!signedIn) return <p className="muted">Sign in to submit. Run works without an account.</p>
  const s = hld.submit
  if (s.phase === 'waiting') {
    return (
      <div className="result-wait" role="status" data-testid="submit-wait">
        <Loading what="Judging your design on the server" />
        <p className="muted small">Submit runs every test, so it takes a little longer than Run.</p>
      </div>
    )
  }
  if (s.phase === 'error') return <p className="error" role="alert" data-testid="submit-error">{s.message}</p>
  if (s.phase === 'done') {
    return (
      <>
        {hld.submitStale && <p className="note small" data-testid="submit-stale">You changed the design after this Submit. The result below is for the design you sent.</p>}
        <HldResult result={s.result} submitted doc={s.doc ?? doc} liveDoc={doc} catalog={catalog} roles={roles} onSelect={onSelect} />
      </>
    )
  }
  const l = hld.latest
  if (l.state === 'ready' && l.result) {
    return (
      <>
        <p className="muted small" data-testid="submit-last">Your last Submit for HLD{l.submission && when(l.submission.createdAt) ? `, ${when(l.submission.createdAt)}` : ''}.</p>
        <HldResult result={l.result} submitted doc={hld.latestDoc ?? doc} liveDoc={doc} catalog={catalog} roles={roles} onSelect={onSelect} />
      </>
    )
  }
  return (
    <>
      <p className="muted">Submit your design to see the judge's verdict here.</p>
      <p className="muted small" data-testid="submit-extra">Submit also runs the hidden tests, such as {judged?.busy ? `${judged.busy} × the peak` : 'a day well above the peak'} and a whole zone going down, and shows the numbers as bands. {SUBMIT_LIMITS_TEXT}</p>
    </>
  )
}

// The Submissions tab. Why only the newest: the Submit routes keep a history but give out the newest alone (GET .../hld/submissions/latest), so the tab says so.
export const HldSubmissionsTab = ({ hld, signedIn }) => {
  if (!signedIn) return <p className="muted">Sign in to see your submissions.</p>
  const l = hld.latest
  if (l.state === 'loading' || l.state === 'idle') return <Loading what="Reading your submissions" />
  if (l.state === 'error') return <p className="error" role="alert">Could not read your submissions.</p>
  if (!l.submission) return <p className="muted">No Submit for HLD yet.</p>
  const passed = l.submission.passed === true
  return (
    <div data-testid="hld2-submissions">
      <p>
        <span className={passed ? 'ok-text' : 'error'}>{passed ? '✓' : '✗'}</span> {l.result ? l.result.verdictTitle : l.submission.verdict}{' '}
        <span className="muted small">{when(l.submission.createdAt)}</span>
      </p>
      <p className="muted small">Only your newest Submit for HLD is listed here.</p>
    </div>
  )
}

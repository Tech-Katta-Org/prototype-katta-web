// SendPanel: "Send a request" (21-JUDGE-REWRITE.md section 5): pick an endpoint, edit its example, press Send; the answer, the path part by part and what
// the reader's code printed. It only draws: the state is useLldSend.js, the words send.js.
import { useMemo } from 'react'
import { endpointKey, pathRows, prettyBody, statusTone } from './send.js'
import { isStale } from './sent.js'
import { errorLine, plainWords } from './view.js'
import { Where } from './LldResult.jsx'

// How many log lines and hops one reply draws. Why bounded: a loop may print 200 lines or call a store hundreds of times
const MAX_ROWS = 60

const Reply = ({ reply, say, canOpen, onOpen }) => {
  if (!reply.ok) {
    return (
      <>
        <p className="error">The request did not run: {reply.stage === 'wiring' ? 'the code and the drawing do not match.' : 'a file does not build.'}</p>
        <ul className="errlist">
          {reply.errors.map((e, i) => (
            <li key={i}>
              {e.file && <><Where file={e.file} line={e.line} can={canOpen(e.file)} onOpen={onOpen} />: </>}
              <span className="msg">{say(errorLine({ ...e, file: null, kind: null }))}</span>
            </li>
          ))}
        </ul>
      </>
    )
  }
  const trace = reply.trace
  const response = trace?.response
  const rows = pathRows(trace)
  const logs = trace?.logs || []
  return (
    <>
      {reply.notWritten && <p className="small">The handler of this request is still empty. Write it, then Send again.</p>}
      {response && <pre className="lld2-logs" aria-label="Response body">{prettyBody(response.body)}</pre>}
      {trace?.error && (
        <p className="lld2-error">
          {trace.error.file && <><Where file={trace.error.file} line={trace.error.line} can={canOpen(trace.error.file)} onOpen={onOpen} />: </>}
          <code>{trace.error.kind}: {say(trace.error.message)}</code>
        </p>
      )}
      {reply.problems && reply.problems.length === 0 && <p className="small ok-text">✓ Matches the description.</p>}
      {reply.problems && reply.problems.length > 0 && (
        <div className="small">
          <p className="warn-text">Does not match the description:</p>
          <ul>{reply.problems.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
      )}
      {response?.status_code === 422 && <p className="small muted">main.py refused it: the request does not fit the description. None of your code ran.</p>}
      <h5>Path</h5>
      <ol className="lld2-path" aria-label="Path through your design">
        {rows.slice(0, MAX_ROWS).map((r, i) => (
          <li key={i} className={r.failed ? 'failed' : undefined}>
            <code>{say(r.part)}</code> <span>{say(r.operation)}</span> {r.outcome && r.outcome !== 'ok' && <strong>{r.outcome}</strong>}
            {r.sql && <code className="lld2-sql">{r.sql}</code>}
          </li>
        ))}
      </ol>
      {rows.length > MAX_ROWS && <p className="small muted">{rows.length - MAX_ROWS} more steps not shown.</p>}
      {logs.length > 0 && (
        <>
          <h5>Printed by your code</h5>
          <pre className="lld2-logs" aria-label="Printed by your code">{logs.slice(0, MAX_ROWS).join('\n')}</pre>
        </>
      )}
      {reply.background.length > 0 && (
        <details>
          <summary>Ran on its own since the last send ({reply.background.length})</summary>
          <ul className="lld2-path">
            {reply.background.slice(0, 20).map((t, i) => <li key={i}><code>{say(pathRows(t).map((r) => r.part).join(' → '))}</code>{t.error && <strong> {t.error.kind}: {say(t.error.message)}</strong>}</li>)}
          </ul>
        </details>
      )}
    </>
  )
}

// One sent request and its reply. Why only the newest is open: the older ones are for looking back
const Entry = ({ entry, open, stale, say, canOpen, onOpen }) => {
  const status = entry.reply?.trace?.response?.status_code
  return (
    <li className="try-answer">
      <details open={open || undefined}>
        <summary>
          <span className={`try-status ${statusTone(status)}`}>{status ?? 'no answer'}</span> <code>{entry.request.method} {entry.request.path}</code>
          {stale && <span className="muted small"> · from before your last edit</span>}
        </summary>
        {entry.fresh && <p className="small warn-text" role="status">{entry.fresh}</p>}
        {entry.request.body !== undefined && <p className="small muted">Sent <code>{prettyBody(entry.request.body, 400)}</code></p>}
        {entry.failed ? <p className="error">{entry.failed}</p> : <Reply reply={entry.reply} say={say} canOpen={canOpen} onOpen={onOpen} />}
      </details>
    </li>
  )
}

// `send` is useLldSend's; `files` and `canvas` are what the design is now, to mark old replies
export const SendPanel = ({ send, files, canvas, names, canOpen, onOpen, onSend }) => {
  const say = (text) => plainWords(text, names)
  // Why here and once per change of files: every reply of one world shares its input, so this compares each file once
  const stale = useMemo(() => send.replies.map((r) => isStale(r.sent, files, canvas)), [send.replies, files.files, canvas]) // eslint-disable-line react-hooks/exhaustive-deps
  const changed = useMemo(() => isStale(send.kept.current, files, canvas), [send.replies, files.files, canvas]) // eslint-disable-line react-hooks/exhaustive-deps
  // Why caught here: Ctrl or Cmd + Enter is Submit on this page, which must not happen from the request box, where it means Send
  const onKey = (e) => {
    if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey)) return
    e.preventDefault()
    e.stopPropagation()
    onSend()
  }
  return (
    <div className="lld2-send" data-testid="lld-send">
      <form className="lld2-form" onSubmit={(e) => { e.preventDefault(); onSend() }}>
        <label className="field">
          <span className="small muted">Request</span>
          <select value={send.picked} onChange={(e) => send.pick(e.target.value)}>
            {send.endpoints.map((e) => <option key={endpointKey(e)} value={endpointKey(e)}>{e.title} ({endpointKey(e)})</option>)}
          </select>
        </label>
        <label className="field">
          <span className="small muted">Edit the request, then Send (Ctrl/Cmd + Enter)</span>
          <textarea className="lld2-request" rows={6} spellCheck={false} value={send.text} onChange={(e) => send.edit(e.target.value)} onKeyDown={onKey} />
        </label>
        <div className="try-controls">
          <button type="submit" className="btn sm" disabled={send.busy}>{send.busy ? 'Sending…' : 'Send'}</button>
          <button type="button" className="btn ghost sm" onClick={send.reset} disabled={send.busy}>Reset data</button>
          {send.edited && <button type="button" className="btn ghost sm" onClick={send.restore}>Back to the example</button>}
        </div>
        <p className="small muted">Runs here in your browser, through main.py. Data stays between sends. Each send happens one second after the one before.</p>
        {send.note && <p className="small" role="status" data-testid="lld-send-note">{send.note}</p>}
        {changed && <p className="small warn-text" data-testid="lld-send-stale">You changed a file or the drawing. The next Send starts a fresh system, so earlier data goes.</p>}
      </form>
      <ul className="try-answers" aria-label="Replies, newest first" aria-live="polite">
        {send.replies.map((entry, i) => <Entry key={entry.n} entry={entry} open={i === 0} stale={stale[i]} say={say} canOpen={canOpen} onOpen={onOpen} />)}
      </ul>
    </div>
  )
}

// "Send a request": the reader's own request through main.py. The state is renovate's useLldSend, the rules its send.js
import { useMemo } from 'react'
import { endpointKey, pathRows, prettyBody, statusTone } from '@renovate/judge2/lld/send.js'
import { isStale } from '@renovate/judge2/lld/sent.js'
import { errorLine, plainWords } from '@renovate/judge2/lld/view.js'
import { Icon } from '../../shell/icons.jsx'
import { ErrorRows } from './Errors.jsx'
import { Where } from './Where.jsx'
import { loadingText, pathIn, sendNote } from './words.js'

// Why bounded: a loop may print hundreds of lines or call a store hundreds of times
const MAX_ROWS = 60

// Why a mark beside the number for 4xx and 5xx: a failed answer is never told by colour alone
const Status = ({ status }) => {
  const tone = statusTone(status)
  return (
    // Why "t-": a bare "warn" is the site's floating save warning, and would lift the chip out of its row
    <span className={`status t-${tone}`}>
      {(tone === 'bad' || tone === 'warn' || tone === 'muted') && <Icon name="x" />}
      {status ?? 'No answer'}
    </span>
  )
}

// Why from the trace: it is the request's time in the simulated world, the same on every computer
const timeText = (trace) => (Number.isFinite(trace?.end_ms - trace?.start_ms) ? `${trace.end_ms - trace.start_ms} ms` : '')

// Why a build failure reads apart: the request never ran, so there is no status, body or path to show
function Reply({ reply, say, pathOf, names, onOpen }) {
  if (!reply.ok)
    return (
      <>
        <p className="err">The request did not run: {reply.stage === 'wiring' ? 'the code and the drawing do not match.' : 'a file does not build.'}</p>
        <ErrorRows list={reply.errors.map((e) => ({ ...e, path: pathOf(e.file), message: errorLine({ ...e, file: null, kind: null }) }))} names={names} onOpen={onOpen} />
      </>
    )
  const { trace } = reply
  const rows = pathRows(trace)
  const logs = trace?.logs ?? []
  return (
    <>
      {reply.notWritten && <p>The handler of this request is still empty. Write it, then Send again.</p>}
      {trace?.response && (
        <pre className="code" aria-label="Response body" tabIndex={0}>
          {prettyBody(trace.response.body)}
        </pre>
      )}
      {trace?.error && (
        <p className="err">
          {trace.error.file && (
            <>
              <Where file={trace.error.file} path={pathOf(trace.error.file)} line={trace.error.line} onOpen={onOpen} />:{' '}
            </>
          )}
          <code>
            {trace.error.kind}: {say(trace.error.message)}
          </code>
        </p>
      )}
      {reply.problems?.length === 0 && (
        <p className="match">
          {/* Why "form" only: the judge checks the status and the shape of the answer here, never whether the values obey the rules */}
          <Icon name="check" /> The form of the answer is right. Rules are checked by Run.
        </p>
      )}
      {reply.problems?.length > 0 && (
        <div className="mismatch">
          <p>Does not match the description:</p>
          <ul>
            {reply.problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </div>
      )}
      {trace?.response?.status_code === 422 && <p className="quiet">main.py refused it: the request does not fit the description. None of your code ran.</p>}
      <h3>What each part did</h3>
      <ol className="hops" aria-label="Path through your design">
        {rows.slice(0, MAX_ROWS).map((row, i) => (
          <li key={i} className={row.failed ? 'failed' : undefined}>
            <b>{say(row.part)}</b>
            <span>{say(row.operation)}</span>
            {row.outcome && row.outcome !== 'ok' && <em>{row.outcome}</em>}
            {row.sql && (
              <pre className="code" tabIndex={0}>
                {row.sql}
              </pre>
            )}
          </li>
        ))}
      </ol>
      {rows.length > MAX_ROWS && <p className="quiet">{rows.length - MAX_ROWS} more steps not shown.</p>}
      {logs.length > 0 && (
        <>
          <h3>Printed by your code</h3>
          <pre className="code" tabIndex={0}>
            {logs.slice(0, MAX_ROWS).join('\n')}
          </pre>
        </>
      )}
      {reply.background?.length > 0 && (
        <details>
          <summary>Ran on its own since the last send ({reply.background.length})</summary>
          <ul className="hops">
            {reply.background.slice(0, 20).map((task, i) => (
              <li key={i}>
                <span>{say(pathRows(task).map((row) => row.part).join(' → '))}</span>
                {task.error && (
                  <em>
                    {task.error.kind}: {say(task.error.message)}
                  </em>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  )
}

// Why only the newest starts open: the older ones are for looking back
function Entry({ entry, open, stale, say, files, names, onOpen }) {
  const trace = entry.reply?.trace
  return (
    <li>
      <details open={open || undefined}>
        <summary>
          <Status status={trace?.response?.status_code} />
          <code>
            {entry.request.method} {entry.request.path}
          </code>
          <span className="quiet">{timeText(trace)}</span>
          {stale && <span className="stale">before your last edit</span>}
        </summary>
        <div className="detail">
          {entry.fresh && <p className="stale">{entry.fresh}</p>}
          {entry.request.body !== undefined && (
            <p className="quiet">
              Sent <code>{prettyBody(entry.request.body, 400)}</code>
            </p>
          )}
          {entry.failed ? (
            <p className="err" role="alert">
              {entry.failed}
            </p>
          ) : (
            <Reply reply={entry.reply} say={say} pathOf={(file) => pathIn(file, entry.sent, files)} names={names} onOpen={onOpen} />
          )}
        </div>
      </details>
    </li>
  )
}

// Why form and answers side by side when there is room: the request can be changed while its answer stays in view
export function Send({ send, load, files, canvas, names, onOpen, onStop }) {
  const say = (text) => plainWords(text, names)
  // Why once per change of files: every reply of one world shares its input, so each file is compared once
  const stale = useMemo(() => send.replies.map((r) => isStale(r.sent, files, canvas)), [send.replies, files.files, canvas])
  const changed = useMemo(() => isStale(send.kept.current, files, canvas), [send.replies, files.files, canvas])
  const newest = send.replies[0]
  // Why caught here: Ctrl or Cmd + Enter is Submit elsewhere on this page, and in this box it means Send
  const keys = (event) => {
    if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return
    event.preventDefault()
    event.stopPropagation()
    send.send()
  }
  const submit = (event) => {
    event.preventDefault()
    send.send()
  }
  return (
    <div className="send">
      <form onSubmit={submit}>
        <label>
          <span>Endpoint</span>
          {/* the site's own arrow: the browser's sits against the edge and differs on every system */}
          <span className="pick">
            <select value={send.picked} onChange={(event) => send.pick(event.target.value)}>
              {send.endpoints.map((e) => (
                <option key={endpointKey(e)} value={endpointKey(e)}>
                  {endpointKey(e)}: {e.title}
                </option>
              ))}
            </select>
            <Icon name="down" />
          </span>
        </label>
        {/* Why above the request box: below it, Send was out of sight in the panel on a laptop screen */}
        <div className="buttons">
          <button type="submit" className="btn primary" disabled={send.busy}>
            {send.busy ? 'Sending' : 'Send'}
          </button>
          {send.busy ? (
            <button type="button" className="tbtn quietbtn" onClick={onStop}>
              Stop
            </button>
          ) : (
            <button type="button" className="tbtn quietbtn" onClick={send.reset}>
              Start fresh
            </button>
          )}
          {send.edited && (
            <button type="button" className="link" onClick={send.restore}>
              Back to the example
            </button>
          )}
        </div>
        {send.note && (
          <p className="stale" role="status">
            {sendNote(send.note, send.endpoints.find((e) => endpointKey(e) === send.picked) ?? send.endpoints[0])}
          </p>
        )}
        <label>
          <span>Request: path, query and body</span>
          <textarea data-keys="send" rows={7} spellCheck={false} value={send.text} onChange={(event) => send.edit(event.target.value)} onKeyDown={keys} />
        </label>
        {changed && <p className="stale">You changed a file or the drawing. The next Send starts a fresh system.</p>}
        {send.busy && loadingText(load) && <p className="quiet">{loadingText(load)}. Your request is sent when it is ready.</p>}
        <p className="quiet small">Runs in your browser. Data stays between sends; each happens one second after the last.</p>
      </form>
      <div className="answers">
        {/* one short line, so a screen reader is told of the answer without reading all of it */}
        <p className="sr" role="status">
          {newest && !send.busy ? `Answer ${newest.reply?.trace?.response?.status_code ?? 'none'}` : ''}
        </p>
        {send.replies.length === 0 && <p className="quiet">The answer, its status and what each part did show here.</p>}
        <ul aria-label="Answers, newest first">
          {send.replies.map((entry, i) => (
            <Entry key={entry.n} entry={entry} open={i === 0} stale={stale[i]} say={say} files={files} names={names} onOpen={onOpen} />
          ))}
        </ul>
      </div>
    </div>
  )
}

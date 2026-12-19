// TryEndpoint: the "Try an endpoint" tab of the code screen's bottom panel. The reader picks an endpoint, edits an example request, presses Send, and sees what the
// code answered and which parts of the design it went through. It is a tool for looking, not a test: nothing here is judged or saved.
// The judge core keeps no memory between calls, so the tab keeps the list of steps (tryEndpoint.js) and sends all of them each time; the newest answer is on top.
import { useEffect, useMemo, useState } from 'react'
import { endpointsOf } from './lld.js'
import { partNames, plainText, nameTable } from './names.js'
import { MAX_STEPS, MOVES, MOVE_WORDS, addStep, exampleText, flushStep, isDuration, kindOf, moveStep, newestFirst, parseArgs, requestStep, restartStep, routeLabels, statusTone, stepTitle, stopErrors, touchedText } from './tryEndpoint.js'

// A place in a file as a button that opens it at the line; a file the workspace no longer has is plain text
const At = ({ file, line, files, onOpen }) => {
  if (!file) return null
  const text = line ? `${file}:${line}` : file
  return files.includes(file) ? <button type="button" className="loc" onClick={() => onOpen(file, line || undefined)}>{text}</button> : <span className="loc muted">{text}</span>
}

// One answer of the session: what came back, then how it got there
const Answer = ({ item, endpoints, names, files, onOpen, say, first }) => {
  const { n, step, answer: a } = item
  const kind = kindOf(step)
  const title = stepTitle(step, endpoints)
  if (!a) return null
  if (a.skipped) {
    return (
      <li className="try-answer try-skipped">
        <h4><span className="muted">Step {n}</span> {title}</h4>
        <p className="muted small">{say(a.message)}</p>
      </li>
    )
  }
  if (kind !== 'request') {
    return (
      <li className={`try-answer ${a.ok === false ? 'try-bad' : ''}`}>
        <h4><span className="muted">Step {n}</span> {title}</h4>
        {a.ok === false ? (
          <p className="small"><span className="try-status warn">Not done</span> {say(a.error && a.error.message)}</p>
        ) : (
          <p className="muted small">Done.</p>
        )}
      </li>
    )
  }
  const e = a.error
  return (
    <li className={`try-answer ${first ? 'try-newest' : ''}`} data-testid="try-answer">
      <h4>
        <span className={`try-status ${statusTone(a.status)}`} aria-label={`Status ${a.status}`}>{a.status}</span>{' '}
        <code>{a.method && a.path ? `${a.method} ${a.path}` : title}</code> <span className="muted small">Step {n}</span>
      </h4>
      {a.body !== null && a.body !== undefined && <pre className="out try-body" aria-label="Body">{JSON.stringify(a.body, null, 2)}</pre>}
      {a.problems && a.problems.length > 0 && (
        <ul className="try-problems" aria-label="Problems with this answer">
          {a.problems.map((p, i) => <li key={i}>{say(p)}</li>)}
        </ul>
      )}
      {e && (
        <p className="small try-error">
          <strong>{e.type}</strong>{e.message ? `: ${say(e.message)}` : ''} <At file={e.file} line={e.line} files={files} onOpen={onOpen} />
        </p>
      )}
      {a.route && a.route.length > 0 && <p className="small try-route"><span className="muted">Went through</span> {routeLabels(a.route, names)}</p>}
      <p className="small muted">{touchedText(a)}</p>
      {a.log && (
        <details>
          <summary>Log</summary>
          <pre className="out log">{a.log}</pre>
        </details>
      )}
    </li>
  )
}

// `onTry(steps)` runs the whole list and resolves with the core's reply; `view` is the file list's state (which endpoints are written)
export const TryEndpoint = ({ judge, doc, files, catalog, roles, view, onTry, onOpen }) => {
  const endpoints = useMemo(() => endpointsOf(judge), [judge])
  const names = useMemo(() => partNames(doc, catalog, roles), [doc, catalog, roles])
  const table = useMemo(() => nameTable(names, roles), [names, roles])
  const say = (text) => plainText(text, table)
  const filePaths = Object.keys(files.files || {})

  const [pick, setPick] = useState('')
  const [text, setText] = useState('')
  const [custom, setCustom] = useState('')
  const [steps, setSteps] = useState([])
  // what the last send gave: { phase: 'idle' | 'running' | 'done' | 'error', reply, message }
  const [out, setOut] = useState({ phase: 'idle' })
  const [note, setNote] = useState('')

  // the first endpoint is picked when the judge file arrives, and a pick that is gone (another problem) falls back to it
  const current = endpoints.find((e) => e.name === pick) || endpoints[0] || null
  useEffect(() => {
    if (current && current.name !== pick) setPick(current.name)
  }, [current, pick])
  // the box starts from the example of the endpoint picked; it is the reader's own after that, until they pick another
  useEffect(() => {
    if (current) setText(exampleText(current, judge))
  }, [current && current.name, judge]) // eslint-disable-line react-hooks/exhaustive-deps

  const busy = out.phase === 'running'
  const written = (name) => {
    const row = view && view.endpoints.find((r) => r.ep.name === name)
    return !row || row.written
  }

  // Why every step replays the whole list: the core is stateless, so a new answer needs the world the earlier steps made
  const send = async (step) => {
    const added = addStep(steps, step)
    if (added.error) return setNote(added.error)
    setNote('')
    setSteps(added.steps)
    setOut({ phase: 'running' })
    try {
      const reply = await onTry(added.steps)
      setOut({ phase: 'done', reply })
    } catch (err) {
      setOut({ phase: 'error', message: (err && err.message) || 'the Python worker stopped' })
    }
    return undefined
  }
  const sendRequest = () => {
    if (!current) return
    const parsed = parseArgs(text)
    if (parsed.error) return setNote(parsed.error)
    return send(requestStep(current.name, parsed.args))
  }
  const sendMove = (value) => {
    if (!isDuration(value)) return setNote(`"${value}" is not a time. ${MOVE_WORDS}`)
    setCustom('')
    return send(moveStep(value))
  }
  const clear = () => {
    setSteps([])
    setOut({ phase: 'idle' })
    setNote('')
  }

  if (!endpoints.length) return <p className="muted small">This problem has no endpoints to try.</p>
  const reply = out.phase === 'done' ? out.reply : null
  const stop = reply && reply.ok === false ? stopErrors(reply) : []
  const list = reply && reply.ok ? newestFirst(steps, reply.steps) : []

  return (
    <div className="try" data-testid="try">
      <form className="try-form" onSubmit={(e) => { e.preventDefault(); sendRequest() }}>
        <div className="try-left">
          <label className="field try-pick">
            Endpoint
            <select aria-label="Endpoint" value={current ? current.name : ''} onChange={(e) => setPick(e.target.value)}>
              {endpoints.map((e) => <option key={e.name} value={e.name}>{e.method} {e.path}{written(e.name) ? '' : ' (not written)'}</option>)}
            </select>
          </label>
          <div className="try-actions">
            <button type="submit" className="btn primary" disabled={busy}>{busy ? 'Sending…' : 'Send'}</button>
            <button type="button" className="btn ghost" onClick={clear} disabled={busy || (steps.length === 0 && out.phase === 'idle')}>Clear</button>
          </div>
        </div>
        <label className="field try-request">
          Request
          <textarea aria-label="Request" value={text} spellCheck={false} rows={Math.min(6, Math.max(3, text.split('\n').length))} onChange={(e) => { setText(e.target.value); setNote('') }} />
        </label>
      </form>
      <div className="try-controls" role="group" aria-label="Change the world">
        <span className="muted small">Move clock</span>
        {MOVES.map((m) => <button key={m.value} type="button" className="btn sm" disabled={busy} onClick={() => sendMove(m.value)}>{m.label}</button>)}
        <span className="try-custom">
          <input aria-label="Custom time" placeholder="2h" value={custom} maxLength={12} spellCheck={false} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); sendMove(custom) } }} />
          <button type="button" className="btn sm" disabled={busy || !custom.trim()} onClick={() => sendMove(custom)}>Move</button>
        </span>
        <button type="button" className="btn sm" disabled={busy} onClick={() => send(flushStep())}>Empty caches</button>
        <button type="button" className="btn sm" disabled={busy} onClick={() => send(restartStep())}>Restart servers</button>
      </div>
      {note && <p className="error small" role="alert">{note}</p>}
      {steps.length > 0 && <p className="muted small">{steps.length} of {MAX_STEPS} steps. Each send runs them all again, from the start.</p>}

      {out.phase === 'running' && <p className="muted small" role="status">Running your code…</p>}
      {out.phase === 'error' && <p className="error small" role="alert">Could not run: {out.message}. Try again.</p>}
      {stop.length > 0 && (
        <ul className="lld-errors" aria-label="Problems in your files">
          {stop.map((e, i) => (
            <li key={i}>
              {e.file && filePaths.includes(e.file) ? (
                <button type="button" className="lld-error" onClick={() => onOpen(e.file, e.line || undefined)}>
                  <span className="lld-sev error">Error</span>
                  <span className="lld-error-at">{e.file}{e.line ? `:${e.line}` : ''}</span>
                  <span className="lld-error-msg">{say(e.message)}</span>
                </button>
              ) : (
                <div className="lld-error"><span className="lld-sev error">Error</span><span className="lld-error-msg">{say(e.message)}</span></div>
              )}
            </li>
          ))}
        </ul>
      )}
      {list.length > 0 && (
        <ol className="try-answers" aria-label="Answers, newest first">
          {list.map((item, i) => <Answer key={item.n} item={item} endpoints={endpoints} names={names} files={filePaths} onOpen={onOpen} say={say} first={i === 0} />)}
        </ol>
      )}
      {out.phase === 'idle' && steps.length === 0 && <p className="muted small">Pick an endpoint, change the request if you like, and press Send. Nothing here is judged.</p>}
    </div>
  )
}

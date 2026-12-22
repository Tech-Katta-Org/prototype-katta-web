// LldScreen: the code screen of the LLD judge (21-JUDGE-REWRITE.md section 2, steps 10 and 11). The same frame as before (the lld- styles): a strip with
// Files and Problem, the sidebar they open, one file in the editor, and the bottom panel. On a phone the sidebar is a drawer and the panel a sheet.
// The problem page loads it only when "Go for LLD" opens it, so the judge costs nothing before that.
import { useEffect, useMemo, useRef, useState } from 'react'
import { STATUS_TEXT } from '../../autosave.js'
import { Icon } from '../../shell/icons.jsx'
import { CodeEditor } from '../../problem/FilePane.jsx'
import { stripControl } from '../../problem/files.js'
import { PANEL, SIDE, nudgeSize } from '../../problem/lldLayout.js'
import { usePhone } from '../../problem/usePhone.js'
import { saveProblem, sizeLine, startingText } from './model.js'
import { MAIN } from './mainpy.js'
import { displayName, parsePath } from './paths.js'
import { LldResult } from './LldResult.jsx'
import { SendPanel } from './SendPanel.jsx'
import { SubmitPanel } from './SubmitPanel.jsx'
import { isStale } from './sent.js'
import { errorsOf } from './view.js'
import { useLld } from './useLld.js'
import { useLldSend } from './useLldSend.js'
import { submitStale, useLldSubmit } from './useLldSubmit.js'
import { useLldLayout } from './useLldLayout.js'

const VIEW_LABEL = { files: 'Files', problem: 'Problem' }
const PANEL_TABS = [['result', 'Test Result'], ['submit', 'Submit'], ['errors', 'Errors'], ['send', 'Send a request']]
const SYNTAX = { yaml: 'yaml', sql: 'sql', cql: 'sql' }
// what a Run that gave no result says
const RUN_NOTE = {
  stopped: 'Stopped. Nothing was judged.',
  timeout: 'Stopped after 30 seconds. Look for a loop that never ends, then Run again.',
  load: 'Python could not load. Check your connection, then Run again.',
  error: 'The judge could not run. Run again, and tell us if it keeps happening.',
}
// Why a constant: the editor redraws its marks when this list changes identity, so "none" must be one list
const NONE = []

// the pixel size of 1rem right now: the sidebar and panel sizes are rem, the pointer is not
const remPx = () => parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16

// A drag handle that moves one size by pointer and keys. `axis` 'x' is the sidebar's edge (right grows it), 'y' the panel's top (up grows it).
const Handle = ({ axis, label, value, limits, onChange }) => {
  const onDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const start = axis === 'x' ? e.clientX : e.clientY
    const unit = remPx()
    const move = (ev) => onChange(value + (axis === 'x' ? ev.clientX - start : start - ev.clientY) / unit)
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }
  const onKey = (e) => {
    const next = nudgeSize(value, e.key, limits, axis === 'x' ? 'ArrowRight' : 'ArrowUp', axis === 'x' ? 'ArrowLeft' : 'ArrowDown')
    if (next === null) return
    e.preventDefault()
    onChange(next)
  }
  return (
    <div className={`lld-handle lld-handle-${axis}`} role="separator" aria-orientation={axis === 'x' ? 'vertical' : 'horizontal'} aria-label={label} aria-valuenow={Math.round(value * 10) / 10} aria-valuemin={limits.min} aria-valuemax={limits.max} tabIndex={0} onPointerDown={onDown} onKeyDown={onKey} />
  )
}

// One group of files in the sidebar: a heading and a button per file
const Files = ({ title, rows, active, onOpen }) =>
  rows.length > 0 && (
    <section className="lld2-group" aria-label={title}>
      <h4>{title}</h4>
      <ul>
        {rows.map((r) => (
          <li key={r.id}>
            <button type="button" className={`lld2-file ${active === r.id ? 'on' : ''}`} aria-current={active === r.id ? 'true' : undefined} onClick={() => onOpen(r.id)}>
              <span className="lld-name">{r.name}</span>
              {r.kind && <span className="lld2-kind">{r.kind}</span>}
              {r.bad && <span className="tab-dot error" role="img" aria-label="Has an error" />}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )

// `data` the problem's public code data, `design` the HLD drawing of the canvas, `description` the problem's description (drawn by the page), `actions` a ref
// the page's Run and Submit buttons call through, `onState` tells the page whether they can be pressed, `save` flushes the workspace to the server and
// `onSolved` marks the problem in the lists
export default function LldScreen({ slug, data, design, doc, catalog, files, setFiles, status, ready, hidden, description, actions, onState, signedIn, userId, save, onSolved }) {
  const phone = usePhone()
  const lay = useLldLayout()
  const [chosen, setChosen] = useState(null)
  const { load, run, doRun, stop, call, inputNow, latest, canvasKey, plan, active, mainPy, drawingKey } = useLld({ data, design, doc, catalog, files, setFiles, visible: !hidden, ready, chosen })
  // Why only with every file made: a stored result and a sent request are compared with the whole design
  const complete = ready && plan.parts.every((p) => p.path)
  const submit = useLldSubmit({ slug, signedIn, userId, save, inputNow, latest, ready: complete && canvasKey !== '', onSolved })
  const send = useLldSend({ endpoints: data.problem.endpoints, call, inputNow, latest })
  const [tab, setTab] = useState('result')
  const [drawer, setDrawer] = useState(false)
  const [jump, setJump] = useState(null)
  const [resets, setResets] = useState(0)

  const part = plan.parts.find((p) => p.path === active)
  const readOnly = !part
  const code = active === MAIN ? (mainPy?.text ?? mainPy?.error ?? '# Making main.py…') : (files.files[active] ?? '')
  const ext = active === MAIN ? 'py' : (parsePath(active)?.ext ?? 'py')
  const name = active === MAIN ? MAIN : displayName(active)

  const result = run.phase === 'done' ? run.result : null
  // Where each file name the judge used is stored. Why the plan first: a part keeps its name, so a result read after a reload opens its files too
  const byName = useMemo(() => new Map(plan.parts.filter((p) => p.path).map((p) => [p.name, p.path])), [plan])
  const pathOf = (file) => (file === MAIN ? MAIN : byName.get(file))
  // The errors of each judging, kept apart: a Run, a Submit and the newest send never overwrite each other
  const runErrors = useMemo(() => errorsOf(result), [result])
  const submitErrors = useMemo(() => errorsOf(submit.result), [submit.result])
  const newest = send.replies[0]
  const sendErrors = useMemo(() => {
    const reply = newest?.reply
    if (!reply) return NONE
    return reply.ok ? errorsOf({ results: [{ details: { error: reply.trace?.error } }] }) : errorsOf(reply)
  }, [newest])
  // Marks in the editor, only while the file is still the text that was judged: after an edit the line numbers may be stale
  const diagnostics = useMemo(() => {
    const seen = new Set()
    const here = []
    for (const [errors, sent] of [[runErrors, run.sent], [submitErrors, submit.sent], [sendErrors, newest?.sent]]) {
      for (const e of errors) {
        if (!e.line || pathOf(e.file) !== active || (active !== MAIN && files.files[active] !== sent?.files[e.file])) continue
        if (seen.has(`${e.line}:${e.message}`)) continue
        seen.add(`${e.line}:${e.message}`)
        here.push({ line: e.line, col: e.column, end: Number.MAX_SAFE_INTEGER, message: e.message, severity: 'error' })
      }
    }
    return here.length ? here : NONE
  }, [runErrors, submitErrors, sendErrors, active, files.files[active]]) // eslint-disable-line react-hooks/exhaustive-deps
  const groups = [['run', 'From Run', runErrors], ['submit', 'From Submit', submitErrors], ['send', 'From your last request', sendErrors]].filter(([, , list]) => list.length > 0)
  const errorCount = groups.reduce((n, [, , list]) => n + list.length, 0)
  const bad = new Set(groups.flatMap(([, , list]) => list.map((e) => pathOf(e.file))))
  // Which shown results are for files or a drawing that have changed since
  const runOld = useMemo(() => isStale(run.sent, files, canvasKey), [run.sent, files.files, canvasKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const submitOld = useMemo(() => submitStale(submit, files, canvasKey), [submit.phase, submit.sent, submit.match, files.files, canvasKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const sendOld = useMemo(() => isStale(newest?.sent, files, canvasKey), [newest, files.files, canvasKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const old = { run: runOld, submit: submitOld, send: sendOld }
  const limit = saveProblem(files)
  // The judge's caller ids in the problem's own words
  const names = useMemo(() => new Map(design.parts.filter((p) => p.caller).map((p) => [`client_${p.id}`, data.problem.callers.find((c) => c.id === p.caller)?.name || 'a client'])), [design, data])

  const open = (id, line) => {
    setChosen(id)
    setJump(line ? (j) => ({ path: id, line, n: (j?.n || 0) + 1 }) : null)
    // choosing a file on a phone closes the drawer, so the code is in view
    if (phone) setDrawer(false)
  }
  const openFile = (file, line) => pathOf(file) && open(pathOf(file), line)
  const canOpen = (file) => Boolean(pathOf(file))

  const startRun = () => {
    if (run.phase === 'running') return
    setTab('result')
    lay.panelOpen(true)
    doRun()
  }
  const startSubmit = () => {
    setTab('submit')
    lay.panelOpen(true)
    void submit.submit()
  }
  // Why a ref the page holds: Run and Submit are the top bar's buttons and shortcuts, which the page owns
  actions.current = { run: startRun, submit: startSubmit }
  const runnable = plan.parts.every((p) => p.path)
  const running = run.phase === 'running'
  const submitting = submit.busy
  useEffect(() => onState({ runnable, running, submitting }), [runnable, running, submitting, onState])
  const loading = load.state === 'loading' ? `Loading Python${load.pct ? ` (${load.pct}%)` : ''}…` : null

  const change = (raw) => {
    if (readOnly) return
    // the server refuses control characters, so they are dropped as they are typed or pasted
    const { text: clean } = stripControl(raw)
    setFiles((f) => (f.files[active] === undefined || f.files[active] === clean ? f : { ...f, files: { ...f.files, [active]: clean } }))
  }
  const reset = () => {
    if (!part || !window.confirm(`Replace ${name} with its starting text? Your changes to this file are lost.`)) return
    const text = startingText(plan, part.node.id, design, data.problem)
    setFiles((f) => ({ ...f, files: { ...f.files, [active]: text } }))
    setResets((n) => n + 1)
  }

  const sideOpen = phone ? drawer : lay.layout.open
  const view = lay.layout.view
  const press = (v) => {
    if (!phone) return lay.press(v)
    setDrawer(!(drawer && view === v))
    return lay.pick(v)
  }
  useEffect(() => {
    if (!phone || !drawer) return undefined
    const onKey = (e) => e.key === 'Escape' && setDrawer(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phone, drawer])

  const panelOpen = lay.layout.panel.open
  const pickTab = (id) => {
    setTab(id)
    lay.panelOpen(true)
  }
  const kindName = (component) => catalog.byId.get(component)?.title || component
  const rows = (paths) => paths.map((p) => ({ id: p, name: displayName(p), bad: bad.has(p) }))
  const partRows = [
    ...plan.parts.filter((p) => p.path).map((p) => ({ id: p.path, name: p.name, kind: kindName(p.node.component), bad: bad.has(p.path) })),
    { id: MAIN, name: MAIN, kind: 'read only', bad: bad.has(MAIN) },
  ]
  const line = part ? sizeLine(design, part.node.id) : ''

  return (
    <div className={`lld-shell lld2 ${phone ? 'is-phone' : ''}`} hidden={hidden} data-testid="lld2">
      <div className="lld-strip" role="toolbar" aria-label="Sidebar views">
        {['files', 'problem'].map((v) => {
          const on = sideOpen && view === v
          return (
            <button key={v} type="button" className={`lld-strip-btn ${on ? 'on' : ''}`} aria-pressed={on} aria-controls="lld2-side" title={on ? `Close ${VIEW_LABEL[v]}` : `Open ${VIEW_LABEL[v]}`} onClick={() => press(v)}>
              <Icon name={v === 'files' ? 'files' : 'doc'} size={20} />
              <span className="lld-strip-word">{VIEW_LABEL[v]}</span>
            </button>
          )
        })}
      </div>
      {phone && drawer && <div className="backdrop lld-backdrop" onClick={() => setDrawer(false)} />}
      <aside className="lld-side" id="lld2-side" hidden={!sideOpen} style={phone ? undefined : { width: `${lay.layout.widths[view]}rem` }} aria-label={VIEW_LABEL[view]}>
        <div className="lld-side-head">
          <strong>{VIEW_LABEL[view]}</strong>
          {phone && <button type="button" className="icon-btn sm" onClick={() => setDrawer(false)} aria-label="Close sidebar"><Icon name="collapse" size={16} /></button>}
        </div>
        <div className="lld-side-body" hidden={view !== 'files'}>
          <Files title="Your parts" rows={partRows} active={active} onOpen={open} />
          {plan.skipped.length > 0 && <p className="small muted lld2-skipped">Not simulated yet, so Run leaves them out: {plan.skipped.map((s) => s.node.label || kindName(s.node.component)).join(', ')}.</p>}
          <Files title="Unused files" rows={rows(plan.unused)} active={active} onOpen={open} />
          <Files title="Old files" rows={rows(plan.old)} active={active} onOpen={open} />
        </div>
        <div className="lld-side-body lld-side-problem lld2-problem" hidden={view !== 'problem'}>{description}</div>
        {!phone && <Handle axis="x" label={`Resize the ${VIEW_LABEL[view].toLowerCase()} sidebar`} value={lay.layout.widths[view]} limits={SIDE[view]} onChange={(rem) => lay.resize(view, rem)} />}
      </aside>

      <div className="lld-main">
        <div className="lld2-head" data-testid="lld-file-head">
          <span className="lld-name lld2-name">{name}</span>
          <span className="small muted lld2-facts">
            {part && <>{kindName(part.node.component)}{line && ` · ${line}`}. Sizes are set on the canvas.</>}
            {active === MAIN && 'The front door, made from your drawing. Read only.'}
            {!part && active !== MAIN && (parsePath(active) ? 'Its part is not in the design. Kept, not run. Read only.' : 'Written for the old judge. Kept, not run. Read only.')}
          </span>
          {part && <button type="button" className="btn ghost sm" onClick={reset}>Reset to template</button>}
        </div>
        <div className="lld-editor">
          <div className="file-pane">
            <div className="file-editor">
              <CodeEditor key={active} monaco syntax={SYNTAX[ext] || 'python'} readOnly={readOnly} value={code} onChange={change} onCursor={() => {}} diagnostics={diagnostics} completionRef={NO_COMPLETIONS} focusSignal={resets} jump={jump && jump.path === active ? jump : null} label={`Code of ${name}`} />
            </div>
            <div className="file-status small" data-testid="lld-status">
              <span className={`save save-${status.state}`}>{STATUS_TEXT[status.state]}{status.message ? `: ${status.message}` : ''}</span>
              {diagnostics.length > 0 && <span className="error">{diagnostics[0].message}</span>}
              {limit && <span className="error" role="alert">{limit}</span>}
            </div>
          </div>
        </div>

        <section className={`lld-panel ${panelOpen ? 'is-open' : ''}`} aria-label="Console">
          {panelOpen && !phone && <Handle axis="y" label="Resize the bottom panel" value={lay.layout.panel.h} limits={PANEL} onChange={lay.resizePanel} />}
          <div className="lld-panel-tabs" role="tablist" aria-label="Console tabs">
            {PANEL_TABS.map(([id, label]) => (
              <button key={id} type="button" role="tab" id={`lld2-tab-${id}`} aria-selected={panelOpen && tab === id} aria-controls={`lld2-pane-${id}`} className={`tab ${panelOpen && tab === id ? 'on' : ''}`} onClick={() => pickTab(id)}>
                {label}
                {id === 'errors' && errorCount > 0 && <span className="lld-count error">{errorCount}</span>}
              </button>
            ))}
            <span className="lld-grow" />
            {(running || send.busy) && <button type="button" className="btn sm" onClick={stop}>Stop</button>}
            <button type="button" className="icon-btn sm" onClick={() => lay.panelOpen(!panelOpen)} aria-expanded={panelOpen} aria-label={panelOpen ? 'Close the bottom panel' : 'Open the bottom panel'} title={panelOpen ? 'Close the panel' : 'Open the panel'}>
              <Icon name={panelOpen ? 'collapse' : 'expand'} size={16} />
            </button>
          </div>
          <div className="lld-panel-body" hidden={!panelOpen} style={phone ? undefined : { height: `${lay.layout.panel.h}rem` }}>
            <div className="pane scroll" role="tabpanel" id="lld2-pane-result" aria-labelledby="lld2-tab-result" hidden={tab !== 'result'}>
              <p className="muted small" role="status" data-testid="lld-run-status">
                {loading}
                {loading && running && ' Your Run starts when it is ready.'}
                {load.state === 'ready' && running && 'Running the visible tests…'}
                {RUN_NOTE[run.phase]}
              </p>
              {/* the judge's own words, so a report of a broken Run says what broke */}
              {(run.phase === 'error' || run.phase === 'load') && run.message && <p className="small muted">{run.message.slice(0, 300)}</p>}
              {run.phase === 'idle' && <p className="muted small">Run checks your code and drawing against the visible tests, here in your browser. Nothing is judged on the server. Hidden tests and the full race test run on Submit.</p>}
              {runOld && <p className="note small" data-testid="lld-run-stale">You changed your files or drawing after this Run. Run again to judge them.</p>}
              {result && <LldResult result={result} names={names} canOpen={canOpen} onOpen={openFile} />}
            </div>
            <div className="pane scroll" role="tabpanel" id="lld2-pane-submit" aria-labelledby="lld2-tab-submit" hidden={tab !== 'submit'}>
              <SubmitPanel submit={submit} signedIn={signedIn} stale={submitOld} names={names} canOpen={canOpen} onOpen={openFile} />
            </div>
            <div className="pane scroll" role="tabpanel" id="lld2-pane-errors" aria-labelledby="lld2-tab-errors" hidden={tab !== 'errors'}>
              {groups.length === 0 && <p className="muted small">{result || submit.result ? 'No errors were found in your files.' : 'Run to check your files.'}</p>}
              {groups.map(([id, title, list]) => (
                <section key={id} aria-label={title}>
                  <h4 className="lld2-from">{title}{old[id] && <span className="muted small"> · from before your last edit</span>}</h4>
                  <ul className="lld-errors">
                    {list.map((e) => (
                      <li key={`${e.file}:${e.line}:${e.message}`}>
                        <button type="button" className="lld-error" onClick={() => openFile(e.file, e.line)}>
                          <span className="lld-sev error">Error</span>
                          <span className="lld-error-at">{e.file}{e.line ? `:${e.line}` : ''}</span>
                          <span className="lld-error-msg">{e.message}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            <div className="pane scroll" role="tabpanel" id="lld2-pane-send" aria-labelledby="lld2-tab-send" hidden={tab !== 'send'}>
              {send.busy && loading && <p className="muted small" role="status">{loading} Your request is sent when it is ready.</p>}
              <SendPanel send={send} files={files} canvas={canvasKey} names={names} canOpen={canOpen} onOpen={openFile} onSend={send.send} />
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

// Why: the old screen's completions know the old judge's calls, not this one's, so the editors are given none
const NO_COMPLETIONS = { current: null }

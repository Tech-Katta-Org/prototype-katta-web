// SolutionTab: the left panel's Solution tab: one reference design of the problem, shown read only. It opens covered, so nobody sees an answer by switching tabs;
// the solution's own chunk is downloaded on "Show solution". It never touches the reader's canvas, files or undo history itself (the drawing here has its own copy): "Use this solution" asks the page to.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Icon } from '../shell/icons.jsx'
import { CanvasEditor } from '../problem/CanvasEditor.jsx'
import { CodeEditor } from '../problem/FilePane.jsx'
import { ErrorBox, Loading } from '../ui.jsx'
import { releaseGuard } from '../release.js'
import { toDoc } from './layout.js'
import { fileNames, keptLine, sizeRows } from './words.js'

// Why here and not in state: a reader who has seen a solution keeps seeing it while the page is open, also after visiting another problem
const shown = new Set()
// Why constants: the editors redraw when these change identity
const NONE = []
const NO_COMPLETION = { current: null }
const noop = () => {}
const SYNTAX = { yaml: 'yaml', sql: 'sql', cql: 'sql' }

// `backticks` become <code>; everything else stays text, so nothing in a solution can inject HTML
const Text = ({ children }) => String(children).split(/`([^`]+)`/).map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))

// The design on the page's own 2D canvas. Why a copy of its own that keeps only the camera: the reader may look around, but nothing here is an edit.
// The CSS takes the pointer away from cards and arrows, so a press on them pans and never starts a drag.
const Drawing = ({ canvas, catalog }) => {
  const [doc, setDoc] = useState(() => toDoc(canvas))
  const [fitToken, setFitToken] = useState(0)
  const onChange = useCallback((update) => setDoc((d) => ({ ...d, view: update(d).view })), [])
  // Why the plain wheel is kept from the canvas: it zooms there and stops the scroll, so a reader scrolling down the tab would get stuck on the drawing.
  // With Ctrl or Cmd (a trackpad pinch sends Ctrl too) it still zooms. A native capture listener, because the canvas listens on its own element
  const stage = useRef(null)
  useEffect(() => {
    const el = stage.current
    const onWheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) e.stopPropagation()
    }
    el.addEventListener('wheel', onWheel, { capture: true, passive: true })
    return () => el.removeEventListener('wheel', onWheel, { capture: true })
  }, [])
  return (
    <div className="solution-drawing">
      <div className="solution-tools">
        <span className="muted small">Read only. Drag to move, pinch or Ctrl + scroll to zoom.</span>
        <button type="button" className="btn sm" onClick={() => setFitToken((n) => n + 1)}><Icon name="fit" size={16} /> Fit</button>
      </div>
      <div ref={stage} className="canvas-stage solution-stage" role="group" aria-label="The solution's drawing, read only" data-testid="solution-canvas">
        <CanvasEditor doc={doc} onChange={onChange} catalog={catalog} selection={null} onSelect={noop} run={null} onNotice={noop} tool="select" onPressPart={noop} fitToken={fitToken} traffic={false} clear={null} clearToken={0} />
      </div>
    </div>
  )
}

// The solution's files, one at a time, in the code screen's editor with its read-only switch on
const Files = ({ files, parts }) => {
  const names = fileNames(files, parts)
  const [name, setName] = useState(names[0])
  // which file the last Copy was of, so the word never carries over to another file
  const [copy, setCopy] = useState(null)
  const tabs = useRef(null)
  const onKey = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const i = (names.indexOf(name) + step + names.length) % names.length
    setName(names[i])
    tabs.current.children[i].focus()
  }
  const doCopy = async () => {
    try {
      await navigator.clipboard.writeText(files[name])
      setCopy({ name, word: 'Copied' })
    } catch {
      setCopy({ name, word: 'Could not copy' })
    }
  }
  const ext = name.slice(name.lastIndexOf('.') + 1)
  return (
    <div className="solution-files">
      <div className="solution-file-tabs" role="tablist" aria-label="The solution's files" ref={tabs} onKeyDown={onKey}>
        {names.map((n) => (
          <button key={n} type="button" role="tab" id={`solution-file-${n}`} aria-selected={n === name} aria-controls="solution-code" tabIndex={n === name ? 0 : -1} className={`tab ${n === name ? 'on' : ''}`} onClick={() => setName(n)}>{n}</button>
        ))}
      </div>
      <div className="solution-copy">
        <button type="button" className="btn sm" onClick={doCopy}>Copy</button>
        <span className="small muted" role="status">{copy?.name === name ? copy.word : ''}</span>
      </div>
      <div className="solution-code file-editor" id="solution-code" role="tabpanel" aria-labelledby={`solution-file-${name}`} data-testid="solution-code">
        <CodeEditor key={name} monaco syntax={SYNTAX[ext] || 'python'} readOnly value={files[name]} onChange={noop} onCursor={noop} diagnostics={NONE} completionRef={NO_COMPLETION} label={`Code of ${name}`} />
      </div>
    </div>
  )
}

const List = ({ as: Tag = 'ul', items }) => <Tag>{items.map((t, i) => <li key={i}><Text>{t}</Text></li>)}</Tag>

// The solution once shown. `headingRef` lets the tab move the focus here after "Show solution"; `onUse(solution)` is the page's replacement of the reader's design.
export const SolutionView = ({ solution, catalog, headingRef, onUse }) => (
  <div className="solution" data-testid="solution">
    <div className="solution-head">
      <h2 ref={headingRef} tabIndex={-1}><Text>{solution.title}</Text></h2>
      {onUse && <button type="button" className="btn sm" onClick={() => onUse(solution)}>Use this solution</button>}
    </div>
    <p><Text>{solution.summary}</Text></p>
    <Drawing canvas={solution.canvas} catalog={catalog} />
    <h3>Sizes</h3>
    <table className="contract solution-sizes">
      <thead><tr><th scope="col">Part</th><th scope="col">What it is</th><th scope="col">Size</th></tr></thead>
      <tbody>
        {sizeRows(solution.canvas.parts, catalog).map((r) => <tr key={r.id}><td><code>{r.id}</code></td><td>{r.what}</td><td>{r.size}</td></tr>)}
      </tbody>
    </table>
    <h3>How it works</h3>
    <List as="ol" items={solution.how} />
    <h3>Why this design</h3>
    <List items={solution.why} />
    <h3>What it gives up</h3>
    <List items={solution.tradeoffs} />
    <h3>Files</h3>
    <Files files={solution.files} parts={solution.canvas.parts} />
  </div>
)

// What the last press did, and the ways back. Why apart from the solution and above the cover: they must be there after a reload, without showing the answer again
const Kept = ({ used, kept, problem, onRestore }) => (
  <div className="solution-kept">
    {/* only the message is announced, not the whole list */}
    <div role="status">
      {problem && <p className="error">{problem}</p>}
      {used && <p>The solution is on your canvas. Submit for HLD, then go for LLD.</p>}
    </div>
    {kept.length > 0 && (
      <>
        <h3>Your kept designs</h3>
        <ul>
          {kept.map((k) => {
            const line = keptLine(k)
            // the name starts with the button's words and holds the time, so the rows can be told apart by ear
            return <li key={k.at}><span className="small">{line}</span><button type="button" className="btn sm" aria-label={`Bring back ${line}`} onClick={() => onRestore(k.at)}>Bring back</button></li>
          })}
        </ul>
      </>
    )}
  </div>
)

// `load` imports this problem's solution chunk; the page lists the tab only for a problem that has one, and keys this by slug. The rest is the page's, which owns the
// reader's design: `onUse` (absent until the workspace is open), `kept` the designs held in this browser, `used` after a press, `problem` why nothing changed
export const SolutionTab = ({ slug, load, catalog, onUse, onRestore, kept = NONE, used = false, problem = '' }) => {
  const [open, setOpen] = useState(() => shown.has(slug))
  const [data, setData] = useState({ solution: null, failed: null })
  const heading = useRef(null)
  const wantFocus = useRef(false)
  // true once a failed download turns out to be from a release that is gone, where Retry cannot work
  const [outdated, setOutdated] = useState(false)
  useEffect(() => {
    if (!data.failed) return undefined
    let current = true
    releaseGuard.newRelease().then((yes) => current && setOutdated(yes))
    return () => {
      current = false
    }
  }, [data.failed])
  const fetchIt = useCallback(() => {
    setData({ solution: null, failed: null })
    load().then((m) => setData({ solution: m.default, failed: null }), (failed) => setData({ solution: null, failed }))
  }, [load])
  useEffect(() => {
    if (open) fetchIt()
  }, [open, fetchIt])
  // the button that had the focus is gone, so it moves to what replaced it (only after a press, never on a return to the problem)
  useEffect(() => {
    if (!wantFocus.current || !data.solution) return
    wantFocus.current = false
    heading.current?.focus()
  }, [data.solution])
  const show = () => {
    shown.add(slug)
    wantFocus.current = true
    setOpen(true)
  }
  const body = () => {
    if (!open) {
      return (
        <div className="solution-cover" data-testid="solution-cover">
          <h2>Reference solution</h2>
          <p className="muted">Other designs pass too: the judge checks the requirements, not this answer.</p>
          <button type="button" className="btn primary" onClick={show}>Show solution</button>
        </div>
      )
    }
    if (data.failed) {
      return (
        <ErrorBox error={data.failed} onRetry={fetchIt}>
          {/* a button and no automatic reload: the reader is still working on this page */}
          {outdated && <button type="button" className="btn sm" onClick={() => window.location.reload()}>Reload the page</button>}
        </ErrorBox>
      )
    }
    if (!data.solution) return <Loading what="Opening the solution" />
    return <SolutionView solution={data.solution} catalog={catalog} headingRef={heading} onUse={onUse} />
  }
  return (
    <>
      <Kept used={used} kept={kept} problem={problem} onRestore={onRestore} />
      {body()}
    </>
  )
}

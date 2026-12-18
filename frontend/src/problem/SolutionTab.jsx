// SolutionTab: the left panel's Solution tab (API-DESIGN 3.1.2). Signed out it asks for sign-in; signed in but not yet earned it says why it is locked and offers "Show anyway" behind a
// warning; once offered it shows the problem's reference design (a read-only canvas, 3D or 2D, from the very components of the Canvas tab), each Python file with its syntax colours
// (the editor, read only), the write-up slot and the "Copy to Canvas" button. The page owns the copy itself (it needs the canvas, the files, undo and autosave); this file owns
// what the reader sees and when it loads.
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../api.js'
import { normalise } from '../canvas/doc.js'
import { Icon } from '../shell/icons.jsx'
import { ErrorBox, Loading } from '../ui.jsx'
import { useLazyWorld } from '../world/useLazyWorld.js'
import { Canvas3D } from './Canvas3D.jsx'
import { CanvasEditor } from './CanvasEditor.jsx'
import { Modal } from './Modal.jsx'
import { ViewToggle } from './ViewToggle.jsx'
import { lockOf, readOpenMs, remainingText, viewOnly } from './solution.js'

const Editor = lazy(() => import('./Editor.jsx'))

let revCounter = 0
const noop = () => {}
// shared by the preview's two views: a stable object, so the views do not see a "new" run on every render
const IDLE_RUN = { phase: 'idle' }
const NO_TEXT = { current: null }

// The reference design drawn read only. It is the Canvas tab's own 3D view and 2D editor, given a copy of the design that lives in this component and an onChange that keeps only the
// camera (viewOnly): the reader can look around, select a part and read its name, but a drag that would move a part leaves it where it was. Its own 3D world is made when the tab is
// opened and freed when it is left, so the Solution tab costs nothing until it is read.
const SolutionPreview = ({ canvas, catalog, selection, onSelect }) => {
  const hostRef = useRef(null)
  const { world, view } = useLazyWorld(hostRef, { start: 'now', label: 'The solution in 3D', still: true, arrows: true })
  const flat = view.status === 'flat'
  const [doc, setDoc] = useState(canvas)
  const [fitToken, setFitToken] = useState(0)
  const onChange = useCallback((updater) => setDoc((d) => viewOnly(d, typeof updater === 'function' ? updater(d) : updater)), [])
  return (
    <div className="solution-preview">
      <div className="canvas-toolbar">
        <ViewToggle world={world} view={view} />
        <span className="muted small">{doc.nodes.length} parts · {doc.edges.length} arrows · read only</span>
        <span className="grow" />
        <button type="button" className="icon-btn sm" onClick={() => setFitToken((n) => n + 1)} aria-label="Fit to screen" title="Fit to screen"><Icon name="fit" size={16} /></button>
      </div>
      <div className="canvas-stage solution-stage" aria-label="The solution's design, read only" data-testid="solution-canvas">
        <div className="canvas3d" ref={hostRef} hidden={flat} data-testid="solution-canvas3d" />
        {world && <Canvas3D world={world} hostRef={hostRef} ready={view.status === 'on'} doc={doc} onChange={onChange} catalog={catalog} selection={selection} onSelect={onSelect} run={IDLE_RUN} onNotice={noop} tool="select" onPressPart={noop} fitToken={fitToken} traffic={false} clear={null} clearToken={0} />}
        {!flat && view.status !== 'on' && <p className="canvas-loading muted small" role="status">Loading 3D…</p>}
        {flat && <CanvasEditor doc={doc} onChange={onChange} catalog={catalog} selection={selection} onSelect={onSelect} run={null} onNotice={noop} tool="select" onPressPart={noop} fitToken={fitToken} traffic={false} clear={null} clearToken={0} />}
      </div>
    </div>
  )
}

// The solution's files, one at a time, in the editor with its read-only switch on. `path` is the file shown and `onPath` changes it (the page of a selected part can ask for its file).
const SolutionFiles = ({ files, path, onPath }) => {
  const paths = Object.keys(files.files)
  const shown = paths.includes(path) ? path : paths[0]
  if (!shown) return <p className="muted small">This solution has no code.</p>
  return (
    <div className="solution-files">
      <div className="solution-file-tabs" role="tablist" aria-label="The solution's files">
        {paths.map((p) => (
          <button key={p} type="button" role="tab" aria-selected={p === shown} className={`tab ${p === shown ? 'on' : ''}`} onClick={() => onPath(p)}>{p}</button>
        ))}
      </div>
      <div className="solution-code" data-testid="solution-code">
        <Suspense fallback={<p className="muted small file-loading" role="status">Loading the editor…</p>}>
          <Editor key={shown} value={files.files[shown]} onChange={noop} onCursor={noop} diagnostics={[]} completionRef={NO_TEXT} label={`Code of ${shown}`} readOnly />
        </Suspense>
      </div>
    </div>
  )
}

// The warning behind "Show anyway": the reader asked to skip the wait, so it says what a look costs before it is paid
const ShowAnywayDialog = ({ onYes, onNo }) => (
  <Modal title="Show the solution now?" onClose={onNo}>
    <p>You have not submitted this problem yet, and it has not been open for 20 minutes. Seeing the solution early takes away the part where you work it out.</p>
    <p>If you copy it and it is Accepted, the problem shows <strong>Solved with solution</strong> and does not count toward your streak.</p>
    <div className="modal-actions">
      <button type="button" className="btn primary" onClick={onYes}>Show the solution</button>
      <button type="button" className="btn" onClick={onNo} data-autofocus>Keep trying</button>
    </div>
  </Modal>
)

// The locked state: why it is locked (both ways out, in words), how long the timer has left, and the way round it
const Locked = ({ remainingMs, onShowAnyway }) => (
  <div className="solution-locked" data-testid="solution-locked">
    <h3>The solution is locked</h3>
    <p>It opens once you have <strong>submitted this problem</strong> at least once, or once it has been <strong>open for 20 minutes</strong> in total. {remainingMs > 0 ? `That is ${remainingText(remainingMs)} to go.` : ''}</p>
    <p className="muted small">Trying first is how a design sticks. Your time on this problem is counted on this device while the page is on screen.</p>
    <button type="button" className="btn" onClick={onShowAnyway}>Show anyway</button>
  </div>
)

// props:
//   slug, signedIn, userId   whose tab this is
//   list                     the submissions list of useSubmit ({ state, rows }): "submitted at least once" is read from it, so it is the server's word and not this device's
//   early                    true for ?early=1 on the page address, or after "Show anyway": the timer and the submission are no longer asked for
//   onShowAnyway()           the reader confirmed the warning
//   catalog                  the components catalog, for the canvas views
//   canCopy                  the workspace is open (a copy before that would have nothing to replace)
//   onCopy(solution)         "Copy to Canvas": the page asks if needed, replaces canvas and files in one edit and sets the mark
//   snapshot, onRestore      the design the last copy replaced, if there is one, and the button that brings it back
//   copied                   true after a copy, for the line that says how to undo
//   cache                    a Map owned by the page, so what the tab learned (unlocked, the fetched solution) outlives a switch to another tab
export const SolutionTab = ({ slug, signedIn, userId, list, early, onShowAnyway, catalog, canCopy, onCopy, snapshot, onRestore, copied, cache }) => {
  const cacheKey = `${userId}:${slug}`
  // the time this problem has been open is kept by the page's timer in storage; this tab only reads it, now and then, to say how long is left and to unlock when it runs out
  const [openMs, setOpenMs] = useState(() => (userId ? readOpenMs(slug, userId) : 0))
  useEffect(() => {
    if (!userId) return undefined
    setOpenMs(readOpenMs(slug, userId))
    const id = window.setInterval(() => setOpenMs(readOpenMs(slug, userId)), 5000)
    return () => window.clearInterval(id)
  }, [slug, userId])
  const submitted = list.state === 'ready' ? list.rows.length > 0 : list.state === 'error' ? false : list.state === 'idle' && !signedIn ? false : null
  const entry = cache.get(cacheKey) || {}
  const fresh = lockOf({ signedIn, submitted, openMs, early })
  // WHY sticky: a reload of the submissions list sets `submitted` back to null, which would flip an open tab to "checking" and hide the solution the reader is reading; once earned, it stays
  // earned for this slug and user. Written during render on purpose: it is a cache write that is the same on every repeat, and the next render needs it at once.
  if (fresh.state === 'unlocked') cache.set(cacheKey, { ...entry, unlocked: true })
  const lock = entry.unlocked ? { state: 'unlocked', remainingMs: 0 } : fresh

  const [warn, setWarn] = useState(false)
  const [data, setData] = useState(() => (entry.data ? { state: 'ready', ...entry.data } : { state: 'idle' }))
  const [selection, setSelection] = useState(null)
  const [path, setPath] = useState(null)
  const unlocked = lock.state === 'unlocked'
  // read once per problem and sign-in, and only when the tab is unlocked: a locked reader never costs a request, and an unlocked one reads it again after a failed try only on Retry
  // WHY cached above the tab (per slug and user): switching tabs unmounts this one, and a refetch each time would flash "Opening the solution" and cost a request; Retry bypasses it
  const load = useCallback((force) => {
    let live = true
    const hit = force === true ? null : cache.get(cacheKey)
    if (hit && hit.data) {
      setData({ state: 'ready', ...hit.data })
      return () => {}
    }
    setData({ state: 'loading' })
    api.getSolution(slug).then(
      (s) => {
        if (!live) return
        // `rev` names this fetch, so the preview (which copies its design once) is rebuilt for every new design and never keeps a stale one
        const d = { solution: s, canvas: normalise(s.canvas), rev: (revCounter += 1) }
        cache.set(cacheKey, { ...(cache.get(cacheKey) || {}), data: d })
        setData({ state: 'ready', ...d })
      },
      (err) => live && setData({ state: 'error', error: err }),
    )
    return () => {
      live = false
    }
  }, [slug, cache, cacheKey])
  useEffect(() => {
    if (!unlocked) return undefined
    return load()
  }, [unlocked, load])

  const selectedNode = useMemo(() => (data.state === 'ready' && selection && selection.type === 'node' ? data.canvas.nodes.find((n) => n.id === selection.id) : null), [data, selection])

  if (lock.state === 'signin') return <p className="muted" data-testid="solution-signin">Sign in to see the solution. Your work on this problem is saved on this device either way.</p>
  if (lock.state === 'checking') return <Loading what="Checking your submissions" />
  if (lock.state === 'locked') {
    return (
      <>
        <Locked remainingMs={lock.remainingMs} onShowAnyway={() => setWarn(true)} />
        {warn && <ShowAnywayDialog onYes={() => { setWarn(false); onShowAnyway() }} onNo={() => setWarn(false)} />}
      </>
    )
  }
  if (data.state === 'loading' || data.state === 'idle') return <Loading what="Opening the solution" />
  if (data.state === 'error') {
    // a 404 is the normal answer for a problem with no solution yet; anything else can be retried
    if (data.error && data.error.status === 404) return <p className="muted" data-testid="solution-none">There is no solution for this problem yet.</p>
    return <ErrorBox error={data.error} onRetry={() => load(true)} />
  }
  const { solution, canvas } = data
  return (
    <div className="solution" data-testid="solution">
      <div className="solution-actions">
        <button type="button" className="btn primary" onClick={() => onCopy(solution)} disabled={!canCopy} data-testid="copy-to-canvas">Copy to Canvas</button>
        {snapshot && <button type="button" className="btn" onClick={onRestore} data-testid="restore-snapshot">Restore my design</button>}
      </div>
      {copied && <p className="note small solution-copied" role="status" data-testid="solution-copied">The solution is on your canvas and in your files. Ctrl+Z puts your design back, or press Restore my design. Anything you submit from it is marked Solved with solution.</p>}
      <SolutionPreview key={`${slug}:${data.rev}`} canvas={canvas} catalog={catalog} selection={selection} onSelect={setSelection} />
      {selectedNode && (
        <p className="solution-part small" data-testid="solution-part">
          <strong>{selectedNode.label || (catalog.byId.get(selectedNode.component) || {}).title || selectedNode.component}</strong>
          {selectedNode.file && <> runs <button type="button" className="link-btn" onClick={() => setPath(selectedNode.file)}>{selectedNode.file}</button></>}
        </p>
      )}
      <h4>Code</h4>
      <SolutionFiles files={solution.files} path={path} onPath={setPath} />
      <h4>Write-up</h4>
      {solution.writeup ? <p>{solution.writeup}</p> : <p className="muted" data-testid="solution-writeup">Write-up coming.</p>}
    </div>
  )
}

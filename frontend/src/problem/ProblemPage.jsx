// ProblemPage: the LeetCode-style page (FRONTEND.md 4): a top bar and three panels, the problem on the left, the design top right and the console
// bottom right. It owns the page-level state (run result, selection, drawer, tabs); useLayout owns where the panels are, the workspace hook owns the
// drawing and the answer, and the canvas components own their gestures.
import { useCallback, useEffect, useRef, useState } from 'react'
import * as api from '../api.js'
import { STATUS_TEXT } from '../autosave.js'
import { toSaveable } from '../canvas/doc.js'
import * as hist from '../canvas/history.js'
import { selectionExists } from '../canvas/scene3d.js'
import { Blocks } from '../Blocks.jsx'
import { useAuth } from '../auth.jsx'
import { errorText, loadCatalog, problemLabel, useAsync } from '../hooks.js'
import { Link, navigate } from '../router.js'
import { lessonPath } from '../learn/sections.js'
import { useProgress } from '../progress.jsx'
import { DifficultyChip, ErrorBox, Loading, Tick, TopicChips } from '../ui.jsx'
import { NotFound } from '../pages/NotFound.jsx'
import { CanvasTab } from './CanvasTab.jsx'
import { Divider } from './Divider.jsx'
import { Drawer } from './Drawer.jsx'
import { Panel } from './Panel.jsx'
import { RunPanel } from './RunPanel.jsx'
import { TopBar } from './TopBar.jsx'
import { canDragH, canDragV, tracks } from './layout.js'
import { useLayout } from './useLayout.js'
import { useWorkspace } from './useWorkspace.js'

const MAX_ANSWER = 50000
const STATUS_LABEL = { attempted: 'Attempted', solved: 'Solved' }

// The badge with its menu (Attempted / Solved / clear). The status comes from the one-problem progress route, and the
// shared progress copy is updated too so the lists tick without a refetch.
const ProgressBadge = ({ slug, refreshKey }) => {
  const { user } = useAuth()
  const { setLocal } = useProgress()
  const [status, setStatus] = useState(null)
  const [open, setOpen] = useState(false)
  const [problem, setProblem] = useState('')

  useEffect(() => {
    if (!user) {
      setStatus(null)
      return undefined
    }
    let current = true
    api.getProblemProgress(slug).then((p) => current && setStatus(p.status), () => {})
    return () => {
      current = false
    }
    // refreshKey changes after the first save, which the server ticks as attempted (API-DESIGN 3.3)
  }, [slug, user, refreshKey])

  if (!user) return <span className="badge muted" title="Sign in to track progress">Not tracked</span>

  const choose = async (next) => {
    setOpen(false)
    setProblem('')
    try {
      if (next === null) {
        await api.deleteProgress('problems', slug)
        setLocal('problems', slug, null)
      } else {
        const res = await api.putProblemStatus(slug, next)
        setLocal('problems', slug, res)
      }
      setStatus(next)
    } catch (err) {
      setProblem(errorText(err))
    }
  }
  return (
    <span className="menu-wrap">
      <button className={`badge ${status ? `badge-${status}` : ''}`} onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open}>
        {STATUS_LABEL[status] || 'Not started'} ▾
      </button>
      {open && (
        <div className="menu" role="menu">
          <button role="menuitem" onClick={() => choose('attempted')}>Attempted</button>
          <button role="menuitem" onClick={() => choose('solved')}>Solved</button>
          <button role="menuitem" onClick={() => choose(null)}>Clear</button>
        </div>
      )}
      {problem && <span className="error small"> {problem}</span>}
    </span>
  )
}

// The choice after a conflict (a 409, or a different copy found on load): which half differs is named, so it is clear what is at stake.
const ConflictDialog = ({ conflict, onChoose }) => (
  <div className="modal-wrap" role="dialog" aria-modal="true" aria-label="Conflict">
    <div className="modal">
      <h3>This problem was changed somewhere else</h3>
      <p>
        The saved copy of your {Object.keys(conflict).join(' and ')} is different from the one on this device. Which one do you want to keep?
      </p>
      <div className="modal-actions">
        <button className="btn primary" onClick={() => onChoose('mine')}>Keep this device's copy</button>
        <button className="btn" onClick={() => onChoose('saved')}>Use the saved copy</button>
      </div>
    </div>
  </div>
)

// Share (FRONTEND.md 4.3): copies this problem's link. The confirmation is a short word in the button itself, so there is no toast to place or dismiss.
const ShareButton = () => {
  const [state, setState] = useState('idle')
  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setState('copied')
    } catch {
      // no clipboard permission (an insecure origin, an embedded view): say so rather than seem to have worked
      setState('failed')
    }
    window.setTimeout(() => setState('idle'), 2000)
  }
  return (
    <button type="button" className="btn ghost sm" onClick={share}>
      {state === 'copied' ? 'Link copied' : state === 'failed' ? 'Could not copy' : 'Share'}
    </button>
  )
}

// A folding row of the Description (Topics, Read first, Similar problems): a native <details>, so it opens from the keyboard and needs no state.
const Fold = ({ title, children }) => (
  <details className="fold-row">
    <summary>{title}</summary>
    <div className="fold-body">{children}</div>
  </details>
)

const LEFT_TABS = [
  { id: 'description', label: 'Description' },
  { id: 'answer', label: 'Answer' },
  { id: 'submissions', label: 'Submissions' },
]
const DESIGN_TABS = [{ id: 'canvas', label: 'Canvas' }]
const CONSOLE_TABS = [
  { id: 'testcase', label: 'Testcase' },
  { id: 'result', label: 'Test Result' },
]

const ProblemBody = ({ slug, data, catalog }) => {
  const { problem, nav, links } = data
  const { user } = useAuth()
  const { progress } = useProgress()
  const ws = useWorkspace({ slug, user, catalog })
  const lay = useLayout()
  const [leftTab, setLeftTab] = useState('description')
  const [consoleTab, setConsoleTab] = useState('testcase')
  const [selection, setSelection] = useState(null)
  const [drawer, setDrawer] = useState(false)
  const [run, setRun] = useState({ phase: 'idle' })
  const [badgeKey, setBadgeKey] = useState(0)
  // ---- undo and redo (FRONTEND.md 5.4): every design edit goes through `edit`, which remembers the document it replaced ----
  const history = useRef(hist.emptyHistory())
  const [, bump] = useState(0)
  const edit = useCallback(
    (updater) =>
      ws.setCanvas((d) => {
        const next = typeof updater === 'function' ? updater(d) : updater
        if (next !== d && hist.isEdit(d, next)) {
          history.current = hist.record(history.current, d)
          bump((n) => n + 1)
        }
        return next
      }),
    [ws.setCanvas], // eslint-disable-line react-hooks/exhaustive-deps
  )
  // the current document comes from setCanvas itself (not a render's copy), so two quick undos from a held key never act on the same one
  const step = (fn) =>
    ws.setCanvas((d) => {
      const r = fn(history.current, d)
      if (!r) return d
      history.current = r.history
      bump((n) => n + 1)
      return r.doc
    })
  const undo = () => step(hist.undo)
  const redo = () => step(hist.redo)
  const splitRef = useRef(null)
  const rightRef = useRef(null)
  const mark = progress.problems[slug] && progress.problems[slug].status

  // ---- the run: the canvas as the server would store it, sent to the public simulate route ----
  const canvasRef = useRef(ws.canvas)
  canvasRef.current = ws.canvas
  // Showing a run's result means the console must be on screen: it is opened if folded, and full size on another panel is left (spec 4.5).
  const revealConsole = () => {
    setConsoleTab('result')
    if (!lay.narrow && lay.layout.folded.console) lay.fold('console')
    if (lay.full && lay.full !== 'console') lay.toggleFullSize(lay.full)
  }
  const doRun = async () => {
    revealConsole()
    const sent = ws.canvas
    setRun({ phase: 'running' })
    try {
      const result = await api.simulate(toSaveable(sent, catalog))
      // the design was edited while the run was out: its picture would be wrong, so it is dropped (the overlay clears on edit)
      const now = canvasRef.current
      if (now.nodes !== sent.nodes || now.groups !== sent.groups || now.edges !== sent.edges) return
      setRun({ phase: 'done', result })
    } catch (err) {
      setRun({ phase: 'error', error: err })
    }
  }
  // a step back can remove the part that is selected; the settings panel must not keep editing it
  useEffect(() => {
    if (!selectionExists(ws.canvas, selection)) setSelection(null)
  }, [ws.canvas, selection])
  // the overlay describes one design, so any change to the parts, groups or arrows clears it (moving the camera does not)
  useEffect(() => {
    setRun((r) => (r.phase === 'idle' ? r : { phase: 'idle' }))
  }, [ws.canvas.nodes, ws.canvas.groups, ws.canvas.edges])

  // the first save ticks the problem "attempted" on the server; refresh the badge once when a save completes
  const prevState = useRef(ws.status.state)
  useEffect(() => {
    if (prevState.current === 'saving' && ws.status.state === 'saved') setBadgeKey((k) => k + 1)
    prevState.current = ws.status.state
  }, [ws.status.state])

  const confirmStartOver = () => {
    if (window.confirm('Start over? This clears your canvas and your answer, here and on the server.')) {
      // the document is replaced wholesale, so nothing earlier can be stepped back to
      history.current = hist.emptyHistory()
      void ws.startOver()
    }
  }
  const closeDrawer = useCallback(() => setDrawer(false), [])

  // Narrow screens stack the panels and ignore folding and full size (FRONTEND.md 4.1), so those values are only read on the side-by-side layout.
  const { narrow, layout, full } = lay
  const folded = narrow ? { problem: false, design: false, console: false } : layout.folded
  const t = tracks(layout, full)
  const panelProps = (id) => ({
    id,
    folded: folded[id],
    isFull: full === id,
    onFold: lay.fold,
    onFull: lay.toggleFullSize,
    onOpen: lay.fold,
    className: t.hide[id] ? 'is-hidden' : '',
  })
  const rightHidden = t.hide.design && t.hide.console
  const allRightFolded = folded.design && folded.console

  return (
    <div className="problem-page">
      <TopBar
        slug={slug}
        nav={nav}
        signedIn={ws.signedIn}
        canRun={ws.phase === 'ready'}
        running={run.phase === 'running'}
        onRun={doRun}
        onSave={() => void ws.saveNow()}
        onUndo={undo}
        onRedo={redo}
        onList={() => setDrawer(true)}
        onResetLayout={lay.reset}
      />

      <div className={`split ${narrow ? 'is-narrow' : ''}`} ref={splitRef} style={narrow ? undefined : { gridTemplateColumns: t.cols }}>
        <Panel {...panelProps('problem')} title="Problem" tabs={LEFT_TABS} active={leftTab} onTab={setLeftTab}>
          <div className="pane scroll" role="tabpanel" id="pane-problem-description" aria-labelledby="tab-problem-description" hidden={leftTab !== 'description'}>
            <h1 className="problem-title">
              <span className="problem-no">{problemLabel(problem.number)}</span> {problem.title} {mark && <Tick status={mark} />}
            </h1>
            <p className="chips">
              <DifficultyChip difficulty={problem.difficulty} />
            </p>
            {problem.sections.map((s) => (
              <section key={s.id}>
                <h2>{s.title}</h2>
                <Blocks blocks={s.blocks} />
              </section>
            ))}
            {problem.topics.length > 0 && (
              <Fold title="Topics">
                <TopicChips topics={problem.topics} />
              </Fold>
            )}
            {links.articles.length > 0 && (
              <Fold title="Read first">
                <ul>
                  {links.articles.map((a) => (
                    <li key={a.slug}><Link to={lessonPath(a)}>{a.title}</Link> <span className="muted small">{a.type}</span></li>
                  ))}
                </ul>
              </Fold>
            )}
            {links.problems.length > 0 && (
              <Fold title="Similar problems">
                <ul>
                  {links.problems.map((p) => (
                    <li key={p.slug}>
                      <Link to={`/problems/${encodeURIComponent(p.slug)}`}>{problemLabel(p.number)} · {p.title}</Link> <DifficultyChip difficulty={p.difficulty} />
                    </li>
                  ))}
                </ul>
              </Fold>
            )}
          </div>
          <div className="pane answer" role="tabpanel" id="pane-problem-answer" aria-labelledby="tab-problem-answer" hidden={leftTab !== 'answer'}>
            <textarea aria-label="Your answer" placeholder="Write your design here" value={ws.answer} maxLength={MAX_ANSWER} onChange={(e) => ws.setAnswer(e.target.value)} />
            <div className="muted small counter">{ws.answer.length.toLocaleString()} / {MAX_ANSWER.toLocaleString()}</div>
          </div>
          <div className="pane scroll" role="tabpanel" id="pane-problem-submissions" aria-labelledby="tab-problem-submissions" hidden={leftTab !== 'submissions'}>
            <p className="muted">{ws.signedIn ? 'Your submissions will be listed here once the judge is in.' : 'Sign in to see your submissions here.'}</p>
          </div>
          {/* the footer stays in view under every tab: progress, share and whether the work is safe */}
          <div className="panel-foot">
            <ProgressBadge slug={slug} refreshKey={badgeKey} />
            <ShareButton />
            <span className="grow" />
            <span className={`save save-${ws.status.state}`} data-testid="save-status" role="status">
              {STATUS_TEXT[ws.status.state]}
              {ws.status.message ? `: ${ws.status.message}` : ''}
            </span>
          </div>
        </Panel>

        <Divider axis="h" boxRef={splitRef} value={layout.h} onChange={lay.setH} label="Resize the problem panel" disabled={narrow || !canDragH(layout, full)} hidden={Boolean(full)} />

        <div className={`right-col ${rightHidden ? 'is-hidden' : ''} ${allRightFolded ? 'all-folded' : ''}`} ref={rightRef} style={narrow ? undefined : { gridTemplateRows: t.rows }}>
          <Panel
            {...panelProps('design')}
            title="Design"
            tabs={DESIGN_TABS}
            active="canvas"
            onTab={() => {}}
            actions={<button type="button" className="btn ghost sm" onClick={confirmStartOver} disabled={ws.phase !== 'ready'}>Start over</button>}
          >
            <div className="pane canvas-pane" role="tabpanel" id="pane-design-canvas" aria-labelledby="tab-design-canvas">
              {!ws.signedIn && <p className="note small">Your work is saved on this device only. Sign in to keep it across devices.</p>}
              {ws.phase !== 'ready' ? <Loading what="Opening your workspace" /> : <CanvasTab doc={ws.canvas} onChange={edit} catalog={catalog} run={run} selection={selection} onSelect={setSelection} history={{ canUndo: history.current.past.length > 0, canRedo: history.current.future.length > 0, undo, redo }} />}
            </div>
          </Panel>

          <Divider axis="v" boxRef={rightRef} value={layout.v} onChange={lay.setV} label="Resize the console" disabled={narrow || !canDragV(layout, full)} hidden={Boolean(full)} />

          <Panel {...panelProps('console')} title="Console" tabs={CONSOLE_TABS} active={consoleTab} onTab={setConsoleTab}>
            <div className="pane scroll" role="tabpanel" id="pane-console-testcase" aria-labelledby="tab-console-testcase" hidden={consoleTab !== 'testcase'}>
              <p className="muted small">Run sends the design on the canvas as it is. Your own test cases arrive with the judge.</p>
            </div>
            <div className="pane scroll" role="tabpanel" id="pane-console-result" aria-labelledby="tab-console-result" hidden={consoleTab !== 'result'}>
              {run.phase === 'idle' ? <p className="muted small">Run your design to see results here.</p> : <RunPanel run={run} doc={ws.canvas} onSelect={setSelection} />}
            </div>
          </Panel>
        </div>
      </div>

      {drawer && <Drawer current={slug} onClose={closeDrawer} />}
      {ws.conflict && <ConflictDialog conflict={ws.conflict} onChoose={(choice) => {
        history.current = hist.emptyHistory()
        ws.resolveConflict(choice)
      }} />}
    </div>
  )
}

// loads the problem and the (once-per-visit) component list, then hands over; a missing slug is the 404 page
export const ProblemPage = ({ slug }) => {
  const problem = useAsync(() => api.getProblem(slug), [slug])
  const catalog = useAsync(() => loadCatalog(), [])
  if (problem.error && problem.error.status === 404) return <NotFound what="problem" />
  if (problem.error) return <div className="page narrow"><ErrorBox error={problem.error} /></div>
  if (catalog.error) return <div className="page narrow"><ErrorBox error={catalog.error} /></div>
  if (!problem.data || !catalog.data) return <div className="page narrow"><Loading /></div>
  return <ProblemBody slug={slug} data={problem.data} catalog={catalog.data} />
}

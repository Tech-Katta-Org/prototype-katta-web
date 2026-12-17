// ProblemPage: the LeetCode-style page: a top bar, the problem on the left, the canvas and the answer on the right.
// It owns the page-level state (run result, drawer, divider position, progress badge); the workspace hook owns the
// drawing and the answer, and the canvas components own their gestures.
import { useCallback, useEffect, useRef, useState } from 'react'
import * as api from '../api.js'
import { STATUS_TEXT } from '../autosave.js'
import { toSaveable } from '../canvas/doc.js'
import { Blocks } from '../Blocks.jsx'
import { useAuth } from '../auth.jsx'
import { errorText, loadCatalog, problemLabel, useAsync } from '../hooks.js'
import { Link, navigate } from '../router.js'
import { lessonPath } from '../learn/sections.js'
import { Logo } from '../shell/Logo.jsx'
import { ThemeButton } from '../shell/ThemeButton.jsx'
import { AccountControl } from '../shell/AccountControl.jsx'
import { useProgress } from '../progress.jsx'
import { DifficultyChip, ErrorBox, Loading, TopicChips } from '../ui.jsx'
import { NotFound } from '../pages/NotFound.jsx'
import { CanvasTab } from './CanvasTab.jsx'
import { Drawer } from './Drawer.jsx'
import { useWorkspace } from './useWorkspace.js'

const MAX_ANSWER = 50000
// the divider keeps both panels usable: neither can be dragged narrower than a quarter of the page
const MIN_SPLIT = 25
const MAX_SPLIT = 75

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

const ProblemBody = ({ slug, data, catalog }) => {
  const { problem, nav, links } = data
  const { user } = useAuth()
  const ws = useWorkspace({ slug, user, catalog })
  const [tab, setTab] = useState('canvas')
  const [drawer, setDrawer] = useState(false)
  const [split, setSplit] = useState(42)
  const [run, setRun] = useState({ phase: 'idle' })
  const [badgeKey, setBadgeKey] = useState(0)
  const bodyRef = useRef(null)

  // ---- the run: the canvas as the server would store it, sent to the public simulate route ----
  const canvasRef = useRef(ws.canvas)
  canvasRef.current = ws.canvas
  const doRun = async () => {
    setTab('canvas')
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

  // ---- the divider: plain pointer events on the strip between the panels ----
  const onDividerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const rect = bodyRef.current.getBoundingClientRect()
    const move = (ev) => setSplit(Math.min(MAX_SPLIT, Math.max(MIN_SPLIT, ((ev.clientX - rect.left) / rect.width) * 100)))
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  const confirmStartOver = () => {
    if (window.confirm('Start over? This clears your canvas and your answer, here and on the server.')) void ws.startOver()
  }
  const closeDrawer = useCallback(() => setDrawer(false), [])
  const go = (n) => n && navigate(`/problems/${encodeURIComponent(n.slug)}`)

  return (
    <div className="problem-page">
      <div className="topbar">
        <Logo />
        <button className="btn" onClick={() => setDrawer(true)}>Problem list</button>
        <button className="btn" aria-label="Previous problem" disabled={!nav.prev} title={nav.prev ? nav.prev.title : ''} onClick={() => go(nav.prev)}>‹</button>
        <button className="btn" aria-label="Next problem" disabled={!nav.next} title={nav.next ? nav.next.title : ''} onClick={() => go(nav.next)}>›</button>
        <span className="topbar-title">{problemLabel(problem.number)} · {problem.title}</span>
        <ProgressBadge slug={slug} refreshKey={badgeKey} />
        <button className="btn primary" onClick={doRun} disabled={ws.phase !== 'ready' || run.phase === 'running'}>▶ Run</button>
        {/* the shell's header is not on this page, so the theme and the account live in its own bar */}
        <ThemeButton />
        <AccountControl />
      </div>

      <div className="split" ref={bodyRef}>
        <section className="panel left" style={{ width: `${split}%` }}>
          <p className="muted small">{problemLabel(problem.number)}</p>
          <h1>{problem.title}</h1>
          <p>
            <DifficultyChip difficulty={problem.difficulty} /> <TopicChips topics={problem.topics} />
          </p>
          {problem.sections.map((s) => (
            <section key={s.id}>
              <h2>{s.title}</h2>
              <Blocks blocks={s.blocks} />
            </section>
          ))}
          {links.articles.length > 0 && (
            <section>
              <h2>Read first</h2>
              <ul>
                {links.articles.map((a) => (
                  <li key={a.slug}><Link to={lessonPath(a)}>{a.title}</Link> <span className="muted small">{a.type}</span></li>
                ))}
              </ul>
            </section>
          )}
          {links.problems.length > 0 && (
            <section>
              <h2>Similar problems</h2>
              <ul>
                {links.problems.map((p) => (
                  <li key={p.slug}>
                    <Link to={`/problems/${encodeURIComponent(p.slug)}`}>{problemLabel(p.number)} · {p.title}</Link> <DifficultyChip difficulty={p.difficulty} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </section>

        <div className="divider" role="separator" aria-orientation="vertical" onPointerDown={onDividerDown} />

        <section className="panel right">
          <div className="tabs">
            <button className={`tab ${tab === 'canvas' ? 'on' : ''}`} onClick={() => setTab('canvas')}>Canvas</button>
            <button className={`tab ${tab === 'answer' ? 'on' : ''}`} onClick={() => setTab('answer')}>Your answer</button>
            <span className="grow" />
            <span className={`save save-${ws.status.state}`} data-testid="save-status" role="status">
              {STATUS_TEXT[ws.status.state]}
              {ws.status.message ? `: ${ws.status.message}` : ''}
            </span>
            <button className="btn ghost" onClick={confirmStartOver} disabled={ws.phase !== 'ready'}>Start over</button>
          </div>
          {!ws.signedIn && <p className="note small">Your work is saved on this device only. Sign in to keep it across devices.</p>}
          {ws.phase !== 'ready' ? (
            <Loading what="Opening your workspace" />
          ) : (
            <>
              {/* both tabs stay mounted so the camera and selection survive a trip to the answer */}
              <div className="tab-body" hidden={tab !== 'canvas'}>
                <CanvasTab doc={ws.canvas} onChange={ws.setCanvas} catalog={catalog} run={run} />
              </div>
              <div className="tab-body answer" hidden={tab !== 'answer'}>
                <textarea
                  aria-label="Your answer"
                  placeholder="Write your design here"
                  value={ws.answer}
                  maxLength={MAX_ANSWER}
                  onChange={(e) => ws.setAnswer(e.target.value)}
                />
                <div className="muted small counter">{ws.answer.length.toLocaleString()} / {MAX_ANSWER.toLocaleString()}</div>
              </div>
            </>
          )}
        </section>
      </div>

      {drawer && <Drawer current={slug} onClose={closeDrawer} />}
      {ws.conflict && <ConflictDialog conflict={ws.conflict} onChoose={ws.resolveConflict} />}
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

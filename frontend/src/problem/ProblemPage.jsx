// ProblemPage: the LeetCode-style page (FRONTEND.md 4): a top bar and three panels, the problem on the left, the design top right and the console
// bottom right. It owns the page-level state (selection, drawer, tabs); useLayout owns where the panels are, the workspace hook owns the drawing and the
// answer, useHld owns Run and Submit, and the canvas components own their gestures.
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../api.js'
import { STATUS_TEXT } from '../autosave.js'
import { keepIds, normalise } from '../canvas/doc.js'
import * as hist from '../canvas/history.js'
import { selectionExists } from '../canvas/scene3d.js'
import { useAuth } from '../auth.jsx'
import { errorText, loadCatalog, problemLabel, useAsync } from '../hooks.js'
import { Link } from '../router.js'
import { lessonPath, sectionById } from '../learn/sections.js'
import { useProgress } from '../progress.jsx'
import { DifficultyChip, ErrorBox, HldMark, LldMark, Loading, Tick, TopicChips } from '../ui.jsx'
import { NotFound } from '../pages/NotFound.jsx'
import { CanvasTab } from './CanvasTab.jsx'
import { filesDiffer, normaliseFiles } from './files.js'
import { Divider } from './Divider.jsx'
import { Drawer } from './Drawer.jsx'
import { Modal } from './Modal.jsx'
import { Panel } from './Panel.jsx'
import { badgeOf, hldDone } from './submit.js'
import { TopBar } from './TopBar.jsx'
import { canDragH, canDragV, tracks } from './layout.js'
import { kitDoc, roleTitles, runReady, shouldSeed, startOverNote } from './kit.js'
import { useSettings } from './useSettings.js'
import { clearKept, readKept } from './solution.js'
import { useLayout } from './useLayout.js'
import { useWorkspace } from './useWorkspace.js'
import { HldDescription } from '../judge2/hld/HldDescription.jsx'
import { HldResultTab, HldRunPane } from '../judge2/hld/HldPanes.jsx'
import { SubmissionsTab } from '../judge2/SubmissionsTab.jsx'
import { HldCostMeter, useHldCost } from '../judge2/hld/HldCostMeter.jsx'
import { callerFile } from '../judge2/hld/describe.js'
import { loadHldProblem } from '../judge2/hld/load.js'
import { useHld } from '../judge2/hld/useHld.js'
import { loadLldData } from '../judge2/lld/data.js'
import { askGate, designNote, drawingHash, readPassed, rememberPassed } from '../judge2/lld/gate.js'
import { codeIds, displayName } from '../judge2/lld/paths.js'
import { solvedTime } from '../judge2/lld/submit.js'
import { SolutionTab } from '../solution/SolutionTab.jsx'
import { fromSolution, keepBeforeReplacing, nothingToLose } from '../solution/use.js'
import solutions from '../solution/vendor/index.js'

// The LLD code screen, fetched the first time "Go for LLD" opens it, so the problem page does not pay for it (21-JUDGE-REWRITE.md section 12)
const LldScreen = lazy(() => import('../judge2/lld/LldScreen.jsx'))

const MAX_ANSWER = 50000
// Why one tab: the design panel holds the drawing; the code is on the LLD screen
const DESIGN_TABS = [{ id: 'canvas', label: 'Canvas' }]
// Why: undo and redo do nothing on the code screen
const NOOP = () => {}
// Why a constant: the canvas can draw a run on its parts, but the HLD judge's result is not drawn there, so it is given one unchanging "nothing" and never re-renders for it
const NO_RUN = Object.freeze({ phase: 'idle' })
// Why: until the description loads there is no Serves list, and the part card needs one to ask
const NO_SERVES = Object.freeze({ applies: () => false })
// The progress chip (submit.js badgeOf): what the judges passed; before any pass, the hand mark with its menu (Attempted / clear). That mark comes from the
// one-problem progress route, and the shared progress copy is updated too so the lists tick without a refetch.
const ProgressBadge = ({ slug, refreshKey }) => {
  const { user } = useAuth()
  const { progress, setLocal } = useProgress()
  const [status, setStatus] = useState(null)
  // true when every Accepted of this reader was of a design copied from the solution (API-DESIGN 3.1.2): the word then says so
  const [assisted, setAssisted] = useState(false)
  const [open, setOpen] = useState(false)
  const [problem, setProblem] = useState('')
  const wrap = useRef(null)
  // An open menu closes on Escape and on a press anywhere else, as every menu does. Why capture: the canvas stops some presses before they bubble, and Escape
  // here must not also leave a full-size panel
  useEffect(() => {
    if (!open) return undefined
    const away = (e) => {
      if (wrap.current && !wrap.current.contains(e.target)) setOpen(false)
    }
    const escape = (e) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setOpen(false)
      wrap.current?.querySelector('button')?.focus()
    }
    document.addEventListener('pointerdown', away, true)
    document.addEventListener('keydown', escape, true)
    return () => {
      document.removeEventListener('pointerdown', away, true)
      document.removeEventListener('keydown', escape, true)
    }
  }, [open])

  // WHY reset on slug or user change: the mark of the previous problem or account must never show on the next one while its answer is on the way
  const badgeUser = user ? user.id : null
  useEffect(() => {
    setAssisted(false)
  }, [slug, badgeUser])
  useEffect(() => {
    if (!user) {
      setStatus(null)
      setAssisted(false)
      return undefined
    }
    let current = true
    api.getProblemProgress(slug).then((p) => {
      if (!current) return
      setStatus(p.status)
      setAssisted(p.solvedWithSolution === true)
    }, () => {
      // WHY cleared on error: a failed read says nothing, and the last answer may belong to another problem or account
      if (current) setAssisted(false)
    })
    return () => {
      current = false
    }
    // refreshKey changes after the first save, which the server ticks as attempted (API-DESIGN 3.3)
  }, [slug, user, refreshKey])

  if (!user) return <span className="badge muted" title="Sign in to track progress">Not tracked</span>
  const badge = badgeOf({ solved: Boolean(progress.lldPassed[slug]), hld: Boolean(progress.hldPassed[slug]), accepted: Boolean(progress.accepted[slug]), assisted, tick: status })
  if (badge.judged) return <span className={`badge ${badge.tone}`} data-testid="progress-badge">{badge.text}</span>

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
    <span className="menu-wrap" ref={wrap}>
      <button className={`badge ${badge.tone}`} onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} data-testid="progress-badge">
        {badge.text} ▾
      </button>
      {open && (
        <div className="menu" role="menu">
          <button role="menuitem" onClick={() => choose('attempted')}>Attempted</button>
          <button role="menuitem" onClick={() => choose(null)}>Clear</button>
        </div>
      )}
      {problem && <span className="error small"> {problem}</span>}
    </span>
  )
}

// "12 Dec, 14:05" for the moment a server copy was saved, so the person can tell which copy is newer; empty when the server did not say
const savedAt = (iso) => {
  const d = iso ? new Date(iso) : null
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''
}
const HALF_NAME = { canvas: 'drawing', answer: 'written answer', files: 'code' }

// The choice after a conflict (a 409, or a different copy found on load): each half that differs is named with when the saved copy
// was saved, and for the code which files differ, so it is clear what is at stake. Code is never overwritten without this question.
const ConflictDialog = ({ conflict, localFiles, onChoose }) => (
  <div className="modal-wrap" role="dialog" aria-modal="true" aria-label="Conflict">
    <div className="modal">
      <h3>This problem was changed somewhere else</h3>
      <p>The saved copy is different from the one on this device. Which one do you want to keep?</p>
      <ul className="conflict-list">
        {Object.entries(conflict).map(([name, c]) => {
          const when = savedAt(c.updatedAt)
          // the code screen's files are shown by the names the reader knows them by (judge2/lld/paths.js)
          const differ = name === 'files' ? filesDiffer(localFiles, c.value).map(displayName) : []
          return (
            <li key={name}>
              Your {HALF_NAME[name]}{when ? `: the saved copy is from ${when}` : ''}
              {differ.length > 0 && <> (differs in <strong>{differ.join(', ')}</strong>)</>}
            </li>
          )
        })}
      </ul>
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

// Result is where Submit shows its progress and verdict (FRONTEND.md 7.3); Submissions lists the past ones of both judges (7.4).
// Why the Solution tab is back: each problem now has one reference design of the new judges (content/problems2/*/lld/solution.yaml), checked by their
// calibration. It is shown only for a problem that has one, and only "Use this solution" there copies it to the reader's canvas, after keeping their own design.
const LEFT_TABS = [
  { id: 'description', label: 'Description' },
  { id: 'answer', label: 'Answer' },
  { id: 'result', label: 'Result' },
  { id: 'solution', label: 'Solution' },
  { id: 'submissions', label: 'Submissions' },
]
// Why fixed words here: each says what is replaced and what stays, before anything happens
const QUESTIONS = {
  use: { title: 'Use this solution?', body: 'It replaces your drawing and your code. What you have now is kept in this browser until you sign out, and you can bring it back on this tab.', yes: 'Use this solution' },
  restore: { title: 'Bring this design back?', body: 'It replaces your drawing and your code. What you have now is kept too.', yes: 'Bring back' },
}
const NOT_KEPT = 'Your design could not be kept in this browser, so nothing was changed. Free some storage or allow it, then try again.'

const CONSOLE_TABS = [
  { id: 'testcase', label: 'Testcase' },
  { id: 'result', label: 'Test Result' },
]

const ProblemBody = ({ slug, data, catalog }) => {
  const { problem, nav, links } = data
  const { user } = useAuth()
  const { progress, setLocal } = useProgress()
  const ws = useWorkspace({ slug, user, catalog })
  const lay = useLayout()
  const [leftTab, setLeftTab] = useState('description')
  const [consoleTab, setConsoleTab] = useState('testcase')
  const [selection, setSelection] = useState(null)
  const [drawer, setDrawer] = useState(false)
  const [badgeKey, setBadgeKey] = useState(0)
  const userId = user ? user.id : null
  // ---- the HLD judge's problem description (21-JUDGE-REWRITE.md section 2) ----
  // One load per problem, shared with the description slot, so its Retry is also what unlocks Run and Submit. There is no other judge to fall back to.
  const hldQ = useAsync(() => loadHldProblem(slug), [slug])
  // Why the slug check: for a moment after moving to another problem the last answer is still the old problem's
  const spec = hldQ.data && hldQ.data.slug === slug ? hldQ.data : null
  // What the code tests ask of every design, for the description: from the code part's public data, loaded apart from the judge. A problem with no code
  // part has none, and a failed load leaves the description as it was
  const demandsQ = useAsync(() => loadLldData(slug).then((d) => ({ slug, list: d?.demands ?? null })), [slug])
  const demands = demandsQ.data?.slug === slug ? demandsQ.data.list : null
  // Why made once: the kit, the roles and the Client card read it on every render. Null until loaded, so the starting canvas is never laid from half a description
  const judge = useMemo(() => (spec ? callerFile(spec) : null), [spec])
  // ---- the problem kit (K1): one Client per caller, already set to its role, is the starting design ----
  const kit = useMemo(() => kitDoc(judge, catalog), [judge, catalog])
  const roles = useMemo(() => roleTitles(judge), [judge])
  const { settings } = useSettings()
  // ---- undo and redo (FRONTEND.md 5.4): every design edit goes through `edit`, which remembers the document it replaced ----
  const history = useRef(hist.emptyHistory())
  const [, bump] = useState(0)
  // `opts` is passed through to setCanvas ({ quiet: true } for the auto-pan's camera move, which is not an edit and so never dirties the document)
  const edit = useCallback(
    (updater, opts) =>
      ws.setCanvas((d) => {
        const next = typeof updater === 'function' ? updater(d) : updater
        if (next !== d && hist.isEdit(d, next)) {
          history.current = hist.record(history.current, d)
          bump((n) => n + 1)
        }
        return next
      }, opts),
    [ws.setCanvas], // eslint-disable-line react-hooks/exhaustive-deps
  )
  // The one-time move of an older Serves list (and useHld's rename of old caller ids): saved and synced with the drawing (not quiet, so it dirties the canvas) but not an undo step,
  // because the browser's copy is cleared once it ran and an undo would then lose the lists for good. `whenLoaded`: only once this problem's and account's own load has finished (canvasEdit.js says why).
  // Why `quiet` is passed on: useHld's caller rename of an untouched starting kit must not be saved.
  const moveServes = useCallback((updater, opts) => ws.setCanvas(updater, { quiet: opts?.quiet, whenLoaded: true }), [ws.setCanvas]) // eslint-disable-line react-hooks/exhaustive-deps
  // Why here and not with `spec` above: the Serves tab writes to the canvas through `edit`, so it is saved, synced and undoable like any other change of a part, and `edit`
  // is only defined at this point. Nothing above reads `hld`.
  const hld = useHld({ on: Boolean(spec), ready: ws.phase === 'ready', slug, spec, doc: ws.canvas, catalog, kit, signedIn: ws.signedIn, userId, onEdit: edit, onMove: moveServes })
  // The cost meter (H9b): the line above the canvas and the price a hovered part shows, from one priced drawing
  const cost = useHldCost({ slug, design: hld.design, doc: ws.canvas, catalog, roles, on: Boolean(spec) && ws.phase === 'ready' })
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
  // A removed part's id is not given to the next part while its code is saved (doc.js keepIds). Why during render: it must hold before the next click
  keepIds(useMemo(() => codeIds(ws.files), [ws.files.files])) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => keepIds(new Set()), [])
  const splitRef = useRef(null)
  const rightRef = useRef(null)
  const mark = progress.problems[slug] && progress.problems[slug].status

  // Why a ref: the kit is laid through an updater, which must see the newest files and not a render's copy
  const filesRef = useRef(ws.files)
  filesRef.current = ws.files
  // Showing a run's result means the console must be on screen: it is opened if folded, and full size on another panel is left (spec 4.5).
  const revealConsole = () => {
    setConsoleTab('result')
    if (!lay.narrow && lay.layout.folded.console) lay.fold('console')
    if (lay.full && lay.full !== 'console') lay.toggleFullSize(lay.full)
  }
  // Showing a submission's progress means the left panel must be on screen, as revealConsole does for a Run
  const revealResult = () => {
    setLeftTab('result')
    if (!lay.narrow && lay.layout.folded.problem) lay.fold('problem')
    if (lay.full && lay.full !== 'problem') lay.toggleFullSize(lay.full)
  }
  // A part link in a result: a maximised result gives the canvas back, the canvas is brought to view, and the part is selected and panned to (CanvasTab `focus`)
  const [focus, setFocus] = useState(null)
  const focusPart = (target) => {
    if (lay.full && lay.full !== 'design') lay.toggleFullSize(lay.full)
    if (!lay.narrow && lay.layout.folded.design) lay.fold('design')
    setSelection(target)
    setFocus((f) => ({ id: target.id, n: (f ? f.n : 0) + 1 }))
  }
  // A Submit that passed marks the lists at once, with no second read of the progress
  useEffect(() => {
    if (hld.submit.phase === 'done' && hld.submit.result?.verdict === 'design_accepted') setLocal('hldPassed', slug, new Date().toISOString())
  }, [hld.submit]) // eslint-disable-line react-hooks/exhaustive-deps
  // ---- the LLD code screen (judge2/lld; 21-JUDGE-REWRITE.md section 2, steps 10 and 11) ----
  // `code` is set the first time the screen opens and stays, so going back to the drawing keeps the open file, the last result and the loaded Python.
  // Why its slug: after moving to another problem the old problem's screen must not show
  const [code, setCode] = useState(null)
  const [onCode, setOnCode] = useState(false)
  const [codeState, setCodeState] = useState({ runnable: false, running: false, submitting: false })
  const [codeNote, setCodeNote] = useState('')
  const codeActions = useRef(null)
  const codeOpen = onCode && code?.slug === slug
  useEffect(() => {
    setOnCode(false)
    setCodeNote('')
  }, [slug, userId])
  // the note describes one tap on one design
  useEffect(() => setCodeNote(''), [hld.design])
  // A Submit for HLD that passed here is remembered, so "Go for LLD" can tell when the drawing has changed since (judge2/lld/gate.js)
  useEffect(() => {
    const s = hld.submit
    if (s.phase === 'done' && s.submission?.passed) rememberPassed(window.localStorage, slug, userId, { hash: drawingHash(JSON.parse(s.sent)), submissionId: s.submission.id })
  }, [hld.submit]) // eslint-disable-line react-hooks/exhaustive-deps
  // Why "Go for LLD" is locked for the drawing on screen, or '' (gate.js): it looked open after a passed drawing was edited. Only said when this
  // browser saw a pass; a press still asks the server, and the passed drawing put back opens it again. After the effect above, so a new pass is known
  const [locked, setLocked] = useState('')
  useEffect(() => {
    const { latest, design } = hld
    const known = ws.signedIn && design && latest.state === 'ready' && latest.hldDone
    setLocked((known && designNote({ drawing: design, passed: readPassed(window.localStorage, slug, userId), submission: latest.submission })) || '')
  }, [hld.design, hld.latest, hld.submit, ws.signedIn, slug, userId]) // eslint-disable-line react-hooks/exhaustive-deps
  // "Go for LLD". The server says whether this drawing passed Submit for HLD (gate.js), so a pass on another device counts and an old one does not.
  // Signed out, and for a problem with no code part yet, useHld says why. Why one at a time: each tap would ask the server again
  const going = useRef(false)
  const openCode = async () => {
    const { latest } = hld
    if (!ws.signedIn) return hld.goLld()
    setCodeNote('')
    let data
    try {
      data = await loadLldData(slug)
    } catch {
      return setCodeNote('The code screen could not load. Check your connection and try again.')
    }
    if (!data) return hld.goLld()
    // Why the drawing may be missing: the description has not loaded yet, and the screen needs it
    const drawing = hld.design
    if (!drawing || ws.phase !== 'ready') return setCodeNote('Still opening your design. Try again in a moment.')
    const gate = await askGate(api.postLldGate, slug, drawing)
    if (gate && !gate.open) return setCodeNote(gate.note)
    if (gate) {
      // kept for a later visit when the server cannot be asked
      rememberPassed(window.localStorage, slug, userId, { hash: drawingHash(drawing), submissionId: latest.submission?.id })
    } else {
      // the server could not say (offline, a limit, a Submit in the line): go by what this browser and the newest HLD Submit show
      if (latest.state !== 'ready' || !latest.hldDone) return hld.goLld()
      const why = designNote({ drawing, passed: readPassed(window.localStorage, slug, userId), submission: latest.submission })
      if (why) return setCodeNote(why)
    }
    setCode({ slug, data })
    return setOnCode(true)
  }
  const goLld = async () => {
    if (going.current) return
    going.current = true
    try {
      await openCode()
    } finally {
      going.current = false
    }
  }
  // Solved, once the LLD judge says so: the lists and this page show it with no second read of the progress
  const onSolved = useCallback((at) => {
    const time = solvedTime(progress.lldPassed[slug], at)
    // Why not without a time: setLocal with nothing would remove the mark
    if (time) setLocal('lldPassed', slug, time)
  }, [progress.lldPassed, setLocal, slug])
  // Run and Submit (judge2/hld/useHld.js): the page brings the panel that will answer into view, then the hook does the work. On the code screen Run is its own
  const doRun = () => {
    if (codeOpen) return codeActions.current?.run()
    revealConsole()
    void hld.doRun()
  }
  const doSubmit = () => {
    if (codeOpen) return codeActions.current?.submit()
    revealResult()
    void hld.doSubmit()
  }
  // a step back can remove the part that is selected; the settings panel must not keep editing it
  useEffect(() => {
    if (!selectionExists(ws.canvas, selection)) setSelection(null)
  }, [ws.canvas, selection])
  // the first save ticks the problem "attempted" on the server; refresh the badge once when a save completes
  const prevState = useRef(ws.status.state)
  useEffect(() => {
    if (prevState.current === 'saving' && ws.status.state === 'saved') setBadgeKey((k) => k + 1)
    prevState.current = ws.status.state
  }, [ws.status.state])

  // When the kit is laid: once per opened workspace ('load', decided the first time both the workspace and the judge file are there) and after Start over
  // ('startover', waits for the cleared canvas). Why not whenever the canvas is empty: a reader who deleted the clients on purpose must not see them come back.
  const seedMode = useRef('load')
  // Counts the times the kit was laid; the canvas fits its views to the kit on each (Why: the views framed the canvas while it was still empty, so the
  // kit could sit off screen). A later visit has a saved view and no seed, so its camera is the reader's own.
  const [seedFit, setSeedFit] = useState(0)
  useEffect(() => {
    // WHY re-armed while the workspace loads: another problem or account opens a new workspace, which gets its own one decision
    if (ws.phase !== 'ready') {
      if (seedMode.current !== 'startover') seedMode.current = 'load'
      return
    }
    // WHY the slug check: for a moment after moving to another problem the judge file can still be the last one's, and its clients are not this problem's
    if (seedMode.current === 'off' || !judge || (judge.slug && judge.slug !== slug)) return
    if (shouldSeed(ws.canvas, ws.files, kit)) {
      seedMode.current = 'off'
      // WHY quiet and not `edit`: opening a problem is not an edit, so the kit is neither saved (the server would tick the problem attempted) nor an undo step;
      // it is saved with the reader's first real edit, like any part of the document
      ws.setCanvas((d) => (shouldSeed(d, filesRef.current, kit) ? kit : d), { quiet: true })
      setSeedFit((n) => n + 1)
    } else if (seedMode.current === 'load') {
      seedMode.current = 'off'
    }
  }, [ws.phase, judge, kit, slug, ws.canvas, ws.files]) // eslint-disable-line react-hooks/exhaustive-deps

  // What Start over says once it has cleared (first-user test, pain 8: the first press showed no visible change). Cleared by the next edit to the canvas.
  const [startNote, setStartNote] = useState('')
  const confirmStartOver = () => {
    // the kept designs go too and nothing can bring them back, so the question says so when there are any
    const alsoKept = readKept(slug, userId).length ? ' It also deletes the designs kept on the Solution tab.' : ''
    if (window.confirm(`Start over? This clears your canvas, your answer and your code, here and on the server.${alsoKept}`)) {
      // Start over gives the kit again (K1), once the cleared canvas arrives
      seedMode.current = 'startover'
      // the document is replaced wholesale, so nothing earlier can be stepped back to
      history.current = hist.emptyHistory()
      // WHY cleared only after startOver succeeds: if the server delete fails the reader's design is still there, and so must its snapshot be
      void ws.startOver().then((ok) => {
        // the design is still there, so there is no fresh start to lay the kit on
        if (ok === false) {
          seedMode.current = 'off'
          return
        }
        // the designs kept in this browser are copies of the reader's work, so Start over clears them too
        clearKept(slug, userId)
        // a new object even when nothing was said, so the tab reads again that nothing is kept
        setOutcome({ here })
        setStartNote(startOverNote(kit.nodes.length > 0))
      })
    }
  }
  // the words go when the reader changes the canvas again: they describe the moment of clearing, not the design
  useEffect(() => {
    if (startNote && ws.canvas.nodes.length > kit.nodes.length) setStartNote('')
  }, [ws.canvas.nodes.length]) // eslint-disable-line react-hooks/exhaustive-deps
  // ---- "Use this solution" and "Bring back" (solution/use.js): the page owns the replacement, as it owns the history and the seeding ----
  // `ask` is the open question; `outcome` what the last press did, for this problem and account only
  const [ask, setAsk] = useState(null)
  const [outcome, setOutcome] = useState(null)
  const here = `${userId}:${slug}`
  const last = outcome?.here === here ? outcome : null
  // The list as shown. Why read again after each press and each load: a press changes it, and a sign-in moves it (useWorkspace). A press reads storage itself
  const kept = useMemo(() => readKept(slug, userId), [slug, userId, ws.phase, outcome])
  useEffect(() => {
    setAsk(null)
    setOutcome(null)
  }, [slug, userId])
  // Canvas and files change together and autosave saves them. Why the history starts empty, as after Start over: Ctrl+Z must never bring a canvas back without its files
  const replaceWorkspace = ({ canvas, files }) => {
    history.current = hist.emptyHistory()
    seedMode.current = 'off'
    ws.setCanvas(canvas)
    ws.setFiles(files)
    setSelection(null)
    setStartNote('')
    // the views fit the new drawing, which has no camera of its own
    setSeedFit((n) => n + 1)
  }
  // The one step of both buttons: keep what is there, then replace. `next` is the new workspace, `at` the kept design it comes from (none for the solution)
  const present = () => ({ canvas: ws.canvas, files: ws.files })
  const put = ({ next, at }) => {
    if (!keepBeforeReplacing({ slug, userId, present: present(), next, taken: at, kit, catalog })) return setOutcome({ here, problem: NOT_KEPT })
    replaceWorkspace(next)
    return setOutcome({ here, used: !at })
  }
  // no question when nothing would be lost
  const press = (what) => (nothingToLose(present(), kit, what.next, catalog) ? put(what) : setAsk(what))
  const pressUse = (solution) => {
    let next
    try {
      next = fromSolution(solution, catalog)
    } catch (err) {
      console.error(err)
      return setOutcome({ here, problem: 'This solution cannot be put on the canvas. Nothing was changed. Reload the page and try again.' })
    }
    return press({ next })
  }
  // read from storage and not from the render's list: another tab may have changed it
  const stillKept = (at) => readKept(slug, userId).find((k) => k.at === at)
  const restorePress = (at) => {
    const found = stillKept(at)
    // gone: the list on screen is read again
    if (!found) return setOutcome({ here })
    return press({ next: { canvas: normalise(found.canvas), files: normaliseFiles(found.files) }, at })
  }
  const confirmAsk = () => {
    const what = ask
    setAsk(null)
    return what.at && !stillKept(what.at) ? setOutcome({ here }) : put(what)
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

  const consolePanes = (
    <>
      <div className="pane scroll" role="tabpanel" id="pane-console-testcase" aria-labelledby="tab-console-testcase" hidden={consoleTab !== 'testcase'}>
        <p className="muted small">Run judges the design on the canvas against the problem's visible tests, here in your browser. Nothing is saved. Submit runs every test on the server.</p>
      </div>
      <div className="pane scroll" role="tabpanel" id="pane-console-result" aria-labelledby="tab-console-result" hidden={consoleTab !== 'result'}>
        <HldRunPane run={hld.run} stale={hld.runStale} sentSince={hld.submit.phase === 'done' && hld.submit.sent === hld.run.sent} doc={ws.canvas} catalog={catalog} roles={roles} onSelect={focusPart} hasParts={kit.nodes.length > 0} />
      </div>
    </>
  )
  // Why a fallback and not a state change: moving to a problem with no solution while on that tab shows the description, not an empty panel
  const loadSolution = Object.hasOwn(solutions, slug) ? solutions[slug] : null
  const shownTab = leftTab === 'solution' && !loadSolution ? 'description' : leftTab
  const problemPanel = (
    <Panel {...panelProps('problem')} title="Problem" tabs={loadSolution ? LEFT_TABS : LEFT_TABS.filter((t) => t.id !== 'solution')} active={shownTab} onTab={setLeftTab}>
      <div className="pane scroll" role="tabpanel" id="pane-problem-description" aria-labelledby="tab-problem-description" hidden={shownTab !== 'description'}>
        <h1 className="problem-title">
          <span className="problem-no">{problemLabel(problem.number)}</span> {problem.title} {mark && <Tick status={mark} accepted={Boolean(progress.accepted[slug])} />}
          {/* a pass of this judge's Submit shows unmarked; a stored mark is the old judge's and says so */}
          {hld.done ? <HldMark solved={Boolean(progress.lldPassed[slug])} /> : hldDone(progress.hldAccepted, progress.accepted, slug) && <HldMark old />}
          {progress.lldPassed[slug] && <LldMark />}
        </h1>
        <p className="chips">
          <DifficultyChip difficulty={problem.difficulty} />
        </p>
        <HldDescription spec={spec} error={hldQ.error} onRetry={hldQ.retry} demands={demands} />
        {problem.topics.length > 0 && (
          <Fold title="Topics">
            <TopicChips topics={problem.topics} />
          </Fold>
        )}
        {links.articles.length > 0 && (
          <Fold title="Read first">
            <ul>
              {links.articles.map((a) => (
                <li key={a.slug}><Link to={lessonPath(a)}>{a.title}</Link> <span className="muted small">{(sectionById(a.section) || {}).kind || ''}</span></li>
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
      <div className="pane answer" role="tabpanel" id="pane-problem-answer" aria-labelledby="tab-problem-answer" hidden={shownTab !== 'answer'}>
        <textarea aria-label="Your answer" placeholder="Write your design here" value={ws.answer} maxLength={MAX_ANSWER} onChange={(e) => ws.setAnswer(e.target.value)} />
        <div className="muted small counter">{ws.answer.length.toLocaleString()} / {MAX_ANSWER.toLocaleString()}</div>
      </div>
      <div className="pane scroll" role="tabpanel" id="pane-problem-result" aria-labelledby="tab-problem-result" hidden={shownTab !== 'result'}>
        <HldResultTab hld={hld} signedIn={ws.signedIn} doc={ws.canvas} catalog={catalog} roles={roles} onSelect={focusPart} judged={spec?.judged} />
      </div>
      {/* mounted while hidden, so switching tabs does not rebuild the drawing; keyed so another problem starts covered */}
      {loadSolution && (
        <div className="pane scroll" role="tabpanel" id="pane-problem-solution" aria-labelledby="tab-problem-solution" hidden={shownTab !== 'solution'}>
          <SolutionTab key={slug} slug={slug} load={loadSolution} catalog={catalog} onUse={ws.phase === 'ready' ? pressUse : undefined} onRestore={restorePress} kept={ws.phase === 'ready' ? kept : undefined} used={Boolean(last?.used)} problem={last?.problem} />
        </div>
      )}
      <div className="pane scroll" role="tabpanel" id="pane-problem-submissions" aria-labelledby="tab-problem-submissions" hidden={shownTab !== 'submissions'}>
        <SubmissionsTab slug={slug} signedIn={ws.signedIn} userId={userId} open={shownTab === 'submissions' && !codeOpen} stamp={hld.latest.submission?.id} />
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
  )

  return (
    <div className="problem-page">
      <TopBar
        slug={slug}
        nav={nav}
        signedIn={ws.signedIn}
        loaded={Boolean(spec)}
        canRun={codeOpen ? codeState.runnable : Boolean(spec) && runReady({ opened: ws.phase === 'ready', judgeLoading: false, seeding: seedMode.current !== 'off', canvas: ws.canvas, files: ws.files, kit })}
        running={codeOpen ? codeState.running : hld.run.phase === 'running'}
        submitting={codeOpen ? codeState.submitting : hld.submitting}
        onRun={doRun}
        onSubmit={doSubmit}
        onSave={() => void ws.saveNow()}
        // on the code screen the canvas is out of sight, so Ctrl+Z outside the editor must not change it
        onUndo={codeOpen ? NOOP : undo}
        onRedo={codeOpen ? NOOP : redo}
        onList={() => setDrawer(true)}
        onResetLayout={lay.reset}
        lld={{
          screen: codeOpen ? 'lld' : 'hld',
          always: Boolean(spec),
          onGo: () => void goLld(),
          onBack: () => {
            setCodeNote('')
            setOnCode(false)
          },
          // Why never blocked: an empty handler may still be submitted; its tests then fail with their reason
          blocked: () => false,
          locked,
          note: codeNote || (codeOpen ? '' : hld.note || (locked && `Go for LLD is locked. ${locked}.`)),
        }}
      />

      {/* Why hidden and not removed: the canvas keeps its camera and selection while the reader is on the code screen */}
      <div className={`split ${narrow ? 'is-narrow' : ''}`} ref={splitRef} hidden={codeOpen} style={narrow ? undefined : { gridTemplateColumns: t.cols }}>
        {problemPanel}

        <Divider axis="h" boxRef={splitRef} value={layout.h} onChange={lay.setH} label="Resize the problem panel" disabled={narrow || !canDragH(layout, full)} hidden={Boolean(full)} />

        <div className={`right-col ${rightHidden ? 'is-hidden' : ''} ${allRightFolded ? 'all-folded' : ''}`} ref={rightRef} style={narrow ? undefined : { gridTemplateRows: t.rows }}>
          <Panel
            {...panelProps('design')}
            title="Design"
            tabs={DESIGN_TABS}
            active="canvas"
            onTab={NOOP}
            actions={
              <>
                {startNote && <span className="muted small start-note" role="status" data-testid="start-note">{startNote}</span>}
                <button type="button" className="btn ghost sm" onClick={confirmStartOver} disabled={ws.phase !== 'ready'}>Start over</button>
              </>
            }
          >
            <div className="pane canvas-pane" role="tabpanel" id="pane-design-canvas" aria-labelledby="tab-design-canvas">
              {!ws.signedIn && <p className="note small">Your work is saved on this device only. Sign in to keep it across devices.</p>}
              {/* the cost meter (H9b) sits above the canvas, priced by the judge's own code so it equals the judge's base cost */}
              <HldCostMeter cost={cost} />
              {ws.phase !== 'ready' ? <Loading what="Opening your workspace" /> : <CanvasTab doc={ws.canvas} onChange={edit} catalog={catalog} run={NO_RUN} selection={selection} onSelect={setSelection} history={{ canUndo: history.current.past.length > 0, canRedo: history.current.future.length > 0, undo, redo }} fileApi={{ files: ws.files, setFiles: ws.setFiles, judge, serves: hld.serves || NO_SERVES }} roles={roles} seedFit={seedFit} wire={settings.wire} partPrices={cost.prices} focus={focus} />}
            </div>
          </Panel>

          <Divider axis="v" boxRef={rightRef} value={layout.v} onChange={lay.setV} label="Resize the console" disabled={narrow || !canDragV(layout, full)} hidden={Boolean(full)} />

          <Panel {...panelProps('console')} title="Console" tabs={CONSOLE_TABS} active={consoleTab} onTab={setConsoleTab}>
            {consolePanes}
          </Panel>
        </div>
      </div>

      {code?.slug === slug && spec && (
        <Suspense fallback={<Loading what="Opening the code screen" />}>
          <LldScreen
            key={slug}
            slug={slug}
            signedIn={ws.signedIn}
            userId={userId}
            save={ws.saveNow}
            onSolved={onSolved}
            hidden={!codeOpen}
            data={code.data}
            design={hld.design}
            doc={ws.canvas}
            catalog={catalog}
            files={ws.files}
            setFiles={ws.setFiles}
            status={{ state: ws.status.state, message: ws.status.message }}
            ready={ws.phase === 'ready'}
            description={<HldDescription spec={spec} error={hldQ.error} onRetry={hldQ.retry} demands={demands} />}
            actions={codeActions}
            onState={setCodeState}
            onShowPart={(id) => {
              setOnCode(false)
              focusPart({ type: 'node', id })
            }}
          />
        </Suspense>
      )}

      {ask && (
        <Modal title={QUESTIONS[ask.at ? 'restore' : 'use'].title} onClose={() => setAsk(null)}>
          <p>{QUESTIONS[ask.at ? 'restore' : 'use'].body}</p>
          <div className="modal-actions">
            {/* the safe choice has the focus, so Enter changes nothing */}
            <button type="button" className="btn" data-autofocus onClick={() => setAsk(null)}>Cancel</button>
            <button type="button" className="btn primary" onClick={confirmAsk}>{QUESTIONS[ask.at ? 'restore' : 'use'].yes}</button>
          </div>
        </Modal>
      )}
      {drawer && <Drawer current={slug} onClose={closeDrawer} />}
      {ws.conflict && <ConflictDialog conflict={ws.conflict} localFiles={ws.files} onChoose={(choice) => {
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
  if (problem.error && problem.error.status === 404) return <NotFound what="problem" to="/problems" toLabel="Browse all problems" />
  if (problem.error) return <div className="page narrow"><ErrorBox error={problem.error} onRetry={problem.retry} /></div>
  if (catalog.error) return <div className="page narrow"><ErrorBox error={catalog.error} onRetry={catalog.retry} /></div>
  if (!problem.data || !catalog.data) return <div className="page narrow"><Loading what="Opening the problem" rows={6} /></div>
  return <ProblemBody slug={slug} data={problem.data} catalog={catalog.data} />
}

// ProblemPage: the LeetCode-style page (FRONTEND.md 4): a top bar and three panels, the problem on the left, the design top right and the console
// bottom right. It owns the page-level state (run result, selection, drawer, tabs); useLayout owns where the panels are, the workspace hook owns the
// drawing and the answer, and the canvas components own their gestures.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../api.js'
import { STATUS_TEXT } from '../autosave.js'
import { normalise, toSaveable } from '../canvas/doc.js'
import * as hist from '../canvas/history.js'
import { selectionExists } from '../canvas/scene3d.js'
import { Blocks } from '../Blocks.jsx'
import { useAuth } from '../auth.jsx'
import { errorText, loadCatalog, problemLabel, useAsync } from '../hooks.js'
import { Link, navigate } from '../router.js'
import { createRunner } from '../judge/client.js'
import { usePathChecks } from './usePathChecks.js'
import { makeBrowserWorker } from '../judge/browser.js'
import { lessonPath, sectionById } from '../learn/sections.js'
import { useProgress } from '../progress.jsx'
import { DifficultyChip, ErrorBox, HldMark, Loading, Tick, TopicChips } from '../ui.jsx'
import { NotFound } from '../pages/NotFound.jsx'
import { CanvasTab } from './CanvasTab.jsx'
import { Contract } from './Contract.jsx'
import { CodeReference } from './CodeReference.jsx'
import { LldLayout } from './LldLayout.jsx'
import { lldErrors } from './lldLayout.js'
import { useLldLayout } from './useLldLayout.js'
import { usePhone } from './usePhone.js'
import { addEndpoints, firstFileToOpen, hasLld, lldView, notWritten, planFiles, readScreen, routeText, writeScreen } from './lld.js'
import { FilePane } from './FilePane.jsx'
import { CANVAS, closeTab, initialTabs, openTab, pruneTabs, renameTab, selectTab } from './fileTabs.js'
import { addHelper, filesDiffer, forSave, normaliseFiles, partsWithFiles } from './files.js'
import { scan } from './python-check.js'
import { Divider } from './Divider.jsx'
import { Drawer } from './Drawer.jsx'
import { Modal } from './Modal.jsx'
import { Panel } from './Panel.jsx'
import { ResultTab } from './ResultTab.jsx'
import { SolutionTab } from './SolutionTab.jsx'
import { SubmissionsTab } from './SubmissionsTab.jsx'
import { TestResult } from './TestResult.jsx'
import { hldDone, phaseOf } from './submit.js'
import { useSubmit } from './useSubmit.js'
import { endpointStates, overlayOf } from './result.js'
import { TopBar } from './TopBar.jsx'
import { canDragH, canDragV, tracks } from './layout.js'
import { kitDoc, roleTitles, runReady, shouldSeed, startOverNote } from './kit.js'
import { Goals } from './Goals.jsx'
import { goalsOf } from './goals.js'
import { partNames } from './names.js'
import { useSettings } from './useSettings.js'
import { clearSnapshot, createOpenTimer, designDiffers, earlyFromSearch, filesToRedo, filesToUndo, linkCopy, planReplace, readSnapshot, writeSnapshot } from './solution.js'
import { useLayout } from './useLayout.js'
import { useWorkspace } from './useWorkspace.js'
import { WhatIfBar } from './WhatIfBar.jsx'
import { failableParts, isWhatIf, whatIfJudge, whatIfLabel } from './whatIf.js'
import { Estimate } from './Estimate.jsx'
import { hld2Enabled } from '../judge2/hld/enabled.js'
import { HldDescription } from '../judge2/hld/HldDescription.jsx'
import { HldResultTab, HldRunPane, HldSubmissionsTab } from '../judge2/hld/HldPanes.jsx'
import { HldCostMeter, useHldCost } from '../judge2/hld/HldCostMeter.jsx'
import { callerFile } from '../judge2/hld/describe.js'
import { loadHldProblem } from '../judge2/hld/load.js'
import { useHld } from '../judge2/hld/useHld.js'

const MAX_ANSWER = 50000
// Why a constant: the canvas draws an old judge's run on its parts; the new HLD judge's result is not drawn there (yet), so it is given one unchanging "nothing" and never re-renders for it
const NO_RUN = Object.freeze({ phase: 'idle' })
const STATUS_LABEL = { attempted: 'Attempted', solved: 'Solved' }
// the judge's Accepted wins over the hand tick in the badge's word (FRONTEND.md 7.3: "Accepted shown everywhere")

// The badge with its menu (Attempted / Solved / clear). The status comes from the one-problem progress route, and the
// shared progress copy is updated too so the lists tick without a refetch.
const ProgressBadge = ({ slug, refreshKey }) => {
  const { user } = useAuth()
  const { progress, setLocal } = useProgress()
  const [status, setStatus] = useState(null)
  // true when every Accepted of this reader was of a design copied from the solution (API-DESIGN 3.1.2): the word then says so
  const [assisted, setAssisted] = useState(false)
  const [open, setOpen] = useState(false)
  const [problem, setProblem] = useState('')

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
  const accepted = Boolean(progress.accepted[slug])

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
      <button className={`badge ${accepted ? (assisted ? 'badge-assisted' : 'badge-solved') : status ? `badge-${status}` : ''}`} onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open}>
        {accepted ? (assisted ? 'Solved with solution' : 'Accepted') : STATUS_LABEL[status] || 'Not started'} ▾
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
          const differ = name === 'files' ? filesDiffer(localFiles, c.value) : []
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

// Result is where Submit shows its progress and verdict (FRONTEND.md 7.3); Submissions is the history of them (7.4)
// Solution sits right after Description, as LeetCode puts its solutions beside the statement (what it shows and when is SolutionTab's)
const LEFT_TABS = [
  { id: 'description', label: 'Description' },
  { id: 'solution', label: 'Solution' },
  { id: 'answer', label: 'Answer' },
  { id: 'result', label: 'Result' },
  { id: 'submissions', label: 'Submissions' },
]
// With the new HLD judge there is no solution tab: the stored solutions are drawings for the old judge, and copying one onto this canvas would hand the reader a design
// the new judge was never calibrated on
const LEFT_TABS_HLD = LEFT_TABS.filter((t) => t.id !== 'solution')
const CONSOLE_TABS = [
  { id: 'testcase', label: 'Testcase' },
  { id: 'result', label: 'Test Result' },
]

const ProblemBody = ({ slug, data, catalog }) => {
  const { problem, nav, links } = data
  const { user } = useAuth()
  const { progress, setAccepted, setHldAccepted } = useProgress()
  const ws = useWorkspace({ slug, user, catalog })
  const lay = useLayout()
  // the code screen's own layout (tk-lld-layout): the design screen's tk-layout is not touched by it
  const lld = useLldLayout()
  const phone = usePhone()
  const [leftTab, setLeftTab] = useState('description')
  const [consoleTab, setConsoleTab] = useState('testcase')
  const [selection, setSelection] = useState(null)
  const [drawer, setDrawer] = useState(false)
  const [run, setRun] = useState({ phase: 'idle' })
  const [badgeKey, setBadgeKey] = useState(0)
  // ---- the solution (API-DESIGN 3.1.2) ----
  // `early` is ?early=1 on the page address, read once; `shown` is the reader's "Show anyway" (kept for this problem only, so another problem is locked again)
  const [early] = useState(() => earlyFromSearch(window.location.search))
  // Whether this problem shows the new HLD judge's description (22-HLD-JUDGE-PLAN.md H8): on by the list in judge2/hld/enabled.js or by ?hld2=1; off, the page is exactly as before.
  // Why useMemo on the slug: a move to another problem in the same page must read its own switch, not the first problem's.
  const hld2 = useMemo(() => hld2Enabled(slug, window.location.search), [slug])
  const [shown, setShown] = useState(false)
  // the replacement waiting for the reader's yes: { kind: 'solution' | 'snapshot', design } or null. The design is { canvas, files } as the API stores them.
  const [ask, setAsk] = useState(null)
  // the design the last Copy to Canvas replaced, so the reader can have it back (kept in this browser, stamped with the account)
  const [snapshot, setSnapshot] = useState(null)
  const [copied, setCopied] = useState(false)
  // what the Solution tab has learned per user and slug (unlocked, the fetched solution); here so it survives the tab being unmounted on a tab switch
  const solutionCache = useRef(new Map())
  const userId = user ? user.id : null
  useEffect(() => {
    setShown(false)
    setAsk(null)
    setCopied(false)
    setSnapshot(userId ? readSnapshot(slug, userId) : null)
  }, [slug, userId])
  // How long this problem has been open, counted while the page is on screen, for the solution's 20-minute rule. Why here and not in the Solution tab: the time is spent on every tab.
  useEffect(() => {
    if (!userId) return undefined
    const timer = createOpenTimer({ slug, userId })
    const id = window.setInterval(timer.tick, 5000)
    const onVisibility = () => (document.visibilityState === 'hidden' ? timer.tick() : timer.resume())
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', timer.tick)
    const inputs = ['keydown', 'pointerdown', 'pointermove', 'wheel']
    inputs.forEach((e) => window.addEventListener(e, timer.touch, { passive: true }))
    return () => {
      window.clearInterval(id)
      timer.tick()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', timer.tick)
      inputs.forEach((e) => window.removeEventListener(e, timer.touch))
    }
  }, [slug, userId])
  // ---- files (FRONTEND.md 6): the judge file (contract, templates), the open file tabs and which files were edited since the last save ----
  // a problem with no judge file yet answers 404; the page then simply has no contract table and empty templates
  const judgeQ = useAsync(() => api.getJudge(slug).then((r) => r.judge, () => null), [slug])
  // ---- the new HLD judge (22-HLD-JUDGE-PLAN.md H8): with the switch on and a problems2 folder for the problem, its description stands in for the old judge file ----
  // `hldQ` is the problem's description (one load per problem, shared with the description slot); `hldOn` is true once it is there. While it loads the page has no judge
  // file at all, so the starting canvas is never laid from the old judge's callers and then changed. A problem with no problems2 folder (null) or a failed load keeps the old page.
  const hldQ = useAsync(() => (hld2 ? loadHldProblem(slug) : Promise.resolve(null)), [slug, hld2])
  const hldOn = hld2 && Boolean(hldQ.data)
  // Why the stand-in is made once: the kit, the roles and the Client card read it on every render
  const callers = useMemo(() => (hldOn ? callerFile(hldQ.data) : null), [hldOn, hldQ.data])
  const judge = hld2 && hldQ.loading ? null : hldOn ? callers : judgeQ.data || null
  const judgeLoading = judgeQ.loading || (hld2 && hldQ.loading)
  // Why separate: the live path checks, the goals rail and the estimate read the old judge's file; with the new judge they must see none
  const oldJudge = hldOn ? null : judge
  // Why moved: a reader who opened the Solution tab in the moment before the new judge's description arrived would otherwise be left on a tab that no longer exists
  useEffect(() => {
    if (hldOn) setLeftTab((t) => (t === 'solution' ? 'description' : t))
  }, [hldOn])
  // ---- the second screen (LLD, lld.js): only a problem whose every function is an endpoint has it; every other problem is exactly as it was ----
  const lldOffered = hasLld(judge)
  const [screenPick, setScreenPick] = useState(() => readScreen(window.localStorage, slug))
  useEffect(() => setScreenPick(readScreen(window.localStorage, slug)), [slug])
  // Why also ready: the files of the design must be there before the code screen reads them
  const onLld = lldOffered && screenPick === 'lld' && ws.phase === 'ready'
  const [lldNote, setLldNote] = useState('')
  // the note is about the design or the code as they were: it goes when either changes
  useEffect(() => setLldNote(''), [ws.canvas.nodes, ws.files])
  const chooseScreen = useCallback((next) => {
    setScreenPick(next)
    writeScreen(window.localStorage, slug, next)
    setLldNote('')
  }, [slug])
  // ---- the problem kit (K1): one Client per caller, already set to its role, is the starting design ----
  const kit = useMemo(() => kitDoc(judge, catalog), [judge, catalog])
  const roles = useMemo(() => roleTitles(judge), [judge])
  // K5: the live Path rows of the contract table, and the route a hovered row lights on the canvas ({ ids, edges } as Sets, or null)
  const paths = usePathChecks(oldJudge, ws.canvas, catalog, roles)
  const [pathHi, setPathHi] = useState(null)
  // K6: the latest Run or Submit result for the design on the canvas ({ result, from: 'run' | 'submit' }), null after an edit; the goals rail reads it
  const [latest, setLatest] = useState(null)
  // the design a Submit was sent with, so its result is only shown on the rail while the canvas is still that design
  const submitSent = useRef(null)
  const goalNames = useMemo(() => partNames(ws.canvas, catalog, roles), [ws.canvas, catalog, roles])
  const goals = useMemo(() => goalsOf({ judge: oldJudge, paths, result: latest && latest.result, names: goalNames, roles }), [oldJudge, paths, latest, goalNames, roles])
  // K7: the console's what-if controls ({ mult, fail }: fail '' for none), read by the next Run; and the parts a reader may fail (no callers, no outside services)
  const [whatIf, setWhatIf] = useState({ mult: 1, fail: '' })
  const failable = useMemo(() => failableParts(ws.canvas, (n) => (catalog ? catalog.roleOf(n.component) : null), goalNames), [ws.canvas, catalog, goalNames])
  // Why cleared: a failed part the reader deleted must not be sent as a kill target the core cannot find
  useEffect(() => {
    if (whatIf.fail && !failable.some((p) => p.id === whatIf.fail)) setWhatIf((w) => ({ ...w, fail: '' }))
  }, [failable, whatIf.fail])
  const onPathHover = useCallback((p) => setPathHi(p ? { ids: new Set(p.ids), edges: new Set(p.edges) } : null), [])
  const { settings } = useSettings()
  const [tabs, setTabs] = useState(initialTabs)
  const [jump, setJump] = useState(null)
  const [touched, setTouched] = useState(() => new Set())
  const openFile = useCallback((path, line) => {
    // with an LLD screen the code is written there, so a file asked for from anywhere (a result, a card) opens on it
    if (lldOffered) chooseScreen('lld')
    setTabs((s) => openTab(s, path))
    // a line asks for the cursor and a flash there; opening from the card does not
    setJump(line ? { path, line, n: Date.now() } : null)
  }, [lldOffered, chooseScreen])
  const onRenamed = useCallback((from, to) => setTabs((s) => renameTab(s, from, to)), [])
  const onEdited = useCallback((path) => setTouched((s) => (s.has(path) ? s : new Set(s).add(path))), [])
  // a file that is gone (Start over, the server's copy, a removed file) must not leave a tab on nothing
  useEffect(() => {
    setTabs((s) => pruneTabs(s, (p) => Object.hasOwn(ws.files.files, p)))
  }, [ws.files.files])
  // the dots mean "edited and not yet saved": they clear when the save lands (signed out there is no server, so no dot ever shows)
  useEffect(() => {
    if (ws.status.state === 'saved') setTouched((s) => (s.size === 0 ? s : new Set()))
  }, [ws.status.state])
  const fileErrors = useMemo(() => Object.fromEntries(tabs.open.map((p) => [p, scan(ws.files.files[p] || '').errors.length > 0])), [tabs.open, ws.files.files])
  // the file tabs: the design screen of an LLD problem holds the canvas only, and its files are the code screen's tabs
  const fileTabs = useMemo(
    () => tabs.open.map((p) => ({
      id: p,
      label: p,
      title: p,
      error: fileErrors[p],
      dirty: touched.has(p) && ws.status.state !== 'saved' && ws.status.state !== 'local',
      onClose: () => setTabs((s) => closeTab(s, p)),
    })),
    [tabs.open, fileErrors, touched, ws.status.state],
  )
  const designTabs = useMemo(() => [{ id: CANVAS, label: 'Canvas' }, ...(lldOffered ? [] : fileTabs)], [fileTabs, lldOffered])
  // the files held by compute parts: what the contract table looks in
  const servicePaths = useMemo(() => partsWithFiles(ws.canvas, catalog).filter((p) => p.kind === 'service' && p.path).map((p) => p.path), [ws.canvas, catalog])
  // ---- the code screen: the file list, Go for LLD and "Add it here" (lld.js) ----
  const lldCodeParts = lldOffered || hldOn ? false : settings.code
  // Why not only while onLld: the code screen stays on the page, hidden, while the design screen shows, so its open file, cursor and text are there when the reader comes back
  const lldMounted = lldOffered && ws.phase === 'ready'
  const view = useMemo(() => (lldMounted ? lldView(ws.canvas, catalog, judge, ws.files) : null), [lldMounted, ws.canvas, catalog, judge, ws.files])
  // the last Run's result for each endpoint (not written, passed, failed, not tested), for the marks of the file tree; none until a Run for LLD has finished
  const runStates = useMemo(() => {
    const m = run.phase === 'done' ? endpointStates(run.result) : null
    return m && m.size ? m : null
  }, [run])
  // every problem the page finds in every file, for the code screen's Errors tab
  const errorList = useMemo(() => (lldMounted ? lldErrors({ files: ws.files, doc: ws.canvas, catalog, judge }) : []), [lldMounted, ws.files, ws.canvas, catalog, judge])
  // the one tab of the code screen that is on: a file that is gone reads as none
  const lldActive = lldMounted && tabs.active !== CANVAS && Object.hasOwn(ws.files.files, tabs.active) ? tabs.active : null
  // Go for LLD: gives every part that takes code its file and every endpoint its server (lld.js planFiles), then shows the code screen. With no part that
  // takes code there is nothing to open, and it says so. `focusNode` (the part card's "Open its file") opens that part's file instead of the first.
  const goLld = (focusNode) => {
    if (!partsWithFiles(ws.canvas, catalog).length) {
      setLldNote('Add a server first')
      return
    }
    const plan = planFiles(ws.canvas, catalog, judge, ws.files)
    if (plan.doc !== ws.canvas) edit(() => plan.doc)
    if (plan.files !== ws.files) ws.setFiles(() => plan.files)
    const v = lldView(plan.doc, catalog, judge, plan.files)
    const mine = typeof focusNode === 'string' ? plan.doc.nodes.find((n) => n.id === focusNode) : null
    const first = (mine && mine.file) || firstFileToOpen(v)
    chooseScreen('lld')
    // a file already open stays the open one, so coming back from the design screen finds the reader where they were; a part's card asks for its own file
    if (first && (typeof focusNode === 'string' || !lldActive)) setTabs((t) => openTab(t, first))
    setJump(null)
  }
  // The code screen never opens on "No file open": when it opens with no file chosen (a saved choice of this screen, after a reload), the first server's file opens.
  // Why only when the screen opens: a reader who closes every tab on purpose is not given one back.
  useEffect(() => {
    if (!onLld || lldActive || !view) return
    const first = firstFileToOpen(view)
    if (first) setTabs((t) => openTab(t, first))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onLld])
  // "Add it here": the endpoint goes at the end of the file the reader edited; their code above it is not moved
  const addHere = (row) => {
    ws.setFiles((f) => addEndpoints(f, row.path, [row.ep], judge))
    onEdited(row.path)
  }
  // "New file" on a folder of the tree: an empty helper the part's code can import (`from .codes import x`); it opens at once. Returns why it was refused, or null.
  const newFile = (dir, name) => {
    const r = addHelper(ws.files, dir, name)
    if (r.error) return r.error
    ws.setFiles(() => r.files)
    onEdited(r.path)
    openFile(r.path)
    return null
  }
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
  // Why here and not with `hldOn` above: the Serves tab writes to the canvas through `edit`, so it is saved, synced and undoable like any other change of a part, and `edit`
  // is only defined at this point. Nothing above reads `hld`.
  const hld = useHld({ on: hldOn, ready: ws.phase === 'ready', slug, spec: hldQ.data, doc: ws.canvas, catalog, kit, signedIn: ws.signedIn, userId, onEdit: edit, onMove: moveServes })
  // The cost meter (H9b): the line above the canvas and the price a hovered part shows, from one priced drawing, on the new HLD judge's page only
  const cost = useHldCost({ slug, design: hld.design, doc: ws.canvas, catalog, roles, on: hldOn && ws.phase === 'ready' })
  // the current document comes from setCanvas itself (not a render's copy), so two quick undos from a held key never act on the same one
  const step = (fn) =>
    ws.setCanvas((d) => {
      const r = fn(history.current, d)
      if (!r) return d
      history.current = r.history
      bump((n) => n + 1)
      return r.doc
    })
  // Why the links: the canvas history does not hold the files, so a copy that replaced both would come back with the solution's code after Ctrl+Z. Each copy is linked to the files on
  // both sides of it (solution.js), and the undo or redo that crosses it brings them along. They are read before the step, because the step changes the history.
  const copyLinks = useRef([])
  const undo = () => {
    const f = filesToUndo(copyLinks.current, history.current.past)
    step(hist.undo)
    // WHY only when the files are still the copy's: edits made after the copy would be overwritten by the old files; then the canvas steps back and the files stay
    if (f && filesRef.current === f.expect) ws.setFiles(f.files)
  }
  const redo = () => {
    const f = filesToRedo(copyLinks.current, history.current.future)
    step(hist.redo)
    // WHY the same guard as undo: only restore files that are exactly the ones this step left
    if (f && filesRef.current === f.expect) ws.setFiles(f.files)
  }
  // The one edit behind Copy to Canvas and Restore my design: the canvas and the files are replaced together, so one Ctrl+Z reverts it. The autosave sees two ordinary edits (a canvas
  // and a files change), as for any other. `snapshotFirst` keeps the design being replaced; the mark is set for a copy and left alone for a restore (it never clears by itself).
  const replaceDesign = ({ canvas, files }, { snapshotFirst, mark }) => {
    const filesBefore = filesRef.current
    const plan = planReplace({ canvas: canvasRef.current, files: filesBefore }, { canvas, files }, { snapshotFirst })
    // the snapshot is stored as the API stores a canvas (so reading it back is the same normalise as for the server's copy)
    if (plan.snapshot && userId && writeSnapshot(slug, userId, { canvas: toSaveable(plan.snapshot.canvas, catalog), files: plan.snapshot.files })) {
      setSnapshot(readSnapshot(slug, userId))
    }
    const nextCanvas = plan.canvas
    const nextFiles = plan.files
    let before = null
    edit((d) => {
      before = d
      return nextCanvas
    })
    copyLinks.current = linkCopy(copyLinks.current, { before, after: nextCanvas, filesBefore, filesAfter: nextFiles })
    ws.setFiles(nextFiles)
    if (mark) ws.markFromSolution()
    setSelection(null)
    setTabs((t) => selectTab(t, CANVAS))
    setCopied(Boolean(mark))
  }
  // Copy to Canvas: asks first when the reader has a design of their own (the starting design has nothing to lose), then replaces and snapshots
  const copySolution = (solution) => {
    if (designDiffers(canvasRef.current, filesRef.current, kit)) setAsk({ kind: 'solution', design: solution })
    else replaceDesign(solution, { snapshotFirst: false, mark: true })
  }
  // Why it asks too: the canvas may hold edits made after the copy, and a restore replaces them (Ctrl+Z brings them back)
  const restoreSnapshot = () => snapshot && setAsk({ kind: 'snapshot', design: snapshot })
  // The reader's yes to either question: a copy keeps a snapshot of what it replaces and sets the mark, a restore does neither (the snapshot is already the design coming back)
  const confirmAsk = () => {
    const a = ask
    setAsk(null)
    if (!a) return
    if (a.kind === 'solution') replaceDesign(a.design, { snapshotFirst: true, mark: true })
    else replaceDesign(a.design, { snapshotFirst: false, mark: false })
  }
  const splitRef = useRef(null)
  const rightRef = useRef(null)
  const mark = progress.problems[slug] && progress.problems[slug].status

  // ---- the run (FRONTEND.md 7.1): the canvas as the server would store it and the files, judged in the browser on the visible tests ----
  // Why a ref: the runner owns Web Workers, which must outlive renders and be ended when the page closes. It is made on the first Run, so a reader who never runs never loads it.
  const runner = useRef(null)
  const runSeq = useRef(0)
  useEffect(() => () => runner.current && runner.current.dispose(), [])
  const canvasRef = useRef(ws.canvas)
  canvasRef.current = ws.canvas
  // Showing a run's result means the console must be on screen: it is opened if folded, and full size on another panel is left (spec 4.5).
  const revealConsole = () => {
    setConsoleTab('result')
    // the code screen's own panel opens, and the design screen's layout is left as it is
    if (onLld) {
      lld.panelOpen(true)
      return
    }
    if (!lay.narrow && lay.layout.folded.console) lay.fold('console')
    if (lay.full && lay.full !== 'console') lay.toggleFullSize(lay.full)
  }
  // Why a ref: the runner is made once, but "Code each part" may change after that, and the spare is kept only while it is on
  const codeOn = useRef(settings.code)
  codeOn.current = lldOffered ? onLld : settings.code
  // made on first use (a Run or a Try), so a reader who uses neither never loads it
  const runnerOf = () => {
    if (!runner.current) runner.current = createRunner({ makeWorker: makeBrowserWorker, eager: () => codeOn.current })
    return runner.current
  }
  // "Try an endpoint": the whole list of steps is replayed in a fresh worker over the design and files as they are now. The Python loading figure is not shown here: the
  // spare worker of the last Run is usually ready, and the tab says "Running your code" meanwhile.
  const tryEndpoints = (steps) => runnerOf().tryRun({ judge, canvas: toSaveable(canvasRef.current, catalog), files: filesRef.current, steps })
  const doRun = async (phase = lldOffered ? (onLld ? 'lld' : 'hld') : phaseOf(settings)) => {
    revealConsole()
    const sent = ws.canvas
    const seq = ++runSeq.current
    // Why a stale Run is dropped: an edit resets the console to idle, and a Run started after it must not be overwritten by the one that was still out
    const current = () => seq === runSeq.current
    if (!judge) {
      setRun({ phase: 'error', error: new Error('this problem has no judge yet') })
      return
    }
    const judgeRunner = runnerOf()
    // Why straight to 'running' for HLD: there is no Python to load, so the loading figure would only flash
    setRun(phase === 'hld' ? { phase: 'running' } : { phase: 'loading', progress: 0 })
    // K7: a what-if Run judges a copy of the judge file (scaled traffic, a killed part) and carries its label everywhere it shows, so it is never read as a normal Run
    const w = { mult: whatIf.mult, fail: whatIf.fail || null }
    const label = isWhatIf(w) ? whatIfLabel(w, w.fail ? goalNames.get(w.fail) : null) : null
    const sentJudge = label ? whatIfJudge(judge, w, w.fail ? goalNames.get(w.fail) : null) : judge
    try {
      const result = await judgeRunner.run({ judge: sentJudge, canvas: toSaveable(sent, catalog), files: ws.files, phase }, (pct) => {
        // loading shows the figure; at 100 the Python side is ready and the judge is working
        if (current()) setRun((r) => (r.phase === 'loading' || r.phase === 'running' ? (pct >= 100 ? { phase: 'running' } : { phase: 'loading', progress: pct }) : r))
      })
      // the design was edited while the run was out: its picture would be wrong, so it is dropped (the overlay clears on edit)
      const now = canvasRef.current
      if (!current() || now.nodes !== sent.nodes || now.groups !== sent.groups || now.edges !== sent.edges) return
      setRun({ phase: 'done', result, overlay: overlayOf(result, sent), whatIf: label })
      setLatest({ result, from: 'run', whatIf: label })
    } catch (err) {
      if (current()) setRun({ phase: 'error', error: err })
    }
  }
  // ---- Submit (FRONTEND.md 7.3): the server judges what is saved, so the page saves first, sends, and follows the submission in the Result tab ----
  // Why refs: the hook reads the newest design and Accepted marks after its awaits (the save, the polls), when a render's own copies would be stale.
  const filesRef = useRef(ws.files)
  filesRef.current = ws.files
  // the honest mark of Copy to Canvas travels with Submit (API-DESIGN 3.1.2)
  const fromSolutionRef = useRef(ws.fromSolution)
  fromSolutionRef.current = ws.fromSolution
  const acceptedRef = useRef(progress.accepted)
  acceptedRef.current = progress.accepted
  const hldRef = useRef(progress.hldAccepted)
  hldRef.current = progress.hldAccepted
  const submission = useSubmit({
    slug,
    // Why not with the new HLD judge: its Submit is not this one, and the old submissions list would be a request for nothing.
    // It also waits while the HLD description loads: until then hldOn is still false and the list would be asked for once, for nothing
    signedIn: ws.signedIn && !(hld2 && (hldQ.loading || hldOn)),
    saveNow: ws.saveNow,
    read: () => ({ canvas: toSaveable(canvasRef.current, catalog), files: forSave(filesRef.current, canvasRef.current), fromSolution: fromSolutionRef.current }),
    known: () => acceptedRef.current,
    knownHld: () => hldRef.current,
    onHldAccepted: (s) => setHldAccepted(slug, s.finishedAt),
    // the server also ticks the problem solved on its first Accepted, so the badge is read again
    onAccepted: (s) => {
      setAccepted(slug, s.finishedAt)
      setBadgeKey((k) => k + 1)
    },
  })
  // Showing a submission's progress means the left panel must be on screen, as revealConsole does for a Run
  const revealResult = () => {
    setLeftTab('result')
    // on the code screen the Problem view of the sidebar shows it
    if (onLld) {
      lld.show('problem')
      return
    }
    if (!lay.narrow && lay.layout.folded.problem) lay.fold('problem')
    if (lay.full && lay.full !== 'problem') lay.toggleFullSize(lay.full)
  }
  // Whether a Submit for LLD must wait, and says why. Why nothing is sent: an endpoint with no body cannot pass, and the reader should hear which one before a
  // submission (or a sign-in) is spent on it
  const submitBlocked = () => {
    if (!onLld) return false
    const left = notWritten(ws.canvas, catalog, judge, ws.files)
    if (left.length) setLldNote(`Write ${left.map((e) => `${e.name} (${routeText(e)})`).join(', ')} first. Nothing was sent.`)
    return left.length > 0
  }
  const doSubmit = (phase = lldOffered ? (onLld ? 'lld' : 'hld') : phaseOf(settings)) => {
    if (submission.pending) return
    submitSent.current = ws.canvas
    revealResult()
    void submission.submit(phase)
  }
  // Run and Submit for the new HLD judge (judge2/hld/useHld.js): the same reveal of the console and of the left panel as above, then the hook does the work
  const doRunHld = () => {
    revealConsole()
    void hld.doRun()
  }
  const doSubmitHld = () => {
    revealResult()
    void hld.doSubmit()
  }
  // Restore this version (FRONTEND.md 7.4): after asking, the stored canvas and files become the current work and are saved. It goes through `edit`, so the canvas can be stepped back.
  const restoreVersion = (s) => {
    if (!window.confirm('Restore this version? It replaces your current canvas and code. Undo brings the canvas back; your current code is replaced.')) return
    edit(() => normalise(s.canvas))
    ws.setFiles(normaliseFiles(s.files))
    setSelection(null)
    setTabs((t) => selectTab(t, CANVAS))
    void ws.saveNow()
  }
  // a step back can remove the part that is selected; the settings panel must not keep editing it
  useEffect(() => {
    if (!selectionExists(ws.canvas, selection)) setSelection(null)
  }, [ws.canvas, selection])
  // the overlay describes one design, so any change to the parts, groups or arrows clears it (moving the camera does not)
  useEffect(() => {
    setRun((r) => (r.phase === 'idle' ? r : { phase: 'idle' }))
    // K6: the goals rail's measured rows describe the same design, so they go back to "Run to check" on the same edits
    setLatest(null)
  }, [ws.canvas.nodes, ws.canvas.groups, ws.canvas.edges])
  // K6: a Submit that ends feeds the goals rail too, but only if the design was not edited while it was judged (it judged the design as it was sent)
  useEffect(() => {
    const st = submission.state
    const sent = submitSent.current
    const now = canvasRef.current
    if (st.phase !== 'done' || !sent || now.nodes !== sent.nodes || now.groups !== sent.groups || now.edges !== sent.edges) return
    setLatest({ result: st.submission, from: 'submit' })
  }, [submission.state])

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
    if (window.confirm('Start over? This clears your canvas, your answer and your code, here and on the server.')) {
      // Start over gives the kit again (K1), once the cleared canvas arrives
      seedMode.current = 'startover'
      // the document is replaced wholesale, so nothing earlier can be stepped back to
      history.current = hist.emptyHistory()
      copyLinks.current = []
      setCopied(false)
      // WHY cleared only after startOver succeeds: if the server delete fails the reader's design is still there, and so must its snapshot be
      void ws.startOver().then((ok) => {
        // the design is still there, so there is no fresh start to lay the kit on
        if (ok === false) {
          seedMode.current = 'off'
          return
        }
        // the snapshot is a copy of the reader's design, so Start over ("clears your canvas, your answer and your code") clears it too
        if (userId) clearSnapshot(slug, userId)
        setSnapshot(null)
        setStartNote(startOverNote(kit.nodes.length > 0))
      })
    }
  }
  // the words go when the reader changes the canvas again: they describe the moment of clearing, not the design
  useEffect(() => {
    if (startNote && ws.canvas.nodes.length > kit.nodes.length) setStartNote('')
  }, [ws.canvas.nodes.length]) // eslint-disable-line react-hooks/exhaustive-deps
  // a part named in the problem text is on the canvas: from the code screen that means going back to the design screen
  const showPart = (id) => {
    setSelection({ type: 'node', id })
    setTabs((t) => selectTab(t, CANVAS))
    if (onLld) chooseScreen('hld')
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

  // The problem text and the console's panes are made once here and shown in one place: the design screen's two panels, or the code screen's sidebar and bottom
  // panel. Why: the code screen reuses them, so the description, the Answer box and the run's result are never copied and keep one state.
  // An LLD problem's Errors and Try an endpoint tabs belong to the code screen only, so the design screen's console shows Test Result when it is the one left selected.
  const shownConsole = onLld || (consoleTab !== 'errors' && consoleTab !== 'try') ? consoleTab : 'result'
  const consolePanes = (
    <>
      <div className="pane scroll" role="tabpanel" id="pane-console-testcase" aria-labelledby="tab-console-testcase" hidden={shownConsole !== 'testcase'}>
        <p className="muted small">{hldOn ? 'Run judges the design on the canvas against the problem\'s visible tests, here in your browser. Nothing is saved. Submit runs every test on the server.' : 'Run judges the design on the canvas and your code against the problem\'s visible tests, here in your browser. Your own test cases come later.'}</p>
      </div>
      <div className="pane scroll" role="tabpanel" id="pane-console-result" aria-labelledby="tab-console-result" hidden={shownConsole !== 'result'}>
        {judge && !hldOn && <WhatIfBar value={whatIf} parts={failable} onChange={setWhatIf} />}
        {/* WHY a banner: a what-if result shows in the usual places, so it must say plainly that it is not a normal Run */}
        {run.phase === 'done' && run.whatIf && <p className="what-if-label" role="status" data-testid="what-if-label">{run.whatIf}. Not a Submit: nothing is marked solved.</p>}
        {/* WHY two texts: with the kit only the callers are there, so the first step is to draw what serves them; with no kit (no judge file) the canvas is empty */}
        {hldOn ? <HldRunPane run={hld.run} doc={ws.canvas} catalog={catalog} roles={roles} onSelect={setSelection} hasParts={kit.nodes.length > 0} /> : run.phase === 'idle' ? <p className="muted small">{kit.nodes.length > 0 ? 'The canvas starts with the apps that call your system. Add the parts that serve them, connect them, then Run.' : 'Run your design to see results here.'}</p> : <TestResult run={run} doc={ws.canvas} files={ws.files} onSelect={setSelection} onOpenFile={openFile} catalog={catalog} roles={roles} codeParts={lldCodeParts} judge={judge} />}
      </div>
    </>
  )
  // The description as it was before the new HLD judge: the goals rail, the estimate, the problem's sections and the functions table. All of it reads the old judge file.
  const oldDescription = () => (
    <>
      <Goals rows={goals} onPart={showPart} onResult={() => (latest && latest.from === 'submit' ? revealResult() : revealConsole())} note={latest && latest.whatIf} />
      <Estimate judge={judge} doc={ws.canvas} catalog={catalog} roles={roles} />
      {problem.sections.map((s) => (
        <section key={s.id}>
          <h2>{s.title}</h2>
          <Blocks blocks={s.blocks} />
        </section>
      ))}
      <Contract judge={judge} files={ws.files} servicePaths={servicePaths} paths={paths} onHover={onPathHover} onStop={showPart} />
    </>
  )
  const problemPanel = (
    <Panel {...panelProps('problem')} {...(onLld ? { folded: false, isFull: false, className: 'lld-problem' } : null)} title="Problem" tabs={hldOn ? LEFT_TABS_HLD : LEFT_TABS} active={leftTab} onTab={setLeftTab}>
      <div className="pane scroll" role="tabpanel" id="pane-problem-description" aria-labelledby="tab-problem-description" hidden={leftTab !== 'description'}>
        <h1 className="problem-title">
          <span className="problem-no">{problemLabel(problem.number)}</span> {problem.title} {mark && <Tick status={mark} />}{(hldDone(progress.hldAccepted, progress.accepted, slug) || (hldOn && hld.done)) && <HldMark />}
        </h1>
        <p className="chips">
          <DifficultyChip difficulty={problem.difficulty} />
        </p>
        {/* WHY a function: the old description is drawn as it always was when the switch is off, and also while the new one loads or when the problem has no problems2 folder */}
        {hld2 ? <HldDescription slug={slug} fallback={oldDescription} /> : oldDescription()}
        {/* only where there is code to write: a design-only problem has no `katta` to learn */}
        {lldOffered && (
          <Fold title="Code reference">
            <CodeReference />
          </Fold>
        )}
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
      <div className="pane scroll" role="tabpanel" id="pane-problem-solution" aria-labelledby="tab-problem-solution" hidden={leftTab !== 'solution'}>
        {/* mounted only while its tab is open: its 3D world and its request are made when it is read and freed when it is left */}
        {leftTab === 'solution' && (
          <SolutionTab slug={slug} signedIn={ws.signedIn} userId={userId} list={submission.list} early={early || shown} onShowAnyway={() => setShown(true)} catalog={catalog} canCopy={ws.phase === 'ready'} onCopy={copySolution} snapshot={snapshot} onRestore={restoreSnapshot} copied={copied} cache={solutionCache.current} />
        )}
      </div>
      <div className="pane answer" role="tabpanel" id="pane-problem-answer" aria-labelledby="tab-problem-answer" hidden={leftTab !== 'answer'}>
        <textarea aria-label="Your answer" placeholder="Write your design here" value={ws.answer} maxLength={MAX_ANSWER} onChange={(e) => ws.setAnswer(e.target.value)} />
        <div className="muted small counter">{ws.answer.length.toLocaleString()} / {MAX_ANSWER.toLocaleString()}</div>
      </div>
      <div className="pane scroll" role="tabpanel" id="pane-problem-result" aria-labelledby="tab-problem-result" hidden={leftTab !== 'result'}>
        {hldOn ? <HldResultTab hld={hld} signedIn={ws.signedIn} doc={ws.canvas} catalog={catalog} roles={roles} onSelect={setSelection} /> : <ResultTab state={submission.state} signedIn={ws.signedIn} doc={ws.canvas} files={ws.files} onSelect={setSelection} onOpenFile={openFile} catalog={catalog} roles={roles} codeParts={lldCodeParts} firstHld={Boolean(judge) && submission.list.rows.length === 0} />}
      </div>
      <div className="pane scroll" role="tabpanel" id="pane-problem-submissions" aria-labelledby="tab-problem-submissions" hidden={leftTab !== 'submissions'}>
        {hldOn ? <HldSubmissionsTab hld={hld} signedIn={ws.signedIn} /> : <SubmissionsTab slug={slug} signedIn={ws.signedIn} list={submission.list} catalog={catalog} onRestore={restoreVersion} />}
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
        canRun={runReady({ opened: ws.phase === 'ready', judgeLoading, seeding: seedMode.current !== 'off', canvas: ws.canvas, files: ws.files, kit })}
        running={hldOn ? hld.run.phase === 'running' : run.phase === 'loading' || run.phase === 'running'}
        submitting={hldOn ? hld.submitting : submission.pending}
        onRun={hldOn ? doRunHld : doRun}
        onSubmit={hldOn ? doSubmitHld : doSubmit}
        onSave={() => void ws.saveNow()}
        onUndo={undo}
        onRedo={redo}
        onList={() => setDrawer(true)}
        onResetLayout={lay.reset}
        lld={hldOn ? { screen: 'hld', always: true, onGo: hld.goLld, onBack: () => {}, blocked: () => false, note: hld.note } : lldOffered ? { screen: onLld ? 'lld' : 'hld', onGo: () => goLld(), onBack: () => chooseScreen('hld'), blocked: submitBlocked, note: lldNote } : null}
      />

      <div className={`split ${narrow ? 'is-narrow' : ''}`} ref={splitRef} hidden={onLld} style={narrow ? undefined : { gridTemplateColumns: t.cols }}>
        {!onLld && problemPanel}

        <Divider axis="h" boxRef={splitRef} value={layout.h} onChange={lay.setH} label="Resize the problem panel" disabled={narrow || !canDragH(layout, full)} hidden={Boolean(full)} />

        <div className={`right-col ${rightHidden ? 'is-hidden' : ''} ${allRightFolded ? 'all-folded' : ''}`} ref={rightRef} style={narrow ? undefined : { gridTemplateRows: t.rows }}>
          <Panel
            {...panelProps('design')}
            title="Design"
            tabs={designTabs}
            active={lldOffered ? CANVAS : tabs.active}
            onTab={(id) => setTabs((s) => selectTab(s, id))}
            actions={
              <>
                {startNote && <span className="muted small start-note" role="status" data-testid="start-note">{startNote}</span>}
                <button type="button" className="btn ghost sm" onClick={confirmStartOver} disabled={ws.phase !== 'ready'}>Start over</button>
              </>
            }
          >
            <div className="pane canvas-pane" role="tabpanel" id="pane-design-canvas" aria-labelledby="tab-design-canvas" hidden={lldOffered ? false : tabs.active !== CANVAS}>
              {!ws.signedIn && <p className="note small">Your work is saved on this device only. Sign in to keep it across devices.</p>}
              {/* the cost meter (H9b) sits above the canvas on the new HLD judge's page only, priced by the judge's own code so it equals the judge's base cost */}
              <HldCostMeter cost={cost} />
              {ws.phase !== 'ready' ? <Loading what="Opening your workspace" /> : <CanvasTab doc={ws.canvas} onChange={edit} catalog={catalog} run={hldOn ? NO_RUN : run} selection={selection} onSelect={setSelection} history={{ canUndo: history.current.past.length > 0, canRedo: history.current.future.length > 0, undo, redo }} fileApi={{ files: ws.files, setFiles: ws.setFiles, judge, judgeLoading, openFile, onRenamed, openLld: lldOffered ? goLld : null, serves: hldOn ? hld.serves : null }} roles={roles} codeParts={lldCodeParts} seedFit={seedFit} wire={settings.wire} highlight={pathHi} partPrices={hldOn ? cost.prices : null} />}
            </div>
            {!lldOffered && tabs.active !== CANVAS && (
              <div className="pane canvas-pane" role="tabpanel" id={`pane-design-${tabs.active}`} aria-labelledby={`tab-design-${tabs.active}`}>
                <FilePane key={tabs.active} path={tabs.active} files={ws.files} setFiles={ws.setFiles} doc={ws.canvas} catalog={catalog} judge={judge} status={ws.status} jump={jump} onEdited={onEdited} />
              </div>
            )}
          </Panel>

          <Divider axis="v" boxRef={rightRef} value={layout.v} onChange={lay.setV} label="Resize the console" disabled={narrow || !canDragV(layout, full)} hidden={Boolean(full)} />

          {!onLld && (
            <Panel {...panelProps('console')} title="Console" tabs={CONSOLE_TABS} active={shownConsole} onTab={setConsoleTab}>
              {consolePanes}
            </Panel>
          )}
        </div>
      </div>

      {lldMounted && (
        <LldLayout
          lay={lld}
          phone={phone}
          hidden={!onLld}
          view={view}
          doc={ws.canvas}
          catalog={catalog}
          roles={roles}
          active={lldActive}
          onOpen={openFile}
          onAdd={addHere}
          tabs={fileTabs}
          onTab={(id) => setTabs((s) => selectTab(s, id))}
          files={ws.files}
          setFiles={ws.setFiles}
          judge={judge}
          status={ws.status}
          jump={jump}
          onEdited={onEdited}
          problemPanel={onLld ? problemPanel : null}
          consoleBody={onLld ? consolePanes : null}
          consoleTab={consoleTab}
          onConsoleTab={setConsoleTab}
          errors={errorList}
          states={runStates}
          onNewFile={newFile}
          onTry={tryEndpoints}
        />
      )}
      {drawer && <Drawer current={slug} onClose={closeDrawer} />}
      {ask && (
        <Modal title={ask.kind === 'solution' ? 'Replace your design?' : 'Restore your design?'} onClose={() => setAsk(null)}>
          <p>
            {ask.kind === 'solution'
              ? 'Replace your design with the solution? Your current design is kept as a snapshot you can restore.'
              : 'Replace what is on the canvas with the design you had before you copied the solution? Ctrl+Z brings back what is there now.'}
          </p>
          <div className="modal-actions">
            <button type="button" className="btn primary" onClick={confirmAsk} data-testid="replace-yes">{ask.kind === 'solution' ? 'Replace my design' : 'Restore my design'}</button>
            <button type="button" className="btn" onClick={() => setAsk(null)} data-autofocus>Cancel</button>
          </div>
        </Modal>
      )}
      {ws.conflict && <ConflictDialog conflict={ws.conflict} localFiles={ws.files} onChoose={(choice) => {
        history.current = hist.emptyHistory()
        copyLinks.current = []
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

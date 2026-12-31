import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { DEFAULT_LAYOUT, readLayout, saveLayout } from '../layout.js'
import { CanvasPanel } from '../problem/CanvasPanel.jsx'
import { Drawer } from '../problem/Drawer.jsx'
import { LeftPanel } from '../problem/LeftPanel.jsx'
import { useMode } from '../problem/mode.js'
import { ProblemBar } from '../problem/ProblemBar.jsx'
import { ResultsPanel } from '../problem/ResultsPanel.jsx'
import { Splitter } from '../problem/Splitter.jsx'
import { chooseLanguage, compiler, chosenLanguage } from '../backend/languages.js'
import { useWork } from '../problem/work.js'
import { useJudging } from '../judge/useJudging.js'
import { useStore } from '../progress.js'
import { ErrorBoundary } from '../ErrorBoundary.jsx'
import { TopBar } from '../shell/TopBar.jsx'
import { useLoad } from '../useLoad.js'
import { NotFound } from './NotFound.jsx'
import { shownNumber } from '../problems/shown.js'

// Why lazy: nothing of LLD mode is downloaded until it is opened
const CodeScreen = lazy(() => import('../code/CodeScreen.jsx'))
// what the top bar's Run and Submit are in LLD mode until the code is open
const LLD_OFF = { busy: false, can: { run: false, submit: false }, why: 'Your code is not open yet', run() {}, submit() {}, stop() {} }

// nothing copied yet
const NOT_COPIED = { views: 0, again: 0, told: '' }

// Why one shell for loading, error and ready: the panels are in place from the first paint, so nothing jumps
// `contest` is set only on a contest's workspace (contest/ContestProblem.jsx): it takes the ways to other problems and to solutions away
export function Problem({ slug, contest }) {
  const { backend } = useWork()
  const load = useLoad(() => backend.getProblem(slug), slug)
  const problem = load.data ?? null
  const { problems, progress } = useStore()
  const [layout, setLayout] = useState(readLayout)
  // the panel that fills the screen, if any
  const [full, setFull] = useState(null)
  const [drawer, setDrawer] = useState(false)
  const [editor, setEditor] = useState(null)
  const { offered, mode, setMode } = useMode()
  const lld = mode === 'lld'
  // Why kept after leaving: the code screen holds Python, undo and the open file
  const [visited, setVisited] = useState(lld)
  const [code, setCode] = useState(LLD_OFF)
  // the code screen's own file store while it is there, so a copied solution is written by the one owner of the files
  const codeStore = useRef(null)
  // `views` counts copies (the code is then brought into view), `again` asks the gate anew, `told` is the copied drawing's hash, for the words of a gate that it has not passed
  const [copy, setCopy] = useState(NOT_COPIED)
  // the bar's line for a closed gate; only a stacked page has one
  const [gateSlot, setGateSlot] = useState(null)
  // Why asked here too: the solution is read in HLD mode, before the code screen has asked
  const [, setAsked] = useState(false)
  useEffect(() => {
    if (compiler && chosenLanguage(slug).own === 'cpp') compiler.languages().then(() => setAsked(true))
  }, [slug])
  const judging = useJudging(problem, editor, lld ? code : null)
  const listButton = useRef(null)
  const missing = load.code === 404

  // the tab and the history list name the problem
  useEffect(() => {
    if (problem) document.title = `${shownNumber(problem)}. ${problem.title} · syscode`
    if (missing) document.title = 'Page not found · syscode'
  }, [problem, missing])

  // a panel that fills the screen in one mode does not exist in the other
  useEffect(() => {
    setFull(null)
    if (lld) setVisited(true)
  }, [lld])

  // Why off on leaving a problem: its code screen handed these up, and on the next problem they would still run and submit the old one's code
  useEffect(
    () => () => {
      setCode(LLD_OFF)
      // a copy belongs to the problem it was made on
      setCopy(NOT_COPIED)
    },
    [slug],
  )

  // Why: Escape is the way out of full screen for the keyboard
  useEffect(() => {
    if (!full) return
    // Why not from the editor: there Escape then Tab is the way out of the editor
    const leave = (event) => event.key === 'Escape' && !event.defaultPrevented && !event.target.closest?.('.cm-editor') && setFull(null)
    addEventListener('keydown', leave)
    return () => removeEventListener('keydown', leave)
  }, [full])

  if (missing)
    return (
      <>
        <TopBar page="notFound" />
        <div className="page">
          <NotFound />
        </div>
      </>
    )

  const resize = (axis, value) => {
    const next = { ...layout, [axis]: value }
    setLayout(next)
    saveLayout(next)
  }
  const reset = () => {
    setLayout(DEFAULT_LAYOUT)
    saveLayout(DEFAULT_LAYOUT)
    setFull(null)
  }
  const frame = (name) => ({ full: full === name, onFull: () => setFull(full === name ? null : name) })
  const closed = () => {
    setDrawer(false)
    listButton.current?.focus()
  }
  // the canvas must be visible for what it is asked to show
  const show = (ids) => {
    if (full !== 'canvas') setFull(null)
    editor?.show(ids)
  }
  // Why a frame later: a full screen panel must be gone before the narrow, stacked page can scroll to the canvas
  const showCanvas = () => {
    if (full !== 'canvas') setFull(null)
    requestAnimationFrame(() => document.querySelector('.panel.canvas')?.scrollIntoView({ block: 'nearest' }))
  }
  // The language the solution is shown and copied in. Why Python until the server has said that it offers C++: a copy must land where it can be seen
  const language = code.language ?? (compiler?.known.includes('cpp') ? (chosenLanguage(slug).own ?? 'python') : 'python')
  const lldCopy = {
    language,
    held: () => codeStore.current,
    onCopied: (hash) => {
      // Why remembered: LLD opens after the first copy, and must open on the code that was copied
      if (compiler) chooseLanguage(slug, language)
      setCopy((was) => ({ views: was.views + 1, again: was.again + 1, told: hash }))
      // the code panel does not exist in another panel's full screen
      setFull(null)
      setMode('lld')
    },
    onUndone: () => setCopy((was) => ({ ...was, again: was.again + 1, told: '' })),
  }
  // Why a verdict changes no height: a taller result panel moved the parts from under the pointer and cut off the selected part's settings
  const split = <Splitter axis="y" value={layout.y} set={resize} label={lld ? 'Resize code panel' : 'Resize canvas panel'} />
  return (
    <div className="work" style={{ '--x': `${layout.x}%`, '--y': layout.y }}>
      <ProblemBar contest={contest} slug={slug} problems={problems} listButton={listButton} openList={() => setDrawer(true)} reset={reset} judging={lld ? code : judging} mode={offered ? mode : null} setMode={setMode} gateRef={setGateSlot} />
      {contest?.notice}
      <div className="panes">
        <LeftPanel contest={contest} load={load} mode={mode} submits={`${judging.submits}:${code.submits ?? 0}`} restore={lld ? code.restore : null} onLld={() => setMode('lld')} editor={editor} onCopied={() => (setMode('hld'), showCanvas())} lldCopy={lldCopy} {...frame('left')} />
        <Splitter axis="x" value={layout.x} set={resize} label="Resize problem panel" />
        <div className="rightcol">
          <CanvasPanel problem={problem} onEditor={setEditor} hidden={lld} locks={offered && (contest ? contest.hldSolved() : Boolean(progress?.hldPassed && Object.hasOwn(progress.hldPassed, slug)))} {...frame('canvas')} />
          {!lld && split}
          <ResultsPanel key={slug} contest={contest} problem={problem} judging={judging} onShow={show} onLld={offered ? () => setMode('lld') : null} hidden={lld} {...frame('results')} />
          {(lld || visited) && (
            <ErrorBoundary>
              <Suspense fallback={lld && <p className="quiet">Loading the code screen.</p>}>
                {/* Why keyed: the gate, the files and Python belong to one problem, and the next one must ask its own gate */}
                <CodeScreen key={slug} contest={contest} slug={slug} problem={problem} editor={editor} visible={lld} frame={frame} split={split} onHld={() => setMode('hld')} onControls={setCode} gateSlot={gateSlot} hold={codeStore} copy={copy} resubmit={judging.submit} recheck={judging.recheck} onOpened={() => setCopy((was) => (was.told ? { ...was, told: '' } : was))} />
              </Suspense>
            </ErrorBoundary>
          )}
        </div>
      </div>
      {drawer && (contest ? contest.list(closed) : <Drawer slug={slug} onClose={closed} />)}
    </div>
  )
}

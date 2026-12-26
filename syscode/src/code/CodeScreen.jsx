// LLD mode's right column: the gate, then the code panel in the canvas's place and the results panel below it. A chunk of its own, fetched when LLD is first opened
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { toDesign } from '@renovate/judge2/hld/design.js'
import { DESIGN_CHANGED, drawingHash } from '@renovate/judge2/lld/gate.js'
import { catalog } from '../canvas/catalog.js'
import { STACKED } from '../useMedia.js'
import { useLoad } from '../useLoad.js'
import { Panel } from '../problem/Panel.jsx'
import { useWork } from '../problem/work.js'
import { LoadError } from '../Waiting.jsx'
import { chooseLanguage, compiler } from '../backend/languages.js'
import { openBench } from './bench.js'
import { CodeFrame } from './CodeFrame.jsx'
import { afterCopy, checkGate } from './gate.js'
import { GateLine } from './GateLine.jsx'
import { LanguagePicker } from './LanguagePicker.jsx'
import './code.css'

// Why lazy inside the lazy screen: a closed gate needs no code, no editor and no Python rules
const Workbench = lazy(() => import('./Workbench.jsx'))

// Why asked on every entry: the drawing, or the reader, may have changed since the last one. `again` changes when a copy changed it in this mode
function useGate(slug, problem, editor, visible, again) {
  const { backend } = useWork()
  const [gate, setGate] = useState(null)
  useEffect(() => {
    if (!visible || !editor || !problem) return
    let gone = false
    setGate(null)
    const drawing = toDesign(editor.getState().doc, catalog, { endpoints: problem.description.endpoints })
    checkGate(backend.askLldGate, slug, drawing).then(async (answer) => {
      // Why asked here: a reader who is turned away must know that what they wrote is still there
      const kept = answer.open ? false : await backend.getFiles(slug).then(({ doc }) => Object.keys(doc?.files ?? {}).length > 0, () => false)
      if (!gone) setGate({ ...answer, kept, drawing })
    })
    return () => {
      gone = true
    }
  }, [slug, editor, visible, problem, again])
  return gate
}

// Why in words of its own: the reader is sent to the drawing only if the check fails, and must know the code waits
const AGAIN = 'One press checks your drawing again and brings you back to your code.'

// `resubmit` submits the drawing for HLD and answers whether it passed; `recheck`, when the drawing is judged in this browser, checks it without a Submit.
// `visible` is whether LLD is the mode on screen; `split` the splitter between the two panels; `onHld` goes back to the drawing;
// `gateSlot` is the place under the bar's buttons on a stacked page, else null
export default function CodeScreen({ slug, problem, editor, visible, frame, split, onHld, onControls, gateSlot, hold, copy, onOpened, resubmit, recheck, contest }) {
  const { backend } = useWork()
  // Why counted: a passed check must ask the gate again, as a copied solution does
  const [passes, setPasses] = useState(0)
  const [checking, setChecking] = useState(false)
  const answer = useGate(slug, problem, editor, visible, `${copy.again}:${passes}`)
  // Why the drawing is shown only on a fail: its results say what to mend
  const submitAgain = async () => {
    setChecking(true)
    const passed = await resubmit()
    setChecking(false)
    if (passed) setPasses((n) => n + 1)
    else onHld()
  }
  // A changed drawing is judged by itself on the way in, so a changed number costs no press. Why not a drawing that already failed here:
  // Back would return to LLD and be thrown to HLD again, for ever
  const [judged, setJudged] = useState(null)
  const failed = useRef('')
  const pending = Boolean(recheck && answer && answer !== judged && answer.message === DESIGN_CHANGED && drawingHash(answer.drawing) !== failed.current)
  useEffect(() => {
    if (!pending) return
    // Why: after leaving LLD and coming back, a newer check owns the screen; this one's late end must not undo its answer
    let gone = false
    recheck().then((passed) => {
      if (passed) return setPasses((n) => n + 1)
      if (passed === false) failed.current = drawingHash(answer.drawing)
      if (gone) return
      setJudged(answer)
      if (passed === null) return
      onHld()
      // Why: on a stacked page the result is below the drawing
      if (matchMedia(STACKED).matches) requestAnimationFrame(() => document.querySelector('.panel.results:not(.lld)')?.scrollIntoView({ block: 'start' }))
    })
    return () => (gone = true)
  }, [answer])
  // Why null while judging: the screen says it is checking, not that the reader must do something
  const gate = pending ? null : afterCopy(answer, copy.told, answer?.drawing)
  const told = gate?.copied
  // once open, the code stays loaded for the rest of the visit
  const [opened, setOpened] = useState(false)
  useEffect(() => {
    if (!answer?.open) return
    setOpened(true)
    onOpened()
  }, [answer])
  // Why not in a contest: its drafts and its server's rules know Python alone
  const cppMaker = contest ? null : compiler
  // what the reader pressed on this visit; `n` opens the bench anew even when the same language is asked for again
  const [turn, setTurn] = useState({ wanted: null, n: 0 })
  const load = useLoad(() => (opened ? openBench({ slug, wanted: turn.wanted, compiler: cppMaker, backend }) : new Promise(() => {})), `${slug}:${opened}:${turn.n}`)
  // Why apart from the bench: Python must open without waiting for this answer
  const [offered, setOffered] = useState(['python'])
  useEffect(() => {
    if (!opened || !cppMaker) return
    let live = true
    cppMaker.languages().then((list) => live && setOffered(list))
    return () => (live = false)
  }, [opened, turn.n])
  const pick = (language) => {
    // Why saved first: the bench goes, and it owns the text of the last second. What the save cannot take is kept in this browser
    hold.current?.flush()
    chooseLanguage(slug, language)
    setTurn(({ n }) => ({ wanted: language, n: n + 1 }))
  }
  // Why the pressed one while it loads: the press must be seen to have worked
  const written = load.status === 'ready' ? load.data.language : (turn.wanted ?? 'python')
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (load.status === 'ready') setReady(Boolean(load.data.data.cpp))
  }, [load.status])
  const picker = (busy) => <LanguagePicker value={written} offered={offered} ready={ready} busy={busy} onPick={pick} />
  const shown = visible && Boolean(gate?.open)

  // Why moved on a stacked page: this column is below the whole description there, so a press on LLD would seem to do nothing
  const inBar = Boolean(gateSlot && visible && !gate?.open)
  // Why one portal for checking and closed: the status line stays the same element, so a screen reader hears the answer
  const line = gateSlot && createPortal(inBar && <GateLine gate={gate} onHld={onHld} onResubmit={submitAgain} checking={checking} />, gateSlot)
  // Why an empty element and not null: the editor stays hidden behind a closed gate, wherever its words are shown
  const message = inBar ? (
    <></>
  ) : !gate ? (
    <div className="soon">
      <p role="status">Checking your design.</p>
    </div>
  ) : !gate.open ? (
    <div className="soon gate">
      <p role="status">{gate.message}</p>
      {/* why the files are not there yet: the gate is about the drawing, and the reader came for the code */}
      {!told && <p>Your code files are made from a drawing that passed Submit HLD.</p>}
      {gate.unpassed && (
        <>
          <p>{AGAIN}</p>
          <button type="button" className="btn primary" disabled={checking} onClick={submitAgain}>
            {checking ? 'Checking your drawing' : 'Submit HLD and come back'}
          </button>
        </>
      )}
      <button type="button" className={gate.unpassed ? 'btn' : 'btn primary'} onClick={onHld}>
        Go to HLD
      </button>
      {gate.kept && <p className="quiet">Your code is kept.</p>}
    </div>
  ) : null

  const panel = { hidden: !visible || inBar, ...frame('code') }
  const results = { hidden: !visible, ...frame('results') }
  // Why no results panel while the gate is closed or not answered: there is nothing to run, so it would promise what it cannot do
  const waiting = (words) => (
    <>
      <CodeFrame {...panel} picker={gate?.open && picker(load.status === 'loading')}>{words}</CodeFrame>
      {gate?.open && (
        <>
          {visible && split}
          <Panel kind="results" label="LLD results" head={<h2>Result</h2>} {...results}>
            <div className="scroll" />
          </Panel>
        </>
      )}
    </>
  )
  const loading =
    message ??
    (load.status === 'error' ? (
      <div className="soon">
        <LoadError error={load.error} code={load.code} retry={load.retry} />
      </div>
    ) : (
      <div className="soon">
        <p role="status">Loading your code.</p>
      </div>
    ))
  if (!opened || load.status !== 'ready' || !editor)
    return (
      <>
        {line}
        {waiting(loading)}
      </>
    )

  const { data, workspace, language, cpp = null } = load.data
  return (
    <>
      {line}
      <Suspense fallback={waiting(loading)}>
        {/* Why keyed: files, undo and the worker's world belong to one language, and a new choice starts its own */}
        <Workbench key={`${language}:${turn.n}`} cpp={cpp} compile={cpp ? (input) => cppMaker.compile(slug, input) : undefined} picker={picker} slug={slug} problem={problem} editor={editor} data={data} workspace={workspace} visible={visible} shown={shown} message={message} split={visible && split} panel={panel} results={results} onControls={onControls} hold={hold} copies={copy.views} contest={contest} />
      </Suspense>
    </>
  )
}

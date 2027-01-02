// The problem page on the new judge: the drawing and its code are one design, and Run judges both. Same workspace as Problem.jsx, which contests still use
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { connect } from '@renovate/canvas/doc.js'
import { markEngine } from '../backend/local.js'
import { addAt, setName } from '../canvas/actions.js'
import { catalog } from '../canvas/catalog.js'
import { isStarting } from '../canvas/copy.js'
import { startingDoc } from '../canvas/start.js'
import { CodePanel } from '../engine/CodePanel.jsx'
import { EngineResults } from '../engine/EngineResults.jsx'
import { HowToCode } from '../engine/HowToCode.jsx'
import { keptCauses } from '../problem/engineResult.js'
import { InsideContext } from '../inside/context.js'
import { useInside } from '../inside/useInside.js'
import { EngineRuns, EngineSolution } from '../engine/LeftPanes.jsx'
import { addPast, createBench } from '../backend/benches.js'
import { checkDrawing } from '../backend/engine.js'
import { belongs, births, designParts } from '../engine/belongs.js'
import { useCheck } from '../engine/check.js'
import { EngineContext } from '../engine/context.js'
import { isEmptyDesign, placeOf, renamed } from '../engine/drawing.js'
import { followers, partOf, STARTS } from '../engine/parts.js'
import { createSwaps, replaces, replaceWords } from '../engine/replaced.js'
import { firstFile, labelled, nameOf, pickedFile, readBench, shownFileOf, unreached, wanted, withFound } from '../engine/files.js'
import { opensFile, stopped } from '../engine/stopped.js'
import { VERSIONS } from '../engine/versions.js'
import { allPassed, readBorn, saveBorn } from '../backend/designs.js'
import { useRun } from '../build/useRun.js'
import { judgeKey } from '../canvas/keys.js'
import { DEFAULT_LAYOUT, readLayout, saveLayout } from '../layout.js'
import { CanvasPanel } from '../problem/CanvasPanel.jsx'
import { Drawer } from '../problem/Drawer.jsx'
import { LeftPanel } from '../problem/LeftPanel.jsx'
import { useMode } from '../problem/mode.js'
import { ProblemBar } from '../problem/ProblemBar.jsx'
import { Splitter } from '../problem/Splitter.jsx'
import { useWork } from '../problem/work.js'
import { store, useStore } from '../progress.js'
import { TopBar } from '../shell/TopBar.jsx'
import { useLoad } from '../useLoad.js'
import { PHONE, useMedia } from '../useMedia.js'
import { NotFound } from './NotFound.jsx'
import '../engine/engine.css'
import { shownNumber } from '../problems/shown.js'

const NAMES = { hld: 'Design', lld: 'Code' }
const NONE = []
const EMPTY = { doc: startingDoc(NONE) }
const quiet = { subscribe: () => () => {}, getState: () => EMPTY }
const prepare = (doc) => labelled(doc, catalog)

// Why keyed: the code, the run and the result belong to one problem
export const EngineProblem = ({ slug }) => <Workspace key={slug} slug={slug} />

function Workspace({ slug }) {
  const { backend } = useWork()
  const load = useLoad(() => backend.getProblem(slug), slug)
  const problem = load.data ?? null
  const { problems: list } = useStore()
  const [layout, setLayout] = useState(readLayout)
  const [full, setFull] = useState(null)
  const [drawer, setDrawer] = useState(false)
  const [editor, setEditor] = useState(null)
  const { mode, setMode } = useMode()
  const coding = mode === 'lld'
  // Why beside the mode: a phone shows one panel at a time. Design and Code are the mode; Problem and Result lie over it.
  // null: the mode's own panel. A first visit starts with the problem, as the top of the page did
  const phone = useMedia(PHONE)
  const [over, setOver] = useState(coding ? null : 'problem')
  const view = phone ? (over ?? (coding ? 'code' : 'design')) : undefined
  // Why to the top: the panel that was asked for is then in sight at once
  useEffect(() => {
    if (view) scrollTo(0, 0)
  }, [view])
  const choose = (id) => {
    if (id === 'problem' || id === 'result') return setOver(id)
    setOver(null)
    setMode(id === 'code' ? 'lld' : 'hld')
  }
  const listButton = useRef(null)

  const [bench] = useState(() => createBench(slug))
  const held = useSyncExternalStore(bench.subscribe, bench.getState)
  const canvas = editor ?? quiet
  const { doc } = useSyncExternalStore(canvas.subscribe, canvas.getState)
  const endpoints = problem?.description.endpoints ?? NONE
  const rules = problem?.description.rules ?? NONE
  // Why these two and not `held`: it is a new object for every "Saved"
  const { code, settings: chosen } = held
  const { files, made, settings } = useMemo(() => readBench({ doc, bench: { code, settings: chosen }, catalog, endpoints, rules }), [doc.nodes, doc.edges, code, chosen, endpoints, rules])

  const [active, setActive] = useState(null)
  // Why a state of its own: a file without code that a card or a finding opened is for this visit only, and "Code" goes back to code
  const [peek, setPeek] = useState(null)
  const [jump, setJump] = useState(null)
  const missing = useMemo(() => wanted(files, made.drawing, made.names), [files, made])
  const found = useCheck({ slug, version: VERSIONS[slug], made, on: files.some((one) => one.kind === 'code') })
  const problems = useMemo(() => withFound(missing, found), [missing, found])
  // Why a list of their own: what stands in `problems` keeps a Run back, and this must not
  const warnings = useMemo(() => unreached(files, doc, catalog), [files, doc.nodes, doc.edges])

  const sent = useRef(null)
  const [submits, setSubmits] = useState(0)
  const text = useMemo(() => JSON.stringify(made.drawing), [made])
  const run = useRun({
    slug,
    version: VERSIONS[slug],
    onDone({ result, quick }) {
      if (quick || result.ending !== 'judged') return
      const passed = allPassed(result)
      markEngine(slug, passed)
      // Why speed and cost too: after a pass they are set beside those of the try before
      if (sent.current) addPast(slug, { at: new Date().toISOString(), passed: result.tests.filter((t) => t.passed).length, total: result.tests.length, speed: result.speed, monthly_cost: result.monthly_cost, causes: keptCauses(result.tests), ...sent.current })
      setSubmits((n) => n + 1)
      store.load()
    },
  })

  // Why kept in this browser: after a reload a part added where another was must still be a new one
  const [born] = useState(() => births(readBorn(slug)))
  const parts = useMemo(() => (editor ? designParts(doc, born.see(doc.nodes), catalog) : NONE), [editor, doc.nodes])
  useEffect(() => {
    if (editor) saveBorn(slug, Object.fromEntries([...born.see(doc.nodes)].filter(([, at]) => at)))
  }, [parts])
  // Why hidden and not forgotten: Undo brings the drawing back, and its result must come with it. Only once the canvas is there, as before that nothing is drawn yet
  let empty = Boolean(editor) && isEmptyDesign(doc, catalog)
  // Why beside it: new parts drawn after "Clear drawing" are another design, whose result this is not
  empty ||= Boolean(editor) && !belongs(run.last, { text, drawing: made.drawing, parts })
  const seen = empty ? { ...run, last: null } : run
  const stale = Boolean(seen.last) && seen.last.text !== text
  const looked = useInside({
    // Why the kept result also for an empty drawing: only as a stale one is the open panel forgotten, so that Undo doesn't open it again
    result: run.last?.result,
    stale: empty || stale,
    names: made.names,
    // Why left and scrolled: a full-screen drawing, or a phone's long page, would hide the panel that was just asked for
    onOpen() {
      setOver('result')
      setFull((now) => (now === 'results' ? now : null))
      requestAnimationFrame(() => document.querySelector('.panel.results')?.scrollIntoView({ block: 'nearest' }))
    },
  })
  const inside = empty ? null : looked
  useEffect(() => {
    if (problem) document.title = `${shownNumber(problem)}. ${problem.title} · syscode`
    if (load.code === 404) document.title = 'Page not found · syscode'
  }, [problem, load.code])
  useEffect(() => {
    setFull(null)
    if (!coding) setPeek(null)
  }, [coding])
  // Why only for the parts and arrows: which files there are comes from them, and typing must not walk the drawing again
  const first = useMemo(() => firstFile(files, doc, catalog)?.id, [doc.nodes, doc.edges])
  const shownFile = shownFileOf(files, { peek, active, first })
  // Why a ref: `open` is handed to the cards once, and must know what kind the file is now
  const filesNow = useRef(files)
  filesNow.current = files
  useEffect(() => {
    if (!full) return
    const leave = (event) => event.key === 'Escape' && !event.defaultPrevented && !event.target.closest?.('.cm-editor') && setFull(null)
    addEventListener('keydown', leave)
    return () => removeEventListener('keydown', leave)
  }, [full])
  // the last words typed are kept when the reader leaves
  useEffect(() => {
    const leave = () => bench.flush()
    const hidden = () => document.hidden && leave()
    addEventListener('pagehide', leave)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      removeEventListener('pagehide', leave)
      document.removeEventListener('visibilitychange', hidden)
      leave()
    }
  }, [bench])

  // Why by the drawing's parts: Undo after a copied or an opened design brings the old drawing back, and its code must come with it
  const [swaps] = useState(createSwaps)
  const shown = useRef(null)
  const names = useRef(null)
  // Why before the renaming below: code that comes back has its own names already, and must not be renamed
  useEffect(() => {
    const last = shown.current
    shown.current = doc.nodes
    if (!last || last === doc.nodes) return
    const back = swaps.cross(last, doc.nodes, bench.getState())
    if (!back) return
    bench.replace(back)
    names.current = null
  }, [doc.nodes])

  // Why by what the drawing says and not at the rename: Undo and Redo change names too, and the code must follow them
  useEffect(() => {
    const before = names.current
    names.current = editor ? made.names : null
    if (!before || !editor) return
    const changed = new Map([...made.names].filter(([id, name]) => before.has(id) && before.get(id) !== name).map(([id, name]) => [before.get(id), name]))
    if (changed.size) bench.setCode(renamed(bench.getState().code, changed))
  }, [made.names, editor])

  const changedBy = (design) => {
    const held = bench.getState()
    return replaces({ doc: editor.getState().doc, code: held.code, settings: held.settings }, design, { catalog, endpoints, rules })
  }
  // Why no question with nothing of one's own: a question with nothing behind it is pressed away unread
  const askBefore = (design, what) => {
    const { code: typed, settings: set } = bench.getState()
    const work = !isStarting(editor.getState().doc, problem.description.callers) || Object.keys(typed).length > 0 || Object.keys(set).length > 0
    const changed = work ? changedBy(design) : []
    return changed.length ? replaceWords(changed, what) : ''
  }
  const take = (design, what) => {
    const changed = changedBy(design)
    const before = editor.getState().doc.nodes
    const held = bench.getState()
    editor.copyIn(design.doc, what, changed.length > 0)
    const { nodes } = editor.getState().doc
    // nothing differs: the line under the drawing says that it is there already
    if (nodes === before) return
    // not for a design of one's own sent before, which has its own parts
    if (what === 'solution' && changed.includes('drawing')) born.renew(nodes)
    const next = { code: design.code ?? {}, settings: design.settings ?? {} }
    swaps.record(before, nodes, held, next)
    // no names to follow: the code that comes in has them already
    names.current = null
    shown.current = nodes
    bench.replace(next)
    // Why forgotten: ids are used again, so the file picked before could now be a balancer's. The first with code shows
    setActive(null)
    setPeek(null)
    setFull(null)
    // on a phone: to the drawing or the code that came in
    setOver(null)
  }

  const open = useCallback(
    (id, line) => {
      const picked = pickedFile(filesNow.current, id)
      setPeek(picked.peek)
      if (picked.active) setActive(picked.active)
      setFull(null)
      setOver(null)
      setMode('lld')
      if (line) setJump((was) => ({ id, line, n: (was?.n ?? 0) + 1 }))
    },
    [setMode],
  )
  // Why on the canvas: a part's settings are on its card there, which opens for the part that is picked
  const show = useCallback(
    (id) => {
      setFull(null)
      setOver(null)
      setMode('hld')
      editor?.show([id])
    },
    [editor, setMode],
  )
  // Why by kind: tables and CDN rules are typed, so their file stays when a setting of their card changes
  const setOne = useCallback(
    (id, key, value) => {
      const given = { ...settings[id], [key]: value }
      const more = followers(partOf(catalog, doc.nodes.find((node) => node.id === id)?.component), given)
      if (files.find((one) => one.id === id)?.kind === 'settings') bench.setSettings(id, { ...given, ...Object.fromEntries(more) })
      else for (const [one, to] of [[key, value], ...more]) bench.set(id, one, to)
    },
    [bench, doc.nodes, files, settings],
  )
  // back to the starting text, or to the settings a part has when it is new
  const startOver = (id) => (files.find((one) => one.id === id)?.kind === 'settings' ? bench.setSettings(id, {}) : bench.reset(id))
  const engine = useMemo(
    () => ({ prepare, nameOf: nameOf(catalog), added: (id, from, component) => bench.added(id, from, STARTS[component]), set: setOne, names: made.names, drawing: made.drawing, settings, problems, open, show, rename: (id, name) => (setName(editor, id, name), editor.seal()) }),
    [bench, editor, made, settings, setOne, problems, open, show],
  )

  // Why off only for these: a button that is off can't say why. With an error it stays on, and a press shows the error
  const why = !files.some((one) => one.kind === 'code') ? 'Add a function or a server to your design first' : ''
  const can = Boolean(problem && editor && !why && !run.state)
  // { words, text }: said beside the buttons until the design changes
  const [notSent, setNotSent] = useState(null)
  const asking = useRef(false)
  const here = useRef(true)
  useEffect(() => {
    here.current = true
    return () => {
      here.current = false
    }
  }, [])
  const send = async (quick) => {
    if (!can || asking.current) return
    editor.flush()
    bench.flush()
    setNotSent(null)
    const held = { doc: editor.getState().doc, bench: { code: Object.fromEntries(files.filter((one) => one.kind !== 'settings').map((one) => [one.id, one.text])), settings } }
    let wrong = problems
    if (!wrong.length) {
      // Why asked again: a press right after typing comes before the check of that text
      asking.current = true
      try {
        wrong = (await checkDrawing({ problem: slug, version: VERSIONS[slug], drawing: made.drawing }, { signal: AbortSignal.timeout(3000) })).map((one) => placeOf(one, made.names))
      } catch {
        // without an answer the run itself says what is wrong
      }
      asking.current = false
      if (!here.current) return
    }
    if (wrong.length) {
      const { at, words } = stopped(wrong, files, made.names)
      setNotSent({ words, text })
      go(at)
      // where the panels are one under another, the file is brought into sight too
      requestAnimationFrame(() => document.querySelector(at.line ? '.panel.code .editor' : '.panel.results')?.scrollIntoView({ block: 'nearest' }))
      return
    }
    sent.current = held
    setOver('result')
    run.submit(text, made.drawing, quick, parts)
    requestAnimationFrame(() => document.querySelector('.panel.results')?.scrollIntoView({ block: 'nearest' }))
  }
  const judging = { busy: Boolean(run.state), can: { run: can, submit: can }, why, run: () => send(true), submit: () => send(false), stop: run.stop }
  useEffect(() => {
    const keys = (event) => {
      const what = judgeKey(event)
      if (!what || document.querySelector('dialog[open]')) return
      event.preventDefault()
      event.stopPropagation()
      send(what === 'run')
    }
    addEventListener('keydown', keys, true)
    return () => removeEventListener('keydown', keys, true)
  })

  if (load.code === 404)
    return (
      <>
        <TopBar page="notFound" />
        <div className="page">
          <NotFound />
        </div>
      </>
    )

  const go = ({ id, line }) => {
    if (opensFile({ id, line }, files)) return open(id, line)
    setOver(null)
    setMode('hld')
    if (id) editor?.show([id])
  }
  const fix = ({ arrow, part, from, kind = 'key-value-store' }) => {
    if (arrow) editor.commit((now) => connect(now, ...arrow))
    else {
      const id = addAt(editor, kind, { around: doc.nodes.find((n) => n.id === from)?.pos.filter((_, i) => i !== 1) })
      if (!id) return
      setName(editor, id, part)
      editor.commit((now) => connect(now, from, id))
    }
    editor.seal()
  }
  const firstFunction = () => {
    const id = addAt(editor, 'function')
    const { doc: now } = editor.getState()
    for (const client of now.nodes.filter((n) => n.component === 'client')) editor.commit((was) => connect(was, client.id, id))
    editor.seal()
    open(id)
  }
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
  const panes = (tab) =>
    problem && {
      help: <HowToCode types={Object.values(made.drawing.boxes).map((box) => box.type)} />,
      sol: <EngineSolution problem={problem} active={tab === 'sol'} editor={editor} onTake={take} onAsk={askBefore} />,
      subs: <EngineRuns problem={problem} count={submits} active={tab === 'subs'} editor={editor} onTake={take} onAsk={askBefore} />,
    }
  return (
    <EngineContext.Provider value={engine}>
      <InsideContext.Provider value={inside}>
      <div className="work" data-view={view} style={{ '--x': `${layout.x}%`, '--y': layout.y }}>
        <ProblemBar slug={slug} problems={list} listButton={listButton} openList={() => setDrawer(true)} reset={reset} judging={judging} mode={mode} setMode={setMode} views={{ at: view, choose }} names={NAMES} notice={notSent?.text === text && !run.state ? { words: notSent.words, close: () => setNotSent(null) } : null} />
        <div className="panes">
          <LeftPanel load={load} mode="engine" engine={panes} editor={editor} {...frame('left')} />
          <Splitter axis="x" value={layout.x} set={resize} label="Resize problem panel" />
          <div className="rightcol">
            <CanvasPanel problem={problem} onEditor={setEditor} hidden={coding} {...frame('canvas')} />
            <CodePanel doc={doc} description={problem?.description} files={files} active={shownFile} made={made} problems={problems} saved={held.saved} jump={jump} hidden={!coding} onOpen={(id) => {
              const picked = pickedFile(files, id)
              setPeek(picked.peek)
              if (picked.active) setActive(picked.active)
            }} onWrite={bench.write} onReset={startOver} onDesign={firstFunction} {...frame('code')} />
            <Splitter axis="y" value={layout.y} set={resize} label={coding ? 'Resize code panel' : 'Resize canvas panel'} />
            <EngineResults problem={problem} run={seen} stale={stale} problems={problems} warnings={warnings} names={made.names} why={why} onProblem={go} onFix={fix} slug={slug} {...frame('results')} />
          </div>
        </div>
        {drawer && <Drawer slug={slug} onClose={closed} />}
      </div>
      </InsideContext.Provider>
    </EngineContext.Provider>
  )
}

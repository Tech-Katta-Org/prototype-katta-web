// useLld: the code screen's state: the part files, the worker that runs the judge, Run and Stop, and main.py. The rules are in model.js, paths.js, view.js
// and runner.js, which are tested without a browser. Submit is useLldSubmit.js and "Send a request" useLldSend.js; each keeps its own result.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ensureFiles, followDrawing, judgeInput, planFiles, shapeKeyOf, startingTexts } from './model.js'
// the words of the notes at the top of each file, from the API's own source (page-entry.js)
import { codeKinds, drawingNotes } from './vendor/lld-page.js'
import { addKinds } from './kinds.js'
import { createLldRunner } from './runner.js'
import { sentOf } from './sent.js'
import { createCompiledCall } from './compiled.js'
import { MAIN, mainAnswer, mainFailure, wantsMain } from './mainpy.js'

// Why when this module loads: every plan of the files must already know the kinds
addKinds(codeKinds)

// Why here and not in runner.js: `new URL(..., import.meta.url)` is what makes the build give the worker a file of its own
const makeWorker = () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })

// `design` is the HLD drawing of the canvas (useHld), `doc` the canvas document, `data` the problem's public code data (data.js). `visible` is false while the
// reader is back on the design screen; `compile(input)` makes the programs of a design in C++ (compiled.js), none for Python; `ready` once the workspace of this problem has opened.
export const useLld = ({ data, design, doc, catalog, files, setFiles, visible, ready, chosen, compile }) => {
  const [load, setLoad] = useState({ state: 'loading', pct: 0 })
  const [run, setRun] = useState({ phase: 'idle' })
  const runner = useRef(null)
  // Why refs: Run is called from a button and a shortcut, and must read the newest files, not a render's copy
  const latest = useRef(null)
  latest.current = { design, doc, files }
  // Why: the answer of a stopped or older Run must not replace a newer one's
  const seq = useRef(0)
  const blockOf = catalog.blockOf
  // Why read once here: the plan, the files and the judge's input must all be given the same text of the outside service
  const outsideFile = data.lld.outside_service?.file

  // One worker for this visit of the problem; leaving it ends the worker and its Python
  useEffect(() => {
    const made = createLldRunner({ makeWorker, boot: { t: 'boot', base: `${import.meta.env.BASE_URL}pyodide/`, data }, onLoad: setLoad })
    // Why one door for both languages: Run, Submit and Send must not each know that C++ is compiled first
    runner.current = compile ? { ...made, ...createCompiledCall({ runner: made, compile }) } : made
    return () => made.dispose()
  }, [data])

  // A file for every part that has none yet. Why only while the screen is shown: a part added on the design screen gets its file when the reader comes to the
  // code, from the drawing as it is then. setFiles does nothing when ensureFiles returns the same object.
  useEffect(() => {
    if (!visible || !ready) return
    setFiles((f) => ensureFiles(f, doc, blockOf, design, data.problem, drawingNotes, outsideFile))
  }, [visible, ready, doc.nodes, design, files.files, data, blockOf, setFiles]) // eslint-disable-line react-hooks/exhaustive-deps

  // The files by group, once per change of the parts or the files
  const plan = useMemo(() => planFiles(doc, blockOf, files, outsideFile), [doc.nodes, files.files, blockOf, outsideFile]) // eslint-disable-line react-hooks/exhaustive-deps

  // Which shape each cloud part has (model.js shapeKeyOf): an edit can change it, and the notes and the untouched files must follow then too, and only then
  const shapeKey = useMemo(
    () => (design ? shapeKeyOf(plan.parts, design, data.problem, drawingNotes, files.files) : ''),
    [plan, design], // eslint-disable-line react-hooks/exhaustive-deps
  )

  // A file the reader never edited follows the drawing: a new arrow brings its note and its client. Why not keyed on the files: only a change of the drawing,
  // or of a part's shape, can make a generated file differ, and this must not run on a keystroke
  useEffect(() => {
    if (!visible || !ready || !design) return
    setFiles((f) => followDrawing(f, doc, blockOf, design, data.problem, drawingNotes, outsideFile))
  }, [visible, ready, doc.nodes, design, shapeKey, data, blockOf, setFiles])

  // The canvas as the judge reads it, as text: what a result is compared with besides the files (sent.js). Why keyed on the parts' paths and not on the
  // files: typing changes no part, so this is not made again on a keystroke
  const pathsKey = plan.parts.map((p) => p.path).join('|')
  const canvasKey = useMemo(
    () => (design && plan.parts.every((p) => p.path) ? JSON.stringify(judgeInput(plan, design, files).canvas) : ''),
    [doc.nodes, design, pathsKey], // eslint-disable-line react-hooks/exhaustive-deps
  )
  latest.current.canvas = canvasKey

  // What each part's file starts from, and its note: for "Reset to template" and "Add the notes". Why keyed like canvasKey and the shapes: other typing changes neither
  const starting = useMemo(
    () => (design && plan.parts.every((p) => p.path) ? startingTexts(plan.parts, design, data.problem, drawingNotes, files.files, files.language) : null),
    [doc.nodes, design, pathsKey, shapeKey, data], // eslint-disable-line react-hooks/exhaustive-deps
  )

  // The judge's input of the design as it is now; null until every part has its file
  const inputNow = useCallback(() => {
    const now = latest.current
    const p = planFiles(now.doc, blockOf, now.files, outsideFile)
    return p.parts.every((part) => part.path) ? judgeInput(p, now.design, now.files) : null
  }, [blockOf, outsideFile])

  const doRun = useCallback(() => {
    const input = inputNow()
    if (!input || !runner.current) return
    const my = ++seq.current
    setRun({ phase: 'running' })
    runner.current.call({ t: 'run', canvas: input.canvas, files: input.files }, (at) => my === seq.current && setRun({ phase: 'running', at })).then(
      (result) => my === seq.current && setRun({ phase: 'done', result, sent: sentOf(input) }),
      // Why `at` and `hard`: they say where a run that was too long had got to (stopText.js)
      (err) => my === seq.current && setRun({ phase: err.kind, message: err.message, at: err.at, hard: err.hard }),
    )
  }, [inputNow])

  const stop = useCallback(() => runner.current?.stop(), [])
  // One message to the worker, for "Send a request" and for Submit in the browser
  const call = useCallback((message, onStep) => (runner.current ? runner.current.call(message, onStep) : Promise.reject(Object.assign(new Error(), { kind: 'stopped' }))), [])

  // The open file: the one chosen, while it still exists; else the first code file, which is where the work starts, else main.py
  const first = plan.parts.find((p) => p.path && p.block === 'server') || plan.parts.find((p) => p.path && /\.(?:py|cpp)$/.test(p.name)) || plan.parts.find((p) => p.path)
  const active = chosen === MAIN || (chosen && Object.hasOwn(files.files, chosen)) ? chosen : (first?.path ?? MAIN)

  // main.py is made from the problem and the arrows out of the clients, so it is asked for when the drawing changes, once every new part has its file,
  // and again when a Stop took the worker away (mainpy.js)
  const [mainPy, setMainPy] = useState(null)
  const drawingKey = useMemo(() => JSON.stringify(design), [design])
  const due = wantsMain({ shown: visible && active === MAIN, complete: plan.parts.every((part) => part.path), main: mainPy, key: drawingKey })
  useEffect(() => {
    const input = due ? inputNow() : null
    if (!input || !runner.current) return
    setMainPy({ key: drawingKey, text: null, error: null })
    runner.current.call({ t: 'main', canvas: input.canvas, language: input.language }).then(
      (reply) => setMainPy(mainAnswer(reply, drawingKey)),
      (err) => setMainPy(mainFailure(err, drawingKey)),
    )
  }, [due, drawingKey, inputNow])
  // Why dropped on leaving: opening main.py again is how a reader retries after a failure
  useEffect(() => {
    if (active !== MAIN) setMainPy((m) => (m?.error ? null : m))
  }, [active])

  return { load, run, doRun, stop, call, inputNow, latest, canvasKey, plan, active, mainPy, drawingKey, starting }
}

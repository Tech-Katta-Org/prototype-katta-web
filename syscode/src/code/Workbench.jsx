// The code panel's contents and the results below it, once LLD has been opened with an open gate. It stays mounted from then on,
// so the Python worker, the undo history and the open file survive a look at the drawing
import { Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { toDesign } from '@renovate/judge2/hld/design.js'
import { MAIN } from '@renovate/judge2/lld/mainpy.js'
import { addOwnFile, deleteFile, deleteQuestion, ownNameProblem, readOnlyFile, renameOwnFile } from '@renovate/judge2/lld/model.js'
import { addNotes, completionsFrom, joinNotes, missingNotes } from '@renovate/judge2/lld/notes.js'
import { ownPath } from '@renovate/judge2/lld/paths.js'
import { useLld } from '@renovate/judge2/lld/useLld.js'
import { sdkCalls } from '@renovate/judge2/lld/vendor/lld-page.js'
import { stripControl } from '@renovate/problem/files.js'
import { catalog } from '../canvas/catalog.js'
import { account } from '../account.js'
import { CAN_USE } from '../data/lld-can-use.js'
import { useWork } from '../problem/work.js'
import { STACKED } from '../useMedia.js'
import { Icon } from '../shell/icons.jsx'
import { CanUse } from './CanUse.jsx'
import { CodeFrame } from './CodeFrame.jsx'
import { FileRail } from './FileRail.jsx'
import { CppEditor, Editor } from './editors.js'
import { createFiles, withSubmitted, withoutSubmitted } from './files.js'
import { LldResults } from './results/LldResults.jsx'
import { useLldJudging } from './results/useLldJudging.js'
import { errorGroups } from './results/words.js'
import { aboutFile, differWords, fileState, nameOf, partWords, saveWords, syntaxOf } from './rows.js'

// what the bar's buttons are while no bench is on screen: between two languages
const CLOSED = { busy: false, can: { run: false, submit: false }, why: 'Your code is being opened', run() {}, submit() {}, stop() {} }
// Why the same width as problem.css's: below it the rail is a disclosure above the editor, and starts closed
const NARROW = '(max-width: 900px)'
// Why one list for none: the editor redraws its marks when the list changes identity
const NO_MARKS = []
// the sentence that tells a keyboard reader how to leave the editor
const HELP_ID = 'editor-help'

// Why one store per visit of a problem, and flushed on leaving: the last keys typed must be saved, as for the drawing
function useFiles(slug, workspace) {
  const { backend } = useWork()
  const [store] = useState(() =>
    createFiles({
      workspace,
      save: (doc, version) => backend.saveFiles(slug, doc, version),
      keep: backend.keepUnsavedFiles && ((doc, version) => backend.keepUnsavedFiles(slug, doc, version)),
      discard: () => backend.dropUnsavedFiles?.(slug, workspace.doc?.language),
    }),
  )
  const state = useSyncExternalStore(store.subscribe, store.getState)
  useEffect(() => {
    // both events, because phones often skip pagehide
    const leave = () => store.flush()
    const hidden = () => document.hidden && store.flush()
    // Why the browser's question only here: text that neither the server nor this browser took would be lost by closing
    const ask = (event) => {
      const { status, reason } = store.getState()
      if (!backend.keepUnsavedFiles && (status === 'conflict' || reason)) event.preventDefault()
    }
    addEventListener('pagehide', leave)
    addEventListener('beforeunload', ask)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      removeEventListener('pagehide', leave)
      removeEventListener('beforeunload', ask)
      document.removeEventListener('visibilitychange', hidden)
      store.flush()
    }
  }, [store])
  return [store, state]
}

// `cpp` is cpp.js for a design in C++, else null, and `compile` then makes its programs; `picker(busy)` draws the choice of language
export default function Workbench({ cpp, compile, picker, slug, problem, editor, data, workspace, visible, shown, message, split, panel, results, onControls, hold, copies, contest }) {
  const [store, saving] = useFiles(slug, workspace)
  // Why handed up: "Copy LLD Solution" in the left panel writes through this store, or two owners would meet in a conflict
  useEffect(() => {
    hold.current = store
    return () => {
      hold.current = null
    }
  }, [store])
  // Why scrolled on a stacked page: the code is below the solution the reader copied from, and the press would seem to do nothing
  const viewed = useRef(0)
  useEffect(() => {
    if (!shown || viewed.current === copies) return
    viewed.current = copies
    if (matchMedia(STACKED).matches) requestAnimationFrame(() => document.querySelector('.panel.code')?.scrollIntoView({ block: 'start' }))
  }, [shown, copies])
  const files = saving.files
  const doc = useSyncExternalStore(editor.subscribe, () => editor.getState().doc)
  const design = useMemo(() => toDesign(doc, catalog, { endpoints: problem.description.endpoints }), [doc, problem])
  const [chosen, setChosen] = useState(null)
  const lld = useLld({ data, design, doc, catalog, files, setFiles: store.setFiles, visible: shown, ready: true, chosen, compile })
  const { plan, active, mainPy, starting } = lld
  const [jump, setJump] = useState(null)
  // Why the question in the page: the browser's own box looks like no part of this site and blocks the worker's answers
  const [ask, setAsk] = useState(null)
  const [railOpen, setRailOpen] = useState(() => !matchMedia(NARROW).matches)
  const asking = useRef(null)
  useEffect(() => asking.current?.querySelector('button:last-child').focus(), [ask])
  // the button that raised the question, so "Keep the file" can give it the focus back
  const asker = useRef(null)
  const question = (next) => {
    asker.current = document.activeElement
    setAsk(next)
  }

  // Why both: a Submit must judge only what was taken, the code and the drawing it was written for
  const judging = useLldJudging({ slug, lld, data, files, save: () => Promise.all([store.saveNow(), editor.saveNow()]) })
  const { run: ran, submit: submitted, send } = judging.panel
  // Why old errors leave no mark: after an edit their line numbers may point at other text; the Errors tab still lists them
  const marks = useMemo(() => {
    const groups = errorGroups({ run: ran, submit: submitted, replies: send.replies }, files, lld.canvasKey)
    const found = groups.filter((group) => !group.old).flatMap((group) => group.list.filter((e) => e.path))
    // Why keyed: a Run and a Submit can find the same error, and the line says it once
    const once = new Map(found.map((e) => [`${e.path}:${e.line}:${e.message}`, { path: e.path, line: e.line, message: e.message }]))
    return once.size ? [...once.values()] : NO_MARKS
  }, [ran, submitted, send.replies, files, lld.canvasKey])

  // The bar's Run and Submit. Why through a ref and keyed on what the bar shows: handing up a new object on every render would render the page for ever
  const bar = useRef(judging.bar)
  bar.current = judging.bar
  const { busy, why, submits } = judging.bar
  // off while the gate is closed, for the buttons and the keys alike
  const canRun = shown && judging.bar.can.run
  const canSubmit = shown && judging.bar.can.submit
  // Puts submitted code into the workspace and answers the way back, for the Submissions tab. Why saved at once: the reader may leave next
  const restore = (sent) => {
    const before = store.getState().files
    store.setFiles((f) => withSubmitted(f, sent))
    store.flush()
    return () => {
      store.setFiles((f) => withoutSubmitted(f, before, sent))
      store.flush()
    }
  }
  useEffect(() => {
    // `restore` only while the code is on screen: the reader must see what was put there
    onControls({ busy, why, submits, language: files.language, restore: shown ? Object.assign(restore, { language: files.language }) : null, can: { run: canRun, submit: canSubmit }, run: () => canRun && bar.current.run(), submit: () => canSubmit && bar.current.submit(), stop: () => bar.current.stop() })
  }, [busy, why, submits, shown, canRun, canSubmit])

  // Why: the next language makes its own, and until then a press must not reach a bench that is gone
  useEffect(() => () => onControls(CLOSED), [])

  // Why leaving the mode saves at once: the reader may close the tab from the drawing
  useEffect(() => {
    if (!visible) store.flush()
  }, [visible])

  const words = useMemo(() => partWords(doc, problem), [doc, problem])
  const part = plan.parts.find((p) => p.path === active)
  const readOnly = active === MAIN || readOnlyFile(part, active)
  const name = nameOf(active)
  // Why `fixed` first: an old draft must not flash in the editor before it is written over
  const code = active === MAIN ? (mainPy?.text ?? mainPy?.error ?? '# Making main.py') : (part?.fixed ?? files.files[active] ?? '')
  const syntax = syntaxOf(active)

  // Autocomplete of the calls the open file's notes show (notes.js). Why refs: the editor asks when a key is pressed, not on a render
  const complete = useRef(null)
  const text = useRef(code)
  text.current = code
  complete.current = useMemo(
    () => {
      if (!part || !starting || (syntax !== 'python' && syntax !== 'cpp')) return null
      const note = starting.noteOf(part.node.id)
      // Why another source for C++: its note holds no calls, they stand by part
      return cpp ? completionsFrom(Object.values(note.parts).flat(), { words: cpp.WORDS }) : completionsFrom(note.lines, { sdk: sdkCalls, text: () => text.current })
    },
    [starting, part?.path, syntax],
  )
  // connected parts a code file has no note for; an untouched file already follows the drawing
  const missing = useMemo(() => (part && !readOnly && (syntax === 'python' || syntax === 'cpp') && starting ? missingNotes(code, starting.noteOf(part.node.id).parts) : []), [code, starting, part?.path])

  const row = (path, extra) => ({ path, name: nameOf(path), state: fileState(path, saving, marks), ...extra })
  const rows = {
    parts: plan.parts.filter((p) => p.path).map((p) => row(p.path, words.get(p.node.id))),
    own: plan.own.map((path) => row(path)),
    unused: plan.unused.map((path) => row(path)),
    old: plan.old.map((path) => row(path)),
  }

  const open = (path, line) => {
    setChosen(path)
    setAsk(null)
    setJump(line ? (last) => ({ line, n: (last?.n ?? 0) + 1 }) : null)
    // choosing a file on a narrow screen closes the list, so the code is in view
    if (matchMedia(NARROW).matches) setRailOpen(false)
  }
  // the server refuses control characters, so they are dropped as they are typed or pasted
  const change = (raw) => {
    const clean = stripControl(raw).text
    store.setFiles((f) => (f.files[active] === undefined || f.files[active] === clean ? f : { ...f, files: { ...f.files, [active]: clean } }))
  }
  // Why after a yes, a new file or a new name: the button that had the focus is gone, and a keyboard reader would be back at the top of the page
  const toEditor = () => setJump((last) => ({ line: 1, n: (last?.n ?? 0) + 1 }))
  const keep = () => {
    setAsk(null)
    asker.current?.focus()
  }
  const confirm = () => {
    const { type, path } = ask
    setAsk(null)
    toEditor()
    if (type === 'delete') return store.setFiles((f) => deleteFile(f, path, doc))
    const fresh = starting.textOf(plan.parts.find((p) => p.path === path).node.id)
    store.setFiles((f) => ({ ...f, files: { ...f.files, [path]: fresh } }))
  }
  const add = (stem) => {
    store.setFiles((f) => addOwnFile(f, stem))
    open(ownPath(stem, files.language), 1)
  }
  const rename = (path, stem) => {
    store.setFiles((f) => renameOwnFile(f, path, stem))
    if (active === path) setChosen(ownPath(stem, files.language))
    toEditor()
  }
  // a full screen results panel would hide the line that was asked for
  const openFromResults = (path, line) => {
    if (results.full) results.onFull()
    open(path, line)
  }
  // Why from the drawing as it is now: a file the reader edited keeps its old notes, and a part added later would have no call to copy
  const calls = useMemo(
    () => (starting ? plan.parts.filter((p) => /\.(?:py|cpp)$/.test(p.path) && !p.fixed).map((p) => ({ path: p.path, name: nameOf(p.path), lines: cpp ? joinNotes(Object.values(starting.noteOf(p.node.id).parts).map((lines) => ({ lines }))) : starting.noteOf(p.node.id).lines })) : []),
    [starting, plan],
  )
  const addMissing = () => store.setFiles((f) => ({ ...f, files: { ...f.files, [active]: addNotes(f.files[active], joinNotes(missing), active, missing.map((o) => o.stem)) } }))

  const here = useMemo(() => (marks.length ? marks.filter((mark) => mark.path === active) : NO_MARKS), [marks, active])

  const Editing = cpp ? CppEditor : Editor
  return (
    <>
      <CodeFrame {...panel} picker={picker(Boolean(busy))}>
        {message}
        {/* hidden and not removed when the gate closes: undo and the open file stay */}
          <div className="bench" hidden={Boolean(message)}>
            {saving.status === 'conflict' && (
              <div className="clash" role="alert">
                <span>
                  {account?.user ? 'Changed in another tab or on another device.' : 'Changed in another tab.'} {differWords(saving.differ)}
                </span>
                <button type="button" className="tbtn lined" onClick={store.keepMine}>
                  Keep mine
                </button>
                <button type="button" className="tbtn lined" onClick={store.takeTheirs}>
                  Take the other one
                </button>
              </div>
            )}
            <div className="fbar">
              <button type="button" className="tbtn railtoggle" aria-expanded={railOpen} aria-controls="file-rail" onClick={() => setRailOpen(!railOpen)}>
                <Icon name="list" />
                Files
              </button>
              <div className="ftitle">
                <h3>{name}</h3>
                <p>{aboutFile(active, part, words.get(part?.node.id)?.words, files.language)}</p>
              </div>
              {missing.length > 0 && (
                <button type="button" className="tbtn lined" title={missing.map((o) => o.stem).join(', ')} onClick={addMissing}>
                  Add the notes
                </button>
              )}
              {part && !readOnly && (
                <button type="button" className="tbtn lined reset" title="Replace with its starting file" disabled={!starting} onClick={() => question({ type: 'reset', path: active, question: `Replace ${name} with its starting file? Your changes to this file are lost.`, yes: 'Reset' })}>
                  Reset file
                </button>
              )}
              <span className={saveWords(saving) === 'Not saved' ? 'save bad' : 'save'} role="status">
                {saveWords(saving)}
              </span>
            </div>
            {(saving.reason || saving.limit) && (
              <p className="why" role="alert">
                {[saving.reason && `Not saved: ${saving.reason}`, saving.limit].filter(Boolean).join(' ')}
              </p>
            )}
            {ask && (
              <div className="confirm" role="group" aria-label={ask.question} ref={asking}>
                <span>{ask.question}</span>
                <button type="button" className="tbtn lined danger" onClick={confirm}>
                  {ask.yes}
                </button>
                {/* last, so it takes the focus and Enter does no harm */}
                <button type="button" className="tbtn lined" onClick={keep}>
                  Keep the file
                </button>
              </div>
            )}
            <CanUse limits={CAN_USE} blocks={plan.parts.map((p) => p.block)} calls={calls} cpp={cpp} />
            <div className="split-code">
              <nav id="file-rail" className="rail" aria-label="Files" hidden={!railOpen}>
                <FileRail
                  {...rows}
                  skipped={plan.skipped.map((s) => words.get(s.node.id)?.title ?? s.block)}
                  main={fileState(MAIN, saving, marks)}
                  active={active}
                  cpp={Boolean(cpp)}
                  check={(value, except) => ownNameProblem(value, plan, files, except)}
                  onOpen={open}
                  onAdd={add}
                  onRename={rename}
                  onDelete={({ path, name }) => question({ type: 'delete', path, question: deleteQuestion(name), yes: 'Delete' })}
                />
              </nav>
              <Suspense fallback={<p className="quiet loading">Loading the editor.</p>}>
                <Editing path={active} value={code} syntax={syntax} readOnly={readOnly} label={`Code of ${name}`} describedBy={HELP_ID} onChange={change} complete={complete} marks={here} jump={jump} />
              </Suspense>
              <p id={HELP_ID} className="sr">
                Tab indents. Press Escape, then Tab, to leave the editor.
              </p>
            </div>
          </div>
      </CodeFrame>
      {!message && split}
      <LldResults {...judging.panel} contest={contest} onOpen={openFromResults} {...results} hidden={results.hidden || Boolean(message)} />
    </>
  )
}

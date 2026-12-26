// Why this file: the Submissions tab. Both halves in one list, each marked, and a row opens what was submitted
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import * as backend from '../backend/index.js'
import { ErrorBoundary } from '../ErrorBoundary.jsx'
import { replaceSearch } from '../router.js'
import { useLoad } from '../useLoad.js'
import { LoadError } from '../Waiting.jsx'
import { CopyButton } from './Solution.jsx'
import { SolutionDrawing } from './SolutionDrawing.jsx'
import { addUndo, openedWork, rowsOf, undoNote, whenText } from './submitted.js'

// Why lazy: the editor is fetched only when submitted code is opened
const SolutionCode = lazy(() => import('./SolutionCode.jsx'))

// Why its own component: the question and the way back belong to one opened row
function UseCode({ rowKey, work, restore, mode, onLld, undo, setUndo }) {
  const [asking, setAsking] = useState(false)
  const question = useRef(null)
  useEffect(() => {
    if (asking) question.current.focus()
  }, [asking])
  // Why not offered without the workspace: the code must go where the reader sees it
  if (!restore)
    return mode === 'lld' ? (
      <p className="quiet">You can use this code once your code screen is open.</p>
    ) : (
      <div className="copyrow">
        <button type="button" className="tbtn" onClick={onLld}>
          Open LLD to use this code
        </button>
      </div>
    )
  // Why not switched here: the reader's open file and results would change under them for a press that said nothing of it
  if ((work.language ?? 'python') !== restore.language) return <p className="quiet">This is {work.language === 'cpp' ? 'C++' : 'Python'}. Choose it above your code to use this.</p>
  return (
    <div className="copyrow">
      <button type="button" className="tbtn" onClick={() => setAsking(true)}>
        Open as my current code
      </button>
      {asking && (
        <div ref={question} className="ask" role="alertdialog" aria-labelledby="useask" tabIndex={-1} onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), setAsking(false))}>
          <span id="useask">Replace your files with these? Undo here brings yours back until you leave this problem. Other files stay.</span>
          <button
            type="button"
            className="tbtn"
            onClick={() => {
              setAsking(false)
              // Why chained: after a second Replace one Undo still leads to the files from before the first
              const back = restore(work)
              setUndo((was) => addUndo(was, rowKey, back))
            }}
          >
            Replace
          </button>
          <button type="button" className="tbtn" onClick={() => setAsking(false)}>
            Keep mine
          </button>
        </div>
      )}
      {undo && (
        <span role="status">
          {undoNote(undo, rowKey)}{' '}
          <button
            type="button"
            className="link"
            onClick={() => {
              undo.run()
              setUndo(null)
            }}
          >
            Undo
          </button>
        </span>
      )}
    </div>
  )
}

// What one row had and what was sent with it
function Opened({ focus, row, problem, account, mode, active, editor, onCopied, restore, onLld, undo, setUndo, onBack }) {
  const title = useRef(null)
  // Why only for a row the reader has just opened: the editor must never lose its keys to this tab
  useEffect(() => {
    if (!focus.current) return
    focus.current = false
    title.current.focus({ preventScroll: true })
  }, [])
  const lld = row.kind === 'lld'
  const { drawing, files, missing } = openedWork(row, account)
  return (
    <article className="submitted">
      <button type="button" className="link" onClick={onBack}>
        Back to submissions
      </button>
      <h3 ref={title} tabIndex={-1}>
        {row.kind.toUpperCase()}
        {row.language === 'cpp' && ' in C++'}: <span className={row.passed ? 'easy' : 'hard'}>{row.title}</span>
      </h3>
      <p className="quiet">
        {row.ok} of {row.ran} tests, <time dateTime={row.createdAt}>{whenText(row.createdAt)}</time>
      </p>
      {missing && <p>{missing}</p>}
      <ErrorBoundary>
        {drawing && (
          <>
            <CopyButton drawing={drawing} callers={problem.description.callers} editor={editor} onCopied={onCopied} text="Open as my current drawing" what="submitted drawing" />
            <SolutionDrawing doc={drawing} callers={problem.description.callers} active={active} name={`The submitted drawing`} />
          </>
        )}
        {lld && files && (
          <>
            <UseCode rowKey={row.key} work={row.work.files} restore={restore} mode={mode} onLld={onLld} undo={undo} setUndo={setUndo} />
            <Suspense fallback={<p className="quiet">Loading the code.</p>}>
              <SolutionCode files={files} />
            </Suspense>
          </>
        )}
      </ErrorBoundary>
    </article>
  )
}

// Why a word with every row: a result must not rely on colour alone
export function Submissions({ problem, mode, submits, active, ...opened }) {
  const { slug } = problem
  const load = useLoad(() => rowsOf(backend, slug), `${slug}:${submits}`)
  const [open, setOpen] = useState(() => new URLSearchParams(location.search).get('sub'))
  // Why held here and not with the opened row: going back to the list must not lose the way back to the reader's own code
  const [undo, setUndo] = useState(null)
  // Why the last rows are kept: every Submit loads again, and the opened row must not close and reopen under the reader
  const last = useRef(null)
  if (load.status === 'ready') last.current = load.data
  // true from the reader's press (or their link to a row) until the row has taken the focus
  const focus = useRef(open !== null)
  const list = useRef(null)
  const left = useRef(null)
  // Why: Back must put the keyboard on the row it came from
  useEffect(() => {
    if (open || !left.current) return
    list.current?.querySelector(`[data-key="${CSS.escape(left.current)}"]`)?.focus()
    left.current = null
  }, [open])
  if (!last.current) return load.status === 'error' ? <LoadError error={load.error} code={load.code} retry={load.retry} /> : <p className="quiet">Loading your submissions.</p>
  const { rows, account } = last.current
  const chosen = rows.find((row) => row.key === open)
  const back = () => {
    left.current = open
    setOpen(null)
    // Why taken out of the address: a reload would open the row again
    const params = new URLSearchParams(location.search)
    params.delete('sub')
    replaceSearch(location.pathname + (params.size ? `?${params}` : ''))
  }
  if (chosen) return <Opened key={chosen.key} focus={focus} row={chosen} problem={problem} account={account} mode={mode} active={active} {...opened} undo={undo} setUndo={setUndo} onBack={back} />
  if (!rows.length) return <p className="quiet">No submissions yet. When you submit a design or your code, it is listed here.</p>
  return (
    <ul className="subs" ref={list}>
      {rows.map((s) => (
        <li key={s.key}>
          <button type="button" data-key={s.key} onClick={() => {
            focus.current = true
            setOpen(s.key)
          }}>
            <span className="subkind">
              {s.kind.toUpperCase()}
              {s.language === 'cpp' && ' C++'}
            </span>
            <b className={s.passed ? 'easy' : 'hard'}>{s.title}</b>
            <span>
              {s.ok} of {s.ran} tests
            </span>
            <time dateTime={s.createdAt}>{whenText(s.createdAt)}</time>
            {!s.work && <small>{s.kind === 'lld' ? 'Code' : 'Drawing'} not kept</small>}
          </button>
        </li>
      ))}
    </ul>
  )
}

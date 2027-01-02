// Why this file: the Solutions tab. Our answer is behind a press, so nobody sees it by only switching tabs.
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import * as backend from '../backend/index.js'
import { copiedIn } from '../backend/languages.js'
import { loadLld } from '../code/data.js'
import { losesWork } from '../canvas/copy.js'
import { useLoad } from '../useLoad.js'
import { LoadError } from '../Waiting.jsx'
import { Rich } from './Rich.jsx'
import { SolutionDrawing } from './SolutionDrawing.jsx'

// Why lazy: the code and its editor are fetched only when a solution is opened in LLD mode
const SolutionCode = lazy(() => import('./SolutionCode.jsx'))

// Why one component for three lists: the texts are plain lines that may hold `code`, drawn as elements and never as HTML
const Points = ({ title, items, ordered }) => {
  const List = ordered ? 'ol' : 'ul'
  return (
    <>
      <h3>{title}</h3>
      <List className="bullets">
        {items.map((item, i) => (
          <li key={i}>
            <Rich text={item} />
          </li>
        ))}
      </List>
    </>
  )
}

// Why a table: part, what it is and how much line up to be compared; it wraps and never scrolls sideways
const Sizes = ({ rows }) => (
  <>
    <h3>Sizes</h3>
    <table className="sizes">
      <thead>
        <tr>
          <th scope="col">Part</th>
          <th scope="col">What it is</th>
          <th scope="col">Size</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ id, what, size }) => (
          <tr key={id}>
            <th scope="row">{id}</th>
            <td>{what}</td>
            <td>{size}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </>
)

// Why in place and not a dialog: the reader keeps the answer and their drawing in view while deciding
// `question`: what to ask before the press replaces something, or '' to go on. Without it only the drawing is at stake
export function CopyButton({ drawing, callers, editor, onCopied, text = 'Copy HLD Solution', what, question: ask }) {
  const [asking, setAsking] = useState('')
  const button = useRef(null)
  const question = useRef(null)
  // Why: the keyboard and a screen reader must land on the question, or a press would seem to do nothing
  useEffect(() => {
    if (asking) question.current.focus()
  }, [asking])

  // Why the focus first and without scrolling: on a narrow screen the page then moves to the canvas and stays there
  const close = () => {
    setAsking('')
    button.current.focus({ preventScroll: true })
  }
  const copy = () => {
    editor.copyIn(drawing, what)
    onCopied()
  }
  const press = () => {
    // Why asked at the press: the drawing and the code may have changed since the tab was opened
    const words = ask ? ask() : losesWork(editor.getState().doc, drawing, callers) ? 'Replace your drawing? Undo brings it back.' : ''
    if (words) setAsking(words)
    else copy()
  }
  // Why stopped here: Escape would otherwise also leave full screen or drop the canvas's pick
  const keys = (event) => {
    if (event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    close()
  }

  return (
    <div className="copyrow">
      {/* waits for the canvas, which holds the drawing that would be replaced */}
      <button ref={button} type="button" className="tbtn" disabled={!editor} onClick={press}>
        {text}
      </button>
      {asking && (
        <div ref={question} className="ask" role="alertdialog" aria-labelledby="copyask" tabIndex={-1} onKeyDown={keys}>
          <span id="copyask">{asking}</span>
          <button
            type="button"
            className="tbtn"
            onClick={() => {
              close()
              copy()
            }}
          >
            Replace
          </button>
          <button type="button" className="tbtn" onClick={close}>
            Keep mine
          </button>
        </div>
      )}
    </div>
  )
}

// The second button: the solution's code into the reader's files, with the drawing it was written for when theirs is another
function CopyLld({ problem, drawing, editor, lld }) {
  const [asking, setAsking] = useState(null)
  const [busy, setBusy] = useState(false)
  // Why held here: the tab stays mounted, so the way back lasts while the problem is open.
  // Why by language: each has files of its own, so a copy into one is no copy into the other, and its Undo must never write there
  const { language } = lld
  const [copies, setCopies] = useState({})
  const done = copiedIn(copies, language)
  const setDone = (next) => setCopies((all) => ({ ...all, [language]: typeof next === 'function' ? next(all[language]) : next }))
  const button = useRef(null)
  const question = useRef(null)
  useEffect(() => {
    if (asking) question.current.focus()
  }, [asking])
  const close = () => {
    setAsking(null)
    button.current.focus({ preventScroll: true })
  }
  const { slug } = problem
  const { endpoints, callers } = problem.description
  // Why tracked: the page is made anew for another problem, and a press still under way must then change nothing
  const gone = useRef(false)
  useEffect(() => {
    gone.current = false
    return () => {
      gone.current = true
    }
  }, [])
  const left = () => gone.current
  // Why one catch for all steps: a file of the site or the account may not answer, and the press must then say so
  const run = async (work) => {
    setBusy(true)
    try {
      await work()
    } catch (error) {
      setDone((was) => ({ ...was, note: error?.message || 'This could not be copied. Try again.' }))
    }
    setBusy(false)
  }
  // Why `yes` reads everything again: the drawing or the files may have changed while the question stood
  const press = (yes) =>
    run(async () => {
      const rules = await import('../code/copySolution.js')
      if (left()) return
      const result = await rules.pressCopy({ backend, slug, loadData: loadLld, editor, drawing, endpoints, callers, held: lld.held, language, yes, left })
      if (!result) return
      if (result.ask) return setAsking(result.ask)
      if (result.refused) return setDone((was) => ({ ...was, note: result.failed }))
      // Why chained: after a second copy one Undo still leads to what was there before the first
      setDone((was) => ({
        note: result.failed || 'Copied into your code.',
        undo: async () => {
          const problemNow = await result.undo()
          if (problemNow === null || !was?.undo) return problemNow
          const earlier = await was.undo()
          return earlier === null ? null : earlier || problemNow
        },
      }))
      lld.onCopied(result.hash)
    })
  const undo = () =>
    run(async () => {
      const failed = await done.undo()
      if (failed === null) return
      setDone({ note: failed || 'Yours is back.' })
      lld.onUndone()
    })
  // Why stopped here: Escape would otherwise also leave full screen or drop the canvas's pick
  const keys = (event) => {
    if (event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    close()
  }
  return (
    <div className="copyrow">
      <button ref={button} type="button" className="tbtn" disabled={!editor || busy} onClick={() => press(false)}>
        Copy LLD Solution
      </button>
      {asking && (
        <div ref={question} className="ask" role="alertdialog" aria-labelledby="copylldask" tabIndex={-1} onKeyDown={keys}>
          <span id="copylldask">{asking}</span>
          <button
            type="button"
            className="tbtn"
            onClick={() => {
              close()
              press(true)
            }}
          >
            Replace
          </button>
          <button type="button" className="tbtn" onClick={close}>
            Keep mine
          </button>
        </div>
      )}
      {done && (
        <span className="copied" role="status">
          {done.note}{' '}
          {done.undo && (
            <button type="button" className="link" disabled={busy} onClick={undo}>
              Undo
            </button>
          )}
        </span>
      )}
    </div>
  )
}

// Why its own component: nothing of a solution is downloaded before it mounts, which is at the press
function Shown({ problem, mode, active, editor, onCopied, lldCopy }) {
  const load = useLoad(() => backend.getSolution(problem.slug), problem.slug)
  const lld = mode === 'lld'
  // Why apart: HLD shows the drawing alone and must download no code
  const code = useLoad(() => (lld ? backend.getSolutionCode(problem.slug, lldCopy.language) : Promise.resolve(null)), `${problem.slug}:${lld}:${lldCopy.language}`)
  const title = useRef(null)
  const ready = load.status === 'ready'
  // Why: the button that had the focus is gone, so the keyboard and a screen reader carry on from the answer's title
  useEffect(() => {
    if (ready) title.current?.focus()
  }, [ready])
  if (load.status === 'error') return <LoadError error={load.error} code={load.code} retry={load.retry} />
  if (!ready)
    return (
      <div className="bars" aria-busy="true" aria-label="Loading the solution">
        {Array.from({ length: 8 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
    )
  const { title: name, doc, sizes } = load.data
  // Why the other texts in LLD: there they may name the files that are shown below them
  const files = lld ? code.data?.files : null
  const { summary, how, why, tradeoffs } = files ? code.data : load.data
  return (
    <article className="prose solution">
      <h2 ref={title} tabIndex={-1}>
        <Rich text={name} />
      </h2>
      {/* Why both in both modes: either half of the answer can be taken from either side */}
      <div className="copyrow both">
        <CopyButton drawing={doc} callers={problem.description.callers} editor={editor} onCopied={onCopied} />
        <CopyLld problem={problem} drawing={doc} editor={editor} lld={lldCopy} />
      </div>
      <p>
        <Rich text={summary} />
      </p>
      <SolutionDrawing doc={doc} callers={problem.description.callers} active={active} />
      <Points title="How it works" items={how} ordered />
      <Points title="Why this design" items={why} />
      <Points title="What it gives up" items={tradeoffs} />
      <Sizes rows={sizes} />
      {lld && code.status === 'error' && <LoadError error={code.error} code={code.code} retry={code.retry} />}
      {files && (
        <Suspense fallback={<p className="quiet">Loading the code.</p>}>
          <SolutionCode files={files} />
        </Suspense>
      )}
    </article>
  )
}

// Why the state lives here and nowhere else: once shown it stays while the page is open, and nothing is stored
export function Solution({ problem, ...shownProps }) {
  const [shown, setShown] = useState(false)
  if (shown) return <Shown problem={problem} {...shownProps} />
  return (
    <div className="prose cover">
      <h2>One way to solve it</h2>
      <p className="quiet">Other designs pass too: the tests check the requirements, not this answer.</p>
      <button type="button" className="btn" onClick={() => setShown(true)}>
        Show solution
      </button>
    </div>
  )
}

// Why this file: the Solutions tab. Our answer is behind a press, so nobody sees it by only switching tabs.
import { useEffect, useRef, useState } from 'react'
import { getSolution } from '../backend/index.js'
import { losesWork } from '../canvas/copy.js'
import { useLoad } from '../useLoad.js'
import { LoadError } from '../Waiting.jsx'
import { Rich } from './Rich.jsx'
import { SolutionDrawing } from './SolutionDrawing.jsx'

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
            <th scope="row">
              <code>{id}</code>
            </th>
            <td>{what}</td>
            <td>{size}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </>
)

// Why in place and not a dialog: the reader keeps the answer and their drawing in view while deciding
function CopyButton({ drawing, callers, editor, onCopied }) {
  const [asking, setAsking] = useState(false)
  const button = useRef(null)
  const question = useRef(null)
  // Why: the keyboard and a screen reader must land on the question, or a press would seem to do nothing
  useEffect(() => {
    if (asking) question.current.focus()
  }, [asking])

  // Why the focus first and without scrolling: on a narrow screen the page then moves to the canvas and stays there
  const close = () => {
    setAsking(false)
    button.current.focus({ preventScroll: true })
  }
  const copy = () => {
    editor.copyIn(drawing)
    onCopied()
  }
  const press = () => (losesWork(editor.getState().doc, drawing, callers) ? setAsking(true) : copy())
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
        Copy to canvas
      </button>
      {asking && (
        <div ref={question} className="ask" role="alertdialog" aria-labelledby="copyask" tabIndex={-1} onKeyDown={keys}>
          <span id="copyask">Replace your drawing? Undo brings it back.</span>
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

// Why its own component: nothing of a solution is downloaded before it mounts, which is at the press
function Shown({ problem, active, editor, onCopied }) {
  const load = useLoad(() => getSolution(problem.slug), problem.slug)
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
  const { title: name, summary, how, why, tradeoffs, doc, sizes } = load.data
  return (
    <article className="prose solution">
      <h2 ref={title} tabIndex={-1}>
        <Rich text={name} />
      </h2>
      <CopyButton drawing={doc} callers={problem.description.callers} editor={editor} onCopied={onCopied} />
      <p>
        <Rich text={summary} />
      </p>
      <SolutionDrawing doc={doc} callers={problem.description.callers} active={active} />
      <Points title="How it works" items={how} ordered />
      <Points title="Why this design" items={why} />
      <Points title="What it gives up" items={tradeoffs} />
      <Sizes rows={sizes} />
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

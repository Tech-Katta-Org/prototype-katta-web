// Why this file: what the left panel shows on the new judge's page only: how to write the code, our design, and what was submitted
import { Suspense, lazy, useState } from 'react'
import { parse } from 'yaml'
import { CopyButton } from '../problem/Solution.jsx'
import { SolutionDrawing } from '../problem/SolutionDrawing.jsx'
import { whenText } from '../problem/submitted.js'
import { catalog } from '../canvas/catalog.js'
import { useLoad } from '../useLoad.js'
import { LoadError } from '../Waiting.jsx'
import { readPast } from '../backend/benches.js'
import { readBench } from './files.js'
import { fromDrawing } from './fromDrawing.js'

const SolutionCode = lazy(() => import('../problem/SolutionCode.jsx'))
const TEXTS = import.meta.glob('./solutions/*.yaml', { query: '?raw', import: 'default' })
const filesOf = ({ doc, code, settings }) => readBench({ doc, bench: { code, settings }, catalog, endpoints: [] }).files.map(({ label, kind, text }) => ({ name: kind === 'code' ? label : `${label}.yaml`, label, code: text }))

function Design({ design, callers, active, editor, onTake, text, what, name }) {
  const files = filesOf(design)
  return (
    <>
      <CopyButton drawing={design.doc} callers={callers} editor={editor && { getState: editor.getState, copyIn: () => onTake(design, what) }} onCopied={() => {}} text={text} />
      <SolutionDrawing doc={design.doc} callers={callers} active={active} name={name} />
      {files.length > 0 && (
        <Suspense fallback={<p className="quiet">Loading the code.</p>}>
          <SolutionCode files={files} />
        </Suspense>
      )}
    </>
  )
}

function OurDesign({ problem, ...rest }) {
  const { callers } = problem.description
  const load = useLoad(async () => {
    const text = await TEXTS[`./solutions/${problem.slug}.yaml`]()
    // the first line says in words how the design works
    const about = text.split('\n').filter((line) => line.startsWith('#')).map((line) => line.slice(1).trim()).join(' ')
    return { about, design: fromDrawing(parse(text), callers) }
  }, problem.slug)
  if (load.status === 'error') return <LoadError error="The solution could not be loaded. Check your connection." code={0} retry={load.retry} />
  if (load.status !== 'ready') return <p className="quiet">Loading the solution.</p>
  return (
    <article className="prose solution">
      <h2>One way to solve it</h2>
      <p>{load.data.about}</p>
      <Design design={load.data.design} callers={callers} text="Copy design and code" what="solution" name="Drawing of the solution" {...rest} />
    </article>
  )
}

export function EngineSolution(props) {
  const [shown, setShown] = useState(false)
  if (shown) return <OurDesign {...props} />
  return (
    <div className="prose cover">
      <h2>One way to solve it</h2>
      <p className="quiet">Other designs pass too: the tests check the rules, not this answer.</p>
      <button type="button" className="btn" onClick={() => setShown(true)}>
        Show solution
      </button>
    </div>
  )
}

// `count` changes with every Submit, so the list is read again
export function EngineRuns({ problem, count: _count, ...rest }) {
  const rows = readPast(problem.slug)
  const [open, setOpen] = useState(null)
  const chosen = rows.find((row) => row.at === open)
  if (chosen)
    return (
      <article className="submitted">
        <button type="button" className="link" onClick={() => setOpen(null)}>
          Back to submissions
        </button>
        <h3>
          <span className={chosen.passed === chosen.total && chosen.total ? 'easy' : 'hard'}>
            {chosen.passed} of {chosen.total} tests passed
          </span>
        </h3>
        <p className="quiet">
          <time dateTime={chosen.at}>{whenText(chosen.at)}</time>
        </p>
        <Design key={chosen.at} design={{ doc: chosen.doc, ...chosen.bench }} callers={problem.description.callers} text="Open as my current design" what="submitted design" name="The submitted drawing" {...rest} />
      </article>
    )
  if (!rows.length) return <p className="quiet">No submissions yet. When you submit a design, it is listed here with its code.</p>
  return (
    <ul className="subs">
      {rows.map((row) => (
        <li key={row.at}>
          <button type="button" onClick={() => setOpen(row.at)}>
            <b className={row.passed === row.total && row.total ? 'easy' : 'hard'}>{row.passed === row.total && row.total ? 'Passed' : 'Not passed'}</b>
            <span>
              {row.passed} of {row.total} tests
            </span>
            <time dateTime={row.at}>{whenText(row.at)}</time>
          </button>
        </li>
      ))}
    </ul>
  )
}

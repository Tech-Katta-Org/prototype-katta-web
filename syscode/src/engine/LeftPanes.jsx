// Why this file: what the left panel shows on the new judge's page only: how to write the code, our design, and what was submitted
import { Suspense, lazy, useMemo, useState } from 'react'
import { parse } from 'yaml'
import { Tabs } from '../Tabs.jsx'
import { CopyButton } from '../problem/Solution.jsx'
import { SolutionDrawing } from '../problem/SolutionDrawing.jsx'
import { whenText } from '../problem/submitted.js'
import { catalog } from '../canvas/catalog.js'
import { useLoad } from '../useLoad.js'
import { LoadError } from '../Waiting.jsx'
import { readPast } from '../backend/benches.js'
import { replaceSearch } from '../router.js'
import { readBench } from './files.js'
import { fromDrawing, wayName } from './fromDrawing.js'

const SolutionCode = lazy(() => import('../problem/SolutionCode.jsx'))
const TEXTS = import.meta.glob('./solutions/*.yaml', { query: '?raw', import: 'default' })
const filesOf = ({ doc, code, settings }) => readBench({ doc, bench: { code, settings }, catalog, endpoints: [] }).files.map(({ label, text }) => ({ name: label, label, code: text }))

function Design({ design, callers, active, editor, onTake, onAsk, text, what, name }) {
  const files = filesOf(design)
  return (
    <>
      <CopyButton drawing={design.doc} callers={callers} editor={editor && { getState: editor.getState, copyIn: () => onTake(design, what) }} onCopied={() => {}} text={text} question={() => onAsk(design, what)} />
      <SolutionDrawing doc={design.doc} callers={callers} active={active} name={name} />
      {files.length > 0 && (
        <Suspense fallback={<p className="quiet">Loading the code.</p>}>
          <SolutionCode files={files} />
        </Suspense>
      )}
    </>
  )
}

// every design of ours for a problem, the simplest first: <slug>.yaml, then <slug>--sql.yaml and its like
const waysOf = (slug) => Object.keys(TEXTS).filter((path) => path === `./solutions/${slug}.yaml` || path.startsWith(`./solutions/${slug}--`)).sort((a, b) => a.length - b.length)
const titleOf = (ways) => (ways.length > 1 ? 'Ways to solve it' : 'One way to solve it')

function OurDesign({ problem, path, ...rest }) {
  const { callers } = problem.description
  const load = useLoad(async () => {
    const text = await TEXTS[path]()
    // the lines above the drawing say in words how the design works
    const about = text.split('\n').filter((line) => line.startsWith('#')).map((line) => line.slice(1).trim()).join(' ')
    return { about, design: fromDrawing(parse(text), callers) }
  }, path)
  if (load.status === 'error') return <LoadError error="The solution could not be loaded. Check your connection." code={0} retry={load.retry} />
  if (load.status !== 'ready') return <p className="quiet">Loading the solution.</p>
  return (
    <>
      <p>{load.data.about}</p>
      <Design design={load.data.design} callers={callers} text="Copy design and code" what="solution" name="Drawing of the solution" {...rest} />
    </>
  )
}

// Why all read at once: each tab is named by the parts of its own file
function WayTabs({ ways, path, onChange }) {
  const load = useLoad(() => Promise.all(ways.map(async (id) => ({ id, text: wayName(parse(await TEXTS[id]()).boxes) }))), ways.join())
  if (load.status !== 'ready') return load.status === 'error' ? <LoadError error="The solution could not be loaded. Check your connection." code={0} retry={load.retry} /> : null
  return <Tabs label="Ways to solve it" panel="solution-way" tabs={load.data} value={path} onChange={onChange} />
}

export function EngineSolution(props) {
  const [shown, setShown] = useState(false)
  const ways = waysOf(props.problem.slug)
  const [path, setPath] = useState(ways[0])
  if (shown)
    return (
      <article className="prose solution">
        <h2>{titleOf(ways)}</h2>
        {ways.length > 1 && <WayTabs ways={ways} path={path} onChange={setPath} />}
        {/* the key: another design brings its own drawing and code, nothing of the one before stays */}
        <div id="solution-way" key={path}>
          <OurDesign {...props} path={path} />
        </div>
      </article>
    )
  return (
    <div className="prose cover">
      <h2>{titleOf(ways)}</h2>
      <p className="quiet">Other designs pass too: the tests check the rules, not {ways.length > 1 ? 'these answers' : 'this answer'}.</p>
      <button type="button" className="btn" onClick={() => setShown(true)}>
        Show {ways.length > 1 ? 'solutions' : 'solution'}
      </button>
    </div>
  )
}

// `count` changes with every Submit, so the list is read again
export function EngineRuns({ problem, count, ...rest }) {
  // Why kept: read anew at every draw of this tab, an open submission was a new drawing each time, and its 3D view began again
  const rows = useMemo(() => readPast(problem.slug), [problem.slug, count])
  // Why from the address: the profile's row of a submission leads straight to it (?sub=design:<when>)
  const [open, setOpen] = useState(() => /^design:(.*)$/.exec(new URLSearchParams(location.search).get('sub') ?? '')?.[1] ?? null)
  const back = () => {
    setOpen(null)
    // Why taken out of the address: a reload would open the row again
    const params = new URLSearchParams(location.search)
    params.delete('sub')
    replaceSearch(location.pathname + (params.size ? `?${params}` : ''))
  }
  const chosen = rows.find((row) => row.at === open)
  if (chosen)
    return (
      <article className="submitted">
        <button type="button" className="link" onClick={back}>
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
        {/* Why kept with the try: a failed submission said how many tests passed, and not what had failed */}
        {chosen.causes?.length > 0 && (
          <>
            <h4>To fix</h4>
            <ul className="bullets">
              {chosen.causes.map((cause) => (
                <li key={`${cause.why} ${cause.request}`}>
                  {cause.why}
                  {cause.request && ` (${cause.request})`}
                  {cause.tests > 1 && ` (${cause.tests} tests failed)`}
                </li>
              ))}
            </ul>
          </>
        )}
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

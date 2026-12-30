import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from '../Link.jsx'
import { Tabs } from '../Tabs.jsx'
import { LoadError } from '../Waiting.jsx'
import { DEFAULT_LAYOUT, clampSplit } from '../layout.js'
import { EngineVerdict } from '../problem/EngineVerdict.jsx'
import { Panel } from '../problem/Panel.jsx'
import { Splitter } from '../problem/Splitter.jsx'
import '../code/code.css'
import { LookButton } from '../shell/TopBar.jsx'
import { UserMenu } from '../shell/UserMenu.jsx'
import { Icon, Mark } from '../shell/icons.jsx'
import { useLoad } from '../useLoad.js'
import { PHONE, useMedia } from '../useMedia.js'
import { Markdown } from './Markdown.jsx'
import { Picture } from './Picture.jsx'
import { completer } from './complete.js'
import { readDesign } from './design.js'
import { buildProblem } from './problems.js'
import { LONGEST, readDesignText, saveText } from '../backend/designs.js'
import { loadText } from './texts.js'
import { useRun } from './useRun.js'
import './build.css'

const Editor = lazy(() => import('../code/Editor.jsx'))
const LEFT = [
  { id: 'problem', text: 'Problem' },
  { id: 'guide', text: 'How to write a design' },
]
const NO_MARKS = []

// what the reader is told while a run goes on
const progress = (state) => {
  if (state.state === 'waiting') return `${state.ahead === 1 ? 'One design is' : `${state.ahead} designs are`} before yours. A run takes about a minute.`
  if (state.state === 'running') return `Running your design for ${state.seconds} s. It takes about a minute, sometimes two or three.`
  return 'Sending your design.'
}

export function BuildProblem({ slug }) {
  const load = useLoad(() => Promise.all([loadText(`${slug}.md`), loadText(`${slug}.yaml`), loadText('guide.md')]), slug)
  if (load.status === 'error') return <LoadError error="This page could not be loaded. Check your connection and reload." code={0} />
  // Why keyed: the text, the run and the result belong to one problem
  return load.data ? <Workspace key={slug} problem={buildProblem(slug)} statement={load.data[0]} start={load.data[1]} guide={load.data[2]} /> : <p className="buildwait quiet">Loading.</p>
}

function Workspace({ problem, statement, start, guide }) {
  const { slug, title } = problem
  const phone = useMedia(PHONE)
  const [tab, setTab] = useState('problem')
  const [layout, setLayout] = useState({ x: 34, y: 66 })
  const [text, setText] = useState(() => readDesignText(slug) ?? start)
  const [before, setBefore] = useState(null)
  const [kept, setKept] = useState(true)
  const [jump, setJump] = useState(null)
  const run = useRun(problem)
  const read = useMemo(() => readDesign(text), [text])
  // the last picture stays while a line is half written
  const drawing = useRef(null)
  if (read.drawing) drawing.current = read.drawing
  const marks = useMemo(() => (read.error ? [read.error] : NO_MARKS), [read])
  const complete = useRef(null)
  complete.current = useMemo(() => completer(() => Object.keys(drawing.current?.boxes ?? {})), [])

  useEffect(() => {
    document.title = `${title} · Build · syscode`
  }, [title])

  const change = (next) => {
    setText(next)
    setKept(saveText(slug, next))
  }
  const typed = (next) => {
    setBefore(null)
    change(next)
  }
  const startOver = () => {
    setBefore(before === null ? text : null)
    change(before ?? start)
  }
  const tooLong = text.length > LONGEST
  const off = Boolean(run.state) || Boolean(read.error) || tooLong
  const submit = () => {
    if (off) return
    run.submit(text, read.drawing)
    // on a stacked page the result is below what the reader sees
    requestAnimationFrame(() => document.querySelector('.panel.results')?.scrollIntoView({ block: 'nearest' }))
  }
  const resize = (axis, value) => setLayout((was) => ({ ...was, [axis]: clampSplit(axis, value ?? DEFAULT_LAYOUT[axis]) }))

  return (
    <div className="work build" style={{ '--x': `${layout.x}%`, '--y': layout.y }}>
      <header className="ptop">
        <Link className="brand" to="/" aria-label="syscode, problem list page">
          <Mark />
        </Link>
        <Link className="tbtn" to="/build">
          <Icon name="left" />
          <span>Build</span>
        </Link>
        <div className="grow" />
        <button type="button" className="btn primary" disabled={off} onClick={submit} title={read.error ? 'Your design can not be read yet' : undefined}>
          {run.state ? 'Running' : 'Submit'}
        </button>
        <div className="grow" />
        {!phone && <LookButton />}
        <UserMenu look={phone} />
      </header>
      <div className="panes">
        <Panel kind="left" label="Problem" head={<Tabs label="Problem and guide" tabs={LEFT} value={tab} onChange={setTab} />}>
          {LEFT.map(({ id }) => (
            <div key={id} className="scroll" role="tabpanel" id={`pane-${id}`} aria-labelledby={`tab-${id}`} hidden={tab !== id} tabIndex={0}>
              <Markdown text={id === 'problem' ? statement : guide} />
            </div>
          ))}
        </Panel>
        <Splitter axis="x" value={layout.x} set={resize} label="Resize problem panel" />
        <div className="rightcol">
          <Panel
            kind="canvas"
            label="Your design"
            head={
              <>
                <h2>Your design</h2>
                <span className="quiet">{kept ? 'Saved in this browser' : 'Not saved: your browser refused'}</span>
                <div className="grow" />
                {(before !== null || text !== start) && (
                  <button type="button" className="tbtn" onClick={startOver}>
                    {before === null ? 'Start over' : 'Undo'}
                  </button>
                )}
              </>
            }
          >
            <div className="pictureroom">{drawing.current && <Picture drawing={drawing.current} />}</div>
            <p id="design-note" className="unread" role="status">
              {read.error && (
                <button type="button" className="link" onClick={() => setJump({ line: read.error.line, n: (jump?.n ?? 0) + 1 })}>
                  Line {read.error.line}: {read.error.message}
                </button>
              )}
              {tooLong && 'This design is too long for the judge.'}
            </p>
            <Suspense fallback={<p className="quiet editorwait">Loading the editor.</p>}>
              <Editor path={slug} value={text} syntax="yaml" readOnly={false} label="Your design" describedBy="design-note" onChange={typed} complete={complete} marks={marks} jump={jump} />
            </Suspense>
          </Panel>
          <Splitter axis="y" value={layout.y} set={resize} label="Resize design panel" />
          <Panel kind="results" label="Result" head={<h2>Result</h2>}>
            <div className="scroll" tabIndex={0}>
              <p className={run.state ? 'running' : 'sr'} role="status">
                {run.state ? progress(run.state) : ''}
              </p>
              {run.failure && (
                <p className="failure" role="alert">
                  {run.failure}
                </p>
              )}
              {!run.state && run.last && <EngineVerdict judging={{ outcome: { result: run.last.result, saved: run.saved }, stale: run.last.text !== text, verdicts: slug }} />}
              {!run.state && !run.last && !run.failure && <p className="quiet">Submit runs your design on a copy of AWS and shows what broke, how fast it was and what it costs.</p>}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}

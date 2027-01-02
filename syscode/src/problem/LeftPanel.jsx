import { lazy, Suspense, useState } from 'react'
import { store, useStore } from '../progress.js'
import { Icon } from '../shell/icons.jsx'
import { Tabs } from '../Tabs.jsx'
import { LoadError } from '../Waiting.jsx'
import { Description } from './Description.jsx'
import { Notes } from './Notes.jsx'
import { FullButton, Panel } from './Panel.jsx'
import { Solution } from './Solution.jsx'
import { Submissions } from './Submissions.jsx'

// Why lazy: it belongs to LLD mode, of which the first view carries nothing
const Demands = lazy(() => import('./Demands.jsx').then((m) => ({ default: m.Demands })))

const TABS = [
  { id: 'desc', text: 'Description', icon: 'text' },
  { id: 'sol', text: 'Solutions', icon: 'flask' },
  { id: 'subs', text: 'Submissions', icon: 'clock' },
]

// Why not in the line of tabs: Notes stood there and under the panel too, and in the line it was cut off on a laptop.
// Under the panel it is always in sight
const NOTES = 'notes'

// Why the bars of the story: the text arrives where they stand
const Waiting = () => (
  <div className="bars" aria-busy="true" aria-label="Loading">
    {Array.from({ length: 8 }, (_, i) => (
      <i key={i} />
    ))}
  </div>
)

// Why its own component: the mark comes from the shared store, so the list shows it at once
function Later({ slug }) {
  const marked = useStore().marks.has(slug)
  return (
    <button type="button" className="tbtn later" aria-pressed={marked} onClick={() => store.setMark(slug, !marked)}>
      <Icon name="mark" />
      <span>Revise later</span>
    </button>
  )
}

// Why one panel for the four tabs: what the reader reads and writes about the problem stays beside the drawing
// `engine` gives the panes of the new judge's page: its solution, submissions and help
// `contest` leaves only the description: solutions, old submissions and notes are closed there (36-CONTEST-PLAN.md section 1)
export function LeftPanel({ load, mode, submits, editor, onCopied, lldCopy, restore, onLld, full, onFull, contest, engine }) {
  // Why from the address: the profile's row of a submission leads straight to it
  const [first] = useState(() => (!contest && new URLSearchParams(location.search).has('sub') ? 'subs' : 'desc'))
  const tabs = contest ? TABS.slice(0, 1) : engine ? [TABS[0], { id: 'help', text: 'How to code', icon: 'list' }, ...TABS.slice(1)] : TABS
  const [tab, setTab] = useState(first)
  // a tab that loads its own data does so when first opened
  const [opened, setOpened] = useState({ [first]: true })
  const show = (id) => {
    setTab(id)
    setOpened((was) => ({ ...was, [id]: true }))
  }
  const problem = load.data
  const panes = problem && {
    desc: <Description contest={contest} problem={problem} mode={mode} extra={mode === 'lld' && <Suspense fallback={null}><Demands key={problem.slug} slug={problem.slug} /></Suspense>} />,
    // Why keyed: "shown" belongs to one problem, and a link to a similar problem must start at the cover again
    sol: <Solution key={problem.slug} problem={problem} mode={mode} active={tab === 'sol'} editor={editor} onCopied={onCopied} lldCopy={lldCopy} />,
    subs: <Submissions key={problem.slug} problem={problem} mode={mode} submits={submits} active={tab === 'subs'} editor={editor} onCopied={onCopied} restore={restore} onLld={onLld} />,
    notes: <Notes slug={problem.slug} />,
    ...engine?.(tab),
  }
  return (
    <Panel
      kind="left"
      label="Problem"
      full={full}
      head={<Tabs label="Problem" tabs={tabs} value={tab} onChange={show} />}
      foot={
        <>
          {!contest && (
            <>
              {problem && <Later slug={problem.slug} />}
              <button type="button" id="tab-notes" className="tbtn" aria-controls="pane-notes" aria-pressed={tab === NOTES} onClick={() => show(NOTES)}>
                <Icon name="text" />
                <span>Notes</span>
              </button>
            </>
          )}
          <div className="grow" />
          <FullButton name="problem" full={full} onFull={onFull} />
        </>
      }
    >
      {(contest ? tabs : [...tabs, { id: NOTES }]).map(({ id }) => (
        // kept mounted once opened, so a half-typed note survives a look at the description
        <div key={id} role="tabpanel" id={`pane-${id}`} aria-labelledby={`tab-${id}`} className="scroll" hidden={id !== tab} tabIndex={0}>
          {load.status === 'error' ? <LoadError error={load.error} code={load.code} retry={load.retry} /> : !problem ? <Waiting /> : opened[id] && panes[id]}
        </div>
      ))}
    </Panel>
  )
}

import { useEffect, useState } from 'react'
import { STAGES } from '@renovate/judge2/hld/view.js'
import { Tabs } from '../Tabs.jsx'
import { FullButton, Panel } from './Panel.jsx'
import { STACKED } from '../useMedia.js'
import { headOf, isEngineResult } from './engineResult.js'
import { EngineVerdict } from './EngineVerdict.jsx'
import { titleOf } from './results.js'
import { Verdict } from './Verdict.jsx'
import './results.css'

// Why one place: the new judge engine words its verdict as a count of tests, not as a title of its own
const spoken = (result) => (isEngineResult(result) ? headOf(result).title : result.verdictTitle)

const TABS = [
  { id: 'checks', text: 'Checks', icon: 'check' },
  { id: 'result', text: 'Result', icon: 'play' },
]

// Why before any run: the reader can see what will be judged
const Checks = ({ checks }) => (
  <>
    <p className="quiet">Run checks your drawing against these.</p>
    {STAGES.filter(([id]) => checks.some((c) => c.stage === id)).map(([id, title]) => (
      <section key={id}>
        <h3>{title}</h3>
        <ul className="checks">
          {checks
            .filter((c) => c.stage === id)
            .map((c) => (
              <li key={c.id}>
                <div className="row">{titleOf(c)}</div>
              </li>
            ))}
        </ul>
      </section>
    ))}
  </>
)

// Why its own block: a failed run or submit says what to do next, and keeps the last verdict below
function Failure({ failure, again }) {
  return (
    <div className="failure" role="alert">
      <p>{failure.message}</p>
      {failure.reload && (
        <button type="button" className="btn" onClick={() => location.reload()}>
          Reload
        </button>
      )}
      {failure.retry && (
        <button type="button" className="btn" onClick={again}>
          Try again
        </button>
      )}
    </div>
  )
}

// Why both tabs stay mounted: a look at the checks must not close the opened rows of a result
export function ResultsPanel({ problem, judging, onShow, onLld, hidden, full, onFull, contest }) {
  const [tab, setTab] = useState('checks')
  // a press on Run or Submit brings its answer into view
  useEffect(() => {
    if (judging.phase === 'idle') return
    setTab('result')
    // Why when stacked: the results are below the drawing, and a press on the bar's Run would seem to do nothing
    if (judging.phase === 'running' && matchMedia(STACKED).matches) document.querySelector('.panel.results:not(.lld)')?.scrollIntoView({ block: 'start' })
  }, [judging.phase])
  const { phase, outcome, failure, busy } = judging
  return (
    <Panel
      kind="results"
      label="Results"
      hidden={hidden}
      full={full}
      head={
        <>
          <Tabs label="Results" tabs={TABS} value={tab} onChange={setTab} />
          <div className="grow" />
          <FullButton name="results" full={full} onFull={onFull} />
        </>
      }
    >
      {/* always present, so a screen reader hears every new verdict */}
      <p className="sr" role="status">
        {busy ? 'Running' : phase === 'done' && outcome ? `Verdict: ${spoken(outcome.result)}` : ''}
      </p>
      <div role="tabpanel" id="pane-checks" aria-labelledby="tab-checks" className="scroll" hidden={tab !== 'checks'} tabIndex={0}>
        {problem && <Checks checks={problem.description.checks} />}
      </div>
      <div role="tabpanel" id="pane-result" aria-labelledby="tab-result" className="scroll" hidden={tab !== 'result'} tabIndex={0}>
        {busy && <p className="running">{judging.kind === 'submit' ? 'Submitting' : 'Running'}</p>}
        {phase === 'failed' && <Failure failure={failure} again={judging.kind === 'submit' ? judging.submit : judging.run} />}
        {outcome && !busy && isEngineResult(outcome.result) && <EngineVerdict judging={judging} />}
        {outcome && !busy ? !isEngineResult(outcome.result) && <Verdict contest={contest} problem={problem} judging={judging} onShow={onShow} onLld={onLld} /> : !busy && !failure && <p className="quiet">Press Run to check your drawing, or Submit to record it.</p>}
      </div>
    </Panel>
  )
}

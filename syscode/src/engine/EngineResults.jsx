// Why this file: under the drawing and the code: what must be put right before a run, then what the run said
import { FullButton, Panel } from '../problem/Panel.jsx'
import { EngineVerdict } from '../problem/EngineVerdict.jsx'
import { headOf } from '../problem/engineResult.js'
import { nextProblem } from '../problem/results.js'
import { allPassed } from '../backend/designs.js'
import { Link } from '../Link.jsx'
import { useStore } from '../progress.js'
import '../problem/results.css'

const progress = ({ state, ahead, seconds, quick }) => {
  if (state === 'waiting') return `${ahead === 1 ? 'One design is' : `${ahead} designs are`} before yours.`
  if (state === 'running') return `Running your design for ${seconds} s. ${quick ? 'This takes under a minute.' : 'It takes about a minute, sometimes two.'}`
  return 'Sending your design.'
}
const FIX = { arrow: 'Draw the arrow', part: 'Add the table' }

// Why only after a full pass: until then the next thing to do stands in the result itself
function Next({ problem }) {
  const { problems, progress } = useStore()
  const next = nextProblem(problem, problems, progress.hldPassed)
  return next && (
    <p className="nextstep">
      Next: <Link className="link" to={`/problems/${next.problem.slug}`}>{next.problem.title}</Link>
    </p>
  )
}

export function EngineResults({ problem, run, stale, problems, names, onProblem, onFix, slug, hidden, full, onFull }) {
  const { state, last, failure } = run
  return (
    <Panel
      kind="results"
      label="Results"
      hidden={hidden}
      full={full}
      head={
        <>
          <h2>Result</h2>
          <div className="grow" />
          <FullButton name="results" full={full} onFull={onFull} />
        </>
      }
    >
      <p className="sr" role="status">
        {state ? 'Running' : last ? `Verdict: ${headOf(last.result, last.quick).title}` : ''}
      </p>
      <div className="scroll" tabIndex={0} aria-label="Result">
        <div id="engine-problems">
          {problems.length > 0 && (
            <section>
              <h3>Before you run</h3>
              <ul className="checks before">
                {problems.map((one, i) => (
                  <li key={i} className="fail">
                    <div className="row">
                      <button type="button" className="link" onClick={() => onProblem(one)}>
                        {[names.get(one.id), one.line && `line ${one.line}`].filter(Boolean).join(', ') || 'Design'}
                      </button>
                      <span>{one.words}</span>
                      {one.fix && (
                        <button type="button" className="tbtn lined" onClick={() => onFix(one.fix)}>
                          {FIX[one.fix.part ? 'part' : 'arrow']}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        {state && <p className="running">{progress(state)}</p>}
        {failure && (
          <p className="failure" role="alert">
            {failure}
          </p>
        )}
        {!state && last && !last.quick && !stale && problem && allPassed(last.result) && <Next problem={problem} />}
        {!state && last && <EngineVerdict judging={{ outcome: { result: last.result, saved: run.saved, quick: last.quick }, stale, verdicts: slug }} />}
        {!state && !last && !failure && problems.length === 0 && <p className="quiet">Run tries your design with customers on a copy of the cloud. Submit also breaks things while they come: machines stop, services fail, messages arrive twice.</p>}
      </div>
    </Panel>
  )
}

// Why this file: under the drawing and the code: what must be put right before a run, then what the run said
import { useContext, useEffect, useRef } from 'react'
import { InsideContext } from '../inside/context.js'
import { InsideHost } from '../inside/InsideHost.jsx'
import { focusGoesBack } from '../inside/look.js'
import { progress } from '../build/useRun.js'
import { FullButton, Panel } from '../problem/Panel.jsx'
import { EngineVerdict } from '../problem/EngineVerdict.jsx'
import { readPast } from '../backend/benches.js'
import { headOf, tryWords } from '../problem/engineResult.js'
import { nextProblem } from '../problem/results.js'
import { allPassed } from '../backend/designs.js'
import { Link } from '../Link.jsx'
import { Icon } from '../shell/icons.jsx'
import { useStore } from '../progress.js'
import '../problem/results.css'

// Why handed on: the tests of this panel's words ask it here
export { progress }
// Why per kind: the button must name what it adds, and "part" where the code does not tell
const KIND = {
  'key-value-store': 'table', 'object-storage': 'object storage', cache: 'cache', queue: 'queue', 'search-engine': 'search engine',
  'sql-database': 'SQL database', 'document-database': 'document database', 'wide-column-database': 'wide-column database',
  'event-stream': 'stream', pubsub: 'topic', cdn: 'CDN', 'load-balancer': 'load balancer',
}
export const fixWords = (fix) => (fix.part ? `Add the ${KIND[fix.kind] ?? 'part'}` : 'Draw the arrow')

// Why only after a full pass: until then the next thing to do stands in the result itself.
// What a pass is worth and where to go: this try beside the one before, then the next problem as the main button.
// `before` is the last try's row, or undefined
export function Win({ result, before, next }) {
  const [now, then] = [tryWords(result), tryWords(before)]
  return (
    <div className="win">
      {now && (
        <dl>
          <div>
            <dt>This try</dt>
            <dd>{now}</dd>
          </div>
          {then && (
            <div>
              <dt>Your last try</dt>
              <dd>{then}</dd>
            </div>
          )}
        </dl>
      )}
      {next && (
        <p className="nextstep">
          <Link className="btn primary" to={`/problems/${next.slug}`}>
            Next problem
          </Link>
          <span className="quiet">{next.title}</span>
        </p>
      )}
    </div>
  )
}
function Passed({ problem, result }) {
  const { problems, progress } = useStore()
  // Why the second row: the first is this Submit, which was kept as the result came
  return <Win result={result} before={readPast(problem.slug)[1]} next={nextProblem(problem, problems, progress.hldPassed)?.problem} />
}

// Read aloud: what has to be repaired comes before a verdict, and one of an older drawing says so
export const spokenState = (problems, verdict, stale) =>
  [problems.length > 0 && 'Not ready to run: see Before you run', verdict && `${stale ? 'Verdict before your change' : 'Verdict'}: ${verdict}`].filter(Boolean).join('. ')

export function EngineResults({ problem, run, stale, problems, warnings = [], names, why, onProblem, onFix, slug, hidden, full, onFull }) {
  const { state, last, failure } = run
  const inside = useContext(InsideContext)
  const looking = Boolean(inside?.look)
  // Why closed once, and not hidden for as long: a run's progress and its failure must be seen, but a later press of "Look inside" must still work
  const running = Boolean(state)
  useEffect(() => {
    if (running || failure) inside?.close()
  }, [running, failure])
  const result = useRef(null)
  // Why: "Back to the result" goes with the panel, and the keyboard must not fall to the top of the page
  const was = useRef(looking)
  useEffect(() => {
    if (focusGoesBack(was.current, looking, document.activeElement, document.body)) result.current?.focus({ preventScroll: true })
    was.current = looking
  }, [looking])
  return (
    <Panel
      kind="results"
      label="Results"
      hidden={hidden}
      full={full}
      head={
        <>
          {looking ? (
            <button type="button" className="tbtn" onClick={inside.close}>
              <Icon name="left" />
              Back to the result
            </button>
          ) : (
            <h2>Result</h2>
          )}
          <div className="grow" />
          <FullButton name="results" full={full} onFull={onFull} />
        </>
      }
    >
      <p className="sr" role="status">
        {state ? 'Running' : spokenState(problems, last && headOf(last.result, last.quick).title, stale)}
      </p>
      {looking && <InsideHost inside={inside} />}
      <div ref={result} className="scroll" tabIndex={0} aria-label="Result" hidden={looking}>
        <div id="engine-problems">
          {problems.length + warnings.length > 0 && (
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
                          {fixWords(one.fix)}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
                {warnings.map((one) => (
                  <li key={`warning ${one.id}`} className="advice">
                    <div className="row">
                      {/* Why no mark of its own: the rows of this list are a place and its words, and the advice row has its own look */}
                      <span className="sr">Warning</span>
                      <button type="button" className="link" onClick={() => onProblem({ id: null, line: 0 })}>
                        Design
                      </button>
                      <span>{one.words}</span>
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
        {!state && last && <EngineVerdict judging={{ outcome: { result: last.result, saved: run.saved, quick: last.quick }, stale, verdicts: slug, inside, recoversIn: problem?.description.targets?.recoverWithinS, win: !last.quick && !stale && problem && allPassed(last.result) && <Passed problem={problem} result={last.result} /> }} />}
        {!state && !last && !failure && problems.length === 0 && (
          <div className="quiet firststeps">
            {why && <p><b>{why}.</b></p>}
            <ol>
              <li>Draw: add parts and connect them, from the caller to what it calls.</li>
              <li>Code: write what your functions and servers do. Every part has a file there.</li>
              <li>Run tries it with customers on a copy of the cloud. Nothing breaks, so it is quick.</li>
              <li>Submit also stops machines, lets services fail and sends messages twice, then says how reliable, scalable and secure your design is.</li>
            </ol>
          </div>
        )}
      </div>
    </Panel>
  )
}

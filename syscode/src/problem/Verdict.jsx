import { countText, groupByStage, headroomText, stageStates, toneOf, whyOf } from '@renovate/judge2/hld/view.js'
import { HIDDEN_TESTS } from '../backend/index.js'
import { Link } from '../Link.jsx'
import { useStore } from '../progress.js'
import { Icon } from '../shell/icons.jsx'
import { Numbers } from './Numbers.jsx'
import { headroomWords, nextProblem, partsOf, passedText, servesWords, stageShown, titleOf, zoneNote } from './results.js'
import { sayer } from './say.js'
import { shownNumber } from '../problems/shown.js'

// Why a word with every state: tone is never carried by colour alone
const STAGE_WORDS = { pass: 'passed', fail: 'failed', none: 'not run', later: 'not tested', partly: 'partly run' }
// Why asked at each use: the source is chosen after this file is read
const stageWord = (state) => (state === 'later' && HIDDEN_TESTS ? 'Runs on Submit' : STAGE_WORDS[state])
const TEST_WORDS = { pass: 'Passed', fail: 'Failed', skip: 'Skipped' }
const ICONS = { pass: 'check', fail: 'x' }

// Why: a row that passed needs nothing more; a failed one opens to what went wrong
function Test({ test, open, result, sent, nameOf, say, onShow }) {
  const head = (
    <>
      <span className="st">
        {ICONS[test.status] && <Icon name={ICONS[test.status]} />}
        <span className="sr">{TEST_WORDS[test.status]}</span>
      </span>
      <b>{titleOf(test)}</b>
      {test.status === 'skip' && <span className="quiet">skipped</span>}
    </>
  )
  if (test.status !== 'fail') {
    const note = zoneNote(test, sent)
    return (
      <li className={test.status}>
        <div className="row">{head}</div>
        {note && <p className="note">{note}</p>}
      </li>
    )
  }
  const errors = result.designErrors.filter((e) => e.rule === test.id)
  const parts = partsOf(test, result)
  return (
    <li className="fail">
      <details open={open || undefined}>
        <summary className="row">{head}</summary>
        {errors.length ? (
          errors.map((e, i) => {
            const message = say(e.message)
            return (
              <p key={i}>
                {/* the judge's sentence often names the part itself */}
                {e.part && !message.includes(nameOf(e.part)) && <em>{nameOf(e.part)}: </em>}
                {message}
              </p>
            )
          })
        ) : (
          <p>{say(whyOf(test))}</p>
        )}
        {parts.length > 0 && (
          <button type="button" className="link" onClick={() => onShow(parts)}>
            Show on canvas
          </button>
        )}
      </details>
    </li>
  )
}

// Why its own component: the plan's next step is offered the moment a problem is done
function Next({ problem }) {
  const { problems, progress } = useStore()
  const next = nextProblem(problem, problems, progress.hldPassed)
  if (!next) return null
  return (
    <p className="nextstep">
      <span className="quiet">Next in the {next.from === 'plan' ? 'study plan' : 'list'}: </span>
      <Link className="link" to={`/problems/${next.problem.slug}`}>
        {shownNumber(next.problem)}. {next.problem.title}
      </Link>
    </p>
  )
}

// `onLld` is set only when LLD is open to the reader; in a `contest` a pass leads back to it and to no other problem
export function Verdict({ problem, judging, onShow, onLld, contest }) {
  const { result, kind, saved } = judging.outcome
  // Why a check counts too: it runs every test, as Submit does
  const submitted = kind !== 'run'
  const accepted = submitted && result.verdict === 'design_accepted'
  // Why by mode: the count says "visible" unless the judge itself ran every test
  const count = countText(result, result.mode === 'submit')
  const states = stageStates(result)
  const { nameOf, say: plain } = sayer(judging.outcome.sent, problem.description.callers)
  const say = (text) => plain(servesWords(text, judging.outcome.sent))
  const headroom = say(headroomWords(result, headroomText(result)))
  // Why the first on screen: the reader opens a result to learn what went wrong, without a press
  const first = groupByStage(result).flatMap((g) => g.tests).find((t) => t.status === 'fail')
  return (
    <div className="result">
      {/* why in these words: "From an earlier drawing" was not read as a warning that the verdict no longer holds */}
      {judging.stale && <p className="stale">Your design changed after this result.</p>}
      <div className={`verdict ${toneOf(result)}`}>
        {accepted && (
          // keyed by the verdict, so the mark draws again on the next pass
          <svg key={judging.verdicts} className="drawn" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 12.5l5 5L20 6.5" pathLength="1" />
          </svg>
        )}
        <h2>{accepted ? 'Accepted' : result.verdictTitle}</h2>
        {/* Why beside the title and not below it: "Accepted" is large, and a reader must not miss that only half the tests exist here */}
        {accepted && !HIDDEN_TESTS && <strong className="nohidden">Hidden tests did not run</strong>}
        <span className="quiet">{accepted ? '' : count}</span>
      </div>
      {judging.outcome.stamp && <p className="quiet stamp">{kind === 'check' ? 'Check' : submitted ? 'Submit' : 'Run'} {judging.outcome.stamp.n} at {new Date(judging.outcome.stamp.at).toLocaleTimeString('en-GB')}</p>}
      {accepted && <p>{passedText(HIDDEN_TESTS)}</p>}
      {/* not for a drawing changed since: the gate would turn the reader back */}
      {accepted && onLld && !judging.stale && (
        <button type="button" className="btn golld" onClick={onLld}>
          Go to LLD
        </button>
      )}
      {accepted && (contest ? contest.after('HLD') : <Next problem={problem} />)}
      {saved === false && <p className="stale">Your browser did not save this submission.</p>}
      <ol className="strip" aria-label="Stages">
        {groupByStage(result).map(({ id, title, tests }) => (
          <li key={id} className={states.get(id)}>
            <b>{title}</b>
            <span>{stageWord(stageShown(states.get(id), tests))}</span>
          </li>
        ))}
      </ol>
      {groupByStage(result).map(({ id, title, tests }) => (
        <section key={id}>
          <h3>{title}</h3>
          <ul className="checks">
            {tests.map((test) => (
              <Test key={`${judging.verdicts}-${test.id}`} test={test} open={test.id === first?.id} result={result} sent={judging.outcome.sent} nameOf={nameOf} say={say} onShow={onShow} />
            ))}
          </ul>
        </section>
      ))}
      {headroom && <p>{headroom}</p>}
      <Numbers result={result} nameOf={nameOf} />
      {result.warnings.length > 0 && (
        <section className="quiet">
          <h3>Warnings</h3>
          <ul>
            {result.warnings.map((w, i) => (
              <li key={i}>{say(w.message)}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

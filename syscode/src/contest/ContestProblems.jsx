import { Link } from '../Link.jsx'
import { halfState } from './words.js'

// Why both halves side by side with their points: they are chosen and scored apart
const Half = ({ problem, half, own }) => {
  const state = halfState(half, own)
  return (
    <span className="chalf">
      <b>{half.toUpperCase()}</b> {problem[half]} {/* Why short in sight and whole for readers: a wide row has no room for the word */}
      <span aria-hidden="true">pts</span>
      <span className="sr">points</span>
      {state && <em className={state.kind}>{state.text}</em>}
    </span>
  )
}

// Why `to` from the page: while a run is on a row opens the contest's workspace, else the normal problem page. `run` names the run whose state shows.
// `work` answers the address of work left in this browser, or null
export const ContestProblems = ({ problems, to, run = 'live', work = () => null }) => (
  <ol className="clist">
    {problems.map((p, i) => (
      <li key={p.slug}>
        <Link to={to(p)}>
          <b>
            Q{i + 1}. {p.title}
          </b>
          <span className={p.difficulty}>{p.difficulty}</span>
          <span className="chalves">
            <Half problem={p} half="hld" own={p.own[run]} />
            <Half problem={p} half="lld" own={p.own[run]} />
          </span>
        </Link>
        {/* Why beside the row and not in it: a link cannot hold another. The label tells the rows' links apart */}
        {work(p) && (
          <Link className="link cwork" to={work(p)} aria-label={`Your work on ${p.title}`}>
            Your work
          </Link>
        )}
      </li>
    ))}
  </ol>
)

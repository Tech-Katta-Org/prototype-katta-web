import { Link } from '../Link.jsx'
import { halfState } from './words.js'

// Why both halves side by side with their points: they are chosen and scored apart
const Half = ({ problem, half, own }) => {
  const state = halfState(half, own)
  return (
    <span className="chalf">
      <b>{half.toUpperCase()}</b> {problem[half]} points
      {state && <em className={state.kind}>{state.text}</em>}
    </span>
  )
}

// Why `to` from the page: during the contest a row opens the contest's workspace (step 5), afterwards the normal problem page
export const ContestProblems = ({ problems, to }) => (
  <ol className="clist">
    {problems.map((p) => (
      <li key={p.slug}>
        <Link to={to(p)}>
          <b>{p.title}</b>
          <span className={p.difficulty}>{p.difficulty}</span>
          <span className="chalves">
            <Half problem={p} half="hld" own={p.own.live} />
            <Half problem={p} half="lld" own={p.own.live} />
          </span>
        </Link>
      </li>
    ))}
  </ol>
)

import { useMemo } from 'react'
import { Link } from '../router.js'
import { useAuth } from '../auth.jsx'
import { useContent } from '../content.jsx'
import { useProgress } from '../progress.jsx'
import { SECTIONS, sectionPath } from '../learn/sections.js'
import { problemTally, sectionTallies } from '../shell/places.js'

// /home. S1 is a plain placeholder inside the shell: the real dashboard (up next, tabs, grid) is S3 (FRONTEND.md 3.4). It
// lists what exists from the shared lists, so the shell has something true to frame.
export const Dashboard = () => {
  const { user } = useAuth()
  const { articles, problems } = useContent()
  const { progress } = useProgress()
  const tallies = useMemo(() => sectionTallies(articles.data, progress.articles), [articles.data, progress.articles])
  const solved = useMemo(() => problemTally(problems.data, progress.problems), [problems.data, progress.problems])
  const read = Object.values(tallies).reduce((n, t) => n + t.done, 0)
  const total = Object.values(tallies).reduce((n, t) => n + t.total, 0)

  return (
    <div className="page">
      <p className="kicker mono">Home</p>
      <h1 className="headline"><span className="thin">Your system design</span> <span className="heavy">prep</span></h1>
      <p className="lead muted">
        {user ? `${read} of ${total} articles read · ${solved.done} of ${solved.total} problems solved` : 'Sign in from the top bar to track what you have read and solved.'}
      </p>
      <ul className="tiles">
        {SECTIONS.map((s) => (
          <li key={s.id}>
            <Link to={sectionPath(s.id)} className="tile">
              <i className="sq" style={{ '--c': `var(--${s.colour})` }} aria-hidden="true" />
              <b>{s.name}</b>
              <small className="muted">{tallies[s.id].total} to read</small>
            </Link>
          </li>
        ))}
        <li>
          <Link to="/problems" className="tile">
            <i className="sq" style={{ '--c': 'var(--sky)' }} aria-hidden="true" />
            <b>Problems</b>
            <small className="muted">{solved.total} to solve</small>
          </Link>
        </li>
      </ul>
    </div>
  )
}

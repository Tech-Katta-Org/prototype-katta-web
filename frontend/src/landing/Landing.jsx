// Landing: the page at `/` (FRONTEND.md 3.3): the pinned 3D story, the canvas glimpse, what is inside (real counts from GET /v1/site), the call to
// start and the footer (the shell draws the footer). The story and the glimpse render at once; only the counts wait for the site request, so a slow
// API never holds up the first view.
import { Link } from '../router.js'
import { useAuth } from '../auth.jsx'
import { useSite } from '../site.js'
import { requestSignIn } from '../shell/AccountControl.jsx'
import { articleLine, problemLine } from './counts.js'
import { Story } from './Story.jsx'
import { Glimpse, GLIMPSE_PROBLEM } from './Glimpse.jsx'

const Inside = ({ counts }) => (
  <section className="land-sec" aria-labelledby="inside-h">
    <p className="kicker">What's inside</p>
    <h2 id="inside-h" className="headline sm"><span className="thin">Everything for the interview,</span> <span className="heavy">nothing to pay</span></h2>
    <ul className="inside">
      <li>
        <Link to="/learn" className="inside-card" style={{ '--acc': 'var(--lilac)' }}>
          <span className="mono">Learn</span>
          <b>{counts ? `${counts.articles.total} articles` : 'Articles'}</b>
          <small className="muted">{counts ? articleLine(counts.articles.bySection) : 'Concepts, components, guides'}</small>
        </Link>
      </li>
      <li>
        <Link to="/problems" className="inside-card" style={{ '--acc': 'var(--sky)' }}>
          <span className="mono">Solve</span>
          <b>{counts ? `${counts.problems.total} problems` : 'Problems'}</b>
          <small className="muted">{counts ? problemLine(counts.problems.byDifficulty) : 'Easy to hard'}</small>
        </Link>
      </li>
      <li>
        <div className="inside-card" style={{ '--acc': 'var(--mint)' }}>
          <span className="mono">Judge</span>
          <b>Run in your browser, Submit on the server</b>
          <small className="muted">The same judge checks both, so a visible test never passes here and fails there.</small>
        </div>
      </li>
    </ul>
  </section>
)

const Free = () => {
  const { status } = useAuth()
  return (
    <section className="land-sec free" aria-labelledby="free-h">
      <p className="kicker">Free while in beta</p>
      <h2 id="free-h" className="headline sm"><span className="thin">Pick a problem</span> <span className="heavy">and start drawing</span></h2>
      <p className="lead">Everything is open. Sign in with Google and your progress follows you to every device.</p>
      <div className="actions">
        {status === 'in' ? (
          <Link className="btn primary lg" to="/home">Go to your dashboard →</Link>
        ) : (
          <button type="button" className="btn primary lg" onClick={requestSignIn}>Sign in with Google</button>
        )}
        <Link className="btn lg" to={GLIMPSE_PROBLEM}>Solve your first problem</Link>
      </div>
    </section>
  )
}

export const Landing = () => {
  const { data: site } = useSite()
  return (
    <div className="landing">
      <Story />
      <section className="land-sec" aria-labelledby="glimpse-h">
        <p className="kicker">The canvas</p>
        <h2 id="glimpse-h" className="headline sm"><span className="thin">Draw the design,</span> <span className="heavy">see it run</span></h2>
        <Glimpse />
      </section>
      <Inside counts={site && site.counts} />
      <Free />
      {site && site.example && <p className="muted small example-note">Running example: {site.example.name}. {site.example.disclaimer}</p>}
    </div>
  )
}

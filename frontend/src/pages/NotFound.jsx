import { Link } from '../router.js'

// shown for unknown paths and unknown slugs, so a bad link is explained instead of blank. `to` lets a missing article or problem point
// at its own list (where the reader can find what they wanted) as well as home.
export const NotFound = ({ what = 'page', to = null, toLabel = 'Browse the list' }) => (
  <div className="page narrow">
    <h1>Not found</h1>
    <p>We could not find that {what}. The link may be old or mistyped.</p>
    <p className="boundary-actions">
      {to && <Link className="btn primary" to={to}>{toLabel}</Link>}
      <Link className={to ? 'btn' : 'btn primary'} to="/">Go home</Link>
    </p>
  </div>
)

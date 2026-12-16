import { Link } from '../router.js'

// shown for unknown paths and unknown slugs, so a bad link is explained instead of blank
export const NotFound = ({ what = 'page' }) => (
  <div className="page narrow">
    <h1>Not found</h1>
    <p>We could not find that {what}.</p>
    <p>
      <Link to="/">Go home</Link>
    </p>
  </div>
)

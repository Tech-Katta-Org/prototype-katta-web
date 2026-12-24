import { Link } from '../Link.jsx'

// Why: the host answers every address with the app, so the app itself has to say when there is nothing there
export const NotFound = () => (
  <>
    <h1>Page not found</h1>
    <p>
      There is nothing at this address. <Link className="link" to="/problems">See all problems</Link>
    </p>
  </>
)

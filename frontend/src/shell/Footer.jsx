// Footer: the quiet bottom of the landing, dashboard, articles and problems list (FRONTEND.md 3.2).
import { Link } from '../router.js'
import { Logo } from './Logo.jsx'

// Privacy and Terms are tech.katta.cc's pages: the prototype has no policy pages of its own, and one policy text avoids two
// versions of the same promise.
const POLICY = 'https://tech.katta.cc'

export const Footer = () => (
  <footer className="foot">
    <Logo to="/" label="tech katta, the landing page" />
    <p className="muted">System design practice, free while in beta</p>
    <nav aria-label="Footer">
      <Link to="/learn">Learn</Link>
      <Link to="/problems">Problems</Link>
      {/* the policy pages belong to another site, so they open there; noopener keeps that page from reaching this one */}
      <a href={`${POLICY}/privacy`} target="_blank" rel="noopener noreferrer">Privacy</a>
      <a href={`${POLICY}/terms`} target="_blank" rel="noopener noreferrer">Terms</a>
    </nav>
  </footer>
)

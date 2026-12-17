// Footer: the quiet bottom of the landing, dashboard, articles and problems list (FRONTEND.md 3.2).
import { Link } from '../router.js'
import { Logo } from './Logo.jsx'
import { useSite } from '../site.js'

// Privacy and Terms are tech.katta.cc's pages: the prototype has no policy pages of its own, and one policy text avoids two
// versions of the same promise.
const POLICY = 'https://tech.katta.cc'

export const Footer = () => {
  // the site's example (a real company's name) comes with a disclaimer that must be on screen wherever its numbers might be read (FRONTEND.md 3.3)
  const { data } = useSite()
  const example = data && data.example
  return (
    <footer className="foot">
      <Logo to="/" label="tech katta, the landing page" />
      <p className="muted">System design practice, free while in beta.{example && ` Running example: ${example.name}. ${example.disclaimer}`}</p>
      <nav aria-label="Footer">
        <Link to="/learn">Learn</Link>
        <Link to="/problems">Problems</Link>
        {/* the policy pages belong to another site, so they open there; noopener keeps that page from reaching this one */}
        <a href={`${POLICY}/privacy`} target="_blank" rel="noopener noreferrer">Privacy</a>
        <a href={`${POLICY}/terms`} target="_blank" rel="noopener noreferrer">Terms</a>
      </nav>
    </footer>
  )
}

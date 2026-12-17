// Logo: two server blocks with an accent light, as tech.katta.cc draws it; drawn in CSS so it follows the theme.
import { Link } from '../router.js'

export const LogoMark = () => (
  <span className="logo-mark" aria-hidden="true">
    <i />
    <i />
  </span>
)

// `to` is /home in the header (FRONTEND.md 3.2) and the landing in the footer; the label is for screen readers because the
// mark alone says nothing
export const Logo = ({ to = '/home', label = 'tech katta home' }) => (
  <Link to={to} className="logo" aria-label={label}>
    <LogoMark />
    <span className="logo-word">tech katta</span>
  </Link>
)

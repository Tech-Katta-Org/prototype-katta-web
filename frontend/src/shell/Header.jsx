// Header: the fixed 56 px bar over every page but the problem page (FRONTEND.md 3.2): the logo, Home / Learn / Solve, search,
// theme, sign-in or account, and the call to start. On the landing it is transparent over the 3D story until the page scrolls.
import { useEffect, useRef, useState } from 'react'
import { Link, navigate, useRoute } from '../router.js'
import { useAuth } from '../auth.jsx'
import { Logo } from './Logo.jsx'
import { Icon } from './icons.jsx'
import { ThemeButton } from './ThemeButton.jsx'
import { AccountControl } from './AccountControl.jsx'
import { useSearch } from './search.jsx'
import { NAV, navPlace } from './places.js'

// True once the page has scrolled a little. Only listening on the landing: everywhere else the bar is always solid, so the
// scroll handler would be work for nothing. setState with an unchanged boolean does not re-render, so a long scroll costs nothing.
const useScrolled = (active) => {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    if (!active) {
      setScrolled(false)
      return undefined
    }
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [active])
  return scrolled
}

export const Header = () => {
  const route = useRoute()
  const { status } = useAuth()
  const { openSearch } = useSearch()
  const landing = route.name === 'landing'
  const scrolled = useScrolled(landing)
  const here = navPlace(route)

  // "After sign-in started on the landing, the page goes to /home" (FRONTEND.md 3.1). The flag is set when the panel opens on
  // the landing and cleared on any page change, so someone who signs in somewhere else later is never moved.
  const startedOnLanding = useRef(false)
  useEffect(() => {
    startedOnLanding.current = false
  }, [route.name])
  useEffect(() => {
    if (status === 'in' && startedOnLanding.current) {
      startedOnLanding.current = false
      navigate('/home')
    }
  }, [status])

  return (
    <header className={`top ${landing && !scrolled ? 'clear' : 'solid'}`} data-landing={landing ? '' : undefined}>
      <Logo />
      <nav className="links" aria-label="Main">
        {NAV.map((n) => (
          <Link key={n.place} to={n.path} aria-current={here === n.place ? 'page' : undefined}>
            {n.label}
          </Link>
        ))}
      </nav>
      <div className="top-tools">
        <button type="button" className="search-btn" onClick={openSearch} aria-label="Search" aria-keyshortcuts="Meta+K Control+K" title="Search (⌘K)">
          <Icon name="search" size={18} />
          <span className="lbl-s">Search</span>
          <kbd className="lbl-s" aria-hidden="true">⌘K</kbd>
        </button>
        <ThemeButton />
        <AccountControl onSignInOpen={() => { startedOnLanding.current = landing }} />
        <Link to="/home" className="btn primary sm top-cta">
          Start <span className="cta-long">preparing </span><span aria-hidden="true">→</span>
        </Link>
      </div>
    </header>
  )
}

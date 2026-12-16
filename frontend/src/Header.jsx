import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from './router.js'
import { useSite } from './site.js'
import { useAuth, GoogleButton } from './auth.jsx'

// The dev sign-in is behind a build-time constant: when VITE_DEV_SIGNIN is not "1" the condition is false when the bundler
// folds it, so the component and its "dev:" credential never reach a normal build.
const DevSignIn = import.meta.env.VITE_DEV_SIGNIN === '1' ? lazy(() => import('./DevSignIn.jsx')) : null

// the signed-in menu closes on any outside click, so it never stays open over the canvas
const UserMenu = ({ user, signOut }) => {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])
  return (
    <div className="menu-wrap" ref={ref}>
      <button className="btn ghost user-btn" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open}>
        {user.picture && <img className="avatar" src={user.picture} alt="" referrerPolicy="no-referrer" />}
        {user.name || user.email}
      </button>
      {open && (
        <div className="menu" role="menu" onClick={() => setOpen(false)}>
          <Link to="/account" role="menuitem">Account</Link>
          <button role="menuitem" onClick={() => signOut(false)}>Sign out</button>
          <button role="menuitem" onClick={() => signOut(true)}>Sign out everywhere</button>
        </div>
      )}
    </div>
  )
}

// Every page's header: the name, tagline and nav come from /v1/site, so renaming the site is a content change.
export const Header = () => {
  const { data: site } = useSite()
  const { status, user, error, signOut } = useAuth()
  return (
    <header className="header">
      <Link to="/" className="brand">{site ? site.name : 'Tech Katta'}</Link>
      {site && <span className="tagline muted small">{site.tagline}</span>}
      <nav>
        {site && site.nav.map((n) => (
          <Link key={n.href} to={n.href}>{n.label}</Link>
        ))}
      </nav>
      <div className="auth">
        {error && <span className="error small">{error}</span>}
        {status === 'in' && <UserMenu user={user} signOut={signOut} />}
        {status === 'out' && (
          <>
            <GoogleButton />
            {DevSignIn && (
              <Suspense fallback={null}>
                <DevSignIn />
              </Suspense>
            )}
          </>
        )}
      </div>
    </header>
  )
}

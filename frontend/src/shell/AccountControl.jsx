// AccountControl: "Sign in" or the signed-in menu. It is shared by the header and the problem page's top bar, so signing in is
// the same everywhere. The Google script loads only when the sign-in panel is opened (it used to load on every page).
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from '../router.js'
import { useAuth, GoogleButton } from '../auth.jsx'

// The dev sign-in is behind a build-time constant: when VITE_DEV_SIGNIN is not "1" the condition is false when the bundler
// folds it, so the component and its "dev:" credential never reach a normal build.
const DevSignIn = import.meta.env.VITE_DEV_SIGNIN === '1' ? lazy(() => import('../DevSignIn.jsx')) : null

// Closes a popover on an outside press or Escape, so neither panel stays open over the page; Escape also returns focus to the
// button that opened it, because a keyboard reader would otherwise be dropped at the top of the page.
const useDismiss = (open, setOpen, buttonRef) => {
  const panelRef = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => {
      const inside = (panelRef.current && panelRef.current.contains(e.target)) || (buttonRef.current && buttonRef.current.contains(e.target))
      if (!inside) setOpen(false)
    }
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      if (buttonRef.current) buttonRef.current.focus()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, setOpen, buttonRef])
  return panelRef
}

// Any page can ask for the sign-in panel to open (the article's "Mark complete" does when signed out) without owning the panel:
// the panel listens for this event. A custom event keeps the pages and the header decoupled.
const OPEN_SIGNIN = 'tk-open-signin'
export const requestSignIn = () => window.dispatchEvent(new Event(OPEN_SIGNIN))

const UserMenu = ({ user, signOut }) => {
  const [open, setOpen] = useState(false)
  const buttonRef = useRef(null)
  const panelRef = useDismiss(open, setOpen, buttonRef)
  const name = user.name || user.email
  return (
    <div className="menu-wrap">
      <button ref={buttonRef} type="button" className="btn ghost sm user-btn" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open}>
        {user.picture ? <img className="avatar" src={user.picture} alt="" referrerPolicy="no-referrer" /> : <span className="avatar initial" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>}
        <span className="user-name">{name}</span>
      </button>
      {open && (
        <div className="menu" role="menu" ref={panelRef} onClick={() => setOpen(false)}>
          <Link to="/profile" role="menuitem">Profile</Link>
          <Link to="/account" role="menuitem">Account</Link>
          <button type="button" role="menuitem" onClick={() => signOut(false)}>Sign out</button>
          <button type="button" role="menuitem" onClick={() => signOut(true)}>Sign out everywhere</button>
        </div>
      )}
    </div>
  )
}

// `onOpen` lets the header remember that sign-in started on the landing page (which then goes to /home, FRONTEND.md 3.1)
const SignIn = ({ onOpen }) => {
  const [open, setOpen] = useState(false)
  const buttonRef = useRef(null)
  const panelRef = useDismiss(open, setOpen, buttonRef)
  useEffect(() => {
    const show = () => {
      if (onOpen) onOpen()
      setOpen(true)
    }
    window.addEventListener(OPEN_SIGNIN, show)
    return () => window.removeEventListener(OPEN_SIGNIN, show)
  }, [onOpen])
  return (
    <div className="menu-wrap">
      <button
        ref={buttonRef}
        type="button"
        className="btn ghost sm"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          if (!open && onOpen) onOpen()
          setOpen(!open)
        }}
      >
        Sign in
      </button>
      {open && (
        <div className="menu signin-panel" role="dialog" aria-label="Sign in" ref={panelRef}>
          <GoogleButton />
          {DevSignIn && (
            <Suspense fallback={null}>
              <DevSignIn />
            </Suspense>
          )}
        </div>
      )}
    </div>
  )
}

export const AccountControl = ({ onSignInOpen }) => {
  const { status, user, error, signOut } = useAuth()
  return (
    <div className="auth">
      {error && <span className="error small" role="alert">{error}</span>}
      {status === 'in' && <UserMenu user={user} signOut={signOut} />}
      {status === 'out' && <SignIn onOpen={onSignInOpen} />}
    </div>
  )
}

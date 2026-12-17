// auth: who is signed in, the Google button and the sign-in/out calls. One provider at the top, so the header, the
// problem page and the account page all see the same user and a 401 anywhere signs everyone out in the UI.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import * as api from './api.js'
import { errorText } from './hooks.js'
import { purgeUserRecords } from './problem/local.js'

// Work that must finish BEFORE the session ends (the problem page saves what is still waiting), registered by whoever holds it.
// After the sign-out call the cookie is gone and such a save would only fail.
const beforeSignOut = new Set()
export const onBeforeSignOut = (fn) => {
  beforeSignOut.add(fn)
  return () => beforeSignOut.delete(fn)
}

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export const AuthProvider = ({ children }) => {
  // status: 'loading' until GET /v1/auth/me answers, so a signed-in reader never sees a flash of the sign-in button
  const [state, setState] = useState({ status: 'loading', user: null })
  const [error, setError] = useState('')
  // the signed-in account's id for the callbacks below, read at call time so they need not be recreated on every sign-in
  const userIdRef = useRef(null)
  userIdRef.current = state.user ? state.user.id : null

  useEffect(() => {
    // any 401 on a personal route means the session ended; the header updates wherever it was noticed
    api.configure({ onUnauthorized: () => setState({ status: 'out', user: null }) })
    let current = true
    api.getMe().then(
      (user) => current && setState({ status: user ? 'in' : 'out', user }),
      () => current && setState({ status: 'out', user: null }),
    )
    return () => {
      current = false
    }
  }, [])

  const signInWith = useCallback(async (credential) => {
    setError('')
    try {
      const config = await api.getAuthConfig()
      const { user } = await api.signInWithGoogle(credential, config.termsVersion)
      setState({ status: 'in', user })
    } catch (err) {
      setError(errorText(err))
    }
  }, [])

  // skipSave: the account is already gone (deleted), so there is nothing to save to and nothing to ask
  const signOut = useCallback(async (everywhere, { skipSave = false } = {}) => {
    const uid = userIdRef.current
    if (!skipSave) {
      // Save what is waiting first. Signing out removes this account's copy from the device, so if something could not be saved
      // (offline, refused) the person must agree before it is thrown away.
      const results = await Promise.allSettled([...beforeSignOut].map((fn) => fn()))
      const unsaved = results.some((r) => r.status === 'fulfilled' && r.value && r.value.unsaved)
      if (unsaved && !window.confirm('You have changes that are not saved to your account yet. Sign out anyway? They will be removed from this device.')) return
    }
    try {
      await (everywhere ? api.signOutAll() : api.signOut())
    } catch (err) {
      // the cookie may already be gone (401); the page still shows signed out, which is what was asked
      if (!err || err.status !== 401) setError(errorText(err))
    }
    // this device may be shared: this account's local drafts go with its session (signed-out drafts stay)
    purgeUserRecords(uid)
    setState({ status: 'out', user: null })
  }, [])

  const value = useMemo(() => ({ ...state, error, signInWith, signOut, clearError: () => setError('') }), [state, error, signInWith, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// Google Identity Services is loaded once and only when a sign-in button is shown; a failed load is remembered as a message
let gsiPromise = null
const loadGsi = () => {
  if (!gsiPromise) {
    gsiPromise = new Promise((resolve, reject) => {
      const el = document.createElement('script')
      el.src = 'https://accounts.google.com/gsi/client'
      el.async = true
      el.onload = () => resolve(window.google)
      el.onerror = () => {
        gsiPromise = null
        reject(new Error('Google sign-in could not be loaded'))
      }
      document.head.appendChild(el)
    })
  }
  return gsiPromise
}

// The Google button, with the terms line beside it (the owner's rule). The client id comes from the API, never from this code.
export const GoogleButton = () => {
  const { signInWith } = useAuth()
  const holder = useRef(null)
  const [problem, setProblem] = useState('')

  useEffect(() => {
    let current = true
    Promise.all([api.getAuthConfig(), loadGsi()])
      .then(([config, google]) => {
        if (!current || !holder.current) return
        google.accounts.id.initialize({ client_id: config.clientId, callback: (resp) => signInWith(resp.credential) })
        // Google draws the button itself, so its theme is chosen here: a black button on a dark page, an outlined one on a light page
        const dark = document.documentElement.getAttribute('data-theme') !== 'light'
        google.accounts.id.renderButton(holder.current, { theme: dark ? 'filled_black' : 'outline', size: 'medium', text: 'signin_with' })
      })
      .catch((err) => current && setProblem(errorText(err)))
    return () => {
      current = false
    }
  }, [signInWith])

  return (
    <div className="signin">
      <div ref={holder} className="gsi-holder" />
      {problem && <span className="muted small">{problem}</span>}
      <span className="muted small">By signing in you accept the Terms and Privacy Policy</span>
    </div>
  )
}

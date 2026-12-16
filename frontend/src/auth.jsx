// auth: who is signed in, the Google button and the sign-in/out calls. One provider at the top, so the header, the
// problem page and the account page all see the same user and a 401 anywhere signs everyone out in the UI.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import * as api from './api.js'
import { errorText } from './hooks.js'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export const AuthProvider = ({ children }) => {
  // status: 'loading' until GET /v1/auth/me answers, so a signed-in reader never sees a flash of the sign-in button
  const [state, setState] = useState({ status: 'loading', user: null })
  const [error, setError] = useState('')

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

  const signOut = useCallback(async (everywhere) => {
    try {
      await (everywhere ? api.signOutAll() : api.signOut())
    } catch (err) {
      // the cookie may already be gone (401); the page still shows signed out, which is what was asked
      if (!err || err.status !== 401) setError(errorText(err))
    }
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
        google.accounts.id.renderButton(holder.current, { theme: 'filled_black', size: 'medium', text: 'signin_with' })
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

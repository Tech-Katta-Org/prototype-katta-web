import { useEffect, useRef, useState } from 'react'
import { account } from '../account.js'
import { loadGoogle } from '../backend/google.js'
import { Dialog } from './Dialog.jsx'

// the pages renovate links to (its Footer.jsx)
const POLICY = 'https://tech.katta.cc'

// Why words for every answer: a button that does nothing looks broken
export function sayFailure({ status, retryAfter, body }) {
  if (status === 400 && body?.error === 'terms_required') return 'The terms have changed. Read them, tick the box again and sign in.'
  if (status === 401) return 'Google did not accept this sign-in. Try again.'
  if (status === 429) return `Too many tries. Try again in ${retryAfter ?? 60} seconds.`
  // Why one sentence for both: a visitor who went on while the server was down meets it here
  if (status === 0 || status >= 500) return 'Cannot reach the sign-in server. Check your connection, or try again later.'
  return 'Sign-in did not work. Try again.'
}

export function SignIn({ onClose }) {
  // the API's { clientId, termsVersion } and Google's object, once both are here
  const [ready, setReady] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [agreed, setAgreed] = useState(false)
  const [said, setSaid] = useState('')
  const [broken, setBroken] = useState(false)
  const holder = useRef(null)

  useEffect(() => {
    let live = true
    setBroken(false)
    Promise.all([account.auth.config(), loadGoogle()]).then(
      ([config, google]) => live && setReady({ config, google }),
      (error) => {
        if (!live) return
        setBroken(true)
        setSaid(error.status === undefined ? 'Google sign-in could not be loaded. A blocker or your connection may stop it.' : sayFailure(error))
      },
    )
    return () => {
      live = false
    }
  }, [attempt])

  // Why only when ticked: the API refuses a sign-in without the terms, and Google's button cannot be disabled
  useEffect(() => {
    if (!ready || !agreed) return
    const { config, google } = ready
    const callback = async ({ credential }) => {
      setSaid('Signing in…')
      try {
        await account.auth.signIn(credential, config.termsVersion)
        location.reload()
      } catch (error) {
        setSaid(sayFailure(error))
        if (error.body?.error !== 'terms_required') return
        // Why from the refusal: the config may be an old copy from the browser's cache
        setAgreed(false)
        setReady({ config: { ...config, termsVersion: error.body.termsVersion }, google })
      }
    }
    google.initialize({ client_id: config.clientId, callback })
    const dark = document.documentElement.dataset.look === 'dark'
    google.renderButton(holder.current, { theme: dark ? 'filled_black' : 'outline', size: 'large', text: 'signin_with' })
    return () => holder.current?.replaceChildren()
  }, [ready, agreed])

  const link = (page, text) => (
    <a href={`${POLICY}/${page}`} target="_blank" rel="noopener noreferrer">
      {text}
    </a>
  )
  return (
    <Dialog title="Sign in" onClose={onClose}>
      <p>Keep your progress on every device.</p>
      <label>
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        <span>
          I accept the {link('terms', 'Terms')} and the {link('privacy', 'Privacy Policy')}.
        </span>
      </label>
      <div className="google">
        {!ready && !broken && <span className="quiet">Loading sign-in.</span>}
        {ready && !agreed && <span className="quiet">Tick the box to continue.</span>}
        <div ref={holder} />
      </div>
      <p role="status">{said}</p>
      <div className="acts">
        {broken && (
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              setSaid('')
              setAttempt((n) => n + 1)
            }}
          >
            Try again
          </button>
        )}
        <button type="button" className="btn" onClick={onClose}>
          Close
        </button>
      </div>
    </Dialog>
  )
}

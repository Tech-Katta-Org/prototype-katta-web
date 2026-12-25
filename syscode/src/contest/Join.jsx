// Why a dialog of its own: joining asks for the one thing about the reader that others will see
import { useRef, useState } from 'react'
import { account } from '../account.js'
import { Dialog } from '../account/Dialog.jsx'
import { joinRefusal } from './words.js'

// Why `typed` starts empty: the Google name or email must never become public by one press of Enter
export function JoinDialog({ send, onJoined, onClose }) {
  const [typed, setTyped] = useState('')
  const [refusal, setRefusal] = useState(null)
  const [busy, setBusy] = useState(false)
  const field = useRef(null)

  const submit = async (event) => {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setRefusal(null)
    try {
      await send(typed)
      onJoined()
    } catch (error) {
      // Why end: the session is over, and the site's own sign-in button shows only once the page knows it
      if (error.status === 401) account.request.end()
      setRefusal({ status: error.status, text: joinRefusal(error) })
      setBusy(false)
      // the typed name stays, ready to be changed
      field.current.focus()
    }
  }

  return (
    <Dialog title="Join the contest" onClose={onClose} locked={busy}>
      <form onSubmit={submit} noValidate>
        <label className="typed">
          Display name
          {/* Why readOnly and not disabled while sending: a disabled field drops the focus */}
          <input ref={field} value={typed} onChange={(e) => setTyped(e.target.value)} readOnly={busy} autoFocus autoComplete="off" autoCapitalize="off" spellCheck="false" maxLength={40} aria-describedby="cname-rules cname-said" aria-invalid={Boolean(refusal)} />
        </label>
        <p id="cname-rules">3 to 20 letters, digits, spaces, - or _. It is public in the ranking.</p>
        <p id="cname-said" className="said bad" role="alert">
          {refusal?.text}
        </p>
        <div className="acts">
          {refusal?.status === 401 && <account.SignInButton />}
          <button type="button" className="btn" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn primary" disabled={busy}>
            {busy ? 'Joining…' : 'Join'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

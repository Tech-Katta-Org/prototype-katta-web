import { useState } from 'react'
import * as api from '../api.js'
import { useAuth } from '../auth.jsx'
import { errorText } from '../hooks.js'
import { navigate } from '../router.js'
import { purgeUserRecords } from '../problem/local.js'
import { countKept, keptDesigns } from '../problem/solution.js'
import { Loading } from '../ui.jsx'

// the exact phrase the API wants (DELETE /v1/me), typed by the person so a stray click cannot delete an account
const PHRASE = 'delete my account'

export const Account = () => {
  const { status, user, signOut } = useAuth()
  const [typed, setTyped] = useState('')
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)

  if (status === 'loading') return <div className="page narrow"><Loading /></div>
  if (!user) return <div className="page narrow"><h1>Account</h1><p>Sign in to see your account.</p></div>

  // the deletion also removes the kept designs from this device, so the text that asks says so
  const kept = countKept(user.id)

  const remove = async () => {
    setBusy(true)
    setProblem('')
    try {
      await api.deleteAccount(typed)
      // the account is gone, so its local drafts must not stay on this device (signOut below purges too; this covers a failed sign-out call)
      purgeUserRecords(user.id)
      // the account and its session are gone; this only updates the header and leaves the page
      await signOut(false, { skipSave: true })
      navigate('/')
    } catch (err) {
      setProblem(errorText(err))
      setBusy(false)
    }
  }

  return (
    <div className="page narrow">
      <h1>Account</h1>
      <p>
        {user.name} · {user.email}
      </p>
      <h2>Delete account</h2>
      <p>This deletes your account, your saved canvases and answers, and your progress. It cannot be undone.{kept > 0 && ` It also deletes ${keptDesigns(kept)} kept in this browser.`}</p>
      <label className="field">
        Type “{PHRASE}” to confirm
        <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
      </label>
      <button className="btn danger" disabled={busy || typed !== PHRASE} onClick={remove}>Delete account</button>
      {problem && <p className="error" role="alert">{problem}</p>}
    </div>
  )
}

import { useState } from 'react'
import { account } from '../account.js'
import { ownWork } from '../profile/kept.js'
import { saveFile } from '../profile/saveFile.js'
import { Dialog } from './Dialog.jsx'
import { inWords } from './left.js'

// the exact words the API wants (DELETE /v1/me), typed by the person so that a stray click deletes nothing
const PHRASE = 'delete my account'

// Why one dialog for the whole way: what goes, the copy first, the typed words, and then what happened
export function DeleteAccount({ onClose }) {
  const [typed, setTyped] = useState('')
  const [alsoOwn, setAlsoOwn] = useState(false)
  // 'ask', 'busy' or 'deleted'
  const [step, setStep] = useState('ask')
  // the last refusal or lost answer: { state, text }
  const [said, setSaid] = useState(null)
  // Why remembered past a new try: after one lost answer, "signed out" means it was deleted
  const [unsure, setUnsure] = useState(false)
  const [copy, setCopy] = useState(null)
  // Why read once: the list must not change under the reader while they decide
  const [own] = useState(() => inWords(account.signedOutWork()))
  const busy = step === 'busy'
  // Why a reload: every page then starts again as a visitor
  const done = () => location.reload()

  const download = async () => {
    setCopy('Making your file…')
    try {
      saveFile(await account.download(), 'my-data')
      setCopy('Your file is made. Check your downloads.')
    } catch {
      setCopy('The file could not be made. Check your connection and try again.')
    }
  }

  const remove = async (event) => {
    event.preventDefault()
    // Why checked here too: Enter submits the form even while the button is off
    if (typed !== PHRASE || busy) return
    setStep('busy')
    setSaid(null)
    let result
    try {
      result = await account.deleteAccount(typed, unsure)
    } catch {
      // the code for this did not arrive, so nothing was sent
      result = { state: 'kept', text: 'This page could not be loaded, so nothing was deleted. Check your connection and reload.' }
    }
    if (result.state === 'deleted') {
      account.forget(alsoOwn)
      return setStep('deleted')
    }
    if (result.state === 'unknown') setUnsure(true)
    setSaid(result)
    setStep('ask')
  }

  if (step === 'deleted') {
    return (
      <Dialog title="Your account was deleted" onClose={done}>
        <p role="status">You are signed out. This browser no longer has a copy of your account.</p>
        <div className="acts">
          <button type="button" className="btn" autoFocus onClick={done}>
            Close
          </button>
        </div>
      </Dialog>
    )
  }

  return (
    <Dialog title="Delete your account" onClose={onClose} locked={busy}>
      <p>This cannot be undone. It deletes from our server:</p>
      <ul>
        <li>your name, email and picture link</li>
        <li>{ownWork()}</li>
        <li>your bookmarks, submissions and solved marks</li>
        <li>your activity history</li>
      </ul>
      <p>It does not delete your Google account or files you downloaded. Totals over all readers, which name nobody, stay.</p>
      <p>It also removes your account’s copy in this browser, with your lesson progress and anything not saved yet. Close other syscode tabs first.</p>
      <p>
        <b>First, keep a copy.</b> You can load the file later without signing in.
      </p>
      <button type="button" className="btn" disabled={busy} onClick={download}>
        Download my data
      </button>
      <p role="status" className="quiet">
        {copy}
      </p>
      <form onSubmit={remove}>
        {own && (
          <label>
            <input type="checkbox" checked={alsoOwn} disabled={busy} onChange={(event) => setAlsoOwn(event.target.checked)} />
            <span>Also remove the work made in this browser without signing in: {own}.</span>
          </label>
        )}
        <label className="typed">
          <span>
            Type <b>{PHRASE}</b> to confirm
          </span>
          <input value={typed} onChange={(event) => setTyped(event.target.value)} readOnly={busy} autoComplete="off" autoCapitalize="none" spellCheck="false" />
        </label>
        {/* Why an alert: a screen reader must hear that it did not happen */}
        <p role="alert" className="said bad">
          {said?.text}
        </p>
        <div className="acts">
          <button type="button" className="btn" disabled={busy} onClick={onClose}>
            Keep my account
          </button>
          <button type="submit" className="btn primary" disabled={busy || typed !== PHRASE}>
            {busy ? 'Deleting…' : 'Delete my account'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

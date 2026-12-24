import { useRef, useState } from 'react'
import { account } from '../account.js'
import { useSession } from '../account/session.js'
import * as backend from '../backend/index.js'
import { store } from '../progress.js'
import { ownWork, shownKinds } from './kept.js'
import { saveFile } from './saveFile.js'

// Why these words: the same counts for the file and for this browser, side by side
const KINDS = [
  ['solved', 'Solved'],
  ['attempted', 'Attempted'],
  ['marks', 'Revise later'],
  ['notes', 'Notes'],
  ['submissions', 'Submissions'],
  ['drawings', 'Drawings'],
  ['code', 'Code'],
  ['lessons', 'Lessons'],
]

// Why five lines each: the reader must see at a glance what the server holds and what only this browser holds
const SIGNED_IN = [
  ['In your account', 'your name, email, picture link and accepted Terms.'],
  ['In your account', `${ownWork()}.`],
  ['In your account', 'your bookmarks, submissions, solved marks and activity.'],
  ['Only in this browser', 'lesson progress, theme and panel sizes.'],
  ['Only in this browser', 'work not yet saved to your account, and work made without signing in.'],
]
const SIGNED_OUT = [
  ['Only in this browser', `${ownWork()}.`],
  ['Only in this browser', 'your bookmarks, submissions, solved marks and activity.'],
  ['Only in this browser', 'lesson progress, theme and panel sizes.'],
  ['In an account', 'nothing, because you are not signed in.'],
  ['To keep it', 'download a copy. Clearing this browser’s data loses your work.'],
]
const Lines = ({ lines }) => (
  <ul className="where">
    {lines.map(([where, what]) => (
      <li key={what}>
        <b>{where}:</b> {what}
      </li>
    ))}
  </ul>
)

// Why apart from the file buttons: with an account the server keeps the data, so the reader gets a copy of it and the way to delete it.
// Loading a file is left out: it would replace only this browser, not the account
function AccountData() {
  const { ended } = useSession()
  const [said, setSaid] = useState(null)
  const [busy, setBusy] = useState(false)
  // Why kept open past a session's end: after deleting, the dialog still has to say what happened
  const [deleting, setDeleting] = useState(false)

  const download = async () => {
    setBusy(true)
    setSaid({ text: 'Making your file…' })
    try {
      saveFile(await account.download(), 'my-data')
      setSaid({ text: 'Your file is made. Check your downloads.' })
    } catch {
      setSaid({ bad: true, text: 'The file could not be made. Check your connection and try again.' })
    }
    setBusy(false)
  }

  return (
    <section className="backup">
      <h2>Your data</h2>
      <Lines lines={SIGNED_IN} />
      {/* Why no buttons after the session ended: both need it, and the line above the page offers to sign in */}
      {!ended && (
        <>
          <div className="acts">
            <button type="button" className="btn" disabled={busy} onClick={download}>
              Download my data
            </button>
          </div>
          <button type="button" className="link remove" onClick={() => setDeleting(true)}>
            Delete my account
          </button>
        </>
      )}
      <p role="status" className={said?.bad ? 'said bad' : 'said'}>
        {said?.text}
      </p>
      {deleting && <account.DeleteAccount onClose={() => setDeleting(false)} />}
    </section>
  )
}

// Why two faces: signed in, the server keeps the data; signed out, this browser is the only copy
export function Backup() {
  // Why the user and not the backend: account is null in a build without an API, and its user is null for a visitor
  return account?.user ? <AccountData /> : <BrowserData />
}

function BrowserData() {
  // the checked file waiting for a yes
  const [pending, setPending] = useState(null)
  const [said, setSaid] = useState(null)
  const input = useRef(null)
  if (!backend.exportProgress) return null

  // Why every failure ends in a sentence: a button that does nothing would look like lost data
  const attempt = async (work) => {
    setSaid(null)
    try {
      await work()
    } catch (error) {
      setPending(null)
      setSaid({ bad: true, text: error?.error ?? 'That file could not be read, so nothing was changed.' })
    }
  }

  // Why the value is cleared: choosing the same file again must ask again
  const chosen = (event) => {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    attempt(async () => {
      // Why before reading: a huge file must not be pulled into memory
      if (file.size > backend.MAX_FILE) throw { error: 'This file is too large to be a syscode progress file.' }
      const text = await file.text()
      setPending({ text, ...(await backend.checkProgress(text)) })
    })
  }

  const replace = () =>
    attempt(async () => {
      await backend.importProgress(pending.text)
      setPending(null)
      // this tab gets no storage event for its own writes
      await store.load()
      setSaid({ text: 'Your progress was loaded from the file.' })
    })

  return (
    <section className="backup">
      <h2>Your data</h2>
      <Lines lines={SIGNED_OUT} />
      <div className="acts">
        <button type="button" className="btn" onClick={() => attempt(async () => saveFile(await backend.exportProgress(), 'progress'))}>
          Download progress
        </button>
        <button type="button" className="btn" onClick={() => input.current.click()}>
          Load progress
        </button>
        <input ref={input} type="file" accept=".json,application/json" hidden onChange={chosen} />
      </div>
      {pending && (
        <div className="confirm" role="alertdialog" aria-label="Replace your progress?">
          <p>Loading replaces everything in this browser with the file.</p>
          <table>
            <thead>
              <tr>
                <td />
                <th scope="col">Now</th>
                <th scope="col">File</th>
              </tr>
            </thead>
            <tbody>
              {shownKinds(KINDS, pending).map(([key, name]) => (
                <tr key={key}>
                  <th scope="row">{name}</th>
                  <td>{pending.current[key]}</td>
                  <td>{pending.file[key]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="acts">
            <button type="button" className="btn primary" onClick={replace}>
              Replace
            </button>
            {/* Why focused first: the safe answer is the one Enter gives */}
            <button type="button" className="btn" autoFocus onClick={() => setPending(null)}>
              Keep what I have
            </button>
          </div>
        </div>
      )}
      <p role="status" className={said?.bad ? 'said bad' : 'said'}>
        {said?.text}
      </p>
    </section>
  )
}

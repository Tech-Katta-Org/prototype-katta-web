import { useRef, useState } from 'react'
import * as backend from '../backend/index.js'
import { localDate } from '../dates.js'
import { store } from '../progress.js'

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

// Why a link made on the spot: the browser saves a file only from a link with a download name
function save(text) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  link.download = `syscode-progress-${localDate()}.json`
  link.click()
  // Why later: some browsers read the link only after the click has ended
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}

// Why nothing when the backend cannot: with accounts the server keeps the data, and these buttons would mislead
export function Backup() {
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
      <p>Your progress is kept in this browser only. Clearing its data loses it, so keep a copy.</p>
      <div className="acts">
        <button type="button" className="btn" onClick={() => attempt(async () => save(await backend.exportProgress()))}>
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
              {KINDS.map(([key, name]) => (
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

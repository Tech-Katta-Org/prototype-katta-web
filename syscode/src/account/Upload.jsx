import { useState } from 'react'
import { account } from '../account.js'
import { uploadWork } from '../backend/upload.js'
import { store } from '../progress.js'
import { Dialog } from './Dialog.jsx'

const count = (items, kind, word) => {
  const n = items.filter((item) => item.kind === kind).length
  return n && `${n} ${word}${n === 1 ? '' : 's'}`
}
// Why its own words: "2 codes" means nothing; one item is all the code of one problem
const code = (items) => {
  const n = items.filter((item) => item.kind === 'code').length
  return n && `code for ${n} problem${n === 1 ? '' : 's'}`
}
// Why only the kinds that exist: "0 notes" is noise
const summary = (items) => [count(items, 'drawing', 'drawing'), code(items), count(items, 'mark', 'bookmark'), count(items, 'note', 'note')].filter(Boolean).join(', ')
// Why the kind with the name: one problem can have all four
const names = (items) => items.map(({ kind, slug }) => `${kind === 'mark' ? 'bookmark' : kind} ${slug}`).join(', ')

// Why once: offered after the first sign-in only; the work stays in this browser whatever the answer
export function Upload() {
  // Why read once: the offer must not come back while this page is open
  const [items] = useState(() => (account.remote.offered() ? [] : account.listWork()))
  const [step, setStep] = useState(items.length ? { at: 'offer' } : null)
  if (!step) return null

  const close = () => {
    account.remote.setOffered()
    // Why a reload: the problem page behind may still show the empty drawing it had before the upload, and saving that would replace the new one
    if (step.added?.length) return location.reload()
    setStep(null)
  }
  // `list` is everything the first time and the failed ones on "Try again"
  const add = async (list, before = { added: [], skipped: [], long: [], kept: [] }) => {
    const result = await uploadWork({ items: list, before: before.added, remote: account.remote, onProgress: (i) => setStep({ at: 'running', i, of: list.length }) })
    // Why not after a failure: a session that ended half way must be offered the rest again
    if (!result.failed.length) account.remote.setOffered()
    const all = (name) => [...before[name], ...result[name]]
    setStep({ at: 'done', added: all('added'), skipped: all('skipped'), long: all('long'), kept: all('kept'), failed: result.failed })
    store.load()
  }

  return (
    <Dialog title="Work from this browser" onClose={close} locked={step.at === 'running'}>
      {step.at === 'offer' && <p>Add this from this browser to your account: {summary(items)}?</p>}
      {step.at === 'running' && (
        <>
          <p role="status">
            Adding {step.i + 1} of {step.of}…
          </p>
          <progress value={step.i} max={step.of} />
        </>
      )}
      {step.at === 'done' && (
        <p role="status">
          Added {step.added.length}. Skipped {step.skipped.length} already in your account. Failed {step.failed.length}
          {step.failed.length ? `: ${names(step.failed)}` : ''}.
          {step.long.length > 0 && ` Too long for your account, still in this browser: ${names(step.long)}.`}
          {/* Why said apart: this code is not in the account, so "already in your account" would be untrue */}
          {step.kept.length > 0 && ` Still in this browser, because your account has another drawing: ${names(step.kept)}.`}
        </p>
      )}
      <p className="quiet">Solved ticks cannot be uploaded. Submit a design again to mark it solved.</p>
      <div className="acts">
        {step.at === 'offer' && (
          <>
            <button type="button" className="btn primary" onClick={() => add(items)}>
              Add
            </button>
            <button type="button" className="btn" onClick={close}>
              Not now
            </button>
          </>
        )}
        {step.at === 'done' && step.failed.length > 0 && (
          <button type="button" className="btn primary" onClick={() => add(step.failed, step)}>
            Try again
          </button>
        )}
        {step.at === 'done' && (
          <button type="button" className="btn" onClick={close}>
            Close
          </button>
        )}
      </div>
    </Dialog>
  )
}

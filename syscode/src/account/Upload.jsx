import { useState } from 'react'
import { account } from '../account.js'
import { uploadDrawings } from '../backend/upload.js'
import { store } from '../progress.js'
import { Dialog } from './Dialog.jsx'

const count = (n) => `${n} drawing${n === 1 ? '' : 's'}`

// Why once: offered after the first sign-in only; the drawings stay in this browser whatever the answer
export function Upload() {
  // Why read once: the offer must not come back while this page is open
  const [drawings] = useState(() => (account.remote.offered() ? [] : account.listDrawings()))
  const [step, setStep] = useState(drawings.length ? { at: 'offer' } : null)
  if (!step) return null

  const close = () => {
    account.remote.setOffered()
    // Why a reload: the problem page behind may still show the empty drawing it had before the upload, and saving that would replace the new one
    if (step.added?.length) return location.reload()
    setStep(null)
  }
  // `list` is everything the first time and the failed ones on "Try again"
  const add = async (list, before = { added: [], skipped: [] }) => {
    const result = await uploadDrawings({ drawings: list, remote: account.remote, onProgress: (i) => setStep({ at: 'running', i, of: list.length }) })
    // Why not after a failure: a session that ended half way must be offered the rest again
    if (!result.failed.length) account.remote.setOffered()
    setStep({ at: 'done', added: [...before.added, ...result.added], skipped: [...before.skipped, ...result.skipped], failed: result.failed })
    store.load()
  }

  return (
    <Dialog title="Drawings from this browser" onClose={close} locked={step.at === 'running'}>
      {step.at === 'offer' && <p>Add the {count(drawings.length)} from this browser to your account?</p>}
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
          {step.failed.length ? `: ${step.failed.join(', ')}` : ''}.
        </p>
      )}
      <p className="quiet">Solved ticks cannot be uploaded. Submit a design again to mark it solved.</p>
      <div className="acts">
        {step.at === 'offer' && (
          <>
            <button type="button" className="btn primary" onClick={() => add(drawings)}>
              Add
            </button>
            <button type="button" className="btn" onClick={close}>
              Not now
            </button>
          </>
        )}
        {step.at === 'done' && step.failed.length > 0 && (
          <button type="button" className="btn primary" onClick={() => add(drawings.filter((d) => step.failed.includes(d.slug)), step)}>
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

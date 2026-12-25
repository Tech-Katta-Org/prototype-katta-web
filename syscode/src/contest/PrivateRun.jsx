// Why its own component: "Take it yourself", the private run after the end: its start, its clock and its result
import { useEffect, useRef, useState } from 'react'
import { account } from '../account.js'
import { Dialog } from '../account/Dialog.jsx'
import { useSession } from '../account/session.js'
import { Countdown } from './Countdown.jsx'
import { startLocked, startRun } from './start.js'
import { hms, startRefusal } from './words.js'

// Why the contest name or a fixed one, unasked: nobody but the reader ever sees a private run
const NAME = 'Private run'

export function PrivateRun({ api, id, data, clock, onTick, onStarted }) {
  const { ended } = useSession()
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [refusal, setRefusal] = useState(null)
  // the start time shown when a press got through: the button waits for the page to show another
  const [from, setFrom] = useState(undefined)
  const heading = useRef(null)
  const moveToTitle = useRef(false)
  const { virtual, entry, signedIn } = data
  const shown = virtual?.startedAt ?? null
  const locked = startLocked(busy, from, shown)

  // Why after the dialog is gone: on closing it gives focus back to a button which is about to leave
  useEffect(() => {
    if (asking || !moveToTitle.current) return
    moveToTitle.current = false
    heading.current.focus()
  }, [asking, virtual?.startedAt])

  const start = async () => {
    if (locked) return
    setBusy(true)
    setRefusal(null)
    try {
      if (!(await startRun({ api, id, name: entry?.name ?? NAME, shown }))) setRefusal('You already have a private run.')
      // Why also when one exists: the button pressed is about to leave
      setFrom(shown)
      moveToTitle.current = true
      onStarted()
    } catch (error) {
      setRefusal(startRefusal(error))
    }
    setBusy(false)
    setAsking(false)
  }
  const signedOut = !account.user || ended || !signedIn
  const running = virtual?.state === 'running'

  return (
    <section aria-labelledby="private">
      <h2 id="private" ref={heading} tabIndex={-1} className="ch">
        Take it yourself
      </h2>
      {signedOut ? (
        <div className="cjoin">
          <p>Sign in to solve the same problems with your own clock.</p>
          <account.SignInButton />
        </div>
      ) : running ? (
        <>
          <Countdown to={virtual.endsAt} clock={clock} onTick={onTick} label="Time left" />
          <p className="cmine">
            Your private run: <b>{virtual.points} points</b>. Its problems are below.
          </p>
        </>
      ) : virtual ? (
        <>
          <p className="cmine">
            Your private run: <b>{virtual.points} points</b>
            {virtual.seconds !== null && <>, time {hms(virtual.seconds)}</>}. {virtual.place ? `It would have placed #${virtual.place}.` : 'No points, so no place.'}
          </p>
          <button type="button" className="btn" disabled={locked} onClick={() => setAsking(true)}>
            Start again
          </button>
        </>
      ) : (
        <>
          <p>The same problems and the same length, with your own clock. It does not enter the ranking.</p>
          <button type="button" className="btn primary" disabled={locked} onClick={start}>
            {locked ? 'Starting…' : 'Start'}
          </button>
        </>
      )}
      <p className="said bad" role="alert">
        {refusal}
      </p>
      {asking && (
        <Dialog title="Start again?" onClose={() => setAsking(false)} locked={busy}>
          <p>Your old private result will be removed.</p>
          <div className="acts">
            <button type="button" className="btn" autoFocus onClick={() => setAsking(false)} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="btn primary" onClick={start} disabled={busy}>
              {busy ? 'Starting…' : 'Start again'}
            </button>
          </div>
        </Dialog>
      )}
    </section>
  )
}

import { useEffect, useState } from 'react'
import { Icon } from '../shell/icons.jsx'

const two = (n) => String(n).padStart(2, '0')

// Why opt-in and per visit: nobody is timed without asking
export function Timer() {
  // `since` is set while running; `before` holds the time of earlier runs
  const [{ since, before }, setRun] = useState({ since: null, before: 0 })
  const [now, setNow] = useState(0)
  useEffect(() => {
    if (since === null) return
    const tick = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(tick)
  }, [since])
  // Why from the clock and not a counter: a hidden tab slows intervals down
  const ms = before + (since === null ? 0 : Math.max(0, now - since))
  const shown = since !== null || before ? `${two(Math.floor(ms / 60000))}:${two(Math.floor(ms / 1000) % 60)}` : ''
  const press = () => {
    const at = Date.now()
    setNow(at)
    setRun(since === null ? { since: at, before } : { since: null, before: before + at - since })
  }
  const name = since === null ? 'Start timer' : 'Pause timer'
  return (
    <button type="button" className="tbtn timer" aria-label={shown ? `${name}, ${shown}` : name} title={name} onClick={press}>
      <Icon name="clock" />
      {shown && <span>{shown}</span>}
    </button>
  )
}

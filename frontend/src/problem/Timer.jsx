// Timer: the optional stopwatch of the top bar (shown only when the reader turns it on in Settings). Start, pause and reset are plain buttons; the arithmetic is in
// timer.js. The display redraws once a second while running, but the time is always computed from the clock, so a throttled background tab loses nothing.
import { useEffect, useState } from 'react'
import { Icon } from '../shell/icons.jsx'
import { elapsedOf, formatElapsed, idleTimer, isRunning, pause, reset, start } from './timer.js'

export const Timer = () => {
  const [t, setT] = useState(idleTimer)
  const [now, setNow] = useState(() => Date.now())
  const running = isRunning(t)
  useEffect(() => {
    if (!running) return undefined
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [running])
  const shown = formatElapsed(elapsedOf(t, running ? now : Date.now()))
  return (
    <span className="timer" role="group" aria-label="Timer">
      {/* a timer is read by looking at it, not announced every second: no live region */}
      <span className="timer-face mono" aria-label={`Elapsed ${shown}`}>{shown}</span>
      <button type="button" className="icon-btn sm" onClick={() => { const n = Date.now(); setNow(n); setT((s) => (isRunning(s) ? pause(s, n) : start(s, n))) }} aria-label={running ? 'Pause the timer' : 'Start the timer'} title={running ? 'Pause' : 'Start'}>
        <Icon name={running ? 'pause' : 'play'} size={14} />
      </button>
      <button type="button" className="icon-btn sm" onClick={() => setT(reset())} aria-label="Reset the timer" title="Reset" disabled={!running && t.elapsedMs === 0}>
        <Icon name="reset" size={14} />
      </button>
    </span>
  )
}

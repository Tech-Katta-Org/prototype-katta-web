import { runPhase } from './clock.js'
import { useSecond } from './useSecond.js'
import { countdown, localWhen } from './words.js'

// Why pure: the share of the contest gone, never below none or above all
export const gone = (start, end, now) => Math.min(1, Math.max(0, (now - Date.parse(start)) / (Date.parse(end) - Date.parse(start))))

// Why these numbers: the radius inside the 120 box, and its circle's length for the dash
const R = 54
const ROUND = 2 * Math.PI * R

// Why a ring: how much of the time is gone at a glance, with the time left in words in the middle
export function Ring({ start, end, clock, onTick }) {
  useSecond(onTick)
  const now = clock.now()
  return (
    <div className={runPhase(end, now) === 'last' ? 'tring clast' : 'tring'}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle className="rtrack" cx="60" cy="60" r={R} />
        <circle className="rgone" cx="60" cy="60" r={R} strokeDasharray={`${gone(start, end, now) * ROUND} ${ROUND}`} />
      </svg>
      {/* Why hidden from readers: a number read out every second is noise; they get the fixed end */}
      <p>
        <b aria-hidden="true">{countdown(Date.parse(end) - now)}</b>
        <span>left</span>
        <span className="sr">: ends {localWhen(end)}</span>
      </p>
    </div>
  )
}

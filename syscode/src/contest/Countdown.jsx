import { useEffect, useState } from 'react'
import { countdown, localWhen } from './words.js'

// Why the only ticking part: the interval redraws these few characters, not the page. A page mounts one.
// Why hidden from screen readers: a number read out every second is noise; they get the fixed time, and the page announces the start and end
export function Countdown({ to, clock, label, onTick }) {
  const [, tick] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => {
      onTick()
      tick((n) => n + 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [onTick])
  return (
    <p className="ccount">
      <span>{label}</span>
      <b aria-hidden="true">{countdown(Date.parse(to) - clock.now())}</b>
      <span className="sr">: {localWhen(to)}</span>
    </p>
  )
}

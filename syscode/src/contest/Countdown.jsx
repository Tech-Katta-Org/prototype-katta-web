import { Icon } from '../shell/icons.jsx'
import { runPhase } from './clock.js'
import { useSecond } from './useSecond.js'
import { countdown, localWhen } from './words.js'

// Why the only ticking part: each second redraws these few characters, not the page.
// Why hidden from screen readers: a number read out every second is noise; they get the fixed time, and the page announces the start and end
// Why `ending`: a time until the end, unlike one until the start, takes the warning colour in its last minutes
// Why `chip`: inside a link-card only inline content with a clock sign is allowed
export function Countdown({ to, clock, label, onTick, chip = false, ending = false }) {
  useSecond(onTick)
  const Tag = chip ? 'span' : 'p'
  const warn = ending && runPhase(to, clock.now()) === 'last'
  return (
    <Tag className={['ccount', chip && 'cchip', warn && 'clast'].filter(Boolean).join(' ')}>
      {chip && <Icon name="clock" />}
      <span>{label}</span>
      <b aria-hidden="true">{countdown(Date.parse(to) - clock.now())}</b>
      <span className="sr">: {localWhen(to)}</span>
    </Tag>
  )
}

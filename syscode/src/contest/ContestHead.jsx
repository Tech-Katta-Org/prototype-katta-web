// Why its own component: the head says what this contest is, how long is left and the one thing to do
import { Link } from '../Link.jsx'
import { ContestArt } from './ContestArt.jsx'
import { Countdown } from './Countdown.jsx'
import { lengthWords, localWhen, STATE_WORDS } from './words.js'

// `count` is { to, label } while something runs or is about to; `action` is the main thing to do; `heading` takes focus after a join
export function ContestHead({ id, contest, heading, count, clock, onTick, action }) {
  return (
    <header className="chead">
      <p className="chback">
        <Link className="link" to="/contest">
          All contests
        </Link>
      </p>
      {/* Why before the title: a phone shows it as a strip above; the grid puts it beside on a wide screen. Hidden decoration, so order is free */}
      <span className="chart">
        <ContestArt id={id} />
      </span>
      <div className="chtext">
        <h1 ref={heading} tabIndex={-1}>
          {contest.title}
        </h1>
        <p>
        {localWhen(contest.start)} · {lengthWords(contest)} · {STATE_WORDS[contest.state]}
        </p>
        <div className="chact">
          {count && <Countdown key={count.label + count.to} to={count.to} ending={count.label === 'Time left'} clock={clock} onTick={onTick} label={count.label} />}
          {action}
        </div>
      </div>
    </header>
  )
}

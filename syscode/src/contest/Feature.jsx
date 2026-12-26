// Why one link for the whole card: a big target, read as one item
import { Link } from '../Link.jsx'
import { ContestArt } from './ContestArt.jsx'
import { Countdown } from './Countdown.jsx'
import { lengthWords, localWhen } from './words.js'

// Why the text on a solid ground: it must be readable over any picture, in both looks
export function Feature({ contest, clock, onTick }) {
  const running = contest.state === 'running'
  return (
    <Link className="feature" to={`/contest/${contest.id}`}>
      <ContestArt id={contest.id} />
      <span className="ftext">
        <h2>{contest.title}</h2>
        <span>
          {localWhen(contest.start)} · {lengthWords(contest)}
        </span>
      </span>
      <Countdown key={contest.state} chip ending={running} to={running ? contest.end : contest.start} clock={clock} onTick={onTick} label={running ? 'Time left' : 'Starts in'} />
    </Link>
  )
}

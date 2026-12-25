// Why this page: the way to the next contest and to the past ones
import { account } from '../account.js'
import { Link } from '../Link.jsx'
import { LoadError, Skeleton } from '../Waiting.jsx'
import { contestApi } from './api.js'
import { planList } from './clock.js'
import { Countdown } from './Countdown.jsx'
import { useFeed } from './useFeed.js'
import { lengthWords, localWhen, problemCount, STATE_WORDS } from './words.js'
import './contest.css'

// Why the facts in one place: the card and the rows must say the same things. No problem is named before the start
const Facts = ({ contest }) => (
  <span className="cfacts">
    <span>{localWhen(contest.start)}</span>
    <span>{lengthWords(contest)}</span>
    <span>
      {problemCount(contest.count)}: {contest.difficulties.join(', ')}
    </span>
    <span>{STATE_WORDS[contest.state]}</span>
  </span>
)

// Why nothing when empty: a heading over no rows reads as something broken
const Rows = ({ title, contests }) =>
  contests.length > 0 && (
    <>
      <h2 className="ch">{title}</h2>
      <ul className="clist">
        {contests.map((c) => (
          <li key={c.id}>
            <Link to={`/contest/${c.id}`}>
              <b>{c.title}</b>
              <Facts contest={c} />
            </Link>
          </li>
        ))}
      </ul>
    </>
  )

export function ContestList() {
  const { data, error, clock, reload, check } = useFeed(contestApi(account.request).list, planList, 'list')
  if (!data) return error ? <LoadError code={error.status} error={error.error} retry={reload} /> : <Skeleton rows={4} />

  // the API sorts by start: the running one, else the next, is the card
  const top = data.contests.find((c) => c.state === 'running') ?? data.contests.find((c) => c.state === 'before')
  const later = data.contests.filter((c) => c !== top && c.state !== 'ended')
  const past = data.contests.filter((c) => c.state === 'ended').reverse()
  return (
    <div className="contest">
      <h1>Contests</h1>
      {data.contests.length === 0 && <p>No contest yet.</p>}
      {top && (
        <section className="ccard">
          <h2>
            <Link className="link" to={`/contest/${top.id}`}>
              {top.title}
            </Link>
          </h2>
          <Facts contest={top} />
          <Countdown key={top.state} to={top.state === 'running' ? top.end : top.start} clock={clock} onTick={check} label={top.state === 'running' ? 'Time left' : 'Starts in'} />
        </section>
      )}
      <Rows title="Later" contests={later} />
      <Rows title="Past contests" contests={past} />
    </div>
  )
}

// Why this page: the contests you can act on as pictures on top, the last winners and the past ones below
import { account } from '../account.js'
import { Link } from '../Link.jsx'
import { LoadError, Skeleton } from '../Waiting.jsx'
import { contestApi } from './api.js'
import { planList } from './clock.js'
import { Facts } from './Facts.jsx'
import { Feature } from './Feature.jsx'
import { LastContest } from './LastContest.jsx'
import { MyContests } from './MyContests.jsx'
import { featured } from './rows.js'
import { useFeed } from './useFeed.js'
import './contest.css'
import './list.css'

export function ContestList() {
  const api = contestApi(account.request)
  const { data, error, clock, reload, check } = useFeed(api.list, planList, 'list')
  if (!data) return error ? <LoadError code={error.status} error={error.error} retry={reload} /> : <Skeleton rows={4} />

  const { cards, later } = featured(data.contests)
  // the API sorts by start, so the last to end is found by its end
  const past = data.contests.filter((c) => c.state === 'ended').sort((a, b) => Date.parse(b.end) - Date.parse(a.end))
  return (
    <div className="contest wide">
      <h1>Contests</h1>
      {cards.length ? (
        <div className={cards.length === 1 ? 'features one' : 'features'}>
          {cards.map((c) => (
            <Feature key={c.id} contest={c} clock={clock} onTick={check} />
          ))}
        </div>
      ) : (
        <p className="ccard">No contest planned yet.</p>
      )}
      {later.length > 0 && (
        <>
          <h2 className="ch">Later</h2>
          <ul className="clist">
            {later.map((c) => (
              <li key={c.id}>
                <Link to={`/contest/${c.id}`}>
                  <b>{c.title}</b>
                  <Facts contest={c} />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="lcols">
        {/* Why first in the page: on a phone the contests come before the winners */}
        <MyContests api={api} past={past} all={data.contests} />
        <LastContest api={api} contest={past[0]} />
      </div>
    </div>
  )
}

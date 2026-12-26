// Why its own page: the whole ranking is wide and paged, apart from the contest's page
import { useEffect, useState } from 'react'
import { account } from '../account.js'
import { Link } from '../Link.jsx'
import { NotFound } from '../pages/NotFound.jsx'
import { LoadError, Skeleton } from '../Waiting.jsx'
import { contestApi } from './api.js'
import { planContest, planRanking } from './clock.js'
import { RankingTable } from './RankingTable.jsx'
import { Ring } from './Ring.jsx'
import { useFeed } from './useFeed.js'
import './contest.css'
import './ranking.css'

// Why two feeds: the contest names the columns and the clock, the ranking pages and refreshes on its own beat
export function RankingPage({ slug: id }) {
  const api = contestApi(account.request)
  const contest = useFeed(() => api.get(id), planContest, id)
  const [page, setPage] = useState(1)
  // Why the state in the key: the start and the end change the ranking at once
  const ranking = useFeed(() => api.ranking(id, page), planRanking, `${page} ${contest.data?.state}`)
  const { data } = ranking

  useEffect(() => {
    if (contest.data) document.title = `Ranking: ${contest.data.title} · syscode`
  }, [contest.data?.title])

  if (contest.error?.status === 404 && !contest.data) return <NotFound />
  if (!contest.data) return contest.error ? <LoadError code={contest.error.status} error={contest.error.error} retry={contest.reload} /> : <Skeleton rows={6} />
  const { title, state, start, end, count, problems } = contest.data

  // Why not disabled at the ends: a disabled button drops the focus of someone paging with the keyboard
  const go = (to) => to >= 1 && to <= data.pages && setPage(to)

  return (
    <div className="contest wide">
      <p>
        <Link className="link" to={`/contest/${id}`}>
          Back to the contest
        </Link>
      </p>
      <div className="rhead">
        <div>
          <h1>Ranking</h1>
          <p>{title}</p>
          {data && (
            <p>
              <b>{data.provisional ? 'Provisional' : 'Final'}</b> · {data.total} {data.total === 1 ? 'person' : 'people'}
              {data.provisional && '. It can still change until the contest is over and every Submit is judged.'}
            </p>
          )}
        </div>
        {state === 'running' && <Ring start={start} end={end} clock={contest.clock} onTick={contest.check} />}
      </div>
      {!data && (ranking.error ? <LoadError code={ranking.error.status} error={ranking.error.error} retry={ranking.reload} /> : <Skeleton rows={8} />)}
      {data && ranking.error && <p role="status">Could not refresh. Trying again.</p>}
      {data && (data.total === 0 ? <p>Nobody is ranked yet.</p> : <RankingTable data={data} count={count} problems={problems} busy={data.page !== page} />)}
      {data?.pages > 1 && (
        <nav className="cpages" aria-label="Ranking pages">
          <button type="button" className="btn" aria-disabled={page <= 1} onClick={() => go(page - 1)}>
            Previous
          </button>
          <span role="status">
            Page {data.page} of {data.pages}
          </span>
          <button type="button" className="btn" aria-disabled={page >= data.pages} onClick={() => go(page + 1)}>
            Next
          </button>
        </nav>
      )}
    </div>
  )
}

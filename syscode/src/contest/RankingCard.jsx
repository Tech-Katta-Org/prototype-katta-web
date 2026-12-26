// Why a short card: the contest page shows who leads and where you are; the ranking page has the rest
import { Link } from '../Link.jsx'
import { LoadError, Skeleton } from '../Waiting.jsx'
import { planRanking } from './clock.js'
import { RankRows } from './RankRows.jsx'
import { topRows } from './rows.js'
import { useFeed } from './useFeed.js'

// Why five: the card sits beside the problems and must stay short
const TOP = 5

// Why `changed` in the key: the start, the end and joining change the ranking at once, not at the next half minute
export function RankingCard({ api, id, changed }) {
  const { data, error, reload } = useFeed(() => api.ranking(id, 1), planRanking, changed)
  const shown = data && topRows(data, TOP)
  return (
    <section className="ccard" aria-labelledby="ranking">
      <h2 id="ranking" className="ch">
        Ranking
      </h2>
      {!data && (error ? <LoadError code={error.status} error={error.error} retry={reload} /> : <Skeleton rows={5} />)}
      {data && (
        <>
          <p>
            {data.total} {data.total === 1 ? 'person' : 'people'} · {data.provisional ? 'Provisional' : 'Final'}
          </p>
          {error && <p role="status">Could not refresh. Trying again.</p>}
          {data.total === 0 ? <p>Nobody is ranked yet.</p> : <RankRows rows={shown.extra ? [...shown.top, shown.extra] : shown.top} label="Top of the ranking" />}
          <p>
            <Link className="link" to={`/contest/${id}/ranking`}>
              Full ranking
            </Link>
          </p>
        </>
      )}
    </section>
  )
}

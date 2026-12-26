// Why its own component: the newest ended contest's winners, the one request for them made only when there is one
import { Link } from '../Link.jsx'
import { LoadError, Skeleton } from '../Waiting.jsx'
import { useLoad } from '../useLoad.js'
import { Podium } from './Podium.jsx'
import { RankRows } from './RankRows.jsx'
import { podiumOf } from './rows.js'

// Why loaded once and not polled: the list page only shows a glimpse; the ranking page follows changes
function Winners({ api, contest }) {
  const load = useLoad(() => api.ranking(contest.id, 1), contest.id)
  if (load.status === 'loading') return <Skeleton rows={4} />
  if (load.status === 'error') return <LoadError code={load.code} error={load.error} retry={load.retry} />
  const { steps, rest } = podiumOf(load.data.rows)
  if (!steps.length) return <p>Nobody was ranked.</p>
  return (
    <>
      <Podium steps={steps} />
      {rest.length > 0 && <RankRows rows={rest} label="Ranks 4 to 8" />}
      <p>
        <Link className="link" to={`/contest/${contest.id}/ranking`}>
          Full ranking
        </Link>
      </p>
    </>
  )
}

// Why a line and no empty podium when nothing has ended
export const LastContest = ({ api, contest }) => (
  <section className="clast-contest" aria-labelledby="last-h">
    <h2 id="last-h" className="ch">
      Last contest
    </h2>
    {contest ? (
      <>
        <p>
          <Link className="link" to={`/contest/${contest.id}`}>
            {contest.title}
          </Link>
        </p>
        <Winners api={api} contest={contest} />
      </>
    ) : (
      <p>No contest has ended yet.</p>
    )}
  </section>
)

// Why its own loader: the ranking is paged and refreshes on its own beat, apart from the contest's data
import { useState } from 'react'
import { planRanking } from './clock.js'
import { useFeed } from './useFeed.js'
import { hms, rankingRows } from './words.js'
import { LoadError, Skeleton } from '../Waiting.jsx'

// Why a mark and a word: solved or not must not rest on colour, and the cell stays narrow
const CELL = { solved: ['✓', 'solved', 'easy'], pending: ['…', 'being judged', 'medium'], open: ['·', 'not solved', ''] }
function HalfCell({ half }) {
  const [mark, words, tone] = CELL[half.solvedAt !== null ? 'solved' : half.pending ? 'pending' : 'open']
  return (
    <td className={`cell ${tone}`}>
      <span aria-hidden="true">{mark}</span>
      <span className="sr">{words}</span>
    </td>
  )
}

// Why the name is the row's header: a screen reader then says whose points and halves it is reading
const Row = ({ row }) => (
  <tr className={row.mine ? 'mine' : undefined}>
    <td>{row.rank ?? '–'}</td>
    <th scope="row">
      {row.name}
      {row.mine && <span className="you"> (you)</span>}
    </th>
    <td>{row.points}</td>
    <td>{row.seconds === null ? '–' : hms(row.seconds)}</td>
    {row.halves.flatMap(({ hld, lld }, i) => [<HalfCell key={`${i}h`} half={hld} />, <HalfCell key={`${i}l`} half={lld} />])}
  </tr>
)

// Why `changed` in the key: the start, the end and joining change the ranking at once, not at the next half minute
export function Ranking({ api, id, count, changed }) {
  const [page, setPage] = useState(1)
  const { data, error, reload } = useFeed(() => api.ranking(id, page), planRanking, `${page} ${changed}`)
  const columns = Array.from({ length: count }, (_, i) => [
    [`${i + 1}H`, `Problem ${i + 1}, HLD`],
    [`${i + 1}L`, `Problem ${i + 1}, LLD`],
  ]).flat()
  const shown = data && rankingRows(data)

  // Why not disabled at the ends: a disabled button drops the focus of someone paging with the keyboard
  const go = (to) => to >= 1 && to <= data.pages && setPage(to)

  return (
    <section aria-labelledby="ranking">
      <h2 id="ranking" className="ch">
        Ranking
      </h2>
      {!data && (error ? <LoadError code={error.status} error={error.error} retry={reload} /> : <Skeleton rows={5} />)}
      {data && (
        <>
          <p>{data.provisional ? 'Provisional: it can still change until the contest is over and every Submit is judged.' : 'Final.'}</p>
          {error && <p role="status">Could not refresh. Trying again.</p>}
          {data.total === 0 ? (
            <p>Nobody is ranked yet.</p>
          ) : (
            // Why busy: while the next page loads the old rows stay, and this says so
            <div className="ctable" aria-busy={data.page !== page}>
              <table>
                <thead>
                  <tr>
                    <th scope="col">
                      <abbr title="Rank">#</abbr>
                    </th>
                    <th scope="col">Name</th>
                    <th scope="col">
                      <abbr title="Points">Pts</abbr>
                    </th>
                    <th scope="col">Time</th>
                    {columns.map(([short, long]) => (
                      <th key={short} scope="col" className="cell">
                        <span aria-hidden="true">{short}</span>
                        <span className="sr">{long}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {shown.rows.map((row) => (
                    <Row key={row.name} row={row} />
                  ))}
                </tbody>
                {shown.extra && (
                  <tbody className="apart">
                    <Row row={shown.extra} />
                  </tbody>
                )}
              </table>
            </div>
          )}
          {shown.extra && <p>Your row is on page {shown.extra.page}.</p>}
          {data.pages > 1 && (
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
        </>
      )}
    </section>
  )
}

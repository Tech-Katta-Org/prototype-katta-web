// Why its own component: the full table, one column per problem, the reader's own row pinned on top
import { pinnedRows } from './rows.js'
import { hms } from './words.js'

// Why words beside the marks: a dash or dots alone tell a screen reader nothing
function Half({ name, half }) {
  const solved = half.solvedAt !== null
  return (
    <span className={`cell ${solved ? 'easy' : half.pending ? 'medium' : ''}`}>
      <b>{name}</b>{' '}
      {solved ? (
        hms(half.solvedAt)
      ) : (
        <>
          <span aria-hidden="true">{half.pending ? '…' : '–'}</span>
          <span className="sr">{half.pending ? 'being judged' : 'not solved'}</span>
        </>
      )}
      {half.wrong > 0 && (
        <>
          {' '}
          <span className="bad">+{half.wrong}</span>
          <span className="sr"> wrong</span>
        </>
      )}
    </span>
  )
}

// Why the name is the row's header: a screen reader then says whose points and halves it is reading
const Row = ({ row }) => (
  <tr className={row.mine ? 'mine' : undefined}>
    <td className={row.rank && row.rank <= 3 ? `r${row.rank}` : undefined}>{row.rank ?? '–'}</td>
    <th scope="row">
      {row.name}
      {row.mine && <span className="you"> (you)</span>}
    </th>
    <td>{row.points}</td>
    <td>{row.seconds === null ? '–' : hms(row.seconds)}</td>
    {row.halves.map(({ hld, lld }, i) => (
      <td key={i}>
        <Half name="HLD" half={hld} />
        <Half name="LLD" half={lld} />
      </td>
    ))}
  </tr>
)

// `problems` carries the points from the start on; `count` is known before it
export function RankingTable({ data, count, problems, busy }) {
  return (
    // Why busy: while the next page loads the old rows stay, and this says so. Focusable: a scrolling box must be reachable by keyboard
    <div className="ctable" aria-busy={busy} tabIndex={0} role="region" aria-label="Ranking table">
      <table>
        <thead>
          <tr>
            <th scope="col">Rank</th>
            <th scope="col">Name</th>
            <th scope="col">Points</th>
            <th scope="col">Time</th>
            {Array.from({ length: count }, (_, i) => (
              <th key={i} scope="col">
                Q{i + 1}
                {problems && <small>{problems[i].hld + problems[i].lld} points</small>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {pinnedRows(data).map((row) => (
            <Row key={row.name} row={row} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

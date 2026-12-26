import { hms } from './words.js'

// Why one short row for the card, the drawer and the podium: rank, name, points and time read the same everywhere
export const RankRows = ({ rows, label }) => (
  <table className="cshort">
    <caption className="sr">{label}</caption>
    <thead className="sr">
      <tr>
        <th scope="col">Rank</th>
        <th scope="col">Name</th>
        <th scope="col">Points</th>
        <th scope="col">Time</th>
      </tr>
    </thead>
    <tbody>
      {rows.map((row) => (
        <tr key={row.name} className={row.mine ? 'mine' : undefined}>
          <td className={row.rank <= 3 && row.rank ? `r${row.rank}` : undefined}>{row.rank ?? '–'}</td>
          <th scope="row">
            {row.name}
            {row.mine && <span className="you"> (you)</span>}
          </th>
          <td>{row.points}</td>
          <td>{row.seconds === null ? '–' : hms(row.seconds)}</td>
        </tr>
      ))}
    </tbody>
  </table>
)

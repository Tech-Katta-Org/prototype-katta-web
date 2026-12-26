import { tileOf } from './rows.js'
import { hms } from './words.js'

// Why the place as a number and a word, and heights by the API's rank: colour and height alone tell some readers nothing, and ties stand equal
export const Podium = ({ steps }) => (
  <ol className="podium">
    {steps.map((row) => (
      <li key={row.name} className={`step${Math.min(row.rank, 3)}`}>
        {/* Why hidden: the name beside it says the same */}
        <span className={`ptile t${tileOf(row.name)}`} aria-hidden="true">
          {[...row.name][0].toUpperCase()}
        </span>
        <b className="pname">{row.name}</b>
        <span>
          {row.points} points
          <br />
          {row.seconds === null ? '–' : hms(row.seconds)}
        </span>
        <span className={`pblock r${Math.min(row.rank, 3)}`}>
          <span className="sr">Rank </span>
          {row.rank}
        </span>
      </li>
    ))}
  </ol>
)

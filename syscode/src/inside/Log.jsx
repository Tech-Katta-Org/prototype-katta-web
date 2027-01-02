// Why this file: the Log tab: what the part said, in order
import { useState } from 'react'

export function Log({ part }) {
  const [errors, setErrors] = useState(false)
  const lines = errors ? part.log.filter((line) => line.bad) : part.log
  return (
    <>
      <div className="in-filters">
        <label className="in-check">
          <input type="checkbox" checked={errors} onChange={(e) => setErrors(e.target.checked)} />
          Errors only
        </label>
        <span role="status">
          {lines.length} of {part.log.length} lines
        </span>
      </div>
      {!lines.length && <p className="quiet">{errors ? 'No errors in this log.' : `${part.name} wrote nothing.`}</p>}
      <ol className="in-log">
        {lines.map((line, i) => (
          <li key={i} className={line.bad ? 'in-bad' : undefined}>
            <time>{line.at === null ? '' : `${line.at.toFixed(2)} s`}</time>
            <span>
              {line.bad && <b>Error: </b>}
              {line.text}
            </span>
          </li>
        ))}
      </ol>
      {part.logLeftOut > 0 && <p className="quiet">{part.logLeftOut.toLocaleString('en-US')} more lines were left out.</p>}
    </>
  )
}

import { useState } from 'react'
import { localDate } from '../dates.js'
import { Icon } from '../shell/icons.jsx'

// one letter each, Sunday first; the month name is in English like the rest of the site
const WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const MONTH = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' })

// Why only solved days are marked: missed days get nothing, to avoid nagging
export function Calendar({ today, days }) {
  // months away from the current one, so a new month is followed by itself
  const [away, setAway] = useState(0)
  const [year, month] = today.split('-').map(Number)
  const first = new Date(year, month - 1 + away, 1)
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const prefix = localDate(first).slice(0, 8)
  return (
    <section className="card">
      <div className="calhead">
        <h2 aria-live="polite">{MONTH.format(first)}</h2>
        <button type="button" className="icon" aria-label="Previous month" onClick={() => setAway(away - 1)}>
          <Icon name="left" />
        </button>
        <button type="button" className="icon" aria-label="Next month" onClick={() => setAway(away + 1)}>
          <Icon name="right" />
        </button>
      </div>
      <div className="cal">
        {WEEK.map((d, i) => (
          <b key={i} aria-hidden="true">
            {d}
          </b>
        ))}
        {Array.from({ length: first.getDay() }, (_, i) => (
          <span key={`gap${i}`} />
        ))}
        {Array.from({ length }, (_, i) => {
          const day = prefix + String(i + 1).padStart(2, '0')
          const now = day === today
          return (
            <span key={day} className={now ? 'day now' : 'day'} aria-current={now ? 'date' : undefined}>
              {i + 1}
              {days.has(day) && (
                <>
                  <i />
                  <span className="sr"> solved</span>
                </>
              )}
            </span>
          )
        })}
      </div>
    </section>
  )
}

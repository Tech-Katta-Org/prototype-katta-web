import { useEffect, useMemo, useRef, useState } from 'react'
import { dayNumber } from '../dates.js'
import { yearDays } from './stats.js'

// Why UTC: these are written dates, and a zone must not move one to the day before
const LONG = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const MONTH = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' })
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
// Why words per day: what a square's colour and shape say must also be readable
const said = ({ date, submissions, accepted }) =>
  `${LONG.format(new Date(date))}: ${submissions ? `${count(submissions, 'submission')}, ${accepted} accepted` : 'no submissions'}`

// Why a map of our own: each day needs words and arrow keys, which a drawn picture cannot give
export function YearMap({ activity }) {
  const days = useMemo(() => yearDays(activity), [activity])
  // 1970-01-01 was a Thursday; the first column starts on a Sunday like the calendar
  const lead = (dayNumber(days[0].date) + 4) % 7
  // Why one tab stop, starting today: Tab passes the map in one press and arrows walk the days
  const [at, setAt] = useState(days.length - 1)
  const [shown, setShown] = useState(null)
  const box = useRef(null)
  const grid = useRef(null)

  // the newest weeks matter most on a narrow window
  useEffect(() => {
    box.current.scrollLeft = box.current.scrollWidth
  }, [])

  // Why up and down are one day: a column is a week
  const keys = (event) => {
    const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7, Home: -days.length, End: days.length }[event.key]
    if (!step) return
    event.preventDefault()
    const next = Math.min(days.length - 1, Math.max(0, at + step))
    setAt(next)
    grid.current.children[next + lead].focus()
  }

  // one label over the week a month starts in
  const months = days.flatMap((d, i) => (d.date.endsWith('-01') ? [[Math.floor((i + lead) / 7) + 1, MONTH.format(new Date(d.date))]] : []))
  const { submissions, activeDays } = activity.totals
  return (
    <>
      <p className="sr">
        {count(submissions, 'submission')} on {count(activeDays, 'day')} between {LONG.format(new Date(activity.from))} and {LONG.format(new Date(activity.to))}. Use the arrow keys on the map to read each day.
      </p>
      <div className="heatwrap" ref={box}>
        <div className="heat" ref={grid} role="group" aria-label="Activity by day" onKeyDown={keys}
          // Why only the mouse: a finger leaves the map as soon as it is lifted, and the tapped words would vanish
          onPointerLeave={(event) => event.pointerType === 'mouse' && setShown(null)}
        >
          {Array.from({ length: lead }, (_, i) => (
            <span key={i} />
          ))}
          {days.map((d, i) => (
            <i
              key={d.date}
              role="img"
              aria-label={said(d)}
              title={said(d)}
              tabIndex={i === at ? 0 : -1}
              className={d.accepted ? 'on' : d.submissions ? 'some' : undefined}
              onMouseEnter={() => setShown(i)}
              // Why: a tap does not always focus or hover a square, on iPhones above all
              onClick={() => setShown(i)}
              onFocus={() => {
                setAt(i)
                setShown(i)
              }}
            />
          ))}
        </div>
        <div className="months" aria-hidden="true">
          {months.map(([column, name]) => (
            <span key={column} style={{ gridColumn: column }}>
              {name}
            </span>
          ))}
        </div>
      </div>
      <p className="legend" aria-hidden="true">
        <span>
          <i className="on" /> accepted
        </span>
        <span>
          <i className="some" /> submitted, none accepted
        </span>
        <span className="picked">{shown === null ? '' : said(days[shown])}</span>
      </p>
    </>
  )
}

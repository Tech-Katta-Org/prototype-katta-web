// Why these rules: the same as the API's services/activity.js, so the calendar and streak do not change when the site connects
import { shiftDay, dayNumber } from '../dates.js'
import { BackendError } from './error.js'

// the API's floor for `year`
const MIN_YEAR = 2020

// Why en-CA: it prints YYYY-MM-DD; an unknown zone is the reader's mistake (400), as in the API
export function dayFormatter(tz = 'UTC') {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' })
  } catch {
    throw new BackendError({ status: 400, error: 'tz must be an IANA time zone name like Asia/Kolkata' })
  }
}

// Why: a calendar year (up to today), or by default the 365 days ending today
export function windowFor({ year, today }) {
  if (year === undefined) return { from: shiftDay(today, -364), to: today }
  const y = Number(year)
  if (!/^\d{4}$/.test(String(year)) || y < MIN_YEAR || y > Number(today.slice(0, 4))) {
    throw new BackendError({ status: 400, error: `year must be four digits, from ${MIN_YEAR} to ${today.slice(0, 4)}` })
  }
  const end = `${year}-12-31`
  return { from: `${year}-01-01`, to: end < today ? end : today }
}

// Why the day before counts: an empty today is not a broken streak until the day is over; a past window has no current streak
export function streaks(activeDates, { to, today }) {
  let max = 0
  let run = 0
  let previous = null
  for (const date of activeDates) {
    const n = dayNumber(date)
    run = previous !== null && n === previous + 1 ? run + 1 : 1
    max = Math.max(max, run)
    previous = n
  }
  const current = to === today && previous !== null && previous >= dayNumber(to) - 1 ? run : 0
  return { maxStreak: max, currentStreak: current }
}

// Why grouped here: the days are the visitor's own, from instants stored without a zone
export function activityOf(events, { year, tz }, now) {
  const format = dayFormatter(tz)
  const { from, to } = windowFor({ year, today: format.format(now) })
  const byDay = new Map()
  for (const { at, accepted } of events) {
    const date = format.format(new Date(at))
    if (date < from || date > to) continue
    const day = byDay.get(date) ?? { date, submissions: 0, accepted: 0 }
    day.submissions++
    if (accepted) day.accepted++
    byDay.set(date, day)
  }
  const days = [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date))
  const totals = {
    submissions: days.reduce((sum, d) => sum + d.submissions, 0),
    activeDays: days.length,
    ...streaks(days.map((d) => d.date), { to, today: format.format(now) }),
  }
  return { from, to, days, totals }
}

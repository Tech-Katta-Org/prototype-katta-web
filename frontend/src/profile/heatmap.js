// heatmap: the pure rules of the profile's submission heat map (FRONTEND.md 3.10): the week grid, the five colour levels, the month labels, the
// tooltip words, the year choices and keyboard moves. No React and no clock of its own, so every rule is unit-tested without a browser.

const DAY = 24 * 60 * 60 * 1000
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// WHY the cell size lives here and not only in CSS: the tooltip is placed by arithmetic on the column and row, so the script and the stylesheet
// must share one number; the component passes these to CSS as custom properties.
export const CELL = 12
export const GAP = 3
// the first year the API can answer for (it refuses earlier ones), so the selector never offers a year that is a 400
export const FIRST_YEAR = 2020

// WHY UTC arithmetic on "YYYY-MM-DD": the API already did the time-zone work, so a date here is a label; stepping it as a UTC midnight has no
// daylight-saving gap that could skip or repeat a day
export const dayNumber = (date) => Date.parse(`${date}T00:00:00Z`) / DAY
export const fromDayNumber = (n) => new Date(n * DAY).toISOString().slice(0, 10)
// 0 = Sunday; 1970-01-01 (day 0) was a Thursday. Columns are weeks starting on Sunday, as on the sites readers know this chart from.
const weekday = (n) => (((n + 4) % 7) + 7) % 7

// the five colour levels: 0 none, then more submissions, darker; the steps are small numbers because most readers submit a few times a day at most
export const levelFor = (submissions) => {
  if (!(submissions > 0)) return 0
  if (submissions === 1) return 1
  if (submissions <= 3) return 2
  if (submissions <= 6) return 3
  return 4
}

// "18 Dec 2026" from "2026-12-18": written by hand (not toLocaleDateString) so the tooltip reads the same in every browser and locale and never shifts a day with the zone
export const formatDate = (date) => {
  const [y, m, d] = date.split('-').map(Number)
  return `${d} ${MONTHS[m - 1]} ${y}`
}

// the tooltip line for one cell
export const tooltipText = (cell) => {
  const n = cell.submissions
  return `${n === 0 ? 'No' : n} submission${n === 1 ? '' : 's'} on ${formatDate(cell.date)}`
}

// "Joined 18 Dec 2026" from the API's ISO instant; the reader's own local date, since it is shown to them
export const joinedText = (iso) => {
  const t = new Date(iso)
  if (Number.isNaN(t.getTime())) return ''
  return `Joined ${t.getDate()} ${MONTHS[t.getMonth()]} ${t.getFullYear()}`
}

// The cells as week columns. `days` holds only days with a submission (the API leaves the quiet ones out), so the rest are filled in here from from..to.
// Returns { weeks, cols, months }: weeks[c][r] is a cell { date, submissions, accepted, level, col, row, index } or null for a slot outside from..to (the
// first and last week are usually partial); index counts cells in reading order (column by column) for the keyboard.
export const buildGrid = ({ from, to, days }) => {
  const byDate = new Map((days || []).map((d) => [d.date, d]))
  const first = dayNumber(from)
  const last = dayNumber(to)
  const start = first - weekday(first)
  const cols = Math.floor((last - start) / 7) + 1
  const weeks = []
  const flat = []
  for (let c = 0; c < cols; c += 1) {
    const week = []
    for (let r = 0; r < 7; r += 1) {
      const n = start + c * 7 + r
      if (n < first || n > last) {
        week.push(null)
        continue
      }
      const date = fromDayNumber(n)
      const d = byDate.get(date)
      const submissions = d ? d.submissions : 0
      const cell = { date, submissions, accepted: d ? d.accepted : 0, level: levelFor(submissions), col: c, row: r, index: flat.length }
      week.push(cell)
      flat.push(cell)
    }
    weeks.push(week)
  }
  return { weeks, flat, cols, months: monthLabels(weeks) }
}

// WHY a label sits where a month's 1st falls: a month starts mid-column, and the label above the column that holds the 1st is where a reader looks for it.
// The first column also gets its own month's name unless the next label is under three columns away (two labels would overlap).
const monthLabels = (weeks) => {
  const labels = []
  weeks.forEach((week, col) => {
    const firstOfMonth = week.find((cell) => cell && cell.date.endsWith('-01'))
    if (firstOfMonth) labels.push({ col, text: MONTHS[Number(firstOfMonth.date.slice(5, 7)) - 1] })
  })
  const firstCell = weeks[0] && weeks[0].find(Boolean)
  if (firstCell && (labels.length === 0 || labels[0].col >= 3)) labels.unshift({ col: 0, text: MONTHS[Number(firstCell.date.slice(5, 7)) - 1] })
  return labels
}

// the sentence above the map: "N submissions in the past year" or "N submissions in 2025"
export const totalsText = (totals, year) => {
  const n = totals.submissions
  return `${n} submission${n === 1 ? '' : 's'} in ${year ? year : 'the past year'}`
}

// The year selector: "Past year", then this year back to the year the reader joined (never before the API's first year). `now` and `joinedAt` are
// injected so the list is testable; a missing join date offers just the current year and the one before.
export const yearOptions = ({ joinedAt, now = new Date() }) => {
  const current = now.getFullYear()
  const joined = joinedAt && !Number.isNaN(new Date(joinedAt).getTime()) ? new Date(joinedAt).getFullYear() : current - 1
  const oldest = Math.min(current, Math.max(FIRST_YEAR, joined))
  const options = [{ value: '', label: 'Past year' }]
  for (let y = current; y >= oldest; y -= 1) options.push({ value: String(y), label: String(y) })
  return options
}

// the zone the API groups days in; the browser's own, so a "day" on the map is the day the reader lived. undefined (API default: UTC) if the browser will not say.
export const browserTimeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined
  } catch {
    return undefined
  }
}

// The keyboard: up/down move one day (down a column), left/right one week, Home/End the first and last day. Returns the new cell index, clamped, or null for a key
// that is not ours (so the page keeps it).
export const moveActive = (index, key, count) => {
  const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[key]
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  if (step === undefined) return null
  return Math.min(count - 1, Math.max(0, (index < 0 ? count - 1 : index) + step))
}

// where the tooltip's arrow points, in pixels from the left of the map area (axis excluded) and from the top of the grid
// `size` and `gap` default to the profile map's; the mini map of the lists and the dashboard passes its own smaller ones, so the tip still points at the right square
export const cellCenter = (cell, size = CELL, gap = GAP) => ({ x: cell.col * (size + gap) + size / 2, y: cell.row * (size + gap) })

// The mini map's squares: smaller than the profile's so about four months fit in the narrow right column of the lists and the dashboard without scrolling
export const MINI_CELL = 11
export const MINI_GAP = 3
// Why 16 weeks: about four months, the span the mini map shows (owner, 2026-12-18); enough to see a habit, narrow enough for a side card
export const MINI_WEEKS = 16

// The last `weeks` weeks of an activity answer, as a window for buildGrid / Heatmap: ends where the answer ends and never starts before it does (a short
// window such as a part-year stays whole). The days outside it are simply not drawn, so no second request is needed.
export const recentWindow = (activity, weeks = MINI_WEEKS) => {
  const last = dayNumber(activity.to)
  const from = Math.max(dayNumber(activity.from), last - weeks * 7 + 1)
  return { from: fromDayNumber(from), to: activity.to }
}

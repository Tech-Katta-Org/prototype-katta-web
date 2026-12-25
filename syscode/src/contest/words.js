// Why one file of pure functions: every sentence and time format of the contest pages is tested without a browser

// Why once: making a formatter is slow, and every row uses it. The zone name says whose time this is
const WHEN = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' })
export const localWhen = (iso) => WHEN.format(new Date(iso))

const two = (n) => String(n).padStart(2, '0')
// h:mm:ss, the ranking's time and the countdown
export function hms(seconds) {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`
}

// Why days apart: "73:12:05" is hard to read; rounded up so 0:00:00 shows only when the time is really over
export function countdown(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const days = Math.floor(s / 86400)
  return days ? `${days} d ${hms(s % 86400)}` : hms(s)
}

export function lengthWords({ start, end }) {
  const minutes = Math.round((Date.parse(end) - Date.parse(start)) / 60_000)
  const hours = Math.floor(minutes / 60)
  return [hours && `${hours} h`, minutes % 60 && `${minutes % 60} min`].filter(Boolean).join(' ')
}

export const problemCount = (n) => `${n} ${n === 1 ? 'problem' : 'problems'}`
export const STATE_WORDS = { before: 'Not started', running: 'Running', ended: 'Over' }

// Why a word for every state, and a `kind` for the colour: colour alone says nothing to some readers. `own` is null for someone not in the contest
export function halfState(half, own) {
  if (!own) return null
  const mine = own[half]
  if (mine.state === 'solved') return { kind: 'solved', text: `Solved ${hms(mine.solvedAt)}` }
  // rule 1: the LLD counts only after this contest's HLD
  if (half === 'lld' && own.hld.state !== 'solved') return { kind: 'locked', text: 'Opens after HLD' }
  if (mine.state === 'pending') return { kind: 'pending', text: 'Being judged' }
  if (mine.wrong) return { kind: 'wrong', text: `Open, ${mine.wrong} wrong` }
  return { kind: 'open', text: 'Open' }
}

// the API's refusals of a join, as sentences beside the field
export function joinRefusal({ status, retryAfter, body, error }) {
  if (body?.error === 'bad_name') return 'Use 3 to 20 letters, digits, spaces, - or _.'
  if (body?.error === 'name_taken') return 'Someone in this contest has that name. Choose another.'
  if (body?.error === 'contest_over') return 'This contest is over, so nobody can join it now.'
  if (status === 401) return 'You are signed out. Sign in and join again.'
  if (status === 429) return `Too many tries. Try again in ${retryAfter ?? 60} seconds.`
  return error ?? 'Something went wrong. Try again.'
}

// Why by name: rows carry no user id, and a name is held by one reader per contest. `extra` is the reader's row when this page does not show it
export function rankingRows({ rows, own, page }) {
  const here = own?.page === page
  return { rows: rows.map((row) => ({ ...row, mine: here && row.name === own.name })), extra: own && !here ? { ...own, mine: true } : null }
}

// the same for starting a private run; no name is asked there, so none is complained about
export function startRefusal({ status, retryAfter, body, error }) {
  if (body?.error === 'contest_not_over') return 'This contest is not over yet.'
  if (status === 401) return 'You are signed out. Sign in and start again.'
  if (status === 429) return `Too many tries. Try again in ${retryAfter ?? 60} seconds.`
  return error ?? 'Something went wrong. Try again.'
}

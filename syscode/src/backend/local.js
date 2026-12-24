// Why this file: version 1 has no server, so this answers in the API's shapes from the browser's storage
import { activityOf } from './activity.js'
import { BackendError } from './error.js'
import { PREFIX, read, readText, write, writeText } from './store.js'

// Why checked entry by entry: storage is untrusted, and one hand-edited item must not throw away the rest
const isTime = (at) => typeof at === 'string' && !Number.isNaN(Date.parse(at))
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const times = (key) => Object.entries(read(key, isObject, {})).filter(([, at]) => isTime(at))
const marks = () => [...new Set(read('marks', Array.isArray, []).filter((slug) => typeof slug === 'string' && slug))]

// Why: a file of this site that does not arrive (offline, or replaced by a deploy) is the browser's "no answer", status 0 as for a lost connection
const file = (loading) =>
  loading.catch(() => {
    throw new BackendError({ status: 0, error: 'This page could not be loaded. Check your connection and reload.' })
  })

// Why lazy: the list is data, not part of the first code the page runs
export async function listProblems() {
  const { PROBLEMS } = await file(import('../data/problems.js'))
  // acceptance needs other people's submissions, which only a server has
  return PROBLEMS.map(({ slug, number, title, difficulty, topics }) => ({ slug, number, title, difficulty, topics, acceptance: null }))
}

// Why lazy and by slug: a visitor downloads the statement of the problem they open and no other
export async function getProblem(slug) {
  const [{ PROBLEMS }, { STATEMENTS }] = await file(Promise.all([import('../data/problems.js'), import('../data/statements.js')]))
  const meta = PROBLEMS.find((p) => p.slug === slug)
  if (!meta) throw new BackendError({ status: 404, error: 'There is no such problem.' })
  const { number, title, difficulty, topics, related } = meta
  const { default: description } = await file(STATEMENTS[slug]())
  return { slug, number, title, difficulty, topics, related, description }
}

// Why '' for none: nothing is written until the first save
export async function getNote(slug) {
  return readText(`notes.${slug}`, () => true, '')
}

// Why it throws: the Notes tab must not say "Saved" when storage refused
export async function saveNote(slug, text) {
  if (!writeText(`notes.${slug}`, text)) throw new BackendError({ status: 507, error: 'Your browser is not saving notes.' })
  return text
}

// Why checked and sorted here: storage is untrusted, and the API answers newest first
export async function listSubmissions(slug) {
  const good = (s) => isObject(s) && typeof s.id === 'string' && isTime(s.createdAt) && typeof s.title === 'string' && typeof s.passed === 'boolean' && Number.isInteger(s.ok) && Number.isInteger(s.ran)
  return read(`subs.${slug}`, Array.isArray, []).filter(good).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}

// no sign-in in version 1
export async function getUser() {
  return null
}

// Why two lists: `solved` holds passed designs, `tried` the ones only attempted; a pass wins
export async function getProgress() {
  const passed = times('solved')
  const problems = {}
  for (const [slug, at] of times('tried')) problems[slug] = { status: 'attempted', at }
  for (const [slug, at] of passed) problems[slug] = { status: 'solved', at }
  return { problems, hldPassed: Object.fromEntries(passed) }
}

// Why one entry per submission: days can then be grouped in any time zone
export async function getActivity({ year, tz } = {}) {
  const events = read('activity', Array.isArray, []).filter((e) => isObject(e) && isTime(e.at))
  return activityOf(events, { year, tz }, new Date())
}

export async function getMarks() {
  return marks()
}

// Why it throws: the screen must not show a bookmark as kept when storage is full or blocked
export async function setMark(slug, on) {
  const next = marks().filter((other) => other !== slug)
  if (on) next.push(slug)
  if (!write('marks', next)) throw new BackendError({ status: 507, error: 'Your browser is not saving progress.' })
  return next
}

// Why: another tab changed storage; key null means it was cleared
export function subscribe(callback) {
  const changed = (event) => {
    if (event.key === null || event.key.startsWith(PREFIX)) callback()
  }
  globalThis.addEventListener?.('storage', changed)
  return () => globalThis.removeEventListener?.('storage', changed)
}

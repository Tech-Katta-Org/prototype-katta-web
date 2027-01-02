// Why pure: what the list shows and what the address says are tested without a browser
import { lldOffered } from '../problem/mode.js'
import { halvesOf, statusOf } from '../progress.js'
import { companiesOf, isCompany, mentions } from './companies.js'
import { shownNumber } from './shown.js'

// the values each choice accepts, with the words on screen; '' means all
export const STATUSES = [['', 'All'], ['todo', 'To do'], ['tried', 'Attempted'], ['solved', 'Solved']]
// Why a function: "LLD to do" is offered only when LLD is, so today's filter is unchanged
export const statusesFor = (lld) => (lld ? [...STATUSES, ['lld', 'LLD to do']] : STATUSES)
// Why one matcher: the list and the problem drawer must agree on what each choice shows
export const hasStatus = (slug, progress, status) => !status || (status === 'lld' ? !halvesOf(slug, progress).lld : statusOf(slug, progress) === status)
export const LEVELS = [['', 'All'], ['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']]
export const SORTS = [['number', 'Number'], ['title', 'Title'], ['difficulty', 'Difficulty']]
// easy first when sorting by difficulty
const RANK = { easy: 0, medium: 1, hard: 2 }

export const DEFAULTS = Object.freeze({ q: '', topic: '', company: '', status: '', diff: '', sort: 'number', later: false })

// Why checked: a shared or hand-typed address must never give a broken screen
export function parseFilters(search) {
  const params = new URLSearchParams(search)
  const one = (key, options) => (options.some(([v]) => v === params.get(key)) ? params.get(key) : DEFAULTS[key])
  const company = params.get('company') ?? ''
  return {
    q: params.get('q') ?? '',
    topic: params.get('topic') ?? '',
    company: isCompany(company) ? company : '',
    status: one('status', statusesFor(lldOffered(search))),
    diff: one('diff', LEVELS),
    sort: one('sort', SORTS),
    later: params.get('later') === '1',
  }
}

// Why only what differs: the plain list keeps a plain address
export function toSearch(filters) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) if (value !== DEFAULTS[key]) params.set(key, value === true ? '1' : value)
  const text = params.toString()
  return text && `?${text}`
}

// Why: today's problem is pinned only above the untouched list
export const isPlain = (filters) => toSearch({ ...filters, q: filters.q.trim() }) === ''

// Why from three signs: "a" or "x" would find nearly every problem by some topic or company
const NAMED_FROM = 3
// Why by the start of a topic's or company's name: "cach" finds caching while typing, and "ing" does not find half the list.
// A topic is also typed with spaces: "real time" for real-time
const tagged = (p, q) => q.length >= NAMED_FROM && [...p.topics.flatMap((topic) => [topic, topic.replaceAll('-', ' ')]), ...companiesOf(p.title)].some((name) => name.toLowerCase().startsWith(q))

// Why one pass with set lookups: the list must stay smooth while typing; the input is already in number order
export function applyFilters(list, filters, { progress, marks }) {
  const q = filters.q.trim().toLowerCase()
  const rows = list.filter(
    (p) =>
      (!q || `${shownNumber(p)}. ${p.title}`.toLowerCase().includes(q) || tagged(p, q)) &&
      (!filters.diff || p.difficulty === filters.diff) &&
      hasStatus(p.slug, progress, filters.status) &&
      (!filters.topic || p.topics.includes(filters.topic)) &&
      (!filters.company || mentions(p.title, filters.company)) &&
      (!filters.later || marks.has(p.slug)),
  )
  if (filters.sort === 'title') rows.sort((a, b) => a.title.localeCompare(b.title))
  if (filters.sort === 'difficulty') rows.sort((a, b) => RANK[a.difficulty] - RANK[b.difficulty] || a.number - b.number)
  return rows
}

// Why counted from the data: a new topic appears by itself, the biggest first
export function topicCounts(list) {
  const counts = new Map()
  for (const p of list) for (const t of p.topics) counts.set(t, (counts.get(t) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1])
}

// problemList: the pure rules behind the /problems list (FRONTEND.md 3.7): what the URL query means, how the list is filtered, sorted and paged, the topic counts and the
// random pick. No React and no clock, so each rule is a unit test and the page only draws what these return.
import { normalise, queryWords } from './canvas/search.js'

// Why 20: a screen of rows a reader can scan without scrolling forever, and few enough that the DOM stays small however long the list grows
export const PAGE_SIZE = 20
export const DIFFICULTIES = Object.freeze([['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']])
// "Easy" for easy: the one spelling every page shows (K11: the landing said "Medium" and the problem page "easy" for the same problem). An unknown value is shown as it is.
export const difficultyLabel = (d) => (DIFFICULTIES.find(([k]) => k === d) || [d, d])[1]
export const STATUSES = Object.freeze([['todo', 'Todo'], ['attempted', 'Attempted'], ['solved', 'Solved']])
// the first entry is the default, so a bare /problems is the list in number order
export const SORTS = Object.freeze([
  ['number', 'Default'], ['easiest', 'Easiest first'], ['hardest', 'Hardest first'], ['title', 'Title A to Z'],
  // why two: a reader looks for either the problems most people pass (to start) or the ones few pass (for a challenge)
  ['acceptance-high', 'Acceptance: high to low'], ['acceptance-low', 'Acceptance: low to high'],
])

const RANK = { easy: 0, medium: 1, hard: 2 }
const has = (list, id) => list.some(([key]) => key === id)

export const EMPTY_QUERY = Object.freeze({ q: '', difficulty: '', status: '', tags: Object.freeze([]), sort: 'number', page: 1 })

// Why every value is checked against the allowed set: the URL is shared and edited by hand, so a stray `?status=banana` or `?page=-3` must fall back to the default
// instead of producing an empty or broken list. `?difficulty=` is the old link format and keeps working.
export const parseQuery = (search = '') => {
  const p = new URLSearchParams(search)
  const difficulty = p.get('difficulty') || ''
  const status = p.get('status') || ''
  const sort = p.get('sort') || ''
  const page = Number.parseInt(p.get('page') || '1', 10)
  return {
    q: (p.get('q') || '').slice(0, 100),
    difficulty: has(DIFFICULTIES, difficulty) ? difficulty : '',
    status: has(STATUSES, status) ? status : '',
    tags: [...new Set((p.get('tags') || '').split(',').map((t) => t.trim()).filter(Boolean))].slice(0, 10),
    sort: has(SORTS, sort) ? sort : EMPTY_QUERY.sort,
    page: Number.isFinite(page) && page > 0 ? page : 1,
  }
}

// The inverse: only what differs from the default goes in the URL, so the common link is short and /problems stays /problems.
export const buildQuery = (state) => {
  const p = new URLSearchParams()
  if (state.q) p.set('q', state.q)
  if (state.difficulty) p.set('difficulty', state.difficulty)
  if (state.status) p.set('status', state.status)
  if (state.tags && state.tags.length) p.set('tags', state.tags.join(','))
  if (state.sort && state.sort !== EMPTY_QUERY.sort) p.set('sort', state.sort)
  if (state.page > 1) p.set('page', String(state.page))
  const text = p.toString()
  return text ? `?${text}` : ''
}

// Why a change resets the page: page 3 of the old filter may not exist in the new one, and a reader who narrows a search wants to see its first results
export const withChange = (state, change) => ({ ...state, page: 1, ...change })

export const toggleTag = (tags, tag) => (tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag])

// "solved", "attempted" or "todo" for one problem. Why started-on-this-device counts as attempted: the list draws it with the attempted mark, so the filter must agree with what the reader sees.
export const statusOf = (slug, problemMap, started) => {
  const s = problemMap && problemMap[slug] && problemMap[slug].status
  if (s === 'solved') return 'solved'
  return s === 'attempted' || (started && started.has(slug)) ? 'attempted' : 'todo'
}

// Topics with how many problems carry each, most used first (ties by name so the order is stable). One pass over the list.
export const topicCounts = (problems) => {
  const counts = new Map()
  for (const p of problems || []) for (const t of p.topics || []) counts.set(t, (counts.get(t) || 0) + 1)
  return [...counts].map(([topic, count]) => ({ topic, count })).sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic))
}

// Prepared once per list so a keystroke only compares strings: each problem with its searchable text.
export const buildIndex = (problems) => (problems || []).map((p) => ({ p, text: normalise(`${p.title} ${(p.topics || []).join(' ')} ${String(p.number).padStart(2, '0')}`) }))

// Why a number or null and nothing else: the API sends null before the first judged submission, and a missing field (an older API) must read the same way
const rateOf = (p) => (typeof p.acceptance === 'number' ? p.acceptance : null)

// The cell's text: one decimal and a percent sign, or a dash when nobody has submitted yet (null is "no data", which must not look like 0.0%)
export const acceptanceLabel = (p) => (rateOf(p) === null ? '—' : `${rateOf(p).toFixed(1)}%`)

// Why problems without data go last in BOTH directions: a dash has no rank, so putting it first on "low to high" would bury the real figures under rows that say nothing
const byAcceptance = (dir) => (a, b) => {
  const x = rateOf(a)
  const y = rateOf(b)
  if (x === null || y === null) return x === y ? a.number - b.number : x === null ? 1 : -1
  return (x - y) * dir || a.number - b.number
}

const SORTERS = {
  'acceptance-high': byAcceptance(-1),
  'acceptance-low': byAcceptance(1),
  number: (a, b) => a.number - b.number,
  easiest: (a, b) => RANK[a.difficulty] - RANK[b.difficulty] || a.number - b.number,
  hardest: (a, b) => RANK[b.difficulty] - RANK[a.difficulty] || a.number - b.number,
  title: (a, b) => a.title.localeCompare(b.title, 'en'),
}

// The list the reader sees: every filter applied, then the sort. `statusFn(slug)` is passed in so this module needs no progress or device state of its own.
// Selected tags must ALL match (narrowing as chips are added, as the problemset pages readers know do).
export const filterProblems = (index, query, statusFn) => {
  const words = queryWords(query.q)
  const hits = []
  for (const { p, text } of index) {
    if (query.difficulty && p.difficulty !== query.difficulty) continue
    if (query.tags.length && !query.tags.every((t) => (p.topics || []).includes(t))) continue
    if (query.status && statusFn(p.slug) !== query.status) continue
    if (!words.every((w) => text.includes(w))) continue
    hits.push(p)
  }
  return hits.sort(SORTERS[query.sort] || SORTERS.number)
}

// Which rows of a page and the numbers under it. A page past the end is clamped to the last one (a shared link to a list that has since shrunk still shows rows).
export const paginate = (total, page, size = PAGE_SIZE) => {
  const pages = Math.max(1, Math.ceil(total / size))
  const at = Math.min(Math.max(1, page), pages)
  const start = (at - 1) * size
  return { page: at, pages, start, end: Math.min(total, start + size) }
}

// The page buttons: always the first, the last and the neighbours of the current page, with a gap marker (null) where numbers are skipped; so 50 pages never draw 50 buttons.
export const pageWindow = (page, pages) => {
  const wanted = new Set([1, pages, page - 1, page, page + 1])
  const out = []
  let last = 0
  for (let n = 1; n <= pages; n += 1) {
    if (!wanted.has(n)) continue
    if (n - last > 1) out.push(null)
    out.push(n)
    last = n
  }
  return out
}

// "Pick one": a random problem of the current list, preferring ones not yet solved (a reader asking for a pick wants something to do). `rand` is injected for tests.
export const pickRandom = (list, statusFn, rand = Math.random) => {
  if (!list.length) return null
  const open = list.filter((p) => statusFn(p.slug) !== 'solved')
  const from = open.length ? open : list
  return from[Math.min(from.length - 1, Math.floor(rand() * from.length))]
}

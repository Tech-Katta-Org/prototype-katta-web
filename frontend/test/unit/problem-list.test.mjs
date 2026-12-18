// The rules of the /problems list (src/problemList.js): what the URL query means, the filters and sorts, the paging, the topic counts and the random pick. All pure, so no browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import { EMPTY_QUERY, acceptanceLabel, PAGE_SIZE, buildIndex, buildQuery, filterProblems, pageWindow, paginate, parseQuery, pickRandom, statusOf, toggleTag, topicCounts, withChange } from '../../src/problemList.js'

const P = (number, difficulty, topics, title = `Design thing ${number}`) => ({ slug: `s${number}`, number, title, difficulty, topics })
const list = [P(1, 'easy', ['cache', 'queue']), P(2, 'hard', ['cache']), P(3, 'medium', ['search', 'queue'], 'Design restaurant search'), P(4, 'easy', ['search'])]
const index = buildIndex(list)
const todo = () => 'todo'
const slugs = (rows) => rows.map((p) => p.slug)

// why: the URL is shared and hand-edited, so a bad value must fall back to the default and a good one must survive a round trip (a reload shows the same list)
test('parseQuery validates every value and buildQuery round-trips it', () => {
  assert.deepEqual(parseQuery(''), EMPTY_QUERY)
  const q = parseQuery('?q=redis&difficulty=hard&status=solved&tags=cache,queue&sort=easiest&page=3')
  assert.deepEqual(q, { q: 'redis', difficulty: 'hard', status: 'solved', tags: ['cache', 'queue'], sort: 'easiest', page: 3 })
  assert.deepEqual(parseQuery(buildQuery(q)), q)
  assert.deepEqual(parseQuery('?difficulty=banana&status=x&sort=nope&page=-2&tags=,,a,a'), { ...EMPTY_QUERY, tags: ['a'] })
  assert.equal(parseQuery('?page=abc').page, 1)
})

// why: the default list is the bare /problems address, and the old ?difficulty= link keeps its meaning
test('buildQuery leaves defaults out', () => {
  assert.equal(buildQuery(EMPTY_QUERY), '')
  assert.equal(buildQuery({ ...EMPTY_QUERY, difficulty: 'easy' }), '?difficulty=easy')
  assert.equal(parseQuery('?difficulty=easy').difficulty, 'easy')
})

// why: a changed filter must start at page 1 (page 3 of the old list may not exist), but a page change alone must keep the filters
test('withChange resets the page and toggleTag adds and removes', () => {
  assert.equal(withChange({ ...EMPTY_QUERY, page: 4 }, { q: 'x' }).page, 1)
  assert.equal(withChange({ ...EMPTY_QUERY, page: 4 }, { page: 5 }).page, 5)
  assert.deepEqual(toggleTag(['a'], 'b'), ['a', 'b'])
  assert.deepEqual(toggleTag(['a', 'b'], 'a'), ['b'])
})

test('filterProblems applies difficulty, every selected tag, the words of the search and the status together', () => {
  const q = (c) => ({ ...EMPTY_QUERY, ...c })
  assert.deepEqual(slugs(filterProblems(index, q({ difficulty: 'easy' }), todo)), ['s1', 's4'])
  // tags narrow: both must be present
  assert.deepEqual(slugs(filterProblems(index, q({ tags: ['search', 'queue'] }), todo)), ['s3'])
  assert.deepEqual(slugs(filterProblems(index, q({ q: 'RESTAURANT  search' }), todo)), ['s3'])
  // topics are searchable too, so "queue" finds problems by topic
  assert.deepEqual(slugs(filterProblems(index, q({ q: 'queue' }), todo)), ['s1', 's3'])
  const status = (slug) => (slug === 's2' ? 'solved' : slug === 's4' ? 'attempted' : 'todo')
  assert.deepEqual(slugs(filterProblems(index, q({ status: 'solved' }), status)), ['s2'])
  assert.deepEqual(slugs(filterProblems(index, q({ status: 'todo' }), status)), ['s1', 's3'])
  assert.deepEqual(slugs(filterProblems(index, q({ status: 'attempted', difficulty: 'easy' }), status)), ['s4'])
  assert.deepEqual(filterProblems(index, q({ q: 'nothing like this' }), todo), [])
})

test('sorts: default by number, easiest and hardest by difficulty then number, title A to Z', () => {
  const sorted = (sort) => slugs(filterProblems(index, { ...EMPTY_QUERY, sort }, todo))
  assert.deepEqual(sorted('number'), ['s1', 's2', 's3', 's4'])
  assert.deepEqual(sorted('easiest'), ['s1', 's4', 's3', 's2'])
  assert.deepEqual(sorted('hardest'), ['s2', 's3', 's1', 's4'])
  assert.deepEqual(sorted('title'), ['s1', 's2', 's4', 's3'].sort((a, b) => list.find((p) => p.slug === a).title.localeCompare(list.find((p) => p.slug === b).title)))
})

// why: the filter and the row icon must agree, and a problem started only on this device reads as attempted
test('statusOf: solved wins, then attempted (server or device), else todo', () => {
  const map = { a: { status: 'solved' }, b: { status: 'attempted' } }
  assert.equal(statusOf('a', map, new Set()), 'solved')
  assert.equal(statusOf('b', map, new Set()), 'attempted')
  assert.equal(statusOf('c', map, new Set(['c'])), 'attempted')
  assert.equal(statusOf('d', map, new Set()), 'todo')
  assert.equal(statusOf('a', undefined, undefined), 'todo')
  assert.equal(statusOf('a', { a: { status: 'solved' } }, new Set(['a'])), 'solved')
})

test('topicCounts: most used first, ties by name', () => {
  assert.deepEqual(topicCounts(list), [{ topic: 'cache', count: 2 }, { topic: 'queue', count: 2 }, { topic: 'search', count: 2 }])
  assert.deepEqual(topicCounts([P(1, 'easy', ['b']), P(2, 'easy', ['a', 'b'])]), [{ topic: 'b', count: 2 }, { topic: 'a', count: 1 }])
  assert.deepEqual(topicCounts(undefined), [])
})

// why: a shared link to page 9 of a list that has shrunk must still show rows, not an empty page
test('paginate clamps the page and reports the row range; pageWindow skips with gaps', () => {
  assert.deepEqual(paginate(45, 2), { page: 2, pages: 3, start: PAGE_SIZE, end: 2 * PAGE_SIZE })
  assert.deepEqual(paginate(45, 9), { page: 3, pages: 3, start: 40, end: 45 })
  assert.deepEqual(paginate(0, 1), { page: 1, pages: 1, start: 0, end: 0 })
  assert.deepEqual(pageWindow(1, 3), [1, 2, 3])
  assert.deepEqual(pageWindow(5, 12), [1, null, 4, 5, 6, null, 12])
  assert.deepEqual(pageWindow(2, 12), [1, 2, 3, null, 12])
})

// why: "Pick one" should offer something to do: unsolved first, and it must cope with an empty list and the edges of the random number
test('pickRandom prefers unsolved problems and handles empty and extreme random values', () => {
  const st = (slug) => (slug === 's1' || slug === 's2' ? 'solved' : 'todo')
  assert.equal(pickRandom([], st), null)
  assert.equal(pickRandom(list, st, () => 0).slug, 's3')
  assert.equal(pickRandom(list, st, () => 0.999999).slug, 's4')
  // everything solved: any problem is fine
  assert.equal(pickRandom(list, () => 'solved', () => 0).slug, 's1')
  assert.equal(pickRandom(list, todo, () => 1).slug, 's4', 'rand() never returns 1, but the index must stay inside the list if it did')
})

// why: the acceptance column reads null as "nobody has submitted" (a dash), never as 0.0 %, and a missing field (an older API) is the same as null
test('acceptanceLabel shows one decimal, a dash for null and for a missing figure', () => {
  assert.equal(acceptanceLabel({ acceptance: 37.5 }), '37.5%')
  assert.equal(acceptanceLabel({ acceptance: 0 }), '0.0%')
  assert.equal(acceptanceLabel({ acceptance: 100 }), '100.0%')
  assert.equal(acceptanceLabel({ acceptance: null }), '—')
  assert.equal(acceptanceLabel({}), '—')
})

// why: both directions put the problems without a figure last, so the real figures are never buried under dashes; ties fall back to the number so the order is stable
test('acceptance sorts both ways with the dashes last, ties by number', () => {
  const rated = [{ ...P(1, 'easy', []), acceptance: 50 }, { ...P(2, 'hard', []), acceptance: null }, { ...P(3, 'medium', []), acceptance: 80.5 }, { ...P(4, 'easy', []), acceptance: 50 }, P(5, 'easy', [])]
  const idx = buildIndex(rated)
  const sorted = (sort) => slugs(filterProblems(idx, { ...EMPTY_QUERY, sort }, todo))
  assert.deepEqual(sorted('acceptance-high'), ['s3', 's1', 's4', 's2', 's5'])
  assert.deepEqual(sorted('acceptance-low'), ['s1', 's4', 's3', 's2', 's5'])
  assert.equal(parseQuery('?sort=acceptance-low').sort, 'acceptance-low')
  assert.equal(buildQuery({ ...EMPTY_QUERY, sort: 'acceptance-high' }), '?sort=acceptance-high')
})

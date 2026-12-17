import test from 'node:test'
import assert from 'node:assert/strict'
import { buildLearnIndex } from '../../src/learn/order.js'
import { TABS, hasAnyProgress, nextToRead, nextToSolve, progressLine, relativeTime, startHere, tabFromHash } from '../../src/dashboard.js'
import { startedSlugs } from '../../src/problem/local.js'

const art = (slug, type, series) => ({ slug, type, series, title: slug, dek: '', updated: '2026-12-01', readingMinutes: 1 })
const learn = buildLearnIndex([art('c1', 'concept', '01.01'), art('c2', 'concept', '01.02'), art('k1', 'component', '01.01'), art('g1', 'design', '01.01'), art('r1', 'real-system', '01.01')])
const problems = [{ slug: 'p1', number: 1 }, { slug: 'p2', number: 2 }, { slug: 'p3', number: 3 }, { slug: 'p4', number: 4 }]

// why: the hash is user-editable, so anything unknown must fall back to the first tab, not render nothing
test('tabFromHash accepts the five tabs and falls back to Concepts', () => {
  assert.deepEqual(TABS.map((t) => t.id), ['concepts', 'components', 'interview-questions', 'real-systems', 'problems'])
  assert.equal(tabFromHash('#problems'), 'problems')
  assert.equal(tabFromHash('real-systems'), 'real-systems')
  assert.equal(tabFromHash('#nope'), 'concepts')
  assert.equal(tabFromHash(''), 'concepts')
})

// why: "Weakest" tells the reader where to read next; the lowest share wins, not the lowest count
test('progressLine counts per section and names the weakest by share', () => {
  const line = progressLine(learn, { c1: { status: 'read' }, g1: { status: 'read' } }, problems, { p1: { status: 'solved' }, p2: { status: 'attempted' } })
  assert.deepEqual(line.parts.map((p) => [p.id, p.done, p.total]), [['concepts', 1, 2], ['components', 0, 1], ['interview-questions', 1, 1], ['real-systems', 0, 1]])
  assert.deepEqual(line.problems, { done: 1, total: 4 })
  assert.equal(line.weakest.id, 'components') // 0 of 1 beats 1 of 2, and the earlier of two zeros wins
  assert.equal(progressLine(buildLearnIndex([]), {}, [], {}).weakest, null)
})

test('nextToRead: the first unread in site order', () => {
  assert.deepEqual(nextToRead(learn, { c1: { status: 'read' } }, 3).map((i) => i.article.slug), ['c2', 'k1', 'g1'])
  assert.deepEqual(nextToRead(learn, {}, 0), [])
})

// why: Continue is the problem the reader last worked on; solved ones never come back as "next"
test('nextToSolve: continue first (newest attempt), then unsolved in list order', () => {
  const map = { p1: { status: 'solved', at: '2026-12-01T00:00:00Z' }, p3: { status: 'attempted', at: '2026-12-02T00:00:00Z' }, p2: { status: 'attempted', at: '2026-12-03T00:00:00Z' } }
  const out = nextToSolve(problems, map, new Set(), 3)
  assert.deepEqual(out.map((t) => [t.problem.slug, t.continue]), [['p2', true], ['p3', false], ['p4', false]])
  assert.equal(out[0].at, '2026-12-03T00:00:00Z')
})

test('nextToSolve: a problem started on this device continues when nothing is attempted on the server', () => {
  const out = nextToSolve(problems, {}, new Set(['p3']), 2)
  assert.deepEqual(out.map((t) => [t.problem.slug, t.continue, t.at]), [['p3', true, null], ['p1', false, null]])
  assert.deepEqual(nextToSolve(problems, { p1: { status: 'solved' }, p2: { status: 'solved' }, p3: { status: 'solved' }, p4: { status: 'solved' } }, new Set(), 3), [])
  assert.deepEqual(nextToSolve(undefined, {}, undefined), [])
})

test('a new reader sees Start here: the first concept, guide and problem', () => {
  assert.equal(hasAnyProgress({}, {}, new Set()), false)
  assert.equal(hasAnyProgress({ c1: {} }, {}, new Set()), true)
  assert.equal(hasAnyProgress({}, {}, new Set(['p1'])), true)
  const s = startHere(learn, problems)
  assert.deepEqual([s.concept.article.slug, s.guide.article.slug, s.problem.slug], ['c1', 'g1', 'p1'])
  assert.deepEqual(startHere(buildLearnIndex([]), []), { concept: null, guide: null, problem: null })
})

test('relativeTime reads minutes, hours and days against the given clock', () => {
  const now = Date.parse('2026-12-10T12:00:00Z')
  assert.equal(relativeTime('2026-12-10T11:59:40Z', now), 'just now')
  assert.equal(relativeTime('2026-12-10T11:30:00Z', now), '30 min ago')
  assert.equal(relativeTime('2026-12-10T10:00:00Z', now), '2 h ago')
  assert.equal(relativeTime('2026-12-08T12:00:00Z', now), '2 d ago')
  assert.equal(relativeTime('junk', now), '')
})

// why: "started" must come from one scan of the device's keys, count only this account's records, and ignore finished (synced) ones
test('startedSlugs: edited records of this account and signed-out drafts only', () => {
  const rec = (user, edited) => JSON.stringify({ v: 1, user, canvas: {}, answer: '', canvasVersion: 0, answerVersion: 0, edited: { canvas: edited, answer: false }, canvasBase: '', answerBase: '' })
  const data = {
    'tk:problem:mine': rec('u1', true),
    'tk:problem:synced': rec('u1', false),
    'tk:problem:theirs': rec('u2', true),
    'tk:problem:drafted:anon': rec(null, true),
    'other:key': 'x',
    'tk:problem:broken': '{nope',
  }
  const storage = { length: Object.keys(data).length, key: (i) => Object.keys(data)[i], getItem: (k) => data[k] ?? null }
  assert.deepEqual([...startedSlugs('u1', storage)].sort(), ['drafted', 'mine'])
  assert.deepEqual([...startedSlugs(null, storage)], ['drafted'])
  assert.equal(startedSlugs('u1', null).size, 0)
})

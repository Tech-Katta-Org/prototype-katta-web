import test from 'node:test'
import assert from 'node:assert/strict'
import { buildLearnIndex } from '../../src/learn/order.js'
import { continueItem, dailyProblem, hasAnyProgress, nextToRead, nextToSolve, progressLine, relativeTime, startHere } from '../../src/dashboard.js'
import { startedSlugs } from '../../src/problem/local.js'

const art = (slug, section, group) => ({ slug, section, group, title: slug, dek: '', updated: '2026-12-01', readingMinutes: 1 })
const learn = buildLearnIndex([art('c1', 'concepts', 'core'), art('c2', 'concepts', 'core'), art('k1', 'components', 'data'), art('g1', 'interview-questions', 'start'), art('r1', 'real-systems', 'case-studies')])
const problems = [{ slug: 'p1', number: 1 }, { slug: 'p2', number: 2 }, { slug: 'p3', number: 3 }, { slug: 'p4', number: 4 }]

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

// why: every reader must see the same pick all day (it is "today's" problem), and it must change with the date and stay inside the list
test('dailyProblem is the same all day, changes with the date and always lands in the list', () => {
  const morning = new Date(2026, 11, 18, 6, 0, 0)
  const night = new Date(2026, 11, 18, 23, 59, 0)
  assert.equal(dailyProblem(problems, morning).slug, dailyProblem(problems, night).slug)
  const picks = new Set()
  for (let d = 1; d <= 28; d += 1) {
    const p = dailyProblem(problems, new Date(2026, 11, d, 12))
    assert.ok(problems.includes(p))
    picks.add(p.slug)
  }
  assert.ok(picks.size > 1, 'a month of days does not always give the same problem')
  assert.equal(dailyProblem([], morning), null)
  assert.equal(dailyProblem(undefined, morning), null)
})

// why: Continue is "where I was": the newer of the unfinished problem and the next article; a new reader gets Start here; a finished reader gets nothing
test('continueItem prefers the newer of the problem and the article, starts new readers, and is null when all is done', () => {
  const read = { c1: { status: 'read', at: '2026-12-05T00:00:00Z' } }
  const attempted = { p2: { status: 'attempted', at: '2026-12-06T00:00:00Z' } }
  const a = continueItem(learn, read, problems, attempted, new Set())
  assert.deepEqual([a.kind, a.problem.slug], ['problem', 'p2'])
  const b = continueItem(learn, { c1: { status: 'read', at: '2026-12-07T00:00:00Z' } }, problems, attempted, new Set())
  assert.deepEqual([b.kind, b.info.article.slug], ['article', 'c2'])
  // work held only on this device has no time, so it wins over an article
  const c = continueItem(learn, read, problems, {}, new Set(['p3']))
  assert.deepEqual([c.kind, c.problem.slug], ['problem', 'p3'])
  const d = continueItem(learn, {}, problems, {}, new Set())
  assert.deepEqual([d.kind, d.info.article.slug], ['start', 'c1'])
  // nothing unfinished: everything read and solved
  const allRead = Object.fromEntries(learn.order.map((i) => [i.article.slug, { status: 'read', at: '2026-12-01T00:00:00Z' }]))
  const allSolved = Object.fromEntries(problems.map((p) => [p.slug, { status: 'solved' }]))
  assert.equal(continueItem(learn, allRead, problems, allSolved, new Set()), null)
})

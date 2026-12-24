import test from 'node:test'
import assert from 'node:assert/strict'
import { BackendError } from '../src/backend/error.js'
import { createStore, halfCounts, halfWords, statusOf } from '../src/progress.js'

// Why a fake: the store must cope with a backend that is slow or says no, which the browser one rarely does
const fake = (over = {}) => ({
  listProblems: async () => [{ slug: 'a', number: 1 }],
  getProgress: async () => ({ problems: {}, hldPassed: {} }),
  getActivity: async () => ({ days: [{ date: '2026-12-01', accepted: 1 }, { date: '2026-12-02', accepted: 0 }], totals: { currentStreak: 2 } }),
  getMarks: async () => ['a'],
  setMark: async () => {},
  subscribe: (callback) => (fake.changed = callback),
  ...over,
})

// Why: only days with something accepted are marked on the calendar
test('load makes one ready snapshot', async () => {
  const store = createStore(fake())
  assert.equal(store.get().status, 'loading')
  await store.load()
  const { status, days, streak, marks } = store.get()
  assert.deepEqual([status, [...days], streak, [...marks]], ['ready', ['2026-12-01'], 2, ['a']])
})

// Why: an error must offer a way on, and Try again must work
test('a failed load says why and can be retried', async () => {
  let fail = true
  const store = createStore(fake({ getMarks: async () => { if (fail) throw new BackendError({ status: 429, error: 'Slow down.' }); return [] } }))
  await store.load()
  assert.deepEqual([store.get().status, store.get().error], ['error', 'Slow down.'])
  fail = false
  await store.load()
  assert.equal(store.get().status, 'ready')
})

// Why: the bookmark shows at once and goes back if it was not kept
test('setMark is optimistic and rolls back', async () => {
  let answer
  const store = createStore(fake({ setMark: () => new Promise((yes, no) => (answer = { yes, no })) }))
  await store.load()
  let done = store.setMark('b', true)
  assert.equal(store.get().marks.has('b'), true)
  answer.no(new BackendError({ status: 401, error: 'Sign in to save.' }))
  await done
  assert.deepEqual([store.get().marks.has('b'), store.get().saveError], [false, 'Sign in to save.'])
  done = store.setMark('b', true)
  answer.yes()
  await done
  assert.deepEqual([store.get().marks.has('b'), store.get().saveError], [true, null])
})

// Why: "solved" means the design passed, not the code
test('statusOf reads hldPassed', () => {
  const progress = { problems: { a: { status: 'solved' }, b: { status: 'attempted' }, c: { status: 'solved' } }, hldPassed: { a: 'x' } }
  assert.deepEqual(['a', 'b', 'c', 'd'].map((slug) => statusOf(slug, progress)), ['solved', 'tried', 'tried', 'todo'])
})

// Why: over a network a refresh can start before a bookmark is saved and end after it
test('a slow refresh does not drop a bookmark saved meanwhile', async () => {
  let answer
  let slow = false
  const store = createStore(fake({ getMarks: () => (slow ? new Promise((yes) => (answer = yes)) : Promise.resolve([])) }))
  await store.load()
  slow = true
  const refresh = store.load()
  await store.setMark('a', true)
  answer([])
  await refresh
  assert.deepEqual([...store.get().marks], ['a'])
})

// Why: HLD and LLD are shown apart, so each word and count must come from its own record, and neither changes the tick
test('the two halves are worded and counted apart', () => {
  const progress = { problems: {}, hldPassed: { a: 'x', b: 'x' }, lldPassed: { b: 'x', c: 'x' } }
  assert.deepEqual(['a', 'b', 'c', 'd'].map((slug) => halfWords(slug, progress)), ['HLD', 'HLD and LLD', 'LLD', ''])
  assert.deepEqual(halfCounts([{ slug: 'a' }, { slug: 'b' }, { slug: 'd' }], progress), { hld: 2, lld: 1 })
  assert.equal(statusOf('c', progress), 'todo')
})

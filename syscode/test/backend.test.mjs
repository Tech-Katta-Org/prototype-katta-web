import test from 'node:test'
import assert from 'node:assert/strict'
import { BackendError } from '../src/backend/error.js'
import { activityOf } from '../src/backend/activity.js'
import * as local from '../src/backend/local.js'
import { contract } from './contract.mjs'
import { fakeStorage, useStorage } from './fake-storage.mjs'

// Why a fake judge: the seam's rules do not depend on what was drawn
let passes = true
const judged = async () => ({
  result: { verdict: passes ? 'design_accepted' : 'design_error', verdictTitle: passes ? 'Design Accepted' : 'Design Error', testsVersion: 1, tests: [] },
  brief: { title: passes ? 'Design Accepted' : 'Design Error', ran: 2, ok: passes ? 2 : 1, failed: [] },
})
const fresh = (initial) => {
  passes = true
  local.useJudge(judged)
  const storage = fakeStorage(initial)
  useStorage(() => storage)
  return storage
}
contract('local', local, () => fresh())

// Why: stored values are untrusted, and good entries must survive bad neighbours
test('local: broken storage gives what is still good', async () => {
  fresh({ 'syscode.v1.solved': '{"a":"2026-12-01T10:00:00.000Z","b":"junk"}', 'syscode.v1.tried': '{"a":"2026-11-01T10:00:00.000Z","c":"2026-12-02T10:00:00.000Z"}', 'syscode.v1.marks': '["a",2,""]', 'syscode.v1.activity': '[null,{"at":"x"}]' })
  const { problems, hldPassed } = await local.getProgress()
  assert.deepEqual(Object.keys(hldPassed), ['a'])
  assert.deepEqual([problems.a.status, problems.c.status, 'b' in problems], ['solved', 'attempted', false])
  assert.deepEqual(await local.getMarks(), ['a'])
  assert.equal((await local.getActivity({ tz: 'UTC' })).days.length, 0)
})

// Why: a bookmark that was not kept must be reported
test('local: a blocked storage rejects setMark', async () => {
  useStorage(() => { throw new Error('blocked') })
  await assert.rejects(local.setMark('a', true), { status: 507 })
})

// Why: a visit that only reads must leave the browser as it was
test('local: reading a note writes nothing, a blocked save is reported, submissions are checked and newest first', async () => {
  const storage = fresh()
  await local.getNote('paste-bin')
  assert.equal(storage.getItem('syscode.v1.notes.paste-bin'), null)
  const one = (id, createdAt) => ({ id, createdAt, title: 't', passed: false, ok: 1, ran: 2 })
  fresh({ 'syscode.v1.subs.a': JSON.stringify([one('old', '2026-12-01T10:00:00.000Z'), null, one('new', '2026-12-02T10:00:00.000Z')]) })
  assert.deepEqual((await local.listSubmissions('a')).map((s) => s.id), ['new', 'old'])
  useStorage(() => { throw new Error('blocked') })
  await assert.rejects(local.saveNote('a', 'x'), { status: 507 })
})

// Why: the day is the visitor's, and the streak is the one number people watch
test('days are grouped in the time zone and streaks follow the API rules', () => {
  const events = [
    { at: '2026-11-30T12:00:00.000Z', accepted: true },
    // 20:00 UTC is already the next day in Kolkata
    { at: '2026-11-30T20:00:00.000Z', accepted: false },
    { at: '2026-12-02T12:00:00.000Z', accepted: true },
  ]
  const at = (now, tz) => activityOf(events, { tz }, new Date(now))
  assert.deepEqual(at('2026-12-02T13:00:00Z', 'Asia/Kolkata').days.map((d) => [d.date, d.submissions, d.accepted]), [['2026-11-30', 1, 1], ['2026-12-01', 1, 0], ['2026-12-02', 1, 1]])
  assert.equal(at('2026-12-02T13:00:00Z', 'Asia/Kolkata').totals.currentStreak, 3)
  assert.equal(at('2026-12-02T13:00:00Z', 'UTC').totals.currentStreak, 1)
  // alive the next day, gone the day after
  assert.equal(at('2026-12-03T13:00:00Z', 'Asia/Kolkata').totals.currentStreak, 3)
  assert.deepEqual(at('2026-12-04T13:00:00Z', 'Asia/Kolkata').totals, { submissions: 3, activeDays: 3, maxStreak: 3, currentStreak: 0 })
  assert.equal(activityOf(events, { year: '2025', tz: 'UTC' }, new Date('2026-12-04T00:00:00Z')).to, '2025-12-31')
})

// Why: the API keeps 20 rows, and the day a problem was first solved must not move
test('local: keeps the last 20 submissions and the first pass', async () => {
  fresh({ 'syscode.v1.solved': '{"a":"2026-01-01T00:00:00.000Z"}' })
  for (let i = 0; i < 22; i++) await local.submitHld('a', {})
  assert.equal((await local.listSubmissions('a')).length, 20)
  assert.equal((await local.getProgress()).hldPassed.a, '2026-01-01T00:00:00.000Z')
  passes = false
  const answer = await local.submitHld('a', {})
  // a later fail does not undo a solved problem
  assert.deepEqual([answer.submission.passed, answer.hldDone], [false, true])
})

// Why: storage is untrusted and can be full; the verdict must still show, and a judge that fails must leave no trace
test('local: full or broken storage and a failing judge', async () => {
  fresh({ 'syscode.v1.subs.a': 'junk', 'syscode.v1.solved': '[]', 'syscode.v1.activity': '{}' })
  assert.equal((await local.submitHld('a', {})).saved, undefined)
  assert.equal((await local.listSubmissions('a')).length, 1)
  const storage = fresh()
  storage.setItem = () => {
    throw new Error('full')
  }
  const answer = await local.submitHld('a', {})
  assert.deepEqual([answer.saved, answer.result.verdict], [false, 'design_accepted'])
  const kept = fresh()
  local.useJudge(async () => {
    throw new BackendError({ status: 500, error: 'broke' })
  })
  await assert.rejects(local.submitHld('a', {}), { status: 500 })
  assert.equal(kept.data.size, 0)
})

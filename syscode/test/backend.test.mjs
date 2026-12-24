import test from 'node:test'
import assert from 'node:assert/strict'
import { BackendError } from '../src/backend/error.js'
import { activityOf } from '../src/backend/activity.js'
import * as local from '../src/backend/local.js'
import { FILE_LIMITS } from '../../frontend/src/problem/files.js'
import './alias.mjs'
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
const DRAWING = { parts: [{ id: 'n1', kind: 'client', caller: 'app' }], arrows: [] }
const OTHER = { parts: [...DRAWING.parts, { id: 'n2', kind: 'server' }], arrows: [] }
// the LLD judge's result, as a page's Python worker would answer it
const lldResult = (verdict = 'Accepted') => ({ verdict, testsVersion: 3, results: [{ title: 'a', status: verdict === 'Accepted' ? 'pass' : 'fail' }, { title: 'b', status: 'skip' }] })
const submitLld = (slug, drawing = DRAWING, verdict) => local.submitLld(slug, { drawing }, { run: async () => lldResult(verdict) })
const CODE = { language: 'python', files: { 'lld/n2/a.py': 'mine' }, notes: {} }

contract('local', local, () => fresh(), {
  passLld: (slug) => submitLld(slug),
  damage: (slug, doc) => localStorage.setItem(`syscode.v1.files.${slug}`, JSON.stringify({ doc, version: 1 })),
})

// Why: someone who solved HLD before hashes were kept must not be locked out of LLD
test('local: a problem solved before the gate kept hashes is open for any drawing', async () => {
  const storage = fresh({ 'syscode.v1.solved': '{"a":"2026-01-01T00:00:00.000Z"}' })
  assert.deepEqual(await local.askLldGate('a', OTHER), { open: true })
  // Why: from the first hash on, the gate knows which drawing passed
  await local.submitHld('a', DRAWING)
  assert.equal((await local.askLldGate('a', OTHER)).reason, 'design_changed')
  assert.equal(JSON.parse(storage.getItem('syscode.v1.passed.a')).length, 1)
})

// Why bounded and open on a failed write: the list must not grow for ever, nor say "changed" about a drawing that just passed
test('local: at most 20 passed drawings are kept, and a list that cannot be written is dropped', async () => {
  const storage = fresh()
  for (let i = 0; i < 22; i++) await local.submitHld('a', { parts: [{ id: `n${i}`, kind: 'server' }], arrows: [] })
  // the gate waits until the last hash is written
  await local.askLldGate('a', OTHER)
  assert.equal(JSON.parse(storage.getItem('syscode.v1.passed.a')).length, 20)
  const write = storage.setItem
  storage.setItem = (key, value) => {
    if (key.startsWith('syscode.v1.passed.')) throw new Error('full')
    write(key, value)
  }
  await local.submitHld('a', OTHER)
  assert.deepEqual(await local.askLldGate('a', OTHER), { open: true })
})

// Why: an LLD Submit counts for the streak and the tried mark like an HLD one, and only a pass counts as LLD solved
test('local: submitLld stores a row, an activity event and the first pass; a closed gate runs nothing', async () => {
  fresh()
  let ran = 0
  await assert.rejects(local.submitLld('a', { drawing: DRAWING }, { run: async () => ran++ }), { status: 409, error: 'Finish the HLD first' })
  await local.submitHld('a', DRAWING)
  await assert.rejects(local.submitLld('a', { drawing: OTHER }, { run: async () => ran++ }), (error) => error.status === 409 && error.body.reason === 'design_changed')
  assert.equal(ran, 0)
  const failed = await submitLld('a', DRAWING, 'Wrong Answer')
  assert.deepEqual([failed.submission.passed, failed.submission.testsVersion, failed.saved, (await local.getProgress()).lldPassed], [false, 3, undefined, {}])
  const first = await submitLld('a')
  await submitLld('a')
  assert.equal((await local.getProgress()).lldPassed.a, first.submission.createdAt)
  const rows = await local.listLldSubmissions('a')
  assert.deepEqual([rows.length, rows.at(-1).failed, rows.at(-1).ran], [3, ['a'], 1])
  assert.equal((await local.getActivity({ tz: 'UTC' })).totals.submissions, 4)
  for (let i = 0; i < 20; i++) await submitLld('a')
  assert.equal((await local.listLldSubmissions('a')).length, 20)
  // Why: a judge that fails must leave no trace
  const before = JSON.stringify([...localStorage.data])
  await assert.rejects(local.submitLld('a', { drawing: DRAWING }, { run: async () => Promise.reject(new BackendError({ status: 500, error: 'broke' })) }), { status: 500 })
  assert.equal(JSON.stringify([...localStorage.data]), before)
})

// Why: the browser is a visitor's only copy, so it takes what the server would refuse
test('local: code over the server’s limits is saved, a blocked save is reported', async () => {
  fresh()
  const big = { ...CODE, files: { 'lld/n2/a.py': 'x'.repeat(FILE_LIMITS.fileBytes + 1) } }
  await local.saveFiles('a', big, 0)
  assert.equal((await local.getFiles('a')).doc.files['lld/n2/a.py'].length, FILE_LIMITS.fileBytes + 1)
  useStorage(() => { throw new Error('blocked') })
  await assert.rejects(local.saveFiles('a', CODE, 0), { status: 507 })
})

// Why one browser with all kinds of work: a file is only safe if it carries, keeps and puts back each of them
const worked = async () => {
  const storage = fresh()
  await local.submitHld('a', DRAWING)
  await local.saveCanvas('a', { v: 1, nodes: [], groups: [], edges: [] }, 0)
  await local.saveFiles('a', CODE, 0)
  await submitLld('a')
  return storage
}

test('local: the progress file carries code and LLD work, and loading it replaces them', async () => {
  await worked()
  const text = await local.exportProgress()
  const file = JSON.parse(text)
  assert.deepEqual([file.format, Object.keys(file.code), Object.keys(file.lldSolved), file.lldSubmissions.a.length], [1, ['a'], ['a'], 1])
  const storage = fresh()
  await local.saveFiles('b', CODE, 0)
  const { file: summary, current } = await local.checkProgress(text)
  assert.deepEqual([summary.code, current.code, summary.submissions], [1, 1, 2])
  await local.importProgress(text)
  assert.deepEqual([(await local.getFiles('a')).doc, (await local.getFiles('b')).doc], [CODE, null])
  assert.ok((await local.getProgress()).lldPassed.a)
  assert.equal((await local.listLldSubmissions('a')).length, 1)
  assert.equal(storage.getItem('syscode.v1.passed.a'), null)
})

// Why: a file from before LLD says nothing about code, so it must not remove any
test('local: an old file leaves code, LLD marks and LLD submissions as they are, and clears the passed drawings', async () => {
  const storage = await worked()
  const { code, lldSolved, lldSubmissions, ...old } = JSON.parse(await local.exportProgress())
  const kept = () => ['files.a', 'lldSolved', 'lldSubs.a'].map((key) => storage.getItem(`syscode.v1.${key}`))
  const before = kept()
  const { file, current } = await local.checkProgress(JSON.stringify(old))
  assert.deepEqual([file.code, file.submissions], [current.code, current.submissions])
  await local.importProgress(JSON.stringify(old))
  assert.deepEqual(kept(), before)
  assert.equal(storage.getItem('syscode.v1.passed.a'), null)
})

// Why: loading half a file would replace good code with a part of it
test('local: a damaged code part refuses the whole file, and a full browser keeps what it had', async () => {
  const storage = await worked()
  const file = JSON.parse(await local.exportProgress())
  for (const bad of [{ code: { a: { version: 1, doc: { language: 'python', files: { 'lld/n2/a.py': 7 }, notes: {} } } } }, { code: [] }, { lldSolved: { a: 'x' } }, { lldSubmissions: { a: [{}] } }]) {
    await assert.rejects(local.importProgress(JSON.stringify({ ...file, ...bad })), { status: 400 })
  }
  const before = new Map(storage.data)
  const write = storage.setItem
  let writes = 0
  // the first write of the new code fails, the put-back succeeds
  storage.setItem = (key, value) => {
    if (key === 'syscode.v1.files.a' && writes++ === 0) throw new Error('full')
    write(key, value)
  }
  await assert.rejects(local.importProgress(JSON.stringify(file)), { status: 507 })
  assert.deepEqual(new Map([...storage.data].sort()), new Map([...before].sort()))
})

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

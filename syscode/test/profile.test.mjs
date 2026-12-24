import test from 'node:test'
import assert from 'node:assert/strict'
import { activityOf } from '../src/backend/activity.js'
import * as local from '../src/backend/local.js'
import { PROBLEMS } from '../src/data/problems.js'
import { PATH } from '../src/plan/plan.js'
import { profileStats, yearDays } from '../src/profile/stats.js'
import { statusOf } from '../src/progress.js'
import { fakeStorage, useStorage } from './fake-storage.mjs'

// Why real slugs: the counts are checked against the real list
const [a, b, c] = PROBLEMS.map((p) => p.slug)
const AT = '2026-12-20T10:00:00.000Z'
const sub = { id: 'x', createdAt: AT, title: 'Design Error', passed: false, ok: 1, ran: 2 }
const SEED = {
  'syscode.v1.solved': JSON.stringify({ [a]: AT, [b]: '2026-12-21T10:00:00.000Z', gone: AT }),
  'syscode.v1.tried': JSON.stringify({ [a]: AT, [c]: AT }),
  'syscode.v1.activity': JSON.stringify([{ at: AT, accepted: true }]),
  'syscode.v1.marks': JSON.stringify([c]),
  [`syscode.v1.notes.${a}`]: 'a note\nsecond line',
  [`syscode.v1.subs.${c}`]: JSON.stringify([sub]),
  [`syscode.v1.design.${a}`]: JSON.stringify({ doc: { v: 1, nodes: [], groups: [], edges: [] }, version: 2, updatedAt: AT }),
  'syscode.v1.layout': '{"x":30}',
}
const browser = (seed) => {
  const storage = fakeStorage(seed)
  useStorage(() => storage)
  return storage
}
const all = (storage) => Object.fromEntries([...storage.data].sort())

// Why: the profile must never count differently from the list and the plan
test('the numbers agree with the list for the same data', async () => {
  browser(SEED)
  const progress = await local.getProgress()
  const stats = profileStats(PROBLEMS, progress, await local.getActivity({ tz: 'UTC' }))
  // the list's own count (pages/Problems.jsx)
  const listed = PROBLEMS.reduce((n, p) => n + (p.slug in progress.hldPassed), 0)
  assert.equal(stats.solved.length, listed)
  assert.equal(stats.attempting, PROBLEMS.filter((p) => statusOf(p.slug, progress) === 'tried').length)
  assert.equal(stats.levels.reduce((n, [, done]) => n + done, 0), listed)
  assert.equal(stats.levels.reduce((n, [, , total]) => n + total, 0), PROBLEMS.length)
  assert.equal(stats.planDone, PROBLEMS.filter((p) => PATH.includes(p.number) && p.slug in progress.hldPassed).length)
  assert.deepEqual(stats.recent.map((p) => p.slug), [b, a])
  assert.deepEqual(stats.badges.map((x) => [x.id, x.earned, x.left]).slice(0, 2), [['first', true, 0], ['ten', false, 8]])
})

// Why: the file is the only copy a visitor can take with them
test('export then import gives the same data and leaves device settings alone', async () => {
  const source = browser(SEED)
  const text = await local.exportProgress()
  const target = browser({ 'syscode.v1.layout': '{"x":40}', 'syscode.v1.look': 'dark', 'syscode.v1.notes.other': 'old', other: 'renovate' })
  assert.deepEqual((await local.checkProgress(text)).current.notes, 1)
  await local.importProgress(text)
  assert.equal(target.getItem('syscode.v1.layout'), '{"x":40}')
  assert.equal(target.getItem('other'), 'renovate')
  assert.equal(target.getItem('syscode.v1.notes.other'), null)
  const again = JSON.parse(await local.exportProgress())
  // a loaded drawing gets a new version on purpose, so only its content must be the same
  const plain = (file) => ({ ...file, exportedAt: 0, designs: Object.fromEntries(Object.entries(file.designs).map(([slug, d]) => [slug, { ...d, version: 0 }])) })
  assert.deepEqual(plain(again), plain(JSON.parse(text)))
  assert.equal(target.getItem(`syscode.v1.notes.${a}`), source.getItem(`syscode.v1.notes.${a}`))
})

// Why: a tab that still holds the old drawing under the same number must get a conflict, not overwrite the loaded one
test('a loaded drawing never shares a version with an open tab', async () => {
  browser()
  for (let v = 0; v < 3; v++) await local.saveCanvas('one', { nodes: [v] }, v)
  const text = await local.exportProgress()
  browser()
  for (let v = 0; v < 3; v++) await local.saveCanvas('one', { nodes: ['mine'] }, v)
  await local.importProgress(text)
  await assert.rejects(local.saveCanvas('one', { nodes: ['mine'] }, 3), { status: 409 })
  assert.deepEqual((await local.getWorkspace('one')).doc, { nodes: [2] })
})

// Why: a refused file must cost nothing
test('bad and newer files are refused with a sentence and nothing changes', async () => {
  const storage = browser(SEED)
  const good = JSON.parse(await local.exportProgress())
  const before = all(storage)
  const bad = [
    ['not json', /not a syscode/],
    ['{"app":"other","format":1}', /not a syscode/],
    [JSON.stringify({ ...good, format: 2 }), /newer version/],
    [JSON.stringify({ ...good, solved: { [a]: 'junk' } }), /damaged/],
    [JSON.stringify({ ...good, notes: { '../look': 'x' } }), /damaged/],
    [JSON.stringify({ ...good, submissions: { [a]: [null] } }), /damaged/],
    [JSON.stringify({ ...good, marks: undefined }), /damaged/],
  ]
  for (const [text, error] of bad) {
    for (const work of [local.checkProgress, local.importProgress]) await assert.rejects(work(text), (e) => e.status === 400 && error.test(e.error))
    assert.deepEqual(all(storage), before)
  }
})

// Why: storage can fill up half way through a load
test('a storage that fills up during a load keeps the old data', async () => {
  const storage = browser(SEED)
  const text = await local.exportProgress()
  const before = all(storage)
  const set = storage.setItem
  let left = 3
  storage.setItem = (key, value) => {
    if (left-- === 0) throw new Error('full')
    set(key, value)
  }
  await assert.rejects(local.importProgress(text), { status: 507 })
  assert.deepEqual(all(storage), before)
})

// Why: a streak and the map must run across New Year
test('streaks and the year map cross a year end', () => {
  const events = ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'].map((day) => ({ at: `${day}T12:00:00.000Z`, accepted: true }))
  const activity = activityOf(events, { tz: 'UTC' }, new Date('2027-01-02T20:00:00.000Z'))
  assert.deepEqual([activity.totals.currentStreak, activity.totals.maxStreak], [4, 4])
  const days = yearDays(activity)
  assert.equal(days.length, 365)
  assert.deepEqual(days.slice(-3).map((d) => [d.date, d.accepted]), [['2026-12-31', 1], ['2027-01-01', 1], ['2027-01-02', 1]])
})

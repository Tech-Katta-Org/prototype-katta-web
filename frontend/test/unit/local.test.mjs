import test from 'node:test'
import assert from 'node:assert/strict'
import { markSaved, mergeDrafts, purgeUserRecords, usableRecord } from '../../src/problem/local.js'

// a minimal localStorage stand-in with the same key/length/getItem/removeItem surface
const fakeStorage = (entries) => {
  const map = new Map(Object.entries(entries))
  return {
    get length() { return map.size },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    removeItem: (k) => map.delete(k),
    keys: () => [...map.keys()],
  }
}
const rec = (user) => JSON.stringify({ v: 1, user, canvas: null, answer: 'x' })

test('an account record is usable only by its own account, never signed out', () => {
  assert.equal(usableRecord({ user: 'u1' }, null), null)
  assert.ok(usableRecord({ user: 'u1' }, 'u1'))
  assert.equal(usableRecord({ user: 'u2' }, 'u1'), null)
  assert.equal(usableRecord({ user: null }, 'u1'), null)
  assert.equal(usableRecord(null, 'u1'), null)
})

test('purge removes every record stamped with that account and keeps the rest', () => {
  const s = fakeStorage({
    'tk:problem:a': rec('u1'),
    'tk:problem:b': rec('u1'),
    'tk:problem:c:anon': rec(null), // a signed-out draft (its own key) stays
    'tk:problem:d': rec('u2'), // another account's stays (its own sign-out removes it)
    'tk:problem:e': 'not json', // unreadable: left alone
    'other:key': rec('u1'), // not ours
  })
  assert.equal(purgeUserRecords('u1', s), 2)
  assert.deepEqual(s.keys().sort(), ['other:key', 'tk:problem:c:anon', 'tk:problem:d', 'tk:problem:e'])
  assert.equal(purgeUserRecords(null, s), 0)
})

const account = (over = {}) => ({ user: 'u1', canvas: { v: 1 }, answer: 'acct', edited: { canvas: false, answer: false }, canvasVersion: 4, answerVersion: 2, canvasBase: 'cb', answerBase: 'ab', ...over })
const anon = (over = {}) => ({ user: null, canvas: { v: 1, anon: true }, answer: 'anon', edited: { canvas: true, answer: true }, canvasVersion: 0, answerVersion: 0, canvasBase: '', answerBase: '', ...over })

test('draft overlay: a half the account edited keeps the account\'s copy; other halves take the signed-out draft', () => {
  const m = mergeDrafts(account({ edited: { canvas: false, answer: true } }), anon(), true)
  assert.equal(m.answer, 'acct') // the account's unsynced answer is not replaced
  assert.equal(m.edited.answer, true)
  assert.equal(m.versions.answer, 2)
  assert.equal(m.bases.answer, 'ab')
  assert.deepEqual(m.canvas, { v: 1, anon: true }) // the canvas the account did not edit takes the draft
  assert.deepEqual([m.edited.canvas, m.versions.canvas, m.bases.canvas], [true, 0, ''])
})

test('draft overlay: an unedited draft half changes nothing, and signed out the draft is all there is', () => {
  const m = mergeDrafts(account(), anon({ edited: { canvas: false, answer: false } }), true)
  assert.equal(m.answer, 'acct')
  assert.equal(m.versions.answer, 2)
  const out = mergeDrafts(null, anon(), false)
  assert.deepEqual([out.answer, out.edited.answer, out.versions.answer], ['anon', true, 0])
  assert.deepEqual(mergeDrafts(null, null, true).edited, { canvas: false, answer: false })
})

test('a late save updates the stored version and marker only while the stored content is still what was saved', () => {
  const rec = account({ answer: 'hello', edited: { canvas: false, answer: true }, answerVersion: 2, answerBase: 'old' })
  const next = markSaved(rec, 'u1', 'answer', 3, 'hello', 'hello')
  assert.deepEqual([next.answerVersion, next.answerBase, next.edited.answer, next.answer], [3, 'hello', false, 'hello'])
  // the content moved on (a remounted page typed more): leave the record alone
  assert.equal(markSaved(rec, 'u1', 'answer', 3, 'hello', 'hello!'), null)
  // someone else's or no record
  assert.equal(markSaved(rec, 'u2', 'answer', 3, 'hello', 'hello'), null)
  assert.equal(markSaved(null, 'u1', 'answer', 3, 'hello', 'hello'), null)
})

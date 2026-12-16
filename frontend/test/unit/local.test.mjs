import test from 'node:test'
import assert from 'node:assert/strict'
import { markSaved, mergeDrafts, remainingDraft, purgeUserRecords, usableRecord } from '../../src/problem/local.js'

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

test('a late save updates the stored version and marker only while the stored content is still what was sent', () => {
  const rec = account({ answer: 'hello', edited: { canvas: false, answer: true }, answerVersion: 2, answerBase: 'old' })
  const saved = (over) => ({ version: 3, sent: 'hello', saved: 'hello', value: 'hello', ...over })
  const next = markSaved(rec, 'u1', 'answer', saved(), 'hello')
  assert.deepEqual([next.answerVersion, next.answerBase, next.edited.answer, next.answer], [3, 'hello', false, 'hello'])
  // the content moved on (a remounted page typed more): leave the record alone
  assert.equal(markSaved(rec, 'u1', 'answer', saved(), 'hello!'), null)
  // someone else's or no record
  assert.equal(markSaved(rec, 'u2', 'answer', saved(), 'hello'), null)
  assert.equal(markSaved(null, 'u1', 'answer', saved(), 'hello'), null)
})

test('a late save the server rewrote still lands: the stored copy is what was sent, so it takes the server\'s value as content', () => {
  const rec = account({ answer: 'a  ', edited: { canvas: false, answer: true }, answerVersion: 2, answerBase: 'old' })
  // sent 'a  ', the server kept 'a': comparing with the saved text would call this "moved on" and leave a false conflict for next visit
  const next = markSaved(rec, 'u1', 'answer', { version: 3, sent: 'a  ', saved: 'a', value: 'a' }, 'a  ')
  assert.deepEqual([next.answer, next.answerBase, next.answerVersion, next.edited.answer], ['a', 'a', 3, false])
  // had the page typed more since, the stored text is not what was sent and nothing is written
  assert.equal(markSaved(rec, 'u1', 'answer', { version: 3, sent: 'a  ', saved: 'a', value: 'a' }, 'a  b'), null)
})

test('draft overlay reports which halves of the signed-out draft it took', () => {
  // the account's unsynced answer is kept, so the draft's answer was NOT taken and must not be thrown away
  const m = mergeDrafts(account({ edited: { canvas: false, answer: true } }), anon(), true)
  assert.deepEqual(m.took, { canvas: true, answer: false })
  // an unedited draft half is skipped too, but there is nothing in it to lose
  assert.deepEqual(mergeDrafts(account(), anon({ edited: { canvas: false, answer: true } }), true).took, { canvas: false, answer: true })
  // signed out the draft is all there is; no draft takes nothing
  assert.deepEqual(mergeDrafts(null, anon(), false).took, { canvas: true, answer: true })
  assert.deepEqual(mergeDrafts(account(), null, true).took, { canvas: false, answer: false })
})

test('a partly merged signed-out draft keeps only the halves that were skipped, marked as the only ones still edited', () => {
  // the account has its own unsynced answer, so the draft's answer was skipped; its canvas was taken
  const merged = mergeDrafts(account({ edited: { canvas: false, answer: true } }), anon(), true)
  const left = remainingDraft(anon(), merged.took)
  assert.deepEqual(left.edited, { canvas: false, answer: true }) // the taken canvas must not be laid over the account again
  assert.equal(left.answer, 'anon') // the skipped half's content is kept
  // a later load, once the account's answer is synced, takes the answer and nothing else
  const later = mergeDrafts(account({ canvas: { v: 1, anon: true } }), left, true)
  assert.deepEqual(later.took, { canvas: false, answer: true })
  assert.equal(later.answer, 'anon')
})

test('nothing is left of the draft when every half it edited was taken, or when it edited nothing', () => {
  assert.equal(remainingDraft(anon(), mergeDrafts(account(), anon(), true).took), null)
  const d = anon({ edited: { canvas: true, answer: false } })
  assert.equal(remainingDraft(d, mergeDrafts(account({ edited: { canvas: false, answer: true } }), d, true).took), null)
  assert.equal(remainingDraft(null, { canvas: false, answer: false }), null)
})

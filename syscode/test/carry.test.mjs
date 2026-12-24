// Why: a reader's only copy of a drawing may be in the browser, so the move between addresses must never replace or lose one
import test from 'node:test'
import assert from 'node:assert/strict'
import { DONE, takeOver } from '../src/backend/carry.js'

// Why hand-made: the size limit and the order of writes must be visible to the test
const storage = (start = {}, room = Infinity) => {
  const map = new Map(Object.entries(start))
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => { if (v.length > room) throw new Error('full'); map.set(k, v) } }
}

test('work of the old address arrives, and what is here already stays', () => {
  const here = storage({ 'syscode.v1.notes.a': 'new' })
  assert.deepEqual(takeOver([['syscode.v1.notes.a', 'old'], ['syscode.v1.notes.b', 'old b']], here), { added: 1, kept: 1, full: false })
  assert.equal(here.getItem('syscode.v1.notes.a'), 'new')
  assert.equal(here.getItem('syscode.v1.notes.b'), 'old b')
  assert.equal(here.getItem(DONE), '1')
})

// Why: "could not read" and "too full" must be tried again on the next visit, or the work is lost without a word
test('an unreadable old address and a full browser leave no mark', () => {
  const here = storage()
  takeOver(null, here)
  assert.equal(here.getItem(DONE), null)
  const small = storage({}, 5)
  assert.deepEqual(takeOver([['syscode.v1.design.a', 'a long drawing'], ['syscode.v1.notes.b', 'b']], small), { added: 1, kept: 0, full: true })
  assert.equal(small.getItem(DONE), null)
})

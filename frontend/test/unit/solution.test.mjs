// What outlives the old Solution tab: the browser records it kept must still go with a sign-out and with Start over, and the stored workspace record still reads its
// fromSolution mark. No browser and no server: storage is passed in.
import test from 'node:test'
import assert from 'node:assert/strict'
import { normalise } from '../../src/canvas/doc.js'
import { purgeUserRecords, readLocal } from '../../src/problem/local.js'
import { KEY_PREFIX, clearSnapshot, readSnapshot } from '../../src/problem/solution.js'

// a minimal localStorage stand-in with the surface the modules use
const fakeStorage = (entries = {}) => {
  const map = new Map(Object.entries(entries))
  return {
    get length() { return map.size },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    keys: () => [...map.keys()],
  }
}
// the keys as earlier visits wrote them; nothing writes them any more
const openKey = (slug) => `${KEY_PREFIX}open:${slug}`
const snapKey = (user, slug) => `${KEY_PREFIX}snap:${user}:${slug}`
const record = (user) => JSON.stringify({ user })
const node = (id) => ({ id, component: 'server', pos: [0, 0, 0] })

// Intent: a shared device: signing out removes this reader's time and snapshot with their workspace records, and leaves another reader's alone
test('sign-out purge removes the reader\'s solution records (time and snapshot) and keeps others\'', () => {
  const s = fakeStorage({ [openKey('a')]: record('u1'), [snapKey('u1', 'a')]: record('u1'), [openKey('b')]: record('u2') })
  assert.equal(purgeUserRecords('u1', s), 2)
  assert.deepEqual(s.keys(), [openKey('b')])
})

// Intent: Start over clears the reader's copy of their own design for this problem, and only that one; blocked storage is not an error
test('clearSnapshot removes one reader\'s snapshot of one problem', () => {
  const s = fakeStorage({ [snapKey('u1', 'p')]: record('u1'), [snapKey('u2', 'p')]: record('u2'), [snapKey('u1', 'q')]: record('u1') })
  clearSnapshot('p', 'u1', s)
  assert.deepEqual(s.keys(), [snapKey('u2', 'p'), snapKey('u1', 'q')])
  assert.doesNotThrow(() => clearSnapshot('p', 'u1', null))
})

// Intent: the flag is stored in the workspace record and read back as exactly true; a record without it, or with a truthy non-true value, is "no"
test('the stored workspace record carries fromSolution, true only when it is exactly true', () => {
  const rec = (extra) => fakeStorage({ 'tk:problem:p': JSON.stringify({ v: 1, user: 'u1', canvas: null, answer: '', ...extra }) })
  assert.equal(readLocal('p', false, rec({ fromSolution: true })).fromSolution, true)
  assert.equal(readLocal('p', false, rec({})).fromSolution, false)
  assert.equal(readLocal('p', false, rec({ fromSolution: 'yes' })).fromSolution, false)
  assert.equal(readLocal('p', false, rec({ fromSolution: 1 })).fromSolution, false)
})

test('a normalised canvas from the server keeps its parts and has no camera, so the editor fits the picture', () => {
  const n = normalise({ v: 1, nodes: [node('a')], groups: [], edges: [] })
  assert.equal(n.view, undefined)
  assert.equal(n.nodes.length, 1)
})

// Why: the old Copy to Canvas left its snapshot behind after a restore. Read as "the solution is in use", it would let the reader's own design be replaced without a copy
test('a snapshot of the old Copy to Canvas is never taken for a kept design', () => {
  const s = fakeStorage({ [snapKey('u1', 'p')]: JSON.stringify({ user: 'u1', canvas: {}, files: {} }) })
  assert.equal(readSnapshot('p', 'u1', s), null)
})

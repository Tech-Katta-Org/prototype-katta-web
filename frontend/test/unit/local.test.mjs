import test from 'node:test'
import assert from 'node:assert/strict'
import { purgeUserRecords, usableRecord } from '../../src/problem/local.js'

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

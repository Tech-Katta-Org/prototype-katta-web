// The one rule of submit.js that reads the server's stored marks (FRONTEND.md 7.3, JUDGE.md 9.2): no React and no server.
import test from 'node:test'
import assert from 'node:assert/strict'
import { acceptedMap, mergeAccepted } from '../../src/problem/submit.js'

// Intent: an Accepted problem reads as solved wherever the ticks are read, with the word kept; unticking never removes it; other problems are untouched
test('Accepted marks merge into the ticks without losing either', () => {
  const merged = mergeAccepted({ a: { status: 'attempted', at: 't1' }, b: { status: 'solved', at: 't2' } }, { a: 'T9', c: 'T8' })
  assert.deepEqual(merged.a, { status: 'solved', at: 't1', accepted: true })
  assert.deepEqual(merged.b, { status: 'solved', at: 't2' })
  assert.deepEqual(merged.c, { status: 'solved', at: 'T8', accepted: true })
  assert.deepEqual(acceptedMap(undefined), {})
  assert.deepEqual(acceptedMap([1]), {})
  assert.deepEqual(acceptedMap({ x: 'T' }), { x: 'T' })
})

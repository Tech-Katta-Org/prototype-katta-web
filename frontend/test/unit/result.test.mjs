// The canvas overlay's one rule (src/problem/result.js): which figures the Traffic view draws.
import test from 'node:test'
import assert from 'node:assert/strict'
import { drawnOverlay } from '../../src/problem/result.js'

// Intent: with Traffic on the parts take their measured load's colours, and an overlay with no load figures is drawn as it is
test('Traffic swaps in the load figures only when the overlay has them', () => {
  const o = { nodes: { b: { status: 'overloaded' } }, traffic: { nodes: { b: { status: 'hot' } } } }
  assert.equal(drawnOverlay(o, true).nodes.b.status, 'hot')
  assert.equal(drawnOverlay(o, false), o)
  assert.equal(drawnOverlay(null, true), null)
  const bare = { nodes: {}, traffic: null }
  assert.equal(drawnOverlay(bare, true), bare)
})

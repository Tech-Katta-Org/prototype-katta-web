// why: the 2D arrowhead was made bigger after feedback that arrows were hard to see; these pin the two things that make it look right:
// the tip stays on the part's edge and the line stops at the head's base (so no square line end pokes out beside the tip).
import test from 'node:test'
import assert from 'node:assert/strict'
import { arrowHead } from '../../src/canvas/geometry.js'

// why: a long horizontal arrow is the plain case: base 1.5 back from the tip, 0.9 wide, tip unchanged
test('arrowHead: the line stops at the base and the tip stays on the edge', () => {
  const h = arrowHead({ x1: 0, z1: 0, x2: 10, z2: 0 })
  assert.equal(h.x2, 8.5)
  assert.equal(h.z2, 0)
  assert.equal(h.points, '10,0 8.5,0.45 8.5,-0.45')
})

// why: a very short arrow must keep some line before its head, or it reads as a lone triangle
test('arrowHead: a short arrow keeps part of its line and a smaller head', () => {
  const h = arrowHead({ x1: 0, z1: 0, x2: 0, z2: 1 })
  assert.ok(Math.abs(h.z2 - 0.4) < 1e-9)
  const [, b1, b2] = h.points.split(' ').map((p) => p.split(',').map(Number))
  assert.ok(Math.abs(b1[0] - b2[0]) < 0.9)
})

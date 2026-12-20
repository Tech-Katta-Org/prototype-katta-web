// What a first-time reader meets on the canvas (first-user test, pain 8): the view comes to a part added out of sight, and only then. Pure rules, no browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_VIEW, partInView, pointInView } from '../../src/canvas/geometry.js'

const size = { w: 1000, h: 600 }
// the default view at the design size: 20 px per world unit, centred on the origin
const view = { ...DEFAULT_VIEW, target: [0, 0, 0], dist: 30 }

// why: the view is only moved for a part the reader cannot see
test('a part inside the drawing area is in view; one past the edge is not', () => {
  assert.equal(partInView(view, size, [0, 0, 0]), true)
  assert.equal(partInView(view, size, [20, 0, 10]), true)
  // 60 units right is 1200 px from the middle: off the area
  assert.equal(partInView(view, size, [60, 0, 0]), false)
  assert.equal(partInView(view, size, [0, 0, -40]), false)
})

// why: a part half under the edge cannot be read, so it counts as out of sight
test('a part only partly inside counts as outside, and so does an unmeasured area', () => {
  // the box is 6 wide: centre 24 units right = 480 px from the middle, its right edge 60 px further, past the half width 500
  assert.equal(partInView(view, size, [24, 0, 0]), false)
  assert.equal(partInView(view, size, [21, 0, 0]), true)
  assert.equal(partInView(view, { w: 0, h: 0 }, [0, 0, 0]), false)
  assert.equal(partInView(null, size, [0, 0, 0]), false)
})

// why: the check must follow the camera, not the document origin
test('the camera follows: moving the view target moves what is in sight', () => {
  const moved = { ...view, target: [60, 0, 0] }
  assert.equal(partInView(moved, size, [60, 0, 0]), true)
  assert.equal(partInView(moved, size, [0, 0, 0]), false)
})

// why: the 3D view checks a screen point from the engine, with a margin from the edges
test('3D: a screen point inside the area (and not at the very edge) is in view; null means the part is not drawn', () => {
  assert.equal(pointInView([500, 300], size), true)
  assert.equal(pointInView([5, 300], size), false)
  assert.equal(pointInView([500, 590], size), false)
  assert.equal(pointInView(null, size), false)
})

// why: after Start over the reader must be told what they are now looking at, and the line must match the canvas
test('Start over says what is on the canvas now', async () => {
  const { startOverNote } = await import('../../src/problem/kit.js')
  assert.match(startOverNote(true), /^Started over\. Only the callers are on the canvas/)
  assert.match(startOverNote(false), /^Started over\. Your canvas, answer and code are cleared\.$/)
})

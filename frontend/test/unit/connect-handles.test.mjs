// connect handles: the shared rule for Miro-style connecting (handle positions, magnetic target), pure so 2D and 3D behave the same. FRONTEND.md 5.4.
import test from 'node:test'
import assert from 'node:assert/strict'
import { HANDLE_HIT, HANDLE_HIT_TOUCH, HANDLE_OFFSET, SNAP_MARGIN, facingPoint, handlePoints, hitSize, snapTarget } from '../../src/canvas/connect.js'

const box = (id, x0, y0, x1, y1) => ({ id, x0, y0, x1, y1 })
const out = () => ({ id: null, self: false, x: 0, y: 0 })

// why: the owner asked for 24 px (44 on touch) hit areas whatever the zoom; the numbers are the contract
test('hit areas are 24 px for a mouse and 44 px for a finger', () => {
  assert.equal(hitSize(false), 24)
  assert.equal(hitSize(true), 44)
  assert.equal(HANDLE_HIT, 24)
  assert.equal(HANDLE_HIT_TOUCH, 44)
})

// why: four handles in a fixed order, each on the middle of its side and pushed outward, so a part can be left from any side
test('handlePoints gives N, E, S, W at the middle of each side, pushed outward', () => {
  const [n, e, s, w] = handlePoints(box('a', 100, 200, 160, 240))
  assert.deepEqual([n.side, e.side, s.side, w.side], ['n', 'e', 's', 'w'])
  assert.deepEqual([n.x, n.y], [130, 200 - HANDLE_OFFSET])
  assert.deepEqual([e.x, e.y], [160 + HANDLE_OFFSET, 220])
  assert.deepEqual([s.x, s.y], [130, 240 + HANDLE_OFFSET])
  assert.deepEqual([w.x, w.y], [100 - HANDLE_OFFSET, 220])
})

// why: the arrow lands on the side that faces where it comes from, not on a far side it would have to cross the part to reach
test('facingPoint picks the side facing the point', () => {
  const r = box('a', 100, 100, 200, 140)
  assert.deepEqual({ ...facingPoint(r, 400, 120, {}) }, { x: 200, y: 120 })
  assert.deepEqual({ ...facingPoint(r, -50, 120, {}) }, { x: 100, y: 120 })
  assert.deepEqual({ ...facingPoint(r, 150, 400, {}) }, { x: 150, y: 140 })
  assert.deepEqual({ ...facingPoint(r, 150, -400, {}) }, { x: 150, y: 100 })
})

// why: the release does not have to land exactly in the target: this is the reported difficulty
test('a pointer just outside a part, within the margin, still snaps to it', () => {
  const rects = [box('a', 0, 0, 60, 30), box('b', 200, 0, 260, 30)]
  const t = snapTarget(rects, 2, 200 - SNAP_MARGIN + 1, 15, SNAP_MARGIN, 'a', 60, 15, out())
  assert.equal(t.id, 'b')
  assert.equal(t.self, false)
  // snapped to the side of b that faces the start
  assert.deepEqual([t.x, t.y], [200, 15])
})

// why: past the margin the release is on empty floor, which cancels instead of connecting to a far part
test('a pointer beyond the margin is over nothing', () => {
  const rects = [box('a', 0, 0, 60, 30), box('b', 200, 0, 260, 30)]
  assert.equal(snapTarget(rects, 2, 200 - SNAP_MARGIN - 1, 15, SNAP_MARGIN, 'a', 60, 15, out()), null)
})

// why: with two parts in reach, the one the pointer is actually over must win over a neighbour that only shares the margin
test('of several parts in reach the nearest wins', () => {
  const rects = [box('a', 0, 0, 40, 30), box('b', 50, 0, 90, 30), box('c', 100, 0, 140, 30)]
  assert.equal(snapTarget(rects, 3, 85, 15, SNAP_MARGIN, 'a', 0, 0, out()).id, 'b')
  assert.equal(snapTarget(rects, 3, 96, 15, SNAP_MARGIN, 'a', 0, 0, out()).id, 'c')
})

// why: two boxes overlapping the pointer are both at distance 0; the one whose centre is closer is the one meant
test('on a tie the closer centre wins', () => {
  const rects = [box('a', 0, 0, 100, 100), box('b', 40, 40, 140, 140)]
  assert.equal(snapTarget(rects, 2, 110, 110, SNAP_MARGIN, 'z', 0, 0, out()).id, 'b')
  assert.equal(snapTarget(rects, 2, 30, 30, SNAP_MARGIN, 'z', 0, 0, out()).id, 'a')
})

// why: the arrow starts at the source's own edge, so the source must never be the magnet; but a release truly inside it is reported so the app can say it cannot connect to itself
test('the source part is not a magnet, only reported when the pointer is inside it', () => {
  const rects = [box('a', 0, 0, 60, 30)]
  assert.equal(snapTarget(rects, 1, 66, 15, SNAP_MARGIN, 'a', 66, 15, out()), null)
  const t = snapTarget(rects, 1, 30, 15, SNAP_MARGIN, 'a', 66, 15, out())
  assert.equal(t.self, true)
  assert.equal(t.id, 'a')
})

// why: the caller reuses one array across pointer moves, so only the first `count` entries are live
test('entries past count are ignored', () => {
  const rects = [box('a', 0, 0, 60, 30), box('stale', 100, 0, 160, 30)]
  assert.equal(snapTarget(rects, 1, 120, 15, SNAP_MARGIN, 'a', 0, 0, out()), null)
})

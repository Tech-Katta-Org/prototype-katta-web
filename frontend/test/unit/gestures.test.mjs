// gestures: the two-finger maths shared by the 3D and 2D canvas (pinch zoom, two-finger pan), and how each view turns it into a camera. Pure: no browser, no engine.
import test from 'node:test'
import assert from 'node:assert/strict'
import { midpoint, pinchStep, span } from '../../src/canvas/gestures.js'
import { panCamera, zoomCamera } from '../../src/canvas/scene3d.js'
import { DEFAULT_VIEW, panBy, toWorld, zoomAt } from '../../src/canvas/geometry.js'

const P = (x, y) => ({ x, y })
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} is not within ${eps} of ${b}`)

// why: the midpoint is the pan and the zoom centre; a wrong one makes the picture slide while pinching in place
test('midpoint and span of two fingers', () => {
  assert.deepEqual(midpoint(P(0, 0), P(10, 20)), P(5, 10))
  near(span(P(0, 0), P(3, 4)), 5)
})

// why: a pinch OUT (fingers apart) must zoom IN, i.e. shrink the camera distance, the same sign as a wheel scrolled up
test('fingers moving apart give a factor below 1 (closer), together a factor above 1 (farther)', () => {
  const apart = pinchStep([P(100, 100), P(200, 100)], [P(50, 100), P(250, 100)])
  near(apart.factor, 0.5)
  const together = pinchStep([P(50, 100), P(250, 100)], [P(100, 100), P(200, 100)])
  near(together.factor, 2)
})

// why: both fingers moving the same way is a pan only; if it also zoomed, a two-finger drag would breathe the picture in and out
test('two fingers moving together pan by the midpoint and do not zoom', () => {
  const s = pinchStep([P(100, 100), P(200, 100)], [P(130, 80), P(230, 80)])
  near(s.factor, 1)
  near(s.dx, 30)
  near(s.dy, -20)
  assert.deepEqual(s.mid, P(180, 80))
})

// why: one finger of the pair moving is how the browser reports it (one pointermove per finger), and the midpoint then moves by half that finger's step
test('one finger of the pair moving moves the midpoint by half and zooms by the new span', () => {
  const s = pinchStep([P(100, 100), P(200, 100)], [P(100, 100), P(300, 100)])
  near(s.dx, 50)
  near(s.dy, 0)
  near(s.factor, 0.5)
})

// why: two fingers almost on top of each other have a span near 0, and the ratio of spans would throw the zoom to its limit
test('a pinch that starts (or ends) with the fingers touching does not zoom', () => {
  assert.equal(pinchStep([P(100, 100), P(101, 100)], [P(50, 100), P(250, 100)]).factor, 1)
  assert.equal(pinchStep([P(50, 100), P(250, 100)], [P(100, 100), P(100, 100)]).factor, 1)
})

// why: the factor goes straight into zoomCamera; a pinch out must bring the 3D camera closer, and by exactly the ratio
test('3D: a pinch out brings the camera closer by the finger ratio', () => {
  const cam = { t: [0, 0], dist: 40, az: 0, el: 50 }
  const s = pinchStep([P(100, 100), P(200, 100)], [P(50, 100), P(250, 100)])
  near(zoomCamera(cam, s.factor).dist, 20)
})

// why: the 3D two-finger drag pans the floor with the fingers, the same as the one-finger drag of the mouse
test('3D: a two-finger drag moves the target the way panCamera does for the midpoint step', () => {
  const cam = { t: [0, 0], dist: 40, az: 0, el: 50 }
  const s = pinchStep([P(100, 100), P(200, 100)], [P(130, 100), P(230, 100)])
  const out = panCamera(cam, s.dx, s.dy, { w: 400, h: 400 })
  assert.ok(out.t[0] < 0, 'dragging right moves the target left so the floor follows the fingers')
  near(out.dist, 40)
})

// why: the 2D pinch keeps the world point under the fingers' midpoint still, which is what makes it feel like a map and not a zoom about the centre
test('2D: pinch zoom keeps the world point under the midpoint fixed, and a pan moves the picture with the fingers', () => {
  const size = { w: 400, h: 300 }
  const view = { ...DEFAULT_VIEW, target: [5, 0, 7] }
  const s = pinchStep([P(150, 150), P(250, 150)], [P(100, 150), P(300, 150)])
  const before = toWorld(view, size, s.mid.x, s.mid.y)
  const zoomed = zoomAt(view, size, s.mid.x, s.mid.y, s.factor)
  assert.ok(zoomed.dist < view.dist, 'a pinch out zooms in')
  const after = toWorld(zoomed, size, s.mid.x, s.mid.y)
  near(after[0], before[0], 1e-6)
  near(after[1], before[1], 1e-6)
  const panned = panBy(view, 20, -10)
  assert.ok(panned.target[0] < view.target[0] && panned.target[2] > view.target[2])
})

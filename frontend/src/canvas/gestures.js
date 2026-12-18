// gestures: the maths of a two-finger touch on the canvas (pinch zoom and two-finger pan), shared by the 3D and the 2D view. Pure, so the numbers are unit-tested
// and each view only forwards what its fingers did to its own zoom and pan functions (scene3d.js, geometry.js).

// Why a floor on the distance: two fingers almost on top of each other make the ratio of distances explode, so a pinch that starts there would fling the zoom to the limit.
const MIN_SPAN = 8

// The midpoint of two touch points, which is the one point a two-finger gesture pans and zooms about.
export const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

// The distance between two touch points, which is the pinch's "size".
export const span = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

// What two fingers did between two moments: `before` and `after` are each [pointA, pointB] in pixels (the same finger in the same slot).
// Returns { factor, dx, dy, mid }:
//   factor: the multiplier for the camera DISTANCE (fingers apart means closer, so it is before / after), the same convention as the wheel's factor in zoomCamera and zoomAt
//   dx, dy: how far the midpoint moved, which is the pan in pixels (the picture follows the fingers)
//   mid:    the midpoint after the move, the point a 2D zoom keeps still under the fingers
// Why one function: pinch and pan arrive together in one finger movement, and computing both from the same two snapshots keeps them from fighting each other.
// Why a factor of 1 for a tiny span: see MIN_SPAN; a pinch needs two fingers apart to mean anything.
export const pinchStep = (before, after) => {
  const s0 = span(before[0], before[1])
  const s1 = span(after[0], after[1])
  const m0 = midpoint(before[0], before[1])
  const m1 = midpoint(after[0], after[1])
  const factor = s0 >= MIN_SPAN && s1 >= MIN_SPAN ? s0 / s1 : 1
  return { factor, dx: m1.x - m0.x, dy: m1.y - m0.y, mid: m1 }
}

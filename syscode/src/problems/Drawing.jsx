// Why this picture: the strip still shows what the product is while 3D loads, or where it cannot run; it is never a solution.
// Why computed from the same design as the 3D banner: the two then cannot drift apart.
import { NEUTRAL } from './neutral.js'

// the 3D view's own scale from document to scene units (scene/view.js)
const SCALE = 0.6
// Why these two: the camera's 45 degree turn and 30 degree tilt, so the lines land where the solids do
const FLAT = Math.SQRT1_2
const LIFT = Math.sqrt(3) / 2
// pixels of the viewBox per scene unit; only rounding depends on it, the line weight does not scale
const U = 30
const at = (x, y, z) => [(x - z) * FLAT * U, ((x + z) * FLAT * 0.5 - y * LIFT) * U]
const n = (v) => v.toFixed(1)
const d = (points, close = true) => `M${points.map((p) => p.map(n).join(' ')).join('L')}${close ? 'Z' : ''}`

// Why filled faces: an upright block's two seen sides and top then hide what is behind them
function box(x, z, w, deep, y, h) {
  const [x0, x1, z0, z1] = [x - w / 2, x + w / 2, z - deep / 2, z + deep / 2]
  return [
    d([at(x0, y, z1), at(x1, y, z1), at(x1, y + h, z1), at(x0, y + h, z1)]),
    d([at(x1, y, z1), at(x1, y, z0), at(x1, y + h, z0), at(x1, y + h, z1)]),
    d([at(x0, y + h, z0), at(x1, y + h, z0), at(x1, y + h, z1), at(x0, y + h, z1)]),
  ]
}
// Why ellipses: at this tilt a circle is seen half as high as wide
function drum(x, z, top, bottom, y, h) {
  const [ax, ay] = at(x, y + h, z)
  const [bx, by] = at(x, y, z)
  const [t, b] = [top * U, bottom * U]
  return [
    `M${n(ax - t)} ${n(ay)}L${n(bx - b)} ${n(by)}A${n(b)} ${n(b / 2)} 0 0 0 ${n(bx + b)} ${n(by)}L${n(ax + t)} ${n(ay)}`,
    `M${n(ax - t)} ${n(ay)}a${n(t)} ${n(t / 2)} 0 1 0 ${n(2 * t)} 0a${n(t)} ${n(t / 2)} 0 1 0 ${n(-2 * t)} 0Z`,
  ]
}
// the globe of an edge service: a ball on a foot, with one meridian and the equator
function globe(x, z) {
  const [cx, cy] = at(x, 0.95, z)
  const r = 0.6 * U
  const ring = (rx, ry) => `M${n(cx - rx)} ${n(cy)}a${n(rx)} ${n(ry)} 0 1 0 ${n(2 * rx)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-2 * rx)} 0Z`
  return [...drum(x, z, 0.42, 0.5, 0, 0.14), ring(r, r), ring(r, r / 2), ring(r / 2, r)]
}

// lines lying on a face, as the channels of a balancer or the teeth of a wheel
const lines = (y, points) => d(points.map(([i, j]) => at(i, y, j)), false)
const wheel = (x, z, r, y) => d(Array.from({ length: 32 }, (_, i) => {
  const reach = i % 4 < 2 ? r : r * 0.8
  return at(x + reach * Math.cos((i / 32) * Math.PI * 2), y, z + reach * Math.sin((i / 32) * Math.PI * 2))
}))

// one outline per component of the design: the shapes of scene/shapes.js with only what says which is which
const SHAPE = {
  client: (x, z) => [...box(x, z + 0.14, 1.56, 1.06, 0, 0.1), ...box(x, z - 0.45, 1.56, 0.08, 0.1, 1.02), d([at(x - 0.66, 0.22, z - 0.4), at(x + 0.66, 0.22, z - 0.4), at(x + 0.66, 1.02, z - 0.4), at(x - 0.66, 1.02, z - 0.4)])],
  cdn: globe,
  'load-balancer': (x, z) => [...box(x, z, 1.66, 1.5, 0, 0.3), lines(0.3, [[x - 0.76, z], [x - 0.15, z]]), ...[-0.48, 0, 0.48].map((k) => lines(0.3, [[x - 0.15, z], [x + 0.2, z + k], [x + 0.76, z + k]]))],
  server: (x, z) => [...box(x, z, 1.34, 1.3, 0.05, 1.12), ...[0.42, 0.74].map((y) => d([at(x + 0.67, y, z + 0.54), at(x + 0.67, y, z - 0.54)], false))],
  cache: (x, z) => [...box(x, z, 1.66, 1.4, 0, 0.14), ...[-0.36, 0.34].flatMap((k) => box(x, z + k, 1.32, 0.08, 0.14, 0.72))],
  'sql-database': (x, z) => [0, 0.42].flatMap((y) => drum(x, z, 0.82, 0.82, y, 0.24)),
  queue: (x, z) => [...box(x, z, 1.68, 1.06, 0, 0.14), ...[0, 1, 2, 3].flatMap((i) => box(x - 0.6 + i * 0.4, z, 0.29, 0.64, 0.14, 0.46))],
  worker: (x, z) => [...box(x, z, 1.62, 1.56, 0, 0.5), wheel(x - 0.14, z + 0.12, 0.58, 0.68), wheel(x + 0.45, z - 0.45, 0.33, 0.68)],
  'object-storage': (x, z) => [...box(x, z, 1.56, 1.56, 0, 0.14), ...box(x - 0.24, z - 0.22, 0.66, 0.66, 0.14, 0.66), ...box(x + 0.34, z + 0.3, 0.52, 0.52, 0.14, 0.52), ...box(x - 0.2, z - 0.2, 0.48, 0.48, 0.8, 0.48)],
}

const places = new Map(NEUTRAL.nodes.map(({ id, component, pos }) => [id, { component, x: pos[0] * SCALE, z: pos[2] * SCALE }]))
// Why x first, then z: the route the 3D arrows take (scene/paths.js)
const ARROWS = NEUTRAL.edges.map(({ from, to }) => {
  const a = places.get(from)
  const b = places.get(to)
  const alongZ = Math.abs(b.z - a.z) > 1e-6
  const [ux, uz] = alongZ ? [0, Math.sign(b.z - a.z)] : [Math.sign(b.x - a.x), 0]
  // the tip stops short of the part it points at
  const tip = [b.x - ux * 1.05, b.z - uz * 1.05]
  const wing = (side) => at(tip[0] - ux * 0.36 - uz * 0.22 * side, 0, tip[1] - uz * 0.36 + ux * 0.22 * side)
  const bend = alongZ ? [at(b.x, 0, a.z)] : []
  return d([at(a.x, 0, a.z), ...bend, at(tip[0], 0, tip[1])], false) + d([wing(1), at(tip[0], 0, tip[1]), wing(-1)], false)
})
// far parts first, so a nearer one covers them
const PARTS = [...places].sort(([, a], [, b]) => a.x + a.z - (b.x + b.z)).map(([id, { component, x, z }]) => [id, SHAPE[component](x, z)])

// Why measured from the places: the frame follows the design when a place changes
const spots = [...places.values()].flatMap(({ x, z }) => [-0.95, 0.95].flatMap((i) => [-0.95, 0.95].flatMap((j) => [0, 1.2].map((y) => at(x + i, y, z + j)))))
const low = [0, 1].map((k) => Math.min(...spots.map((p) => p[k])))
const size = [0, 1].map((k) => Math.max(...spots.map((p) => p[k])) - low[k])
const VIEW = [...low, ...size].map((v) => v.toFixed(0)).join(' ')

export const Drawing = () => (
  <svg className="drawing" viewBox={VIEW} aria-hidden="true">
    {ARROWS.map((path, i) => (
      <path key={i} d={path} />
    ))}
    {PARTS.map(([id, paths]) => (
      <g key={id} className="solid">
        {paths.map((path, i) => (
          <path key={i} d={path} />
        ))}
      </g>
    ))}
  </svg>
)

// Why this file: the finely made parts are built from many small pieces and drawn as two meshes, so the pieces, their tones and the merging live apart from the shapes
import * as THREE from 'three'
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'

// Why one stitcher: a rounded box and a turned disc are both rings of points joined up, closed with a flat cap at each end
function surface(ring) {
  const position = []
  const normal = []
  const tri = (...v) => v.forEach(({ p, n }) => (position.push(...p), normal.push(...n)))
  const columns = ring[0].length
  for (let j = 0; j < ring.length - 1; j++) {
    for (let i = 0; i < columns; i++) {
      const k = (i + 1) % columns
      tri(ring[j][i], ring[j + 1][i], ring[j][k])
      tri(ring[j][k], ring[j + 1][i], ring[j + 1][k])
    }
  }
  const [low, high] = [ring[0], ring.at(-1)]
  for (let i = 1; i < columns - 1; i++) {
    // Why the normals are set here: a cap is flat whatever the rim does
    tri(...[high[0], high[i + 1], high[i]].map(({ p }) => ({ p, n: [0, 1, 0] })))
    tri(...[low[0], low[i], low[i + 1]].map(({ p }) => ({ p, n: [0, -1, 0] })))
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  return g
}

// Why written here and not RoundedBoxGeometry: that one cuts up the flat faces too, about three times the triangles for the same look
// `s` is the number of steps round an edge: 1 for small pieces, 3 for the large ones; 0 leaves the edges sharp
export function roundBox(w, h, d, r, s) {
  const radius = Math.min(r, w / 2.02, h / 2.02, d / 2.02)
  if (!s || radius <= 0) return new THREE.BoxGeometry(w, h, d).toNonIndexed()
  const quarter = Math.PI / 2
  const lat = [-1, 1].flatMap((sy) => Array.from({ length: s + 1 }, (_, i) => [sy, (sy < 0 ? -quarter : 0) + (i / s) * quarter]))
  const lon = [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sz], q) => Array.from({ length: s + 1 }, (_, i) => [sx, sz, q * quarter + (i / s) * quarter]))
  return surface(
    lat.map(([sy, a]) =>
      lon.map(([sx, sz, b]) => {
        const n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)]
        return { p: [n[0] * radius + sx * (w / 2 - radius), n[1] * radius + sy * (h / 2 - radius), n[2] * radius + sz * (d / 2 - radius)], n }
      }),
    ),
  )
}

// a standing disc from y 0 to h with rounded rims
export function disc(r, h, bevel, segments) {
  const b = Math.min(bevel, h / 2.02)
  const profile = [
    ...[0, 1, 2].map((i) => [b, -Math.PI / 2 + (i / 2) * (Math.PI / 2)]),
    ...[0, 1, 2].map((i) => [h - b, (i / 2) * (Math.PI / 2)]),
  ]
  return surface(
    profile.map(([y, a]) =>
      Array.from({ length: segments }, (_, i) => {
        const turn = (i / segments) * Math.PI * 2
        const [c, s] = [Math.cos(turn), Math.sin(turn)]
        const out = r - b + b * Math.cos(a)
        return { p: [c * out, y + b * Math.sin(a), s * out], n: [c * Math.cos(a), Math.sin(a), s * Math.cos(a)] }
      }),
    ),
  )
}

// a flat outline given as [x, z] points, standing from y 0 to h with a bevel that stays inside the outline
export function prism(points, h, bevel = 0.02, holes = []) {
  const path = (list, to) => {
    list.forEach(([x, z], i) => (i ? to.lineTo(x, -z) : to.moveTo(x, -z)))
    return to
  }
  const shape = path(points, new THREE.Shape())
  shape.holes = holes.map((hole) => path(hole, new THREE.Path()))
  const g = new THREE.ExtrudeGeometry(shape, { depth: h - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 6 })
  g.rotateX(-Math.PI / 2)
  g.translate(0, bevel, 0)
  // Why creased: the extrusion is faceted as made, which shows as stripes on every round edge
  return toCreasedNormals(g, Math.PI / 4.5)
}

// Why tones and not materials: every black piece shares one material and every coloured one another, so a part costs two draw calls
export function sculptor(tones) {
  const pieces = { solid: [], light: [] }
  const matrix = new THREE.Matrix4()
  const turn = new THREE.Quaternion()
  const euler = new THREE.Euler()
  const at = new THREE.Vector3()
  const one = new THREE.Vector3(1, 1, 1)
  // moves a whole group of pieces at once, as a leaning lid needs
  let frame = null

  function add(geometry, tone, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    g.deleteAttribute('uv')
    g.applyMatrix4(matrix.compose(at.set(x, y, z), turn.setFromEuler(euler.set(rx, ry, rz)), one))
    if (frame) g.applyMatrix4(frame)
    // Why the name decides: `light` tones are the coloured mesh, which shades and glows by itself
    const coloured = tone.startsWith('light')
    const colour = tones[tone]
    const position = g.getAttribute('position')
    const colours = new Float32Array(position.count * 3)
    const normal = g.getAttribute('normal')
    for (let i = 0; i < position.count; i++) {
      // Why baked by where a face looks: on near-black the lamps alone give top and sides one tone, and the form is lost
      const side = 1 + 0.9 * Math.max(0, normal.getY(i)) + 0.25 * Math.max(0, normal.getZ(i)) - 0.3 * Math.max(0, normal.getX(i))
      // and darker near the floor, a stand-in for the soft contact shade the still pictures get from many lights
      const k = coloured ? 1 : side * (0.74 + 0.26 * THREE.MathUtils.smoothstep(position.getY(i), 0, 0.6))
      colours.set([colour.r * k, colour.g * k, colour.b * k], i * 3)
    }
    g.setAttribute('color', new THREE.BufferAttribute(colours, 3))
    pieces[coloured ? 'light' : 'solid'].push(g)
  }

  // a rounded box standing on y
  const box = (w, h, d, tone, x = 0, y = 0, z = 0, r = 0.03, s = 1) => add(roundBox(w, h, d, r, s), tone, x, y + h / 2, z)
  const cyl = (r, h, tone, x = 0, y = 0, z = 0, bevel = 0.02, segments = 20) => add(disc(r, h, bevel, segments), tone, x, y, z)

  // pieces made inside `build` are placed in a tilted frame of their own
  function inFrame(x, y, z, rx, build) {
    frame = new THREE.Matrix4().makeRotationX(rx).setPosition(x, y, z)
    build()
    frame = null
  }

  // one geometry for all black pieces and one for all coloured ones
  const done = () =>
    Object.fromEntries(
      Object.entries(pieces).map(([name, list]) => {
        const merged = mergeGeometries(list)
        list.forEach((g) => g.dispose())
        return [name, merged]
      }),
    )
  return { add, box, cyl, inFrame, done }
}

// ---- outlines, shared by the shapes files. Why here: two files using one helper must not import each other ----

// Why prism turned up: a sheet, a shield, a card or a gable stands. The outline is [x, height], `depth` thick towards +z
export function upright(points, depth, bevel = 0.02, holes = []) {
  const down = (list) => list.map(([x, y]) => [x, -y])
  return prism(down(points), depth, bevel, holes.map(down)).rotateX(Math.PI / 2)
}

// an outline's points; `cw` makes a hole
export const circle = (r, n, cw = false) => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * Math.PI * 2), (cw ? -r : r) * Math.sin((i / n) * Math.PI * 2)])

// the outline of a toothed wheel
export function teeth(n, outer, inner) {
  const step = (Math.PI * 2) / n
  return Array.from({ length: n }, (_, i) =>
    [[0.05, inner], [0.22, outer], [0.55, outer], [0.72, inner]].map(([t, r]) => [r * Math.cos((i + t) * step), r * Math.sin((i + t) * step)]),
  ).flat()
}

// a flat band of even width along [x, z] points, for channels, graph lines and brackets
export function band(points, width) {
  const side = (sign) =>
    points.map(([x, z], i) => {
      const [ax, az] = points[Math.max(0, i - 1)]
      const [bx, bz] = points[Math.min(points.length - 1, i + 1)]
      const d = Math.hypot(bx - ax, bz - az)
      return [x - (sign * (bz - az) * width) / d / 2, z + (sign * (bx - ax) * width) / d / 2]
    })
  return [...side(1), ...side(-1).reverse()]
}

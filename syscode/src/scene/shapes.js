// Why this file: every part is one family of small detailed machines: the 12 most used have shapes of their own, the rest share one per category. The camera sees the top, the +x side and the +z side, so the details are there.
// Tones: body, inset (darker), trim (lighter edges) and face (a step between) are the look's material; `light` is the part's one colour, carried by whole working pieces, a quarter to a third of what is seen.
// Every footprint stays inside 0.85 of the middle, where the arrow heads stop. `fine` false is the small drawer picture: finest pieces left out and the colour wider, or it would vanish.
import * as THREE from 'three'
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js'
import { prism } from './solid.js'

// the outline of a toothed wheel
function teeth(n, outer, inner) {
  const step = (Math.PI * 2) / n
  return Array.from({ length: n }, (_, i) =>
    [[0.05, inner], [0.22, outer], [0.55, outer], [0.72, inner]].map(([t, r]) => [r * Math.cos((i + t) * step), r * Math.sin((i + t) * step)]),
  ).flat()
}
// an outline's points; `cw` makes a hole
const circle = (r, n, cw = false) => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * Math.PI * 2), (cw ? -r : r) * Math.sin((i / n) * Math.PI * 2)])

// a flat band of even width along [x, z] points, for the channels
function band(points, width) {
  const side = (sign) =>
    points.map(([x, z], i) => {
      const [ax, az] = points[Math.max(0, i - 1)]
      const [bx, bz] = points[Math.min(points.length - 1, i + 1)]
      const d = Math.hypot(bx - ax, bz - az)
      return [x - (sign * (bz - az) * width) / d / 2, z + (sign * (bx - ax) * width) / d / 2]
    })
  return [...side(1), ...side(-1).reverse()]
}

// Why chamfered by hand: a sharp octahedron or icosahedron looks like a toy beside the bevelled machines. Each face is pulled in by `cut` and the hull closes the bevels.
// `inlay` picks the faces that carry a coloured plate, by their number and the way they look
function jewel(p, solid, y, cut, inlaid, inlay) {
  const at = solid.getAttribute('position')
  const faces = Array.from({ length: at.count / 3 }, (_, f) => [0, 1, 2].map((i) => new THREE.Vector3().fromBufferAttribute(at, f * 3 + i)))
  solid.dispose()
  const shrunk = (face, k) => {
    const middle = face[0].clone().add(face[1]).add(face[2]).divideScalar(3)
    return face.map((v) => v.clone().lerp(middle, k))
  }
  p.add(new ConvexGeometry(faces.flatMap((face) => shrunk(face, cut))), 'face', 0, y, 0)
  faces.forEach((face, f) => {
    const normal = face[0].clone().add(face[1]).add(face[2]).normalize()
    if (!inlaid(normal, f)) return
    // lifted a hair, so it never flickers against the face under it
    const plate = new THREE.BufferGeometry().setFromPoints(shrunk(face, inlay).map((v) => v.addScaledVector(normal, 0.008)))
    plate.computeVertexNormals()
    p.add(plate, 'light', 0, y, 0)
  })
}

// each builder adds its pieces and answers the part's height, which labels and the camera need
export const SHAPES = {
  laptop(p, { fine }) {
    p.box(1.56, 0.11, 1.06, 'body', 0, 0, 0.14, 0.05, 2)
    // the deck: a key field sunk behind, a trackpad in front
    // the screen and the edge of the key field carry the colour
    p.box(1.42, 0.012, 0.58, 'light', 0, 0.106, -0.04, 0.005)
    p.box(fine ? 1.32 : 1.26, 0.012, fine ? 0.48 : 0.42, 'inset', 0, 0.11, -0.04, 0.005)
    if (fine)
      for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) p.box(0.115, 0.022, 0.115, 'trim', -0.574 + i * 0.1435, 0.11, -0.19 + row * 0.15, 0.012)
    p.box(0.5, 0.016, 0.26, 'face', 0, 0.108, 0.44, 0.006)
    p.box(1.3, 0.05, 0.08, 'trim', 0, 0.06, -0.4, 0.02)
    p.box(0.3, 0.025, 0.012, 'trim', 0, 0.04, 0.672, 0, 0)
    p.inFrame(0, 0.11, -0.39, -0.2, () => {
      p.box(1.56, 1.04, 0.075, 'face', 0, 0, 0, 0.035, 2)
      p.box(1.45, 0.92, 0.012, 'inset', 0, 0.07, 0.036, 0.005)
      p.box(1.36, 0.83, 0.008, 'light', 0, 0.115, 0.043, 0, 0)
      // a window bar and three short lines
      p.box(1.36, 0.15, 0.006, 'lightBar', 0, 0.795, 0.048, 0, 0)
      for (let i = 0; i < 3; i++) p.box(0.055, 0.055, 0.006, 'lightInk', -0.6 + i * 0.1, 0.842, 0.052, 0, 0)
      for (const [w, y] of [[0.86, 0.6], [1.06, 0.43], [0.62, 0.26]]) p.box(w, 0.075, 0.006, 'lightInk', -0.58 + w / 2, y, 0.048, 0, 0)
    })
    return 1.14
  },
  signpost(p, { fine }) {
    p.cyl(0.46, 0.13, 'body', 0, 0, 0, 0.045, 32)
    p.cyl(0.3, 0.06, 'inset', 0, 0.12, 0, 0.015, 24)
    p.add(new THREE.TorusGeometry(0.37, fine ? 0.016 : 0.03, 4, 48), 'light', 0, 0.132, 0, Math.PI / 2)
    p.cyl(fine ? 0.085 : 0.14, 1.2, 'trim', 0, 0.14, 0, 0.02, 16)
    // one pointed name plate: built along +x, then turned on the post
    const plate = (y, turn) => {
      if (!fine) {
        p.add(prism([[-0.2, -0.1], [0.56, -0.1], [0.84, 0], [0.56, 0.1], [-0.2, 0.1]], 0.4, 0.03), 'light', 0, y, 0, 0, turn)
        return
      }
      p.add(prism([[-0.16, -0.075], [0.6, -0.075], [0.82, 0], [0.6, 0.075], [-0.16, 0.075]], 0.26, 0.022), 'light', 0, y, 0, 0, turn)
      // the written line, on both faces so one always shows
      for (const z of [-0.078, 0.078])
        p.add(new THREE.BoxGeometry(0.52, 0.05, 0.008), 'lightHi', Math.cos(turn) * 0.27 + Math.sin(turn) * z, y + 0.13, -Math.sin(turn) * 0.27 + Math.cos(turn) * z, 0, turn)
      // the collar that holds it
      p.cyl(0.115, 0.07, 'inset', 0, y + 0.09, 0, 0.012, 16)
    }
    // towards +z, +x and -x, so each shows a face to the camera; the small picture has room for two
    if (fine) plate(0.42, -Math.PI / 2)
    plate(fine ? 0.73 : 0.44, 0.06)
    plate(fine ? 1.04 : 0.92, Math.PI - 0.06)
    p.cyl(fine ? 0.11 : 0.16, 0.09, 'light', 0, 1.34, 0, 0.045, 16)
    return 1.43
  },
  globe(p, { fine }) {
    const y = 0.82
    const r = 0.54
    p.cyl(0.4, 0.11, 'body', 0, 0, 0, 0.045, 32)
    p.cyl(0.13, 0.2, 'trim', 0, 0.09, 0, 0.02, 16)
    p.add(new THREE.SphereGeometry(r, 30, 20), 'face', 0, y, 0)
    // the land band, a coloured belt just proud of the ball
    const [from, to] = fine ? [-0.3, 0.46] : [-0.45, 0.6]
    p.add(new THREE.SphereGeometry(r + 0.006, 32, 6, 0, Math.PI * 2, Math.PI / 2 - to, to - from), 'light', 0, y, 0)
    // latitude and longitude grooves: thin hoops lying in the surface
    const hoop = (radius, tube, rx, ry, at, tone) => p.add(new THREE.TorusGeometry(radius + 0.006, tube, 3, 48), tone, 0, at, 0, rx, ry)
    const tube = fine ? 0.012 : 0.022
    for (const lat of fine ? [-0.72, 0.72] : []) hoop(r * Math.cos(lat), tube, Math.PI / 2, 0, y + r * Math.sin(lat), 'trim')
    hoop(r, tube, Math.PI / 2, 0, y, 'trim')
    for (const turn of fine ? [0.25, 1.3, 2.35] : [0.25, 1.85]) hoop(r, tube, 0, turn, y, 'trim')
    // the tilted ring with its five edge points
    // Why about the axis the camera looks along: the orbit then crosses the globe at a slant on screen, not as a flat belt
    const tilt = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 1).normalize(), 0.42).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2)))
    p.add(new THREE.TorusGeometry(0.76, fine ? 0.026 : 0.045, 6, 64), 'light', 0, y, 0, tilt.x, tilt.y, tilt.z)
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.5
      const at = new THREE.Vector3(Math.cos(a) * 0.76, Math.sin(a) * 0.76, 0).applyEuler(tilt)
      p.add(new THREE.SphereGeometry(0.095, 12, 8), 'light', at.x, y + at.y, at.z)
      p.add(new THREE.SphereGeometry(0.045, 10, 6), 'lightHi', at.x, y + at.y + 0.072, at.z)
    }
    return 1.4
  },
  balancer(p, { fine }) {
    p.box(1.66, 0.3, 1.5, 'body', 0, 0, 0, 0.1, 3)
    p.box(1.54, 0.014, 1.38, 'face', 0, 0.296, 0, 0.006)
    const top = 0.306
    const lanes = [-0.48, 0, 0.48].map((z) => [[-0.22, z * 0.2], [0.2, z], [0.76, z]])
    const inlet = [[-0.76, 0], [-0.12, 0]]
    // the channels: a dark bed under all, then each lane raised in it with a lit line along its middle
    const wide = fine ? 1 : 1.25
    for (const [points, width] of [[inlet, 0.52], ...lanes.map((l) => [l, 0.34])]) p.add(prism(band(points, width * wide), 0.022, 0.006), 'inset', 0, top, 0)
    for (const [points, width] of [[inlet, 0.36], ...lanes.map((l) => [l, 0.22])]) p.add(prism(band(points, width * wide), 0.08, 0.022), 'light', 0, top + 0.01, 0)
    if (fine) for (const points of [inlet, ...lanes]) p.add(prism(band(points, 0.04), 0.012, 0), 'lightHi', 0, top + 0.088, 0)
    p.cyl(0.23, 0.13, 'light', -0.17, top + 0.02, 0, 0.035, 24)
    p.cyl(0.1, 0.04, 'body', -0.17, top + 0.145, 0, 0.01, 16)
    // three ports on the exit side
    for (const z of [-0.48, 0, 0.48]) {
      p.box(0.05, 0.22, 0.34, 'light', 0.83, 0.04, z, 0.02)
      p.box(0.012, 0.12, 0.22, 'inset', 0.857, 0.09, z, 0)
    }
    if (fine) for (let i = 0; i < 6; i++) p.box(0.09, 0.14, 0.012, 'inset', -0.55 + i * 0.17, 0.08, 0.75, 0.004)
    return 0.46
  },
  server(p, { fine }) {
    p.box(1.34, 1.12, 1.3, 'body', -0.04, 0.05, 0, 0.09, 3)
    for (const x of [-0.55, 0.47]) for (const z of [-0.5, 0.5]) p.box(0.18, 0.08, 0.18, 'inset', x, 0, z, 0.02)
    p.box(0.02, 0.98, 1.14, 'inset', 0.625, 0.12, 0, 0)
    // three blades, each with vent slots, a handle and two status lights
    for (const y of [0.15, 0.47, 0.79]) {
      p.box(0.09, 0.27, 1.08, 'light', 0.655, y, 0, 0.025)
      if (!fine) continue
      for (let i = 0; i < 6; i++) p.box(0.012, 0.15, 0.045, 'inset', 0.7, y + 0.06, -0.42 + i * 0.1, 0)
      for (const z of [0.25, 0.42]) p.box(0.016, 0.075, 0.075, 'lightHi', 0.702, y + 0.1, z, 0.008)
      p.box(0.03, 0.2, 0.03, 'trim', 0.705, y + 0.035, 0.51, 0.008)
    }
    // the vent grille on top
    p.box(1.0, 0.014, 0.98, 'inset', -0.04, 1.166, 0, 0.005)
    for (let i = 0; i < (fine ? 7 : 4); i++) p.box(0.9, 0.035, fine ? 0.065 : 0.12, 'trim', -0.04, 1.168, -0.4 + i * (fine ? 0.133 : 0.266), 0.015)
    // a side panel with a lit strip
    p.box(1.08, 0.82, 0.014, 'face', -0.04, 0.19, 0.652, 0.006)
    p.box(0.66, fine ? 0.07 : 0.12, 0.012, 'light', -0.22, 0.85, 0.662, 0, 0)
    if (fine) for (let i = 0; i < 4; i++) p.box(0.7, 0.035, 0.01, 'inset', -0.2, 0.3 + i * 0.1, 0.661, 0, 0)
    return 1.22
  },
  worker(p, { fine }) {
    p.box(1.62, 0.5, 1.56, 'body', 0, 0, 0, 0.11, 3)
    // the well the wheels lie in
    p.add(prism(circle(0.62, 32), 0.02, 0.006), 'inset', -0.14, 0.496, 0.12)
    p.add(new THREE.TorusGeometry(0.645, fine ? 0.018 : 0.035, 4, 64), 'light', -0.14, 0.502, 0.12, Math.PI / 2)
    const wheel = (x, z, outer, n, turn, tone) => {
      p.add(prism(teeth(n, outer, outer * 0.78), 0.18, 0.028, [circle(outer * 0.36, 16, true)]), tone, x, 0.51, z, 0, turn)
      p.cyl(outer * 0.27, 0.24, 'body', x, 0.5, z, 0.025, 20)
      p.cyl(outer * 0.13, 0.04, 'light', x, 0.735, z, 0.01, 14)
      if (fine) p.add(new THREE.TorusGeometry(outer * 0.56, 0.012, 3, 40), 'lightBar', x, 0.692, z, Math.PI / 2)
    }
    wheel(-0.14, 0.12, 0.58, fine ? 12 : 9, 0.05, 'light')
    wheel(0.45, -0.45, 0.33, 8, 0.32, 'trim')
    // vents and a running light on the two sides
    for (let i = 0; i < 5; i++) p.box(0.012, 0.22, 0.07, 'inset', 0.808, 0.13, -0.1 + i * 0.14, 0)
    p.box(0.72, fine ? 0.055 : 0.11, 0.016, 'light', -0.2, 0.22, 0.78, 0.005)
    p.box(0.09, 0.09, 0.016, 'light', 0.5, 0.21, 0.78, 0.008)
    return 0.77
  },
  cache(p, { fine }) {
    p.box(1.66, 0.14, 1.4, 'body', 0, 0, 0, 0.05, 2)
    p.box(1.48, 0.012, 1.22, 'inset', 0, 0.137, 0, 0.005)
    // two memory modules standing in their sockets
    for (const z of [-0.36, 0.34]) {
      p.box(1.38, 0.11, 0.2, 'trim', 0, 0.14, z, 0.025)
      for (const x of [-0.72, 0.72]) p.box(0.1, 0.34, 0.17, 'trim', x, 0.14, z, 0.03)
      p.box(1.32, 0.66, 0.075, 'light', 0, 0.21, z, 0.018)
      const chips = fine ? 4 : 2
      for (let i = 0; i < chips; i++) {
        const x = fine ? -0.465 + i * 0.31 : -0.31 + i * 0.62
        p.box(0.23, 0.28, 0.04, 'inset', x, 0.48, z + 0.045, 0.012)
        if (fine) p.box(0.1, 0.028, 0.006, 'trim', x, 0.67, z + 0.067, 0, 0)
      }
      // the row of contacts
      if (fine) for (let i = 0; i < 14; i++) p.box(0.055, 0.12, 0.012, 'lightHi', -0.585 + i * 0.09, 0.26, z + 0.04, 0, 0)
    }
    return 0.93
  },
  platters(p, { look, fine }) {
    const n = (look.layers ?? 1) + 1
    // Why squeezed past three: the part must stay under 1.5 high however many replicas it has
    const step = Math.min(0.42, 1.3 / n)
    // Why nearly half is gap: the coloured band between the discs is what says stored data from far away
    const thick = step * 0.55
    for (let i = 0; i < n; i++) {
      const y = i * step
      p.cyl(0.82, thick, 'body', 0, y, 0, 0.05, 48)
      if (i === n - 1) break
      p.cyl(0.66, step - thick + 0.02, 'inset', 0, y + thick - 0.01, 0, 0, 32)
      p.cyl(0.79, step - thick - 0.012, 'light', 0, y + thick + 0.006, 0, 0.02, 48)
    }
    // a table grid engraved in the top: a header row and columns
    const top = (n - 1) * step + thick
    p.add(prism(circle(0.7, 48), 0.014, 0.004), 'face', 0, top - 0.004, 0)
    const line = (w, d, x, z, tone = 'trim') => p.box(w, 0.008, d, tone, x, top + 0.01, z, 0, 0)
    const t = fine ? 0.032 : 0.06
    // the key column, coloured like the header: with the band it makes a quarter of the part. Not in the small picture, where the two run together into an arrow
    if (fine) p.box(0.32, 0.006, 0.6, 'light', -0.29, top + 0.008, 0.12, 0, 0)
    line(0.9, fine ? 0.2 : 0.32, 0, fine ? -0.3 : -0.24, 'light')
    for (const z of fine ? [-0.18, 0.05, 0.28, 0.42] : [0.4]) line(0.9, t, 0, z)
    for (const x of fine ? [-0.45, -0.13, 0.19, 0.45] : [-0.45, 0, 0.45]) line(t, fine ? 0.6 + t : 0.5, x, fine ? 0.12 : 0.17)
    return top + 0.03
  },
  cabinet(p, { fine }) {
    p.box(1.16, 1.22, 1.46, 'body', -0.22, 0.04, 0, 0.08, 3)
    p.box(1.0, 0.04, 1.28, 'inset', -0.22, 0, 0, 0.012)
    p.box(0.9, 0.016, 1.18, 'face', -0.22, 1.256, 0, 0.007)
    p.box(0.02, 1.12, 1.34, 'inset', 0.355, 0.09, 0, 0)
    // Why two by two in the small picture: nine drawers in 36 px are noise, and it looked like the server
    const n = fine ? 3 : 2
    const [w, h] = [1.3 / n, 1.09 / n]
    for (let row = 0; row < n; row++)
      for (let col = 0; col < n; col++) {
        const y = 0.11 + row * (h + 0.015)
        const z = (col - (n - 1) / 2) * w
        // one drawer pulled out, with its sides and what is in it
        const out = row === 1 && col === n - 1 ? (fine ? 0.38 : 0.46) : 0
        const x = 0.39 + out
        const full = col === n - 1
        p.box(0.07, h - 0.02, w - 0.04, full ? 'light' : 'face', x, y, z, 0.022)
        p.box(0.012, 0.075, w * 0.45, 'inset', x + 0.037, y + h * 0.55, z, 0)
        const dot = fine ? 0.075 : 0.2
        p.box(0.02, dot, dot, full ? 'lightHi' : 'trim', x + 0.04, y + h * 0.3 - dot / 2, z, 0.009)
        if (!out) continue
        p.box(out, 0.04, w - 0.09, 'inset', x - out / 2, y + 0.02, z, 0)
        for (const side of [-1, 1]) p.box(out, h * 0.55, 0.03, 'light', x - out / 2, y + 0.02, z + side * (w / 2 - 0.045), 0.008)
        for (let i = 0; i < 2; i++) p.box(0.05, h * 0.66, w - 0.15, i ? 'trim' : 'lightBar', x - 0.1 - i * 0.12, y + 0.06, z, 0.008)
      }
    if (fine) p.box(0.82, 0.9, 0.014, 'face', -0.22, 0.2, 0.732, 0.006)
    p.box(0.62, fine ? 0.06 : 0.11, 0.012, 'light', -0.3, 0.98, 0.742, 0, 0)
    return 1.28
  },
  channel(p, { fine }) {
    p.box(1.68, 0.14, 1.06, 'body', 0, 0, 0, 0.05, 2)
    p.box(1.66, 0.012, 0.76, 'inset', 0, 0.137, 0, 0.005)
    for (const z of [-0.45, 0.45]) {
      p.box(1.68, 0.2, 0.13, 'body', 0, 0.11, z, 0.045, 2)
      p.box(1.56, 0.024, fine ? 0.06 : 0.1, 'light', 0, 0.305, z, 0.008)
    }
    // Why fewer and larger in the small picture: four are a comb at 36 px
    const n = fine ? 4 : 3
    const gap = 1.6 / n
    // the one at the exit is next, so it is full of colour, and the one behind it shows it on top
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * gap
      const first = i === n - 1
      p.box(gap - 0.11, 0.46, 0.64, first ? 'light' : 'face', x, 0.15, 0, 0.06, 2)
      p.box(gap - 0.23, 0.016, 0.46, first ? 'lightHi' : i === n - 2 ? 'light' : 'inset', x, 0.606, 0, 0.005)
    }
    if (fine) for (let i = 0; i < 3; i++) p.box(0.05, 0.008, 0.2, 'trim', -0.4 + i * 0.4, 0.148, 0, 0, 0)
    return 0.64
  },
  tracks(p, { look, fine }) {
    // Why its own small picture: rails and thin caps turn into a grey smear at 36 px, so it is three thick logs of two blocks, one lit
    if (!fine) {
      p.box(1.72, 0.1, 1.72, 'body', 0, 0, 0, 0.035, 2)
      for (let k = 0; k < 3; k++) {
        const z = (k - 1) * 0.57
        // the lit block sits one place further on each track, which reads as a log being written
        const lit = k === 1 ? 0 : 1
        for (let i = 0; i < 2; i++) p.box(0.74, 0.3, 0.35, i === lit ? 'light' : 'trim', (i - 0.5) * 0.82, 0.1, z, 0.05, 2)
      }
      return 0.4
    }
    const n = look.partitions ?? 3
    const width = Math.min(0.56, 1.64 / n)
    // how full each of the five segments is, shifted on every other track so the log reads as written
    const fill = [1, 1, 1, 0.55, 0.22]
    p.box(1.72, 0.09, width * n + 0.08, 'body', 0, 0, 0, 0.035, 2)
    // Why fewer faces on many tracks: they are too thin to show them, and the part must stay light
    const s = n > 6 ? 0 : 1
    for (let k = 0; k < n; k++) {
      const z = (k - (n - 1) / 2) * width
      p.box(1.5, 0.014, width * 0.72, 'inset', 0, 0.086, z, 0.005, s)
      for (const x of [-0.8, 0.8]) p.box(0.09, 0.32, width * 0.76, 'trim', x, 0.08, z, 0.025, s)
      for (let i = 0; i < 5; i++) {
        const f = fill[Math.max(0, i - (k % 2))]
        const x = -0.56 + i * 0.28
        const h = 0.07 + 0.26 * f
        // one or two segments of each track are coloured whole, different ones on the next
        const lit = k % 2 ? i === 1 || i === 3 : i === 2
        p.box(0.23, h, width * 0.66, lit ? 'light' : f === 1 ? 'face' : 'trim', x, 0.095, z, 0.025, s)
        if (f === 1) p.box(0.15, 0.012, width * 0.28, lit ? 'lightHi' : 'inset', x, 0.095 + h, z, 0, 0)
      }
    }
    return 0.44
  },
  crate(p, { fine }) {
    // Why its own small picture: slats and six blocks are noise at 36 px, so three large ones, the front one in full colour
    if (!fine) {
      p.box(1.62, 0.16, 1.62, 'body', 0, 0, 0, 0.05, 2)
      for (const x of [-0.72, 0.72]) for (const z of [-0.72, 0.72]) p.box(0.18, 0.62, 0.18, 'trim', x, 0.1, z, 0.04, 2)
      p.box(0.66, 0.66, 0.66, 'face', -0.3, 0.16, -0.3, 0.07, 2)
      p.box(0.54, 0.54, 0.54, 'face', 0.36, 0.16, -0.36, 0.07, 2)
      p.box(0.72, 0.72, 0.72, 'light', 0.12, 0.16, 0.28, 0.07, 2)
      p.box(0.46, 0.46, 0.46, 'light', -0.28, 0.82, -0.3, 0.06, 2)
      return 1.28
    }
    p.box(1.56, 0.14, 1.56, 'body', 0, 0, 0, 0.05, 2)
    p.box(1.3, 0.012, 1.3, 'inset', 0, 0.137, 0, 0.005)
    for (const x of [-0.71, 0.71])
      for (const z of [-0.71, 0.71]) {
        p.box(0.15, 0.74, 0.15, 'body', x, 0.1, z, 0.04, 2)
        p.box(0.09, 0.03, 0.09, 'light', x, 0.838, z, 0.01)
      }
    // slatted low walls
    for (const y of [0.22, 0.45]) {
      for (const z of [-0.72, 0.72]) p.box(1.3, 0.12, 0.055, 'trim', 0, y, z, 0.018)
      for (const x of [-0.72, 0.72]) p.box(0.055, 0.12, 1.3, 'trim', x, y, 0, 0.018)
    }
    // stored objects in three sizes, each with a lit label on its two seen sides
    const block = (size, x, y, z, full) => {
      const h = size * 0.09
      p.box(size, size, size, full ? 'light' : 'face', x, y, z, 0.055, 2)
      const label = full ? 'lightHi' : 'trim'
      p.box(size * 0.56, h, 0.012, label, x, y + size * 0.62, z + size / 2, 0, 0)
      p.box(0.012, h, size * 0.56, label, x + size / 2, y + size * 0.62, z, 0, 0)
    }
    block(0.66, -0.24, 0.14, -0.22)
    block(0.52, 0.37, 0.14, -0.3)
    block(0.6, -0.24, 0.14, 0.32, true)
    block(0.44, 0.33, 0.14, 0.31, true)
    block(0.48, -0.2, 0.8, -0.2, true)
    block(0.3, 0.36, 0.66, -0.3)
    return 1.2
  },
  // ---- one shape per category, for the parts told apart by name ----
  // a gateway that requests pass through: two posts, a lintel and three barrier bars across
  gate(p, { fine }) {
    p.box(0.72, 0.1, 1.68, 'body', 0, 0, 0, 0.04, 2)
    for (const z of [-0.69, 0.69]) p.box(0.46, 1.1, 0.26, 'body', 0, 0.08, z, 0.07, 3)
    p.box(0.56, 0.24, 1.68, 'body', 0, 1.14, 0, 0.08, 3)
    p.box(0.3, 0.014, 1.3, 'light', 0, 1.378, 0, 0.005)
    for (let i = 0; i < 3; i++) {
      p.box(0.18, 0.2, 1.12, 'light', 0, 0.2 + i * 0.31, 0, 0.05, 2)
      if (fine) for (const z of [-0.4, 0.4]) p.box(0.012, 0.07, 0.07, 'lightHi', 0.092, 0.265 + i * 0.31, z, 0)
    }
    if (fine) for (const z of [-0.69, 0.69]) p.box(0.012, 0.7, 0.09, 'inset', 0.232, 0.28, z, 0)
    return 1.4
  },
  // a five-sided column in three storeys, the middle one in colour
  pillar(p, { fine }) {
    // Why turned: a face then looks at the camera, not an edge
    const five = (r) => circle(r, 5).map(([x, z]) => [x * 0.988 - z * 0.156, x * 0.156 + z * 0.988])
    p.add(prism(five(0.8), 0.14, 0.045), 'body', 0, 0, 0)
    p.add(prism(five(0.66), 0.36, 0.05), 'body', 0, 0.13, 0)
    p.add(prism(five(0.57), 0.08, 0.01), 'inset', 0, 0.48, 0)
    p.add(prism(five(0.69), 0.3, 0.06), 'light', 0, 0.55, 0)
    p.add(prism(five(0.57), 0.08, 0.01), 'inset', 0, 0.84, 0)
    p.add(prism(five(0.66), 0.2, 0.06), 'body', 0, 0.91, 0)
    p.cyl(0.24, 0.05, 'light', 0, 1.09, 0, 0.02, 24)
    if (fine) p.cyl(0.1, 0.02, 'body', 0, 1.135, 0, 0.006, 16)
    return 1.15
  },
  // three stacked tiles, narrower upwards, the middle one in colour
  plates(p, { fine }) {
    for (const [size, y, tone] of [[1.52, 0, 'body'], [1.24, 0.33, 'light'], [0.9, 0.66, 'body']]) {
      p.box(size, 0.25, size, tone, 0, y, 0, 0.07, 3)
      // the narrower dark neck that keeps two tiles apart
      if (y) p.box(size - 0.36, 0.1, size - 0.36, 'inset', 0, y - 0.09, 0, 0.02)
    }
    p.box(0.52, 0.02, 0.52, 'light', 0, 0.905, 0, 0.008)
    if (fine) for (let i = 0; i < 4; i++) p.box(0.012, 0.09, 0.07, 'trim', 0.762, 0.08, -0.45 + i * 0.13, 0)
    return 0.93
  },
  // a three-sided hub, pointing on the way messages go, with a raised coloured core
  prism(p, { fine }) {
    const three = (r) => circle(r, 3)
    p.add(prism(three(0.88), 0.38, 0.07), 'body', -0.01, 0, 0)
    p.add(prism(three(0.64), 0.03, 0.008), 'inset', 0.03, 0.37, 0)
    p.add(prism(three(0.56), 0.2, 0.05), 'light', 0.02, 0.385, 0)
    p.cyl(0.15, 0.05, 'body', 0.02, 0.575, 0, 0.015, 20)
    if (fine) p.cyl(0.06, 0.02, 'lightHi', 0.02, 0.62, 0, 0.006, 12)
    return 0.65
  },
  // a cut stone on a foot, with coloured facets: identity and secrets
  diamond(p) {
    p.cyl(0.46, 0.14, 'body', 0, 0, 0, 0.05, 32)
    p.cyl(0.2, 0.1, 'trim', 0, 0.12, 0, 0.02, 20)
    // Why turned: seen face on, an octahedron is a flat hexagon; turned, two faces meet at the front and are lit differently
    // The coloured faces go like a chess board, high on one side and low on the next
    jewel(p, new THREE.OctahedronGeometry(0.66).rotateY(Math.PI / 4), 0.82, 0.07, (n) => (Math.abs(n.x) > Math.abs(n.z)) === n.y > 0, 0.16)
    return 1.48
  },
  // a slanted instrument panel with a trace on its screen
  console(p, { fine }) {
    p.box(1.64, 0.3, 1.34, 'body', 0, 0, 0, 0.09, 3)
    p.inFrame(0, 0.42, -0.2, 0.5, () => {
      p.box(1.48, 0.16, 0.8, 'body', 0, -0.08, 0, 0.05, 2)
      p.box(1.32, 0.012, 0.66, 'light', 0, 0.077, 0, 0.005)
      const trace = [[-0.56, 0.14], [-0.34, 0.14], [-0.2, -0.16], [-0.02, 0.2], [0.14, 0], [0.3, -0.04], [0.56, -0.2]]
      p.add(prism(band(trace, fine ? 0.06 : 0.1), 0.012, 0), 'lightInk', 0, 0.086, 0)
    })
    for (let i = 0; i < 3; i++) p.cyl(0.085, 0.07, i ? 'trim' : 'light', -0.5 + i * 0.26, 0.28, 0.45, 0.02, 16)
    p.box(0.5, 0.03, 0.14, 'inset', 0.42, 0.29, 0.45, 0.01)
    return 0.7
  },
  // a many-sided stone with coloured facets: a trained model
  gem(p) {
    p.cyl(0.46, 0.14, 'body', 0, 0, 0, 0.05, 32)
    p.cyl(0.2, 0.14, 'trim', 0, 0.12, 0, 0.02, 20)
    jewel(p, new THREE.IcosahedronGeometry(0.66), 0.82, 0.06, (n, f) => f % 3 === 0, 0.14)
    return 1.45
  },
}

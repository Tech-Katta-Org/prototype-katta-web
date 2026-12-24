// Why this file: the nine green data parts and the model, apart from the other families. Each has its own silhouette, so it is known at drawer size before its name is read
import * as THREE from 'three'
import { circle, prism, upright } from './solid.js'

// a round bar from one point to another, for graph links, cube edges and arrows
function rod(p, from, to, r, tone, sides = 8) {
  const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)]
  const way = b.clone().sub(a)
  const g = new THREE.CylinderGeometry(r, r, way.length(), sides).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize()))
  p.add(g, tone, ...a.add(b).multiplyScalar(0.5).toArray())
}

// Why few faces on small balls: they are a few pixels wide, and the parts share one triangle budget
const ball = (p, r, tone, at, detail = 16) => p.add(new THREE.SphereGeometry(r, detail, Math.round(detail * 0.7)), tone, ...at)

export const DATA_SHAPES = {
  // documents: a tray with a fan of sheets, each with a turned corner
  sheets(p, { fine }) {
    p.box(1.6, 0.2, 1.12, 'body', 0, 0, 0, 0.06, 2)
    p.box(1.44, 0.012, 0.96, 'inset', 0, 0.197, 0, 0.005)
    p.box(0.7, fine ? 0.05 : 0.1, 0.014, 'light', -0.3, 0.07, 0.562, 0, 0)
    const w = 0.76
    const c = fine ? 0.24 : 0.3
    const sheet = (h, x, z, lean, tone, flap) => {
      const place = (g) => g.rotateZ(lean)
      p.add(place(upright([[-w / 2, 0], [w / 2, 0], [w / 2, h - c], [w / 2 - c, h], [-w / 2, h]], 0.08, 0.018)), tone, x, 0.18, z)
      p.add(place(upright([[w / 2 - c, h], [w / 2 - c, h - c], [w / 2, h - c]], 0.035, 0.008)), flap, x, 0.18, z + 0.075)
    }
    // Why the lean grows to the back: the corners then show one behind the other, as a hand of cards
    sheet(1.02, -0.23, -0.38, 0.25, 'face', 'lightHi')
    sheet(1.2, -0.12, -0.1, 0.08, 'lightBar', 'lightHi')
    sheet(0.95, 0.2, 0.2, -0.17, 'light', 'lightHi')
    // the written lines on the front sheet, leaning with it
    const lines = fine ? [[0.3, 0.66], [0.48, 0.53], [0.48, 0.4], [0.36, 0.27], [0.48, 0.14]] : [[0.3, 0.62], [0.5, 0.39], [0.42, 0.16]]
    for (const [width, y] of lines) {
      const left = -0.26
      p.add(upright([[left, y], [left + width, y], [left + width, y + (fine ? 0.065 : 0.11)], [left, y + (fine ? 0.065 : 0.11)]], 0.012, 0).rotateZ(-0.17), 'lightInk', 0.2, 0.18, 0.278)
    }
    // the front lip holds the sheets in the tray
    p.box(1.44, 0.14, 0.09, 'trim', 0, 0.19, 0.44, 0.03)
    return 1.36
  },
  // wide columns: rows off one spine, each a different length; the first two columns are full in every row
  columns(p, { fine }) {
    p.box(1.66, 0.13, 0.84, 'body', 0, 0, 0, 0.05, 2)
    p.box(0.2, 1.28, 0.7, 'body', -0.7, 0.1, 0, 0.05, 2)
    // Why this order, long at the top and bottom: the right edge is then jagged, not a staircase that reads as a chart
    // Why so few in the small picture: a row of small blocks is a dotted line at 36 px
    const rows = fine ? [6, 3, 5] : [3, 1, 2]
    const step = fine ? 0.23 : 0.45
    const h = fine ? 0.22 : 0.3
    rows.forEach((cells, i) => {
      const y = 0.19 + (rows.length - 1 - i) * 0.4
      p.box(cells * step + 0.04, 0.05, 0.44, 'trim', -0.6 + (cells * step) / 2, y - 0.05, 0, 0.015)
      for (let k = 0; k < cells; k++) {
        const x = -0.6 + (k + 0.5) * step
        const full = k < (fine ? 2 : 1)
        p.box(step - 0.045, h, 0.36, full ? 'light' : 'face', x, y, 0, 0.035, fine ? 1 : 2)
        if (fine) p.box(step - 0.11, 0.035, 0.012, full ? 'lightHi' : 'inset', x, y + h * 0.55, 0.183, 0, 0)
      }
    })
    // the row keys, marked on the spine's top and front
    p.box(0.12, 0.016, 0.5, 'light', -0.7, 1.378, 0, 0.005)
    for (let i = 0; i < rows.length; i++) p.box(0.1, 0.09, 0.012, 'light', -0.7, 0.25 + i * 0.4, 0.352, 0, 0)
    return 1.4
  },
  // a graph: nodes of different size on stems, linked by rods; one link and its two ends are lit
  graph(p, { fine }) {
    p.add(prism(circle(0.82, 40), 0.14, 0.05), 'body', 0, 0, 0)
    p.add(prism(circle(0.68, 40), 0.012, 0.004), 'inset', 0, 0.137, 0)
    // [x, y, z, radius]; the first two are the lit pair, placed front and top so neither hides the other
    const nodes = [[-0.4, 1.12, -0.12, 0.29], [0.48, 0.66, 0.34, 0.25], [0.42, 1.14, -0.46, 0.17], [-0.42, 0.44, 0.46, 0.17], [-0.02, 0.42, -0.36, 0.14]]
    const links = [[0, 2], [0, 3], [1, 3], [1, 2], [0, 4], [1, 4], [2, 4]]
    const grow = fine ? 1 : 1.12
    for (const [a, b] of fine ? links : links.slice(0, 4)) rod(p, nodes[a].slice(0, 3), nodes[b].slice(0, 3), fine ? 0.035 : 0.055, 'trim')
    rod(p, nodes[0].slice(0, 3), nodes[1].slice(0, 3), fine ? 0.075 : 0.11, 'light', 12)
    nodes.forEach(([x, y, z, r], i) => {
      if (!fine && i === 4) return
      p.cyl(r * 0.55, 0.05, 'trim', x, 0.135, z, 0.015, 16)
      p.cyl(0.035, y - 0.15, 'face', x, 0.15, z, 0, 8)
      ball(p, r * grow, i < 2 ? 'light' : 'face', [x, y, z], i < 2 ? 22 : 14)
      if (fine) p.add(new THREE.TorusGeometry(r * 1.005, 0.012, 3, 24), i < 2 ? 'lightBar' : 'trim', x, y, z, Math.PI / 2)
    })
    return 1.42
  },
  // time series: a paper roll paying out a strip, on which the readings stand up in order of time
  recorder(p, { fine }) {
    p.box(1.68, 0.16, 1.02, 'body', 0, 0, 0, 0.055, 2)
    // the roll lies across the strip; its cheeks stop at the axle, so the round of the paper shows
    const y = 0.56
    for (const z of [-0.45, 0.45]) {
      p.add(upright([[-0.18, 0], [0.18, 0], [0.08, 0.48], [-0.08, 0.48]], 0.08), 'body', -0.5, 0.14, z - 0.04)
      p.add(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 20), 'light', -0.5, y, z * 1.12, Math.PI / 2)
    }
    p.add(new THREE.CylinderGeometry(0.34, 0.34, 0.74, 40), 'trim', -0.5, y, 0, Math.PI / 2)
    // the wound layers on the roll's seen end, and a coloured band round the paper
    for (const r of fine ? [0.17, 0.25, 0.32] : [0.24]) p.add(new THREE.TorusGeometry(r, 0.012, 3, 32), 'inset', -0.5, y, 0.374)
    p.add(new THREE.CylinderGeometry(0.346, 0.346, fine ? 0.09 : 0.16, 40, 1, true), 'light', -0.5, y, 0, Math.PI / 2)
    // the strip leaves the top of the roll and runs flat to the end
    p.add(upright([[-0.5, 0.89], [-0.22, 0.8], [-0.08, 0.2], [0.82, 0.2], [0.82, 0.24], [-0.05, 0.24], [-0.18, 0.82], [-0.5, 0.93]], 0.66, 0.008), 'trim', 0, 0, -0.33)
    const bars = fine ? [0.2, 0.36, 0.28, 0.58, 0.86] : [0.24, 0.5, 0.92]
    const w = fine ? 0.13 : 0.23
    const gap = fine ? 0.18 : 0.3
    bars.forEach((h, i) => p.box(w, h, 0.34, 'light', (fine ? -0.01 : 0.06) + i * gap, 0.22, 0, 0.025))
    if (fine) {
      // the ruling of the paper and the time ticks on the base
      for (const z of [-0.25, 0.25]) p.box(0.86, 0.006, 0.018, 'inset', 0.37, 0.238, z, 0, 0)
      for (let i = 0; i < 9; i++) p.box(0.022, i % 4 ? 0.05 : 0.09, 0.012, 'trim', -0.1 + i * 0.11, 0.05, 0.512, 0, 0)
    }
    return 1.08
  },
  // search: a magnifier over an open book of entries
  magnifier(p, { fine }) {
    p.box(1.66, 0.11, 1.16, 'body', 0, 0, 0.04, 0.045, 2)
    // two pages, each a little raised towards the gutter
    for (const side of [-1, 1]) {
      p.add(upright([[0, 0], [side * 0.76, 0], [side * 0.76, 0.09], [side * 0.45, 0.14], [side * 0.14, 0.15], [0, 0.07]], 1.0, 0.012), 'face', 0, 0.1, -0.46)
      if (fine) for (let i = 0; i < 4; i++) p.box(0.46 - (i % 2) * 0.12, 0.012, 0.05, 'trim', side * 0.4 - (i % 2) * 0.06, 0.243, -0.26 + i * 0.18, 0, 0)
    }
    // the entry that was found
    p.box(0.52, 0.016, fine ? 0.09 : 0.16, 'light', -0.4, 0.244, 0.4, 0, 0)
    // the glass: built facing +z, then tipped back and turned to the camera, its handle down on the page
    const [x, y, z] = [0.02, 0.91, -0.08]
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, 0.62, 0, 'YXZ'))
    const put = (g, tone) => p.add(g.applyQuaternion(q), tone, x, y, z)
    const r = 0.42
    put(new THREE.TorusGeometry(r, fine ? 0.085 : 0.11, 10, 48), 'light')
    put(new THREE.CylinderGeometry(r, r, 0.03, 40).rotateX(Math.PI / 2), 'inset')
    // a glint on the lens, so it reads as glass and not as a lid
    for (const [from, len, at] of fine ? [[1.9, 1.0, r * 0.7], [2.2, 0.45, r * 0.52]] : [[1.9, 1.0, r * 0.62]]) put(new THREE.RingGeometry(at - 0.03, at + 0.03, 12, 1, from, len).translate(0, 0, 0.02), 'trim')
    // the handle runs down to the right
    const handle = (from, to, radius, tone) => put(new THREE.CylinderGeometry(radius, radius, to - from, 14).translate(0, -(from + to) / 2, 0).rotateZ(0.72), tone)
    handle(r + 0.05, r + 0.17, 0.085, 'trim')
    handle(r + 0.15, r + 0.52, fine ? 0.11 : 0.13, 'body')
    handle(r + 0.5, r + 0.56, fine ? 0.12 : 0.14, 'light')
    return 1.42
  },
  // vectors: a cube of space, points in it, and the query arrow from the corner to its nearest three
  vectors(p, { fine }) {
    p.box(1.3, 0.14, 1.3, 'body', 0, 0, 0, 0.055, 2)
    p.box(1.06, 0.012, 1.06, 'inset', 0, 0.137, 0, 0.005)
    const s = 0.57
    const [low, high] = [0.18, 1.32]
    const corners = [[-s, -s], [s, -s], [s, s], [-s, s]]
    const thick = fine ? 0.028 : 0.045
    corners.forEach(([x, z], i) => {
      const [nx, nz] = corners[(i + 1) % 4]
      rod(p, [x, low, z], [x, high, z], thick, 'trim')
      for (const y of [low, high]) rod(p, [x, y, z], [nx, y, nz], thick, 'trim')
      for (const y of [low, high]) p.box(0.11, 0.11, 0.11, y === high ? 'light' : 'face', x, y - 0.055, z, 0.025)
    })
    // Why from the left corner: from the back one the arrow points at the camera and is a dot
    const origin = [-s, low, s]
    // Why the arrow stops short of the three: its head would hide them
    const tip = new THREE.Vector3(0.04, 0.74, 0.0)
    const from = new THREE.Vector3(...origin)
    const way = tip.clone().sub(from).normalize()
    const neck = tip.clone().addScaledVector(way, -0.24)
    rod(p, origin, neck.toArray(), fine ? 0.05 : 0.075, 'light', 10)
    const head = new THREE.ConeGeometry(fine ? 0.12 : 0.17, 0.26, 16).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way))
    p.add(head, 'light', ...tip.clone().addScaledVector(way, -0.12).toArray())
    ball(p, 0.11, 'light', origin, 12)
    for (const at of [[0.02, 1.04, -0.16], [0.33, 0.86, -0.22], [0.34, 0.55, 0.14]]) ball(p, fine ? 0.13 : 0.17, 'light', at)
    // the rest of the cloud, farther off and dark
    const far = [[-0.3, 1.1, 0.2], [0.26, 0.36, 0.38], [-0.34, 0.5, -0.3], [-0.36, 1.06, -0.3], [0.36, 1.14, 0.2], [0.4, 0.38, -0.3], [-0.06, 0.34, 0.1]]
    for (const at of far.slice(0, fine ? 7 : 2)) ball(p, fine ? 0.07 : 0.1, 'face', at, 10)
    return 1.39
  },
  // files: a low cabinet with its drawer pulled out, hanging folders standing in it
  folders(p, { fine }) {
    p.box(1.4, 0.78, 0.6, 'body', 0, 0.05, -0.5, 0.07, 3)
    for (const x of [-0.58, 0.58]) p.box(0.18, 0.08, 0.4, 'inset', x, 0, -0.5, 0.02)
    p.box(1.18, 0.016, 0.4, 'face', 0, 0.826, -0.5, 0.007)
    // the drawer: a floor, two low sides and a front with a handle and a label
    p.box(1.3, 0.09, 1.0, 'body', 0, 0.12, 0.24, 0.02)
    for (const x of [-0.65, 0.65]) p.box(0.09, 0.3, 1.0, 'trim', x, 0.19, 0.24, 0.025)
    p.box(1.44, 0.44, 0.11, 'body', 0, 0.09, 0.74, 0.04, 2)
    p.box(0.46, 0.08, 0.05, 'trim', 0, 0.2, 0.81, 0.02)
    p.box(0.32, fine ? 0.09 : 0.14, 0.012, 'light', 0, 0.35, 0.8, 0, 0)
    // Why fewer in the small picture: three tabs still step across, four are a blur
    const n = fine ? 4 : 3
    const tw = fine ? 0.34 : 0.44
    for (let i = 0; i < n; i++) {
      // back to front: each shorter than the one behind, its tab further to the right
      const top = 1.12 - (i * 0.36) / (n - 1)
      const z = -0.1 + (i * 0.66) / (n - 1)
      const tx = -0.53 + (i * (1.06 - tw)) / (n - 1)
      const whole = i % 2 === (n - 1) % 2 && (fine || i === n - 1)
      p.add(upright([[-0.56, 0], [0.56, 0], [0.56, top - 0.14], [-0.56, top - 0.14]], 0.075), whole ? 'light' : 'face', 0, 0.2, z)
      p.add(upright([[tx, 0], [tx + tw, 0], [tx + tw - 0.06, 0.15], [tx + 0.06, 0.15]], 0.075), 'light', 0, 0.2 + top - 0.155, z)
      if (fine) p.box(tw * 0.5, 0.035, 0.012, 'lightInk', tx + tw / 2, 0.2 + top - 0.085, z + 0.078, 0, 0)
      // the hanging rail's hooks rest on the drawer's sides
      if (fine) p.box(1.3, 0.035, 0.035, 'trim', 0, 0.46, z + 0.095, 0.01)
    }
    return 1.33
  },
  // a warehouse: a hall under a saw-tooth roof, its big door open, goods on pallets inside and out
  warehouse(p, { fine }) {
    p.box(1.68, 0.09, 1.6, 'body', 0, 0, 0, 0.035, 2)
    const teeth = fine ? 3 : 2
    const w = 1.56 / teeth
    const [eave, ridge] = [0.82, 1.28]
    // Why each tooth falls towards +x: its long slope is then seen by the camera, and the saw edge runs along the front
    const roof = Array.from({ length: teeth }, (_, i) => [[0.78 - i * w, eave], [0.78 - (i + 1) * w, ridge]]).flat()
    const outline = [...roof, [-0.78, eave]]
    // the back wall and the far half are solid; the front is a frame round the open door
    p.add(upright([[-0.78, 0], [0.78, 0], ...outline], 0.86, 0.025), 'body', 0, 0.07, -0.72)
    const door = [[-0.5, 0], [0.5, 0], [0.5, 0.62], [-0.5, 0.62]]
    p.add(upright([[-0.78, 0], door[0], door[3], door[2], door[1], [0.78, 0], ...outline], 0.14, 0.025), 'body', 0, 0.07, 0.14)
    p.box(1.0, 0.62, 0.012, 'inset', 0, 0.08, 0.146, 0, 0)
    // the roll door drawn up over the opening
    p.box(1.06, 0.09, 0.09, 'trim', 0, 0.69, 0.3, 0.03)
    const slope = Math.atan2(ridge - eave, w)
    const length = Math.hypot(ridge - eave, w)
    for (let i = 0; i < teeth; i++) {
      const x = 0.78 - (i + 0.5) * w
      const y = 0.07 + (eave + ridge) / 2
      // a sheet lying on the slope, lifted along its normal so it does not flicker
      const lay = (long, deep, z, tone, lift) => p.add(new THREE.BoxGeometry(long, 0.016, deep), tone, x + Math.sin(slope) * lift, y + Math.cos(slope) * lift, z, 0, 0, -slope)
      lay(length * 0.62, 0.78, -0.24, 'light', 0.012)
      if (fine) for (const z of [-0.45, -0.24, -0.03]) lay(length * 0.62, 0.028, z, 'trim', 0.022)
      // the slope's edge along the front
      lay(length, 0.07, 0.24, 'trim', 0.01)
    }
    const pallet = (x, z, size, tall) => {
      p.box(size + 0.08, 0.07, size + 0.04, 'trim', x, 0.09, z, 0.012)
      p.box(size, size * 0.8, size, 'light', x, 0.16, z, 0.04)
      if (fine) p.box(size * 0.16, size * 0.8, 0.012, 'lightHi', x, 0.16, z + size / 2 + 0.002, 0, 0)
      if (tall) p.box(size * 0.7, size * 0.6, size * 0.7, 'light', x - 0.02, 0.165 + size * 0.8, z - 0.02, 0.035)
    }
    // one in the doorway, the others on the apron in front
    pallet(-0.24, 0.3, 0.32, true)
    pallet(0.34, 0.57, 0.34, false)
    if (fine) pallet(-0.54, 0.6, 0.24, false)
    return 1.37
  },
  // a pipeline: in through one flange, filtered in the hopper, out through the other
  pipeline(p, { fine }) {
    p.box(1.68, 0.1, 1.0, 'body', 0, 0, 0, 0.035, 2)
    const y = 0.45
    const across = (r, len, x, tone, sides = 24) => p.add(new THREE.CylinderGeometry(r, r, len, sides), tone, x, y, 0, 0, 0, Math.PI / 2)
    across(fine ? 0.17 : 0.21, 1.62, 0, 'light')
    for (const x of [-0.76, -0.46, 0.46, 0.76]) {
      if (!fine && Math.abs(x) < 0.5) continue
      across(fine ? 0.25 : 0.3, fine ? 0.09 : 0.13, x, 'trim')
      if (fine) for (let i = 0; i < 6; i++) p.add(new THREE.SphereGeometry(0.028, 8, 6), 'face', x + Math.sign(x) * 0.048, y + 0.205 * Math.sin((i / 6) * Math.PI * 2), 0.205 * Math.cos((i / 6) * Math.PI * 2))
    }
    // saddles under the pipe
    for (const x of [-0.61, 0.61]) p.box(0.14, 0.24, 0.3, 'face', x, 0.09, 0, 0.025)
    // the filter box the pipe runs through
    p.box(0.66, 0.62, 0.78, 'body', 0, 0.09, 0, 0.06, 2)
    p.box(0.42, 0.3, 0.014, 'inset', 0, 0.26, 0.392, 0.005)
    for (let i = 0; i < 3; i++) p.box(0.34, fine ? 0.035 : 0.06, 0.012, i === 1 ? 'light' : 'trim', 0, 0.3 + i * 0.09, 0.401, 0, 0)
    // the hopper on top: a square funnel, wide at the mouth, the raw stuff lying in it
    const funnel = (top, bottom, h, at, tone) => p.add(new THREE.CylinderGeometry(top, bottom, h, 4, 1).toNonIndexed().rotateY(Math.PI / 4), tone, 0, at + h / 2, 0)
    funnel(0.22, 0.22, 0.1, 0.7, 'trim')
    funnel(0.62, 0.22, 0.42, 0.79, 'face')
    const rim = circle(0.66, 4).map(([x, z]) => [(x - z) * Math.SQRT1_2, (x + z) * Math.SQRT1_2])
    const mouth = circle(0.52, 4, true).map(([x, z]) => [(x + z) * Math.SQRT1_2, (z - x) * Math.SQRT1_2])
    p.add(prism(rim, 0.09, 0.02, [mouth]), 'trim', 0, 1.19, 0)
    p.box(0.72, 0.02, 0.72, 'inset', 0, 1.2, 0, 0)
    for (const [x, z, size] of fine ? [[-0.17, -0.12, 0.2], [0.15, -0.16, 0.16], [0.06, 0.16, 0.22], [-0.2, 0.18, 0.13]] : [[-0.13, -0.1, 0.28], [0.13, 0.13, 0.28]]) p.box(size, size * 0.8, size, 'light', x, 1.21, z, 0.04)
    return 1.43
  },
  // a model: a chip on a board, pins on all four sides, a three-layer network raised on its die
  chip(p, { fine }) {
    p.box(1.68, 0.12, 1.68, 'body', 0, 0, 0, 0.04, 2)
    p.box(1.16, 0.26, 1.16, 'body', 0, 0.16, 0, 0.05, 2)
    const pins = fine ? 7 : 4
    const step = 0.9 / (pins - 1)
    for (let i = 0; i < pins; i++) {
      const t = -0.45 + i * step
      for (const side of [-1, 1]) {
        p.box(0.18, 0.07, fine ? 0.07 : 0.13, 'trim', side * 0.69, 0.19, t, 0, 0)
        p.box(0.07, 0.1, fine ? 0.07 : 0.13, 'trim', side * 0.76, 0.11, t, 0, 0)
        p.box(fine ? 0.07 : 0.13, 0.07, 0.18, 'trim', t, 0.19, side * 0.69, 0, 0)
        p.box(fine ? 0.07 : 0.13, 0.1, 0.07, 'trim', t, 0.11, side * 0.76, 0, 0)
      }
    }
    // the die, with its coloured edge
    p.box(1.16, 0.05, 1.16, 'light', 0, 0.41, 0, 0.012)
    p.box(fine ? 1.09 : 1.02, 0.06, fine ? 1.09 : 1.02, 'inset', 0, 0.415, 0, 0.008)
    // Why a relief seen from above and not on stems: raised high, the nodes cover each other and read as a bunch of balls
    // Why six in the small picture, each larger: seven small ones ran into one pink patch
    const counts = fine ? [3, 4, 2] : [2, 3, 1]
    const gap = fine ? 0.29 : 0.43
    const layers = counts.map((n, k) => Array.from({ length: n }, (_, i) => [(k - 1) * (fine ? 0.39 : 0.44), fine ? [0.55, 0.66, 0.77][k] : 0.7, (i - (n - 1) / 2) * gap]))
    for (const k of [0, 1])
      for (const a of layers[k]) for (const b of layers[k + 1]) rod(p, a, b, fine ? 0.012 : 0.045, 'lightBar', 5)
    for (const [x, y, z] of layers.flat()) {
      p.cyl(fine ? 0.05 : 0.07, y - 0.49, 'trim', x, 0.47, z, 0, 10)
      p.cyl(fine ? 0.095 : 0.13, 0.09, 'light', x, y - 0.035, z, 0.03, 16)
      if (fine) p.cyl(0.035, 0.012, 'lightHi', x, y + 0.052, z, 0.003, 10)
    }
    // the small parts on the board's corners
    if (fine) for (const x of [-0.7, 0.7]) for (const z of [-0.7, 0.7]) p.cyl(0.07, 0.04, 'face', x, 0.11, z, 0.012, 12)
    return 0.84
  },
}

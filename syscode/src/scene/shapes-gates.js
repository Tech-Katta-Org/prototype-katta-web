// Why this file: the gatekeeping and watching parts have their own small machines, made to the same rules as the 12 in shapes.js: black bodies, one colour on whole working pieces, details on top, +x and +z
import * as THREE from 'three'
import { band, circle, prism, roundBox, upright as facingZ } from './solid.js'

// Why rounded by hand: card, screen and island corners need the same soft turn as the rounded boxes
const rounded = (w, h, r, cx = 0, cy = 0, n = 4) =>
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sy], q) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = ((q + i / n) * Math.PI) / 2
      return [cx + sx * (w / 2 - r) + r * Math.cos(a), cy + sy * (h / 2 - r) + r * Math.sin(a)]
    }),
  )
// a disc's outline moved to a place, for faces drawn in [x, y]
const dot = (r, x, y, n = 20) => circle(r, n).map(([a, b]) => [a + x, b + y])

export const GATE_SHAPES = {
  // waf: a wall of staggered bricks across the way, a large shield on its front
  wall(p, { fine }) {
    // Why the wall faces +z: that side gets the most light, so the joints between the bricks can be seen
    // a box given by its depth, height and length along the wall, and by how far forward and how far along it stands
    const stone = (depth, h, length, tone, forward, y, along, r, s) => p.box(length, h, depth, tone, -along, y, forward, r, s)
    stone(0.76, 0.12, 1.68, 'body', -0.14, 0, 0, 0.045, 2)
    // Why a dark core just behind the brick faces: it draws crisp joints between lighter bricks, and leaves no hole to look through
    stone(0.41, 0.84, 1.58, 'inset', -0.22, 0.11, 0, 0)
    // Why fewer courses in the small picture: thin joints are noise at 36 px
    const rows = fine ? 4 : 3
    const h = 0.84 / rows
    const length = fine ? 0.41 : 0.54
    for (let row = 0; row < rows; row++) {
      // every other course starts half a brick later
      for (let z = -0.8 - (row % 2) * (length / 2); z < 0.8; z += length) {
        const [from, to] = [Math.max(-0.8, z), Math.min(0.8, z + length - 0.06)]
        if (to - from > 0.06) stone(0.45, h - 0.055, to - from, (row + Math.round(z * 5)) % 3 ? 'trim' : 'face', -0.22, 0.135 + row * h, (from + to) / 2, 0.028)
      }
    }
    // the coping stones that close the wall
    for (const z of [-0.54, 0, 0.54]) stone(0.5, 0.1, 0.52, 'body', -0.22, 0.96, z, 0.035, 2)
    // Why the shield rises over the wall: its pointed head is the silhouette that says guard at drawer size
    const shield = (s) =>
      [[0, 0.16], [0.26, 0.28], [0.43, 0.48], [0.5, 0.74], [0.5, 1.22], [0.26, 1.24], [0, 1.34], [-0.26, 1.24], [-0.5, 1.22], [-0.5, 0.74], [-0.43, 0.48], [-0.26, 0.28]].map(([z, y]) => [z * s, 0.76 + (y - 0.76) * s])
    const big = fine ? 0.86 : 1.05
    p.add(facingZ(shield(big), 0.17, 0.045), 'light', 0, 0, -0.01)
    // a sunk field and a raised boss on it, so the shield is built and not painted
    p.add(facingZ(shield(big * 0.76), 0.02, 0.006), 'lightInk', 0, 0, 0.155)
    p.add(facingZ(shield(big * 0.64), 0.06, 0.02), 'light', 0, 0, 0.16)
    // a keyhole: round head and flared slot
    const k = fine ? 1 : 1.35
    p.add(facingZ(dot(0.095 * k, 0, 0.86), 0.022, 0.006), 'lightInk', 0, 0, 0.217)
    p.add(facingZ([[-0.04 * k, 0.86], [0.04 * k, 0.86], [0.075 * k, 0.58], [-0.075 * k, 0.58]], 0.02, 0.005), 'lightInk', 0, 0, 0.217)
    if (fine) for (const [z, y] of [[-0.35, 1.08], [0.35, 1.08], [0, 0.35]]) p.add(facingZ(dot(0.035, z, y, 10), 0.03, 0.008), 'lightHi', 0, 0, 0.16)
    return 1.34
  },

  // identity: an ID badge standing in a reader
  badge(p, { fine }) {
    p.box(1.52, 0.3, 0.96, 'body', 0, 0, 0.02, 0.09, 3)
    p.box(1.34, 0.014, 0.8, 'face', 0, 0.297, 0.02, 0.007)
    // the slot the card stands in, with raised lips
    p.box(1.14, 0.04, 0.24, 'trim', 0, 0.3, -0.14, 0.015)
    p.box(1.02, 0.008, 0.13, 'inset', 0, 0.34, -0.14, 0, 0)
    // reading lamps and a contact pad in front of it
    if (fine) {
      for (let i = 0; i < 3; i++) p.cyl(0.042, 0.03, i ? 'trim' : 'light', -0.52 + i * 0.14, 0.3, 0.3, 0.01, 14)
      p.box(0.44, 0.02, 0.2, 'inset', 0.34, 0.3, 0.29, 0.006)
      for (let i = 0; i < 4; i++) p.box(0.04, 0.008, 0.13, 'trim', 0.22 + i * 0.08, 0.32, 0.29, 0, 0)
      for (let i = 0; i < 7; i++) p.box(0.05, 0.11, 0.012, 'inset', -0.3 + i * 0.1, 0.09, 0.5, 0.004)
    }
    p.box(0.012, 0.07, 0.52, 'light', 0.763, 0.13, 0.02, 0.004)
    // Why upright and portrait: the laptop's lid is wide and leans far; a tall card with a lanyard slot reads as a badge
    p.inFrame(0, 0.33, -0.14, -0.13, () => {
      const [w, h] = [fine ? 0.92 : 1.02, 1.08]
      p.add(facingZ(rounded(w, h, 0.1, 0, h / 2 - 0.04), 0.1, 0.022, [rounded(0.26, 0.065, 0.03, 0, 0.93)]), 'light', 0, 0, -0.05)
      const z = 0.048
      // the portrait: a dark window with head and shoulders
      const s = fine ? 1 : 1.18
      const y = fine ? 0.57 : 0.52
      p.add(facingZ(rounded(0.48 * s, 0.5 * s, 0.07, 0, y), 0.014, 0.004), 'lightInk', 0, 0, z)
      p.add(facingZ(dot(0.105 * s, 0, y + 0.07 * s), 0.02, 0.006), 'lightHi', 0, 0, z)
      p.add(facingZ([...Array.from({ length: 9 }, (_, i) => [0.18 * s * Math.cos((i / 8) * Math.PI), y - 0.22 * s + 0.16 * s * Math.sin((i / 8) * Math.PI)])], 0.02, 0.006), 'lightHi', 0, 0, z)
      if (!fine) return
      // the name line, a shorter one and the chip
      p.add(facingZ(rounded(0.6, 0.065, 0.03, 0, 0.225), 0.012, 0.004), 'lightInk', 0, 0, z)
      p.add(facingZ(rounded(0.36, 0.05, 0.024, -0.12, 0.11), 0.012, 0.004), 'lightInk', 0, 0, z)
      p.add(facingZ(rounded(0.14, 0.11, 0.025, 0.23, 0.1), 0.022, 0.007), 'lightHi', 0, 0, z)
    })
    return 1.38
  },

  // secrets: a heavy safe, its round door a little open
  safe(p, { fine }) {
    const front = 0.22
    for (const x of [-0.58, 0.58]) for (const z of [-0.62, 0.08]) p.box(0.24, 0.1, 0.24, 'trim', x, 0, z, 0.035, 2)
    // back, sides, floor and roof, so the open door shows a real inside
    p.box(1.46, 1.16, 0.34, 'body', 0, 0.08, -0.6, 0.09, 3)
    for (const x of [-0.645, 0.645]) p.box(0.17, 1.16, 0.77, 'body', x, 0.08, front - 0.385, 0.06, 2)
    p.box(1.3, 0.15, 0.74, 'body', 0, 1.09, front - 0.385, 0.045, 2)
    p.box(1.3, 0.15, 0.74, 'body', 0, 0.08, front - 0.385, 0.045, 2)
    p.box(1.14, 0.88, 0.03, 'inset', 0, 0.22, -0.42, 0)
    p.box(1.14, 0.04, 0.6, 'trim', 0, 0.64, -0.12, 0.01)
    // what is kept: sealed boxes on the two shelves
    for (const [x, y] of [[0.14, 0.22], [0.42, 0.22], [0.3, 0.68]]) p.box(0.23, 0.2, 0.34, 'light', x, y, -0.04, 0.03)
    // a lid plate on top and a vent on the side
    p.box(1.14, 0.03, 0.66, 'face', 0, 1.235, -0.28, 0.012)
    if (fine) {
      for (const x of [-0.48, 0.48]) for (const z of [-0.52, -0.04]) p.cyl(0.04, 0.025, 'trim', x, 1.262, z, 0.008, 12)
      for (let i = 0; i < 4; i++) p.box(0.012, 0.045, 0.5, 'inset', 0.732, 0.36 + i * 0.13, -0.28, 0.004)
    }
    // Why placed by hand and not inFrame: the door turns about the upright hinge at its left edge
    const open = -0.36
    const [hx, hz] = [-0.62, front + 0.03]
    const door = (geometry, tone, u, y, v) => p.add(geometry, tone, hx + u * Math.cos(open) + v * Math.sin(open), y, hz - u * Math.sin(open) + v * Math.cos(open), 0, open)
    door(facingZ(rounded(1.2, 1.02, 0.11, 0.6, 0), 0.18, 0.04), 'light', 0, 0.66, 0)
    door(facingZ(rounded(1.0, 0.82, 0.08, 0.6, 0), 0.02, 0.006, [rounded(0.93, 0.75, 0.055, 0.6, 0)]), 'lightInk', 0, 0.66, 0.175)
    // the hinge knuckles
    for (const y of [0.3, 0.86]) door(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 14), 'trim', 0, y + 0.08, 0.06)
    // the bolts that stand out of the free edge
    for (const y of [0.4, 0.66, 0.92]) door(new THREE.CylinderGeometry(0.055, 0.055, 0.12, 12).rotateZ(Math.PI / 2), 'trim', 1.21, y, 0.09)
    // the vault wheel: a thick rim, spokes and a hub with knobs
    const wheel = fine ? 0.25 : 0.29
    door(new THREE.TorusGeometry(wheel, fine ? 0.045 : 0.07, 8, 32), 'body', 0.62, 0.66, 0.27)
    for (let i = 0; i < 3; i++) {
      door(new THREE.BoxGeometry(wheel * 2.5, 0.055, 0.045).rotateZ((i * Math.PI) / 3 + 0.25), 'body', 0.62, 0.66, 0.25)
      if (!fine) continue
      for (const way of [-1.25, 1.25]) {
        const a = (i * Math.PI) / 3 + 0.25
        door(new THREE.SphereGeometry(0.05, 10, 6), 'trim', 0.62 + Math.cos(a) * wheel * way, 0.66 + Math.sin(a) * wheel * way, 0.25)
      }
    }
    door(new THREE.CylinderGeometry(0.1, 0.11, 0.13, 20).rotateX(Math.PI / 2), 'trim', 0.62, 0.66, 0.25)
    door(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 14).rotateX(Math.PI / 2), 'lightHi', 0.62, 0.66, 0.33)
    return 1.27
  },

  // api-gateway: a gatehouse over a road, with a barrier arm and a card reader
  gatehouse(p, { fine }) {
    p.box(1.68, 0.1, 1.64, 'body', 0, 0, 0, 0.04, 2)
    p.box(1.66, 0.012, 0.94, 'inset', 0, 0.097, 0, 0.004)
    // road marks that run on through the gate
    // Why two in the small picture: four short dashes are specks at 36 px
    for (const x of fine ? [-0.62, -0.21, 0.2, 0.61] : [-0.5, 0.55]) p.box(fine ? 0.22 : 0.36, 0.01, fine ? 0.055 : 0.1, 'trim', x, 0.106, 0, 0, 0)
    for (const z of [-0.66, 0.66]) {
      p.box(0.42, 0.13, 0.34, 'trim', -0.12, 0.09, z, 0.035, 2)
      p.box(0.34, 0.98, 0.27, 'body', -0.12, 0.16, z, 0.06, 3)
      if (fine) p.box(0.012, 0.56, 0.08, 'inset', 0.052, 0.4, z, 0)
    }
    // Why the whole lintel red in the small picture: with the arm it is the gate's shape in one colour
    p.box(0.46, 0.24, 1.68, fine ? 'body' : 'light', -0.12, 1.11, 0, 0.07, 3)
    // the lit roof and the sign band of the lintel
    if (fine) {
      p.box(0.34, 0.06, 1.5, 'light', -0.12, 1.34, 0, 0.022)
      p.box(0.014, 0.09, 1.12, 'light', 0.112, 1.185, 0, 0.005)
    }
    // Why raised a little: a level arm hides behind the reader; a rising one reads as a barrier at any size
    const rise = -0.2
    const thick = fine ? 0.15 : 0.27
    const arm = (length, from, tone, extra = 0) => {
      const at = from + length / 2
      p.add(new THREE.BoxGeometry((fine ? 0.11 : 0.18) + extra, thick + extra, length), tone, 0.22, 0.56 - at * Math.sin(rise) + 0, -0.62 + at * Math.cos(rise), rise)
    }
    arm(1.34, 0, 'light')
    for (let i = 0; i < (fine ? 4 : 2); i++) arm(fine ? 0.11 : 0.18, (fine ? 0.24 : 0.34) + i * (fine ? 0.28 : 0.48), 'lightInk', 0.008)
    // the arm's pivot box and counterweight
    p.box(0.26, 0.46, 0.24, 'trim', 0.2, 0.1, -0.64, 0.05, 2)
    p.add(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 18).rotateZ(Math.PI / 2), 'light', 0.21, 0.56, -0.62)
    // Why no card reader in the small picture: it stood before the arm and the two were one red lump
    if (!fine) return 1.35
    // the card reader on its post, facing the one who arrives
    p.box(0.11, 0.42, 0.11, 'trim', 0.64, 0.09, 0.62, 0.025)
    p.box(0.26, 0.36, 0.32, 'light', 0.66, 0.48, 0.62, 0.06, 2)
    p.box(0.012, 0.15, 0.19, 'lightInk', 0.793, 0.62, 0.62, 0)
    p.box(0.014, 0.035, 0.1, 'lightHi', 0.8, 0.68, 0.62, 0)
    p.box(0.014, 0.03, 0.14, 'lightInk', 0.793, 0.54, 0.62, 0)
    return 1.4
  },

  // external-service: a sealed box on an island of its own, its cable and plug reaching past the edge
  island(p, { fine }) {
    const shore = (w, d, r) => rounded(w, d, r, -0.2, -0.1)
    p.add(prism(shore(1.28, 1.44, 0.3), 0.16, 0.045), 'body', 0, 0, 0)
    p.add(prism(shore(1.12, 1.28, 0.23), 0.02, 0.006), 'face', 0, 0.157, 0)
    // Why dashes: a broken border says outside the system
    const dash = (x, z, along) => p.box(along ? 0.14 : 0.055, 0.014, along ? 0.055 : 0.14, 'lightBar', x, 0.176, z, 0.004)
    for (let i = 0; i < 4; i++) {
      for (const z of [-0.68, 0.48]) dash(-0.56 + i * 0.24, z, true)
      for (const x of [-0.76, 0.36]) dash(x, -0.46 + i * 0.24, false)
    }
    // the box: black walls, a whole white lid and a seam between
    const [x, z] = [-0.3, -0.22]
    p.box(0.76, 0.6, 0.76, 'body', x, 0.18, z, 0.07, 3)
    p.box(0.7, 0.05, 0.7, 'inset', x, 0.76, z, 0)
    // Why a black frame round the white: without it the lid melts into a white sheet
    p.box(0.84, 0.2, 0.84, 'body', x, 0.8, z, 0.07, 3)
    p.box(0.64, 0.08, 0.64, 'light', x, 0.965, z, 0.032, 2)
    for (const side of [-1, 1]) {
      p.box(0.012, 0.075, 0.6, 'light', x + side * 0.42, 0.862, z, 0.004)
      p.box(0.6, 0.075, 0.012, 'light', x, 0.862, z + side * 0.42, 0.004)
    }
    if (fine) {
      p.box(0.36, 0.008, 0.36, 'lightBar', x, 1.043, z, 0.003)
      p.box(0.26, 0.012, 0.26, 'light', x, 1.044, z, 0.004)
      for (const u of [-0.36, 0.36]) for (const v of [-0.36, 0.36]) p.cyl(0.03, 0.012, 'trim', x + u, 0.995, z + v, 0.004, 10)
      for (let i = 0; i < 4; i++) p.box(0.012, 0.3, 0.06, 'inset', x + 0.382, 0.31, z - 0.2 + i * 0.13, 0)
    }
    // the socket the cable leaves from
    p.add(new THREE.CylinderGeometry(0.13, 0.13, 0.07, 20).rotateX(Math.PI / 2), 'trim', x, 0.45, z + 0.39)
    const path = new THREE.CatmullRomCurve3([[x, 0.45, z + 0.4], [-0.26, 0.38, 0.45], [-0.02, 0.27, 0.64], [0.24, 0.3, 0.58], [0.36, 0.36, 0.42], [0.5, 0.36, 0.4]].map((v) => new THREE.Vector3(...v)))
    p.add(new THREE.TubeGeometry(path, 28, fine ? 0.055 : 0.08, 8), 'light', 0, 0, 0)
    // the plug hangs over the gap: grip, collar, face and two pins
    const along = (r, h, tone, at, py = 0.36, pz = 0.4) => p.add(new THREE.CylinderGeometry(r, r, h, 20).rotateZ(Math.PI / 2), tone, at, py, pz)
    along(0.09, 0.08, 'trim', 0.5)
    along(0.15, 0.18, 'light', 0.62)
    along(0.165, 0.045, 'lightBar', 0.7)
    for (const pz of [0.34, 0.46]) along(fine ? 0.027 : 0.042, 0.13, 'lightHi', 0.775, 0.36, pz)
    return 1.06
  },

  // coordination-service: three equal members on a round table, linked in a triangle; the lit one under its ring is the leader
  quorum(p, { fine }) {
    p.cyl(0.84, 0.15, 'body', 0, 0, 0, 0.05, 40)
    p.cyl(0.74, 0.02, 'inset', 0, 0.145, 0, 0.006, 40)
    p.add(new THREE.TorusGeometry(0.79, fine ? 0.014 : 0.026, 4, 48), 'light', 0, 0.152, 0, Math.PI / 2)
    // Why the leader stands at the back: the bar between the two others is then in full view, and the three read as a triangle
    const seats = [1.25, 1.25 + 2 / 3, 1.25 + 4 / 3].map((t) => [0.57 * Math.cos(t * Math.PI), 0.57 * Math.sin(t * Math.PI)])
    // Why thicker in the small picture: a thin bar is gone at 36 px
    const thick = fine ? 0.09 : 0.15
    // the three links, at half the members' height
    seats.forEach(([ax, az], i) => {
      const [bx, bz] = seats[(i + 1) % 3]
      const turn = -Math.atan2(bz - az, bx - ax)
      p.add(roundBox(Math.hypot(bx - ax, bz - az), thick, thick, 0.025, 1), 'lightBar', (ax + bx) / 2, 0.47, (az + bz) / 2, 0, turn)
    })
    const r = fine ? 0.2 : 0.23
    seats.forEach(([x, z], i) => {
      const leader = i === 0
      p.cyl(r + 0.045, 0.08, 'trim', x, 0.16, z, 0.025, 24)
      // the same body and cap on all three: equals, but for the colour
      p.cyl(r, 0.62, leader ? 'light' : 'face', x, 0.22, z, 0.05, 24)
      // Why flush: a raised cap read as a bottle's neck
      p.cyl(r * 0.7, 0.014, leader ? 'lightBar' : 'trim', x, 0.832, z, 0.004, 24)
    })
    // Why one flat ring with nothing on it: points and balls made a toy of the leader
    const [x, z] = seats[0]
    const tube = fine ? 0.042 : 0.068
    p.add(new THREE.TorusGeometry(r * 1.55, tube, 8, 48), 'light', x, 1.2, z, Math.PI / 2)
    return 1.2 + tube
  },

  // monitoring: a wide screen on a foot with a graph, two gauges and a row of lamps
  monitor(p, { fine }) {
    p.box(1.3, 0.16, 0.8, 'body', 0, 0, 0.06, 0.06, 3)
    for (let i = 0; i < 5; i++) {
      if (!fine && i % 2) continue
      p.cyl(fine ? 0.05 : 0.085, 0.04, i < 3 ? 'light' : 'trim', -0.4 + i * 0.2, 0.155, 0.31, 0.012, 14)
    }
    p.box(0.42, 0.03, 0.28, 'face', 0, 0.155, -0.1, 0.012)
    p.box(0.24, 0.36, 0.11, 'trim', 0, 0.16, -0.14, 0.035, 2)
    p.inFrame(0, 0.36, -0.08, -0.09, () => {
      p.add(facingZ(rounded(1.68, 1.04, 0.09, 0, 0.52), 0.14, 0.035), 'body', 0, 0, -0.08)
      p.add(facingZ(rounded(1.52, 0.88, 0.04, 0, 0.52), 0.012, 0.004), 'inset', 0, 0, 0.056)
      // Why a filled area and not only a line: a whole coloured piece is what reads from far away
      const graph = [[-0.68, 0.34], [-0.48, 0.52], [-0.32, 0.43], [-0.12, 0.74], [0.04, 0.6], [0.2, 0.84]]
      p.add(facingZ([[-0.68, 0.16], [0.2, 0.16], ...[...graph].reverse()], 0.022, 0.006), 'light', 0, 0, 0.06)
      p.add(facingZ(band(graph, fine ? 0.05 : 0.08), 0.02, 0.005), 'lightHi', 0, 0, 0.074)
      if (fine) {
        for (let i = 0; i < 4; i++) p.box(0.008, 0.6, 0.006, 'lightInk', -0.5 + i * 0.19, 0.17, 0.084, 0, 0)
        p.box(0.94, 0.016, 0.01, 'trim', -0.24, 0.13, 0.068, 0, 0)
      }
      // two gauges: a dial arc and a needle each
      for (const [y, value] of [[0.72, 0.9], [0.3, 2.2]]) {
        const r = 0.15
        p.add(new THREE.TorusGeometry(r, fine ? 0.04 : 0.055, 6, 30, Math.PI * 1.5), 'light', 0.5, y, 0.085, 0, 0, -Math.PI / 4)
        p.add(new THREE.BoxGeometry(r * 0.95, 0.035, 0.02), 'lightHi', 0.5 + Math.cos(value) * r * 0.4, y + Math.sin(value) * r * 0.4, 0.084, 0, 0, value)
        p.add(new THREE.SphereGeometry(0.035, 10, 6), 'lightHi', 0.5, y, 0.084)
      }
      // a vent on the frame's top edge
      if (fine) for (let i = 0; i < 8; i++) p.box(0.09, 0.012, 0.05, 'inset', -0.49 + i * 0.14, 1.035, -0.015, 0)
    })
    return 1.4
  },
}

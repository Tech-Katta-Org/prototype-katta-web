// Why this file: the six parts that run code or pass messages on have shapes of their own, in the same build as shapes.js: black body, one colour on the working pieces.
import * as THREE from 'three'
import { band, circle, disc, prism, roundBox, upright } from './solid.js'

// Why a turned frame: a tile or a dial square to an axis is seen at a hard slant; turned towards the camera it reads, and still shows one edge
const FACING = 0.52

// Why its own helper: inFrame only tilts about x, and these pieces stand on a turned axis
function turned(p, angle) {
  const frame = new THREE.Matrix4().makeRotationY(angle)
  return (geometry, tone, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const local = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)
    p.add(geometry.applyMatrix4(local).applyMatrix4(frame), tone)
  }
}

// a box standing on y, for the turned frames
const block = (w, h, d, r = 0.03, s = 1) => roundBox(w, h, d, r, s).translate(0, h / 2, 0)

// Why one curly bracket drawn by hand and mirrored: the pair says "a piece of code" with no letter and no vendor's mark
const BRACE = [[0.17, 0.33], [0.06, 0.32], [0.01, 0.26], [0, 0.1], [-0.04, 0.035], [-0.11, 0], [-0.04, -0.035], [0, -0.1], [0.01, -0.26], [0.06, -0.32], [0.17, -0.33]]

export const FLOW_SHAPES = {
  // function: a tile of code that floats over its pad, there only while it runs
  braces(p, { fine }) {
    p.cyl(0.6, 0.12, 'body', 0, 0, 0, 0.045, 40)
    p.cyl(0.46, 0.04, 'inset', 0, 0.11, 0, 0.01, 32)
    p.add(new THREE.TorusGeometry(0.36, fine ? 0.032 : 0.055, 6, 48), 'light', 0, 0.155, 0, Math.PI / 2)
    p.cyl(0.16, 0.05, 'trim', 0, 0.14, 0, 0.015, 24)
    // a second, smaller ring in the air: the lift that holds the tile up, so it is not read as standing on the pad
    p.add(new THREE.TorusGeometry(0.22, fine ? 0.028 : 0.05, 6, 40), 'light', 0, 0.33, 0, Math.PI / 2)
    const put = turned(p, FACING)
    // Why the gap under the tile: floating is what tells it from a screen on a foot
    const low = 0.52
    put(block(1.34, 0.94, 0.2, 0.09, 3), 'body', 0, low, 0)
    put(block(1.18, 0.78, 0.02, 0.008), 'inset', 0, low + 0.08, 0.098)
    const mid = low + 0.47
    // Why wider in the small picture: thin brackets close up into two dots at 36 px
    const width = fine ? 0.115 : 0.16
    for (const side of [1, -1]) {
      const path = BRACE.map(([x, y]) => [side * (x - 0.36), y])
      put(upright(band(path, width), 0.1, 0.025), 'light', 0, mid, 0.1)
    }
    if (fine) {
      // the three dots of code still to be written, between the brackets
      for (const x of [-0.15, 0, 0.15]) put(upright(circle(0.045, 12).map(([a, b]) => [a + x, b]), 0.05, 0.012), 'lightHi', 0, mid, 0.1)
      // a header strip on the top edge, as the other parts carry
      put(block(0.7, 0.014, 0.07, 0), 'trim', 0, low + 0.935, 0)
    }
    return low + 0.95
  },
  // scheduler: a round clock on a foot, the time left to wait as a coloured slice
  clock(p, { fine }) {
    const put = turned(p, FACING)
    const y = 0.74
    const r = 0.6
    put(block(1.04, 0.13, 0.66, 0.05, 2), 'body', 0, 0, 0)
    for (const x of [-0.3, 0.3]) put(block(0.16, 0.2, 0.26, 0.04), 'trim', x, 0.11, 0)
    // Why `rx`: a disc stands along y as made, and the clock looks along z
    put(disc(r, 0.34, 0.08, 40), 'body', 0, y, -0.17, Math.PI / 2)
    put(new THREE.TorusGeometry(r - 0.075, fine ? 0.04 : 0.055, 8, 48), 'trim', 0, y, 0.175)
    put(disc(r - 0.1, 0.02, 0.006, 40), 'inset', 0, y, 0.165, Math.PI / 2)
    // the slice from twelve to four: the colour that says "time"
    const face = 0.183
    const slice = [[0, 0], ...Array.from({ length: 15 }, (_, i) => {
      const a = Math.PI / 2 - (i / 14) * ((Math.PI * 2) / 3)
      return [Math.cos(a) * (r - 0.15), Math.sin(a) * (r - 0.15)]
    })]
    put(upright(slice, 0.03, 0.008), 'light', 0, y, face)
    // Why four marks only in the small picture: twelve blur into a ring
    const marks = fine ? 12 : 4
    for (let i = 0; i < marks; i++) {
      const a = (i / marks) * Math.PI * 2
      const big = i % (marks / 4) === 0
      put(roundBox(big ? 0.05 : 0.03, big ? 0.11 : 0.06, 0.02, 0, 0), big ? 'lightHi' : 'trim', Math.sin(a) * 0.4, y + Math.cos(a) * 0.4, face + 0.02, 0, 0, -a)
    }
    // two hands at the ends of the slice, above it
    const hand = (length, width, a) => put(roundBox(width, length, 0.035, 0.012, 1), 'lightHi', (Math.sin(a) * length) / 2, y + (Math.cos(a) * length) / 2, face + 0.05, 0, 0, -a)
    hand(0.43, fine ? 0.05 : 0.085, 0)
    hand(0.31, fine ? 0.07 : 0.1, (Math.PI * 2) / 3)
    put(disc(0.07, 0.05, 0.015, 16), 'light', 0, y, face + 0.04, Math.PI / 2)
    // the bell button on top, and two small ears beside it
    put(disc(0.09, 0.09, 0.02, 16), 'trim', 0, y + r - 0.02, 0)
    put(disc(fine ? 0.17 : 0.2, 0.1, 0.045, 24), 'light', 0, y + r + 0.06, 0)
    for (const side of [-1, 1]) put(disc(0.13, 0.12, 0.05, 20), 'light', side * 0.44, y + 0.43, -0.06, 0, 0, -side * 0.79)
    return y + r + 0.16
  },
  // workflow: three steps climbing to the back right, an arrow from each to the next, a branch on the middle one
  steps(p, { fine }) {
    // Why climbing towards -z: that is left to right on screen, and the ramps then face the camera
    const at = [0.62, 0, -0.62]
    const high = [0.24, 0.54, 0.84]
    p.box(1.12, 0.07, 1.68, 'inset', 0, 0, 0, 0.025)
    at.forEach((z, i) => {
      const h = high[i]
      p.box(1.04, h, 0.42, 'body', 0, 0.03, z, 0.055, 2)
      p.box(0.9, 0.016, 0.32, 'face', 0, h + 0.026, z, 0.006)
      // a lit strip on the side of each step: the run has been through it
      p.box(0.012, fine ? 0.055 : 0.09, 0.26, 'light', 0.523, h - 0.11, z, 0)
    })
    // the finished step wears the colour
    p.box(0.72, 0.045, 0.28, 'light', 0, high[2] + 0.035, at[2], 0.015)
    // Why one arrow outline, tilted: it is the ramp and the direction in one piece
    const run = 0.46
    const rise = high[1] - high[0]
    const slope = Math.atan2(rise, run)
    const long = Math.hypot(run, rise) / 2
    const w = fine ? 0.13 : 0.16
    const arrow = [[-w, long], [w, long], [w, -long * 0.05], [w * 2, -long * 0.05], [0, -long], [-w * 2, -long * 0.05], [-w, -long * 0.05]]
    for (const i of [0, 1]) p.add(prism(arrow, 0.09, 0.022), 'light', 0.2, (high[i] + high[i + 1]) / 2 + 0.03, (at[i] + at[i + 1]) / 2, slope)
    // the branch: a diamond standing on the middle step, beside the way
    const gem = fine ? 0.17 : 0.2
    p.cyl(0.035, 0.1, 'trim', -0.28, high[1] + 0.03, 0, 0.008, 10)
    p.add(upright([[0, gem], [gem, 0], [0, -gem], [-gem, 0]], 0.1, 0.025), 'light', -0.315, high[1] + 0.11 + gem, -0.035, 0, Math.PI / 4)
    return 1.11
  },
  // pubsub: one mast that sends, four receivers that each light up
  beacon(p, { fine }) {
    // Why at the middle of the sides and not the corners: a corner block would stand in front of the mast
    const spots = [[0.62, 0], [-0.62, 0], [0, 0.62], [0, -0.62]]
    const size = fine ? 0.4 : 0.46
    p.cyl(0.34, 0.14, 'body', 0, 0, 0, 0.045, 32)
    p.add(new THREE.TorusGeometry(0.27, fine ? 0.016 : 0.03, 4, 48), 'light', 0, 0.142, 0, Math.PI / 2)
    for (const [x, z] of spots) {
      // the line that carries a copy to this receiver
      p.box(x ? 0.4 : 0.11, 0.06, z ? 0.4 : 0.11, 'trim', x * 0.62, 0.01, z * 0.62, 0.015)
      p.box(size, 0.26, size, 'body', x, 0, z, 0.07, 2)
      p.box(size - 0.09, 0.08, size - 0.09, 'light', x, 0.245, z, 0.025)
      if (fine) p.box(0.1, 0.012, 0.1, 'lightHi', x, 0.324, z, 0)
    }
    p.cyl(fine ? 0.075 : 0.11, 0.96, 'trim', 0, 0.12, 0, 0.015, 14)
    // the sender: a ring round a bright head, what goes out goes everywhere
    const y = 1.05
    p.add(new THREE.TorusGeometry(0.45, fine ? 0.065 : 0.095, 8, 48), 'light', 0, y, 0, Math.PI / 2)
    for (const turn of [0, Math.PI / 2]) p.add(roundBox(0.88, 0.05, 0.05, 0, 0), 'trim', 0, y, 0, 0, turn)
    p.cyl(0.16, 0.22, 'body', 0, y - 0.11, 0, 0.05, 24)
    p.add(new THREE.SphereGeometry(0.16, 20, 12), 'light', 0, y + 0.21, 0)
    if (fine) p.add(new THREE.SphereGeometry(0.055, 10, 6), 'lightHi', 0, y + 0.35, 0)
    return y + 0.4
  },
  // notification: a bell on its stand, and behind it the envelope just opened
  bell(p, { fine }) {
    // Why turned almost to the camera: envelope left and bell right then stand side by side, neither hiding the other
    const put = turned(p, 0.72)
    put(block(1.5, 0.11, 1.0, 0.05, 2), 'body', -0.02, 0, 0)
    // the envelope: flap raised, the letter standing out of it, the pocket in front with its notch
    const [ex, ez] = [-0.2, -0.2]
    put(upright([[-0.56, 0], [0.56, 0], [0, 0.46]], 0.07, 0.022), 'face', ex, 0.76, ez - 0.09)
    put(upright([[-0.56, 0], [0.56, 0], [0.56, 0.68], [-0.56, 0.68]], 0.05, 0.016), 'face', ex, 0.1, ez - 0.07)
    put(upright([[-0.46, 0], [0.46, 0], [0.46, 0.82], [-0.46, 0.82]], 0.035, 0.01), 'lightHi', ex, 0.14, ez - 0.02)
    if (fine) for (const [w, y] of [[0.5, 0.84], [0.68, 0.71], [0.4, 0.58]]) put(block(w, 0.05, 0.012, 0, 0), 'lightInk', ex - 0.36 + w / 2, y, ez + 0.02)
    put(upright([[-0.58, 0], [0.58, 0], [0.58, 0.62], [0, 0.26], [-0.58, 0.62]], 0.09, 0.025), 'body', ex, 0.09, ez + 0.02)
    for (const side of [-1, 1]) put(upright(band([[side * 0.54, 0.04], [0, 0.26]], fine ? 0.035 : 0.06), 0.014, 0), 'trim', ex, 0.09, ez + 0.11)
    // the stand, then the bell. Why turned on a lathe: the flared lip is what makes it a bell and not a dome
    const [bx, bz] = [0.36, 0.22]
    put(disc(0.3, 0.09, 0.03, 32), 'trim', bx, 0.1, bz)
    put(disc(0.07, 0.26, 0.015, 14), 'trim', bx, 0.17, bz)
    put(new THREE.SphereGeometry(0.11, 16, 10), 'light', bx, 0.34, bz)
    const profile = [[0.43, 0], [0.435, 0.045], [0.375, 0.09], [0.31, 0.18], [0.27, 0.31], [0.245, 0.42], [0.195, 0.5], [0.11, 0.55], [0, 0.565]]
    const low = 0.42
    put(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 40), 'light', bx, low, bz)
    // the mouth is closed dark, so the underside never shows through
    put(disc(0.41, 0.025, 0, 40), 'inset', bx, low + 0.004, bz)
    put(new THREE.TorusGeometry(0.415, 0.032, 8, 48), 'light', bx, low + 0.025, bz, Math.PI / 2)
    if (fine) put(new THREE.TorusGeometry(0.258, 0.014, 5, 40), 'lightHi', bx, low + 0.37, bz, Math.PI / 2)
    put(disc(0.07, 0.09, 0.02, 16), 'trim', bx, low + 0.55, bz)
    put(new THREE.TorusGeometry(0.085, 0.032, 6, 24), 'light', bx, low + 0.69, bz)
    return 1.23
  },
  // realtime-gateway: a socket block with cables plugged in a row, lit at both ends: the lines stay open
  patchbay(p, { fine }) {
    p.box(0.66, 0.5, 1.64, 'body', -0.48, 0, 0, 0.09, 3)
    p.box(0.012, 0.3, 1.46, 'face', -0.147, 0.1, 0, 0)
    // Why two in the small picture: three arches run together at 36 px
    const rows = fine ? [-0.52, 0, 0.52] : [-0.4, 0.4]
    const thick = fine ? 0.085 : 0.13
    for (const z of rows) {
      // the socket on top and the plug in it
      p.cyl(thick + 0.11, 0.05, 'inset', -0.48, 0.485, z, 0.015, 24)
      p.cyl(thick + 0.045, 0.19, 'trim', -0.48, 0.5, z, 0.035, 20)
      p.cyl(thick + 0.055, 0.05, 'light', -0.48, 0.6, z, 0.012, 20)
      const path = new THREE.CatmullRomCurve3([[-0.48, 0.66], [-0.42, 0.93], [-0.13, 1.04], [0.21, 0.82], [0.34, 0.34], [0.46, 0.13], [0.6, 0.12]].map(([x, y]) => new THREE.Vector3(x, y, z)))
      p.add(new THREE.TubeGeometry(path, 28, thick, 10), 'light')
      // the far end: a connector lying on the floor with a lit face
      p.box(0.3, 0.24, thick * 2 + 0.11, 'body', 0.65, 0, z, 0.05, 2)
      p.box(0.035, 0.14, thick * 2 + 0.01, 'light', 0.8, 0.05, z, 0.012)
      if (fine) p.box(0.008, 0.05, thick * 1.4, 'lightHi', 0.819, 0.095, z, 0)
      // and the near end's light on the block's face
      p.box(0.016, 0.09, fine ? 0.16 : 0.22, 'light', -0.138, 0.2, z, 0.006)
    }
    return 1.13
  },
}

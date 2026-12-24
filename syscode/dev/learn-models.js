// Why this file: the learn cards are still pictures, so they can afford finer objects than the live scene. Only dev/learn-art.mjs loads it; nothing under src/ may, or it would be in the site's bundle.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'

// Why one table: the same black as the canvas parts in both looks, a step lighter on the dark card so it keeps its form
export const MATERIALS = {
  dark: {
    body: { color: '#3a3c44', roughness: 0.34, metalness: 0.3 },
    light: { color: '#5c606b', roughness: 0.34, metalness: 0.3 },
    deep: { color: '#1d1e22', roughness: 0.45, metalness: 0.3 },
  },
  light: {
    body: { color: '#25262b', roughness: 0.34, metalness: 0.1 },
    light: { color: '#44464f', roughness: 0.34, metalness: 0.1 },
    deep: { color: '#0c0d0f', roughness: 0.5, metalness: 0.1 },
  },
}
// one colour per track, the canvas parts' red, orange, blue and green
export const ACCENT = { 'system-design': '#C4242D', aws: '#FF7F1F', azure: '#2D7DFF', gcp: '#1FB870' }

// Why a builder: every object is pieces of the same three blacks and one colour
function builder(look, accent) {
  const group = new THREE.Group()
  const made = Object.fromEntries(Object.entries(MATERIALS[look]).map(([name, values]) => [name, new THREE.MeshPhysicalMaterial(values)]))
  // Why a little of its own light: the colour then stays strong on the shaded sides, as on the canvas parts
  made.paint = new THREE.MeshPhysicalMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.12, roughness: 0.42 })
  // small status lights that are not the accent
  made.lamp = new THREE.MeshBasicMaterial({ color: '#9a9ca6' })

  const add = (geometry, material, x = 0, y = 0, z = 0, parent = group) => {
    const mesh = new THREE.Mesh(geometry, made[material])
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  // a box standing on y, with real bevels so its edges catch light
  const box = (w, h, d, material, x, y, z, r = 0.07, parent) => add(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.05, h / 2.05, d / 2.05)), material, x, y + h / 2, z, parent)
  return { group, add, box }
}

// an outline of a rounded square or a regular polygon, to be raised into a solid
function roundSquare(w, d, r, path = new THREE.Shape()) {
  const [x, y] = [w / 2, d / 2]
  path.moveTo(-x + r, -y)
  path.lineTo(x - r, -y)
  path.absarc(x - r, -y + r, r, -Math.PI / 2, 0)
  path.lineTo(x, y - r)
  path.absarc(x - r, y - r, r, 0, Math.PI / 2)
  path.lineTo(-x + r, y)
  path.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI)
  path.lineTo(-x, -y + r)
  path.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5)
  return path
}
function hexagon(radius, cx = 0, cy = 0, path = new THREE.Shape()) {
  for (let i = 0; i <= 6; i++) path[i ? 'lineTo' : 'moveTo'](cx + radius * Math.cos((i / 6) * Math.PI * 2), cy + radius * Math.sin((i / 6) * Math.PI * 2))
  return path
}
// Why the negative offset: the bevel then stays inside the outline and the height, so sizes are exact
function raise(shape, h, bevel = 0.07) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: h - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: 12 })
  g.translate(0, 0, bevel)
  g.rotateX(-Math.PI / 2)
  // smooth over bevels and curves, sharp at real corners
  return toCreasedNormals(g, Math.PI / 5)
}
// a round post with rounded rims
function puck(radius, h, bevel = 0.07) {
  const rim = (cy, from) => Array.from({ length: 7 }, (_, i) => new THREE.Vector2(radius - bevel + bevel * Math.cos(from + (i / 6) * (Math.PI / 2)), cy + bevel * Math.sin(from + (i / 6) * (Math.PI / 2))))
  const profile = [new THREE.Vector2(0, 0), ...rim(bevel, -Math.PI / 2), ...rim(h - bevel, 0), new THREE.Vector2(0, h)]
  return toCreasedNormals(new THREE.LatheGeometry(profile, 64), Math.PI / 5)
}

// ---- an assembled object per track ----
const OBJECTS = {
  // five kinds of building block on their own tiles, wired together
  'system-design'({ add, box }) {
    // the colour: the cube, the middle disc and every wire
    const W = 1.7
    const tiles = { back: [-1.2, -1.2, 1.25], right: [1.2, -1.2, 0.75], left: [-1.2, 1.2, 0.7], front: [1.2, 1.2, 0.3] }
    for (const [x, z, h] of Object.values(tiles)) {
      box(W, 0.26, W, 'body', x, h - 0.26, z, 0.1)
      // a narrower foot leaves a shadow line under each tile
      box(W - 0.5, h - 0.26, W - 0.5, 'deep', x, 0, z, 0.06)
    }
    const link = (a, b, material) => {
      const [ax, az, ah] = tiles[a]
      const [bx, bz, bh] = tiles[b]
      const y = Math.min(ah, bh) - 0.2
      const alongX = az === bz
      const length = Math.abs(alongX ? bx - ax : bz - az) - W + 0.56
      box(alongX ? length : 0.2, 0.14, alongX ? 0.2 : length, material, (ax + bx) / 2, y, (az + bz) / 2, 0.05)
    }
    link('back', 'right', 'paint')
    link('back', 'left', 'paint')
    link('left', 'front', 'paint')
    link('right', 'front', 'paint')
    // a small tower with three slits
    box(0.85, 1.75, 0.85, 'light', -1.2, 1.25, -1.2, 0.09)
    for (const y of [2.45, 2.65]) box(0.6, 0.07, 0.04, 'deep', -1.2, y, -0.765, 0.015)
    // a cube with a slot in its top and a red light in the slot
    for (const s of [-1, 1]) box(1.1, 1.0, 0.45, 'paint', -1.2, 0.7, 1.2 + s * 0.325, 0.09)
    box(1.1, 0.75, 0.3, 'deep', -1.2, 0.7, 1.2, 0.03)
    box(0.86, 0.14, 0.17, 'light', -1.2, 1.45, 1.2, 0.03)
    // three discs
    for (let i = 0; i < 3; i++) add(puck(0.62, 0.3, 0.08), i === 1 ? 'paint' : 'light', 1.2, 0.75 + i * 0.37, -1.2)
    // a low double slab
    for (let i = 0; i < 2; i++) box(1.25, 0.22, 1.25, i ? 'light' : 'deep', 1.2, 0.3 + i * 0.29, 1.2, 0.08)
  },
  // a rack of blades with one pulled out, and a drive lying in front
  aws({ add, box }) {
    box(3.9, 0.36, 2.6, 'body', 0, 0, 0, 0.1)
    box(3.9, 0.32, 2.6, 'body', 0, 4.14, 0, 0.1)
    for (const x of [-1.79, 1.79]) for (const z of [-1.14, 1.14]) box(0.26, 3.8, 0.26, 'light', x, 0.35, z, 0.07)
    for (let i = 0; i < 6; i++) {
      const y = 0.48 + i * 0.6
      const out = i === 3 ? 0.9 : 0
      // two whole blades carry the colour, the pulled one with its tray
      box(3.2, 0.46, 2.15, i === 3 ? 'paint' : 'deep', 0, y, out - 0.08, 0.05)
      box(3.3, 0.46, 0.16, i === 3 || i === 1 ? 'paint' : 'light', 0, y, 1.06 + out, 0.06)
      for (let k = 0; k < 7; k++) box(0.1, 0.27, 0.05, 'deep', -1.1 + k * 0.23, y + 0.095, 1.135 + out, 0.02)
      for (const x of [0.95, 1.27]) add(new THREE.SphereGeometry(0.065, 16, 12), 'lamp', x, y + 0.23, 1.15 + out)
    }
    // the drive, large enough to read as its own thing
    box(2.1, 0.46, 1.75, 'light', 1.3, 0, 2.55, 0.14)
    add(puck(0.72, 0.08, 0.028), 'deep', 1.14, 0.46, 2.55)
    add(puck(0.6, 0.06, 0.022), 'paint', 1.14, 0.52, 2.55)
    add(puck(0.18, 0.08, 0.028), 'light', 1.14, 0.55, 2.55)
    box(0.15, 0.07, 0.95, 'deep', 2.1, 0.43, 2.55, 0.025)
  },
  // platforms one over the other, smaller towards the top
  azure({ add, box }) {
    const sizes = [4.1, 3.45, 2.8, 2.15]
    sizes.forEach((s, i) => {
      const y = i * 1.0
      // one platform in colour from edge to edge
      add(raise(roundSquare(s, s, 0.32), 0.3, 0.08), i === 1 ? 'paint' : 'body', 0, y, 0)
      if (i) for (const x of [-1, 1]) for (const z of [-1, 1]) add(puck(0.09, 0.72, 0.025), 'light', x * (s / 2 - 0.22), y - 0.71, z * (s / 2 - 0.22))
    })
    const top = 3.3
    box(0.62, 0.62, 0.62, 'light', -0.45, top, 0.35, 0.09)
    box(0.55, 1.05, 0.55, 'paint', -0.35, top, -0.5, 0.09)
    add(puck(0.34, 0.36, 0.08), 'deep', 0.52, top, 0.15)
  },
  // a honeycomb of columns of different heights, tallest at the back
  gcp({ add }) {
    const R = 0.66
    // [column, row, height, top]: axial places of a hexagon grid
    const cells = [[0, -2, 2.9], [1, -2, 2.2, 'inset'], [-1, -1, 2.45, 'inset'], [0, -1, 3.45], [1, -1, 1.55], [-2, 0, 1.6], [-1, 0, 1.95], [0, 0, 2.5, 'ring'], [1, 0, 0.9, 'inset'], [-2, 1, 0.8], [-1, 1, 1.25, 'inset'], [0, 1, 0.55]]
    for (const [q, r, h, top] of cells) {
      // Why turned by 45 degrees: the back of the grid then faces away from the camera, so tall columns hide nothing
      const u = 1.5 * R * q * 1.07
      const w = Math.sqrt(3) * R * (r + q / 2) * 1.07
      const x = (u + w) * Math.SQRT1_2
      const z = (w - u) * Math.SQRT1_2
      // two shades in turn, so that neighbours stay apart where their faces meet
      // three whole columns in colour: the tallest, the one with the ring and one low in front
      const painted = top === 'ring' || (q === 0 && r === -1) || (q === -2 && r === 1)
      add(raise(hexagon(R), h, 0.09), painted ? 'paint' : (q - r + 6) % 3 ? 'body' : 'light', x, 0, z)
      if (top === 'inset') {
        const rim = hexagon(R - 0.09)
        rim.holes.push(hexagon(R - 0.26, 0, 0, new THREE.Path()))
        add(raise(rim, 0.14, 0.035), 'light', x, h - 0.02, z)
      }
      if (top === 'ring') {
        add(new THREE.TorusGeometry(0.34, 0.075, 20, 64), 'light', x, h + 0.04, z).rotation.x = Math.PI / 2
      }
    }
  },
}

export function build(slug, look) {
  const made = builder(look, ACCENT[slug])
  OBJECTS[slug](made)
  return made
}

// geometry: the 2D top-down maths of the canvas (world units <-> screen pixels, arrows, hit tests). Pure, so it is
// unit-tested and the SVG component only draws what this returns.
//
// World coordinates are the document's: x runs right, z runs down the screen, y (height) is ignored in 2D.

import { uiScale } from '../scale.js'

// a part is drawn as a 6 x 3 box centred on its pos: big enough to read a label, small enough that 200 fit on a screen
export const NODE_W = 6
export const NODE_H = 3

// pixels per world unit at distance 1 chosen so the default distance of 30 gives 20 px per unit (at the design size: see pxPerUnit)
const PX_AT_DIST_1 = 600
// the closest and farthest zoom; the server accepts dist in (0, 1000]
export const MIN_DIST = 4
export const MAX_DIST = 1000

export const DEFAULT_VIEW = { target: [0, 0, 0], dist: 30, yaw: 0, pitch: 90 }

export const clampDist = (d) => Math.min(MAX_DIST, Math.max(MIN_DIST, d))
// zoom is the one number that changes with the wheel; distance is how the saved document stores it
// why times uiScale(): on a wide screen the page, and so the drawing area, is drawn bigger; a part that stayed 20 px per unit would shrink to a speck in it. Scaling here keeps
// every pixel computation of the 2D editor (zoom, pan, fit, picking, drag) in real pixels, so pointer positions need no converting. It is 1 on every screen up to 1440 px wide.
export const pxPerUnit = (dist) => (PX_AT_DIST_1 * uiScale()) / dist

// the point of the plane under a pixel of the canvas element (size = its width and height)
export const toWorld = (view, size, px, py) => {
  const s = pxPerUnit(view.dist)
  return [view.target[0] + (px - size.w / 2) / s, view.target[2] + (py - size.h / 2) / s]
}

// A wheel step zooms toward the pointer: the world point under the pointer stays under it, which feels like a map.
export const zoomAt = (view, size, px, py, factor) => {
  const [wx, wz] = toWorld(view, size, px, py)
  const dist = clampDist(view.dist * factor)
  const s = pxPerUnit(dist)
  return { ...view, dist, target: [wx - (px - size.w / 2) / s, view.target[1], wz - (py - size.h / 2) / s] }
}

// dragging the background by (dx, dy) pixels moves the picture with the pointer, so the target moves the other way
export const panBy = (view, dxPx, dyPx) => {
  const s = pxPerUnit(view.dist)
  return { ...view, target: [view.target[0] - dxPx / s, view.target[1], view.target[2] - dyPx / s] }
}

// A camera that shows everything (used when a canvas has no saved view yet, and not stored until the person moves it).
// `scale`: the page's scale (uiScale). Why: pxPerUnit draws every unit `scale` times bigger on a wide screen, so a fit that left it out framed the drawing too
// close there and cut off its outer columns.
export const fitView = (doc, size, scale = uiScale()) => {
  const boxes = []
  for (const n of doc.nodes) boxes.push([n.pos[0] - NODE_W / 2, n.pos[2] - NODE_H / 2, n.pos[0] + NODE_W / 2, n.pos[2] + NODE_H / 2])
  for (const g of doc.groups) boxes.push([g.pos[0] - g.size[0] / 2, g.pos[2] - g.size[1] / 2, g.pos[0] + g.size[0] / 2, g.pos[2] + g.size[1] / 2])
  if (boxes.length === 0 || !size.w || !size.h) return DEFAULT_VIEW
  const minX = Math.min(...boxes.map((b) => b[0]))
  const minZ = Math.min(...boxes.map((b) => b[1]))
  const maxX = Math.max(...boxes.map((b) => b[2]))
  const maxZ = Math.max(...boxes.map((b) => b[3]))
  // 10 % margin; the scale that fits both axes, but never closer than the default (a larger distance is farther away) so one part is not blown up
  const s = Math.min(size.w / ((maxX - minX) * 1.1 || 1), size.h / ((maxZ - minZ) * 1.1 || 1))
  const dist = Math.max(clampDist((PX_AT_DIST_1 * scale) / s), DEFAULT_VIEW.dist)
  return { ...DEFAULT_VIEW, dist, target: [(minX + maxX) / 2, 0, (minZ + maxZ) / 2] }
}

// Whether a part sits wholly inside the drawing area (first-user test, pain 8: a part added off-screen was found only with the unlabelled Fit icon). 2D: the part's
// box at `pos` ([x, y, z]) under `view`, `margin` px in from every edge so a part half under the edge counts as outside.
export const partInView = (view, size, pos, margin = 8) => {
  if (!view || !size || !size.w || !size.h || !pos) return false
  const s = pxPerUnit(view.dist)
  const cx = size.w / 2 + (pos[0] - view.target[0]) * s
  const cy = size.h / 2 + (pos[2] - view.target[2]) * s
  const hw = (NODE_W / 2) * s
  const hh = (NODE_H / 2) * s
  return cx - hw >= margin && cx + hw <= size.w - margin && cy - hh >= margin && cy + hh <= size.h - margin
}

// 3D: whether a point of the screen ([x, y] in px, from world.screenOf; null when the part is not drawn) is inside the drawing area, `margin` px in from every edge.
export const pointInView = (at, size, margin = 24) => Array.isArray(at) && Boolean(size) && at[0] >= margin && at[0] <= size.w - margin && at[1] >= margin && at[1] <= size.h - margin

// where the line from a box centre toward (tx, tz) leaves the box, so an arrow ends at the edge of a part, not under it
export const clipToBox = (cx, cz, tx, tz, w = NODE_W, h = NODE_H) => {
  const dx = tx - cx
  const dz = tz - cz
  if (dx === 0 && dz === 0) return [cx, cz]
  const t = Math.min(dx === 0 ? Infinity : w / 2 / Math.abs(dx), dz === 0 ? Infinity : h / 2 / Math.abs(dz))
  return [cx + dx * t, cz + dz * t]
}

// An arrow between two parts: both ends clipped to the boxes and shifted sideways by half a unit, so A->B and B->A
// (two-way traffic is two arrows) do not lie on top of each other.
export const edgeLine = (a, b) => {
  const [ax, az] = [a.pos[0], a.pos[2]]
  const [bx, bz] = [b.pos[0], b.pos[2]]
  const len = Math.hypot(bx - ax, bz - az) || 1
  const ox = (-(bz - az) / len) * 0.5
  const oz = ((bx - ax) / len) * 0.5
  const [x1, z1] = clipToBox(ax, az, bx, bz)
  const [x2, z2] = clipToBox(bx, bz, ax, az)
  return { x1: x1 + ox, z1: z1 + oz, x2: x2 + ox, z2: z2 + oz }
}

// The arrowhead of a 2D arrow, drawn as its own triangle rather than an SVG marker. Why: a friend's feedback (2026-12-19) was that arrows
// were hard to see, so the head grew; a bigger marker sitting on a thicker line lets the line's square end poke out beside the tip. Here the
// line stops at the head's base (`x2`, `z2`), the tip stays exactly on the part's edge, and `points` is the triangle for <polygon>.
// Defaults: 1.5 long and 0.9 wide, so the heads of a two-way pair (lines 1 unit apart, see edgeLine) never overlap.
export const arrowHead = (l, len = 1.5, width = 0.9) => {
  const dx = l.x2 - l.x1
  const dz = l.z2 - l.z1
  const d = Math.hypot(dx, dz) || 1
  const ux = dx / d
  const uz = dz / d
  // a very short arrow keeps some line in front of its head, so it still reads as a line with a head and not a lone triangle
  const k = Math.min(len, d * 0.6)
  const bx = l.x2 - ux * k
  const bz = l.z2 - uz * k
  const h = (width / 2) * (k / len)
  const r = (n) => Math.round(n * 1000) / 1000
  return { x2: bx, z2: bz, points: `${r(l.x2)},${r(l.z2)} ${r(bx - uz * h)},${r(bz + ux * h)} ${r(bx + uz * h)},${r(bz - ux * h)}` }
}

// the part under a world point, topmost (last drawn) first
export const nodeAt = (nodes, x, z) => {
  for (let i = nodes.length - 1; i >= 0; i -= 1) {
    const n = nodes[i]
    if (Math.abs(x - n.pos[0]) <= NODE_W / 2 && Math.abs(z - n.pos[2]) <= NODE_H / 2) return n
  }
  return null
}

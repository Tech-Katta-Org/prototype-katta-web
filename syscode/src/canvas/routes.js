// Why this file: a straight arrow runs under the parts between its ends, so A to C behind B read as A to B to C. Such an arrow is drawn round them
import { NODE_H, NODE_W, clipToBox } from '@renovate/canvas/geometry.js'
import { straight } from './zones.js'

// how far a routed arrow stays from a box
const MARGIN = 0.5
// Why a second margin: A to B and B to A would else turn at the same corners and lie on each other
const APART = 1.1
// what a bend costs in length, so a path does not zigzag to save a little way
const BEND = 0.8
// a last piece shorter than this has no room for its head
const HEAD = 0.9
// Why: the search grows with the square of the parts, and a drawing this full is unreadable either way
const MOST = 80
// corners of the boxes this near the straight line are tried first, which is nearly always enough and much quicker
const NEAR = 4
// Why more than 1: the search then heads for its end and looks at far fewer corners, for a way at most a little longer
const EAGER = 1.3

const grown = ([x, , z], by) => [x - NODE_W / 2 - by, x + NODE_W / 2 + by, z - NODE_H / 2 - by, z + NODE_H / 2 + by]
// a hair inside, so a line along a box's side or through its corner does not count as crossing it
const inside = ([x, z], b) => x > b[0] + 1e-6 && x < b[1] - 1e-6 && z > b[2] + 1e-6 && z < b[3] - 1e-6
const widened = ([x0, x1, z0, z1], by) => [x0 - by, x1 + by, z0 - by, z1 + by]

// Why cut down across then down: the piece crosses the box only if some of it is within both spans
function crosses([ax, az], [bx, bz], [x0, x1, z0, z1]) {
  let from = 0
  let to = 1
  for (const [a, d, low, high] of [[ax, bx - ax, x0 + 1e-6, x1 - 1e-6], [az, bz - az, z0 + 1e-6, z1 - 1e-6]]) {
    if (d === 0) {
      if (a <= low || a >= high) return false
      continue
    }
    const one = (low - a) / d
    const two = (high - a) / d
    from = Math.max(from, Math.min(one, two))
    to = Math.min(to, Math.max(one, two))
    if (from >= to) return false
  }
  return true
}

// Why a heap: the search takes the cheapest of thousands of steps each time
function push(heap, item) {
  let i = heap.push(item) - 1
  while (i > 0) {
    const up = (i - 1) >> 1
    if (heap[up][0] <= item[0]) break
    heap[i] = heap[up]
    i = up
  }
  heap[i] = item
}
function pop(heap) {
  const first = heap[0]
  const last = heap.pop()
  if (!heap.length) return first
  let i = 0
  for (let down = 1; down < heap.length; down = 2 * i + 1) {
    if (down + 1 < heap.length && heap[down + 1][0] < heap[down][0]) down += 1
    if (heap[down][0] >= last[0]) break
    heap[i] = heap[down]
    i = down
  }
  heap[i] = last
  return first
}

// Why once per drawing and margin: every arrow turns at the same corners, so whether one sees another is asked once
function cornersOf(boxes) {
  const places = new Map()
  const corners = boxes.map(([x0, x1, z0, z1]) =>
    [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].flatMap((p) => {
      if (boxes.some((box) => inside(p, box))) return []
      const name = `${p[0]},${p[1]}`
      if (!places.has(name)) places.set(name, { p, id: places.size })
      return places.get(name)
    }),
  )
  const seen = new Map()
  const sees = (u, v) => {
    const pair = u.id < v.id ? u.id * 4096 + v.id : v.id * 4096 + u.id
    let free = seen.get(pair)
    if (free === undefined) seen.set(pair, (free = !boxes.some((box) => crosses(u.p, v.p, box))))
    return free
  }
  return { corners, sees }
}

// Why lazy A*: whether a step is free is asked only when it is the cheapest one left, so most steps are never tested
// `boxes` are all parts' grown boxes, `first` and `second` the places of the two ends among them, `turns` the boxes whose corners may be used
function search(a, b, boxes, { corners, sees }, from, to, turns, margin) {
  const points = [[a.pos[0], a.pos[2]], [b.pos[0], b.pos[2]]]
  // a corner of the drawing keeps its own name, so an answer about it can be reused
  const known = [null, null]
  const free = (p) => !boxes.some((box) => inside(p, box)) && points.push(p)
  const taken = new Set()
  for (const i of turns) {
    for (const corner of corners[i]) {
      if (taken.has(corner.id)) continue
      taken.add(corner.id)
      known[points.push(corner.p) - 1] = corner
    }
  }
  // a step straight out of each side of the two ends, so an arrow can leave and arrive square with room for its head
  for (const [x, , z] of [a.pos, b.pos]) {
    const [dx, dz] = [NODE_W / 2 + margin + 0.7, NODE_H / 2 + margin + 0.7]
    for (const p of [[x - dx, z], [x + dx, z], [x, z - dz], [x, z + dz]]) free(p)
  }
  // Why left out: a part crowded right onto an end would else shut every way out of it
  const around = boxes.map((box) => [inside(points[0], box), inside(points[1], box)])
  const blocked = (u, v) => {
    if (known[u] && known[v]) return !sees(known[u], known[v])
    return boxes.some((box, i) => !(u === 0 && (i === from || around[i][0])) && !(v === 1 && (i === to || around[i][1])) && crosses(points[u], points[v], box))
  }
  const far = (u, v) => Math.hypot(points[u][0] - points[v][0], points[u][1] - points[v][1])
  const came = new Array(points.length)
  const heap = [[far(0, 1), 0, 0, -1]]
  while (heap.length) {
    const [, cost, v, u] = pop(heap)
    if (came[v] !== undefined || (u >= 0 && blocked(u, v))) continue
    came[v] = u
    if (v === 1) {
      const path = []
      for (let at = 1; at >= 0; at = came[at]) path.unshift(points[at])
      return path
    }
    for (let w = 1; w < points.length; w += 1) {
      if (came[w] !== undefined) continue
      const [x, z] = points[v]
      const short = w === 1 && Math.hypot(x - clipToBox(b.pos[0], b.pos[2], x, z)[0], z - clipToBox(b.pos[0], b.pos[2], x, z)[1]) < HEAD
      const next = cost + far(v, w) + (w === 1 ? (short ? 3 : 0) : BEND)
      push(heap, [next + EAGER * far(w, 1), next, w, v])
    }
  }
  return null
}

// the way round, or the straight line when there is none. `drawing(margin)` answers the boxes and corners
function round(a, b, drawing, from, to, twin) {
  const ends = [[a.pos[0], a.pos[2]], [b.pos[0], b.pos[2]]]
  for (const margin of twin ? [APART, MARGIN] : [MARGIN]) {
    const { boxes, turns } = drawing(margin)
    const all = boxes.map((_, i) => i)
    const near = all.filter((i) => crosses(...ends, widened(boxes[i], NEAR)))
    const path = search(a, b, boxes, turns, from, to, near, margin) ?? (near.length < all.length ? search(a, b, boxes, turns, from, to, all, margin) : null)
    if (!path) continue
    // the first and last piece leave and enter the parts at their borders, not at their middles
    const last = path.length - 1
    path[0] = clipToBox(a.pos[0], a.pos[2], ...path[1])
    path[last] = clipToBox(b.pos[0], b.pos[2], ...path[last - 1])
    return path
  }
  return straight(a, b)
}

// Why kept: a drag asks again on every move, and most arrows have nothing new near them
const kept = new Map()

// For every arrow of `doc`, by its two ids joined with >, the [x, z] corners it is drawn through
export function routes(doc) {
  const { nodes, edges } = doc
  const at = new Map(nodes.map((n, i) => [n.id, i]))
  const tight = nodes.map((n) => grown(n.pos, MARGIN))
  const pairs = new Set(edges.map((e) => `${e.from}>${e.to}`))
  const found = new Map()
  const made = new Map()
  const drawing = (margin) => {
    if (!made.has(margin)) {
      const boxes = nodes.map((n) => grown(n.pos, margin))
      made.set(margin, { boxes, turns: cornersOf(boxes) })
    }
    return made.get(margin)
  }
  for (const e of edges) {
    const [from, to] = [at.get(e.from), at.get(e.to)]
    const [a, b] = [nodes[from], nodes[to]]
    if (!a || !b) continue
    const line = straight(a, b)
    // an arrow with a free way is drawn exactly as before
    let points = line
    if (nodes.length <= MOST && tight.some((box, i) => i !== from && i !== to && crosses(line[0], line[1], box))) {
      const twin = e.from > e.to && pairs.has(`${e.to}>${e.from}`)
      const key = `${a.pos[0]},${a.pos[2]},${b.pos[0]},${b.pos[2]},${twin}`
      // the parts that stand by an earlier way: unchanged, the way is still good
      const by = (way) => nodes.filter((_, i) => i !== from && i !== to && way.some((p, k) => k && crosses(way[k - 1], p, widened(tight[i], 1.5)))).map((n) => `${n.pos[0]},${n.pos[2]}`).sort().join(' ')
      const old = kept.get(key)
      if (old && by(old.points) === old.by) points = old.points
      else {
        points = round(a, b, drawing, from, to, twin)
        if (kept.size > 500) kept.clear()
        kept.set(key, { by: by(points), points })
      }
    }
    found.set(`${e.from}>${e.to}`, points)
  }
  return found
}

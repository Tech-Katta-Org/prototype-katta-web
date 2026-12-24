// Why this file: zones are boxes on the floor, and which parts they hold must always match what the reader sees
import { NODE_H, NODE_W, edgeLine } from '@renovate/canvas/geometry.js'
import { addGroup, addNode, connect, freeSpot, moveGroup, moveNode, setGroupLabel, setGroupSize, setNodeParent } from '@renovate/canvas/doc.js'
import { catalog } from './catalog.js'
import { partRef, zoneRef } from './editor.js'

// room for two parts across and three down
export const ZONE_SIZE = [14, 12]
// just around one part, so drawing a box for it does not take its neighbours in
const TIGHT = [8, 6]
// how near a corner or an edge a press counts, in drawing units
const CORNER = 1.2
const EDGE = 0.7
// Why these: a second copy of them in another zone needs no data to be copied
export const STATELESS = ['server', 'worker', 'function', 'load-balancer', 'api-gateway', 'realtime-gateway']

// Why the smallest box: with nested zones and regions a part belongs to the innermost one it stands in
export function boxAt(groups, [x, , z]) {
  const holds = groups.filter((g) => Math.abs(x - g.pos[0]) <= g.size[0] / 2 && Math.abs(z - g.pos[2]) <= g.size[1] / 2)
  return holds.sort((a, b) => a.size[0] * a.size[1] - b.size[0] * b.size[1])[0]
}

// Why clients are left out: they are the problem's callers, outside any zone
export function settle(doc, ids = null) {
  let next = doc
  for (const node of doc.nodes) {
    if (node.component === 'client' || (ids && !ids.includes(node.id))) continue
    const parent = boxAt(doc.groups, node.pos)?.id
    if (parent !== node.parent) next = setNodeParent(next, node.id, parent).doc
  }
  return next
}

// a free place to the right of everything drawn
function beside(doc, [w]) {
  const right = Math.max(...doc.groups.map((g) => g.pos[0] + g.size[0] / 2), ...doc.nodes.map((n) => n.pos[0] + NODE_W / 2), 0)
  const like = doc.groups.at(-1)?.pos ?? doc.nodes.at(-1)?.pos ?? [0, 0, 0]
  return [Math.ceil(right + 2 + w / 2), like[2]]
}

const newZone = (doc, pos, size) => addGroup(doc, { kind: 'zone', label: `Zone ${doc.groups.filter((g) => g.kind === 'zone').length + 1}`, pos, size })

// Why these four, down first: a full zone grows the way it always did, unless that would take in something that stood outside
const WAYS = [[0, 4], [0, -4], [8, 0], [-8, 0]]

const box = ([x, , z], [w, h]) => [x - w / 2, x + w / 2, z - h / 2, z + h / 2]
const meets = (a, b) => a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3]

// Why only the added strip is checked: what already reaches over an edge is not the growth's doing
function grow(doc, id, except) {
  const g = doc.groups.find((x) => x.id === id)
  const old = box(g.pos, g.size)
  const within = (b) => b[0] >= old[0] && b[1] <= old[1] && b[2] >= old[2] && b[3] <= old[3]
  const others = [
    // clients count: a zone must not be drawn over a caller either
    ...doc.nodes.filter((n) => n.id !== except && !(Math.abs(n.pos[0] - g.pos[0]) <= g.size[0] / 2 && Math.abs(n.pos[2] - g.pos[2]) <= g.size[1] / 2)).map((n) => box(n.pos, [NODE_W, NODE_H])),
    ...doc.groups.filter((o) => o.id !== id).map((o) => box(o.pos, o.size)).filter((b) => !within(b)),
  ]
  const grown = ([dx, dz]) => ({ size: [g.size[0] + Math.abs(dx), g.size[1] + Math.abs(dz)], pos: [g.pos[0] + dx / 2, 0, g.pos[2] + dz / 2] })
  const clear = ([dx, dz]) => {
    const all = box(grown([dx, dz]).pos, grown([dx, dz]).size)
    const strip = dz > 0 ? [all[0], all[1], old[3], all[3]] : dz < 0 ? [all[0], all[1], all[2], old[2]] : dx > 0 ? [old[1], all[1], all[2], all[3]] : [all[0], old[0], all[2], all[3]]
    return !others.some((b) => meets(strip, b))
  }
  const { size, pos } = grown(WAYS.find(clear) ?? WAYS[0])
  const sized = setGroupSize(doc, id, size).doc
  return { ...sized, groups: sized.groups.map((x) => (x.id === id ? { ...x, pos } : x)) }
}

// Why the box grows when full: a part chosen for a zone must land inside it
function roomIn(doc, id, except) {
  let next = doc
  for (let grown = 0; grown < 8; grown++) {
    const g = next.groups.find((x) => x.id === id)
    const [left, top] = [g.pos[0] - g.size[0] / 2, g.pos[2] - g.size[1] / 2]
    for (let z = Math.ceil(top + NODE_H / 2 + 1); z <= top + g.size[1] - NODE_H / 2; z += 4) {
      for (let x = Math.ceil(left + NODE_W / 2); x <= left + g.size[0] - NODE_W / 2; x += 7) {
        const free = next.nodes.every((n) => n.id === except || Math.abs(n.pos[0] - x) >= NODE_W || Math.abs(n.pos[2] - z) >= NODE_H)
        if (free && boxAt(next.groups, [x, 0, z])?.id === id) return { doc: next, pos: [x, z] }
      }
    }
    next = grow(next, id, except)
  }
  const g = next.groups.find((x) => x.id === id)
  return { doc: next, pos: [g.pos[0], g.pos[2]] }
}

export function addZone(editor, around = [0, 0]) {
  const result = editor.commit((doc) => {
    const made = newZone(doc, doc.groups.length ? beside(doc, ZONE_SIZE) : around, ZONE_SIZE)
    return made.id ? { doc: settle(made.doc), id: made.id } : made
  })
  editor.seal()
  if (!result.error) {
    editor.select(zoneRef(result.id))
    editor.spread()
  }
  return result.id
}

export const moveZone = (editor, id, x, z, key) => editor.commit((doc) => moveGroup(doc, id, [x, z]), key)
// Why separate from moving: a zone dragged across a part must not pick it up half way; the same key keeps it one undo step
export const settleZones = (editor, key) => editor.commit((doc) => ({ doc: settle(doc) }), key)

// `sx`, `sz` name the dragged corner (-1 or 1); the opposite corner stays where it is
export function resizeZone(editor, id, sx, sz, x, z, key) {
  editor.commit((doc) => {
    const g = doc.groups.find((q) => q.id === id)
    const still = [g.pos[0] - (sx * g.size[0]) / 2, g.pos[2] - (sz * g.size[1]) / 2]
    // Why in steps of two: the centre then stays on the whole-number grid and the still corner does not creep
    const sizeOf = (want, old, least) => old + 2 * Math.max(Math.ceil((least - old) / 2), Math.round((want - old) / 2))
    // smaller than a part would be a box nothing fits in
    const size = [sizeOf(sx * (x - still[0]), g.size[0], NODE_W + 1), sizeOf(sz * (z - still[1]), g.size[1], NODE_H + 1)]
    if (size[0] === g.size[0] && size[1] === g.size[1]) return { doc }
    const sized = setGroupSize(doc, id, size).doc
    const pos = [Math.round(still[0] + (sx * size[0]) / 2), 0, Math.round(still[1] + (sz * size[1]) / 2)]
    return { doc: settle({ ...sized, groups: sized.groups.map((q) => (q.id === id ? { ...q, pos } : q)) }) }
  }, key)
}

export const nameZone = (editor, id, label) => editor.commit((doc) => setGroupLabel(doc, id, label), `zone-name:${id}`)
export const sizeZone = (editor, id, size) => editor.commit((doc) => (size.every((n) => n >= 4) ? { doc: settle(setGroupSize(doc, id, size).doc) } : { doc }), `zone-size:${id}`)

// `value` is a zone's id, 'new', or '' for no zone; the part is moved there, so the screen and the judge agree
export function setZone(editor, partId, value) {
  editor.commit((doc) => {
    const node = doc.nodes.find((n) => n.id === partId)
    let next = doc
    let target = value
    if (value === 'new') {
      const first = !doc.groups.length
      const made = first ? newZone(doc, [node.pos[0], node.pos[2]], TIGHT) : newZone(doc, beside(doc, ZONE_SIZE), ZONE_SIZE)
      if (!made.id) return made
      next = made.doc
      target = made.id
      if (first) return { doc: settle(next) }
    }
    if (!target) {
      const outside = { ...next, nodes: [...next.nodes, ...next.groups.map((g) => ({ id: g.id, pos: g.pos }))] }
      let pos = freeSpot(outside, [node.pos[0], node.pos[2]])
      // freeSpot knows parts, not boxes: walk down until clear of every one
      while (boxAt(next.groups, [pos[0], 0, pos[1]])) pos = [pos[0], pos[1] + 4]
      return { doc: setNodeParent(moveNode(next, partId, pos).doc, partId, undefined).doc }
    }
    const room = roomIn(next, target, partId)
    // a box that grew may now hold its neighbours too
    return { doc: settle(setNodeParent(moveNode(room.doc, partId, room.pos).doc, partId, target).doc) }
  })
  editor.seal()
  // a new zone is made beside everything, which may be out of sight
  if (value === 'new') editor.spread()
}

// Why one commit: "one more in another zone" is one action, so one undo takes all of it back
export function copyToZone(editor, partId) {
  const result = editor.commit((doc) => {
    let next = doc
    let source = doc.nodes.find((n) => n.id === partId)
    const zones = () => next.groups.filter((g) => g.kind === 'zone')
    // Why the part itself moves: with zones drawn, one left outside would make three places out of two
    if (zones().length && !zones().some((g) => g.id === source.parent)) {
      const home = (zones().find((g) => !next.nodes.some((n) => n.parent === g.id && n.component === source.component)) ?? zones()[0]).id
      const room = roomIn(next, home, partId)
      next = settle(setNodeParent(moveNode(room.doc, partId, room.pos).doc, partId, home).doc)
      source = next.nodes.find((n) => n.id === partId)
    }
    if (!zones().length) {
      const first = newZone(next, [source.pos[0], source.pos[2]], TIGHT)
      if (!first.id) return first
      next = settle(first.doc)
      source = next.nodes.find((n) => n.id === partId)
    }
    const others = zones().filter((g) => g.id !== source.parent)
    let target = (others.find((g) => !next.nodes.some((n) => n.parent === g.id && n.component === source.component)) ?? others[0])?.id
    if (!target) {
      const made = newZone(next, beside(next, ZONE_SIZE), ZONE_SIZE)
      if (!made.id) return made
      next = made.doc
      target = made.id
    }
    const room = roomIn(next, target, null)
    const added = addNode(room.doc, source.component, room.pos)
    if (!added.id) return added
    const { id: _id, pos: _pos, parent: _parent, ...kept } = source
    next = { ...added.doc, nodes: added.doc.nodes.map((n) => (n.id === added.id ? { ...n, ...kept, parent: target } : n)) }
    for (const e of doc.edges) {
      if (e.from === partId) next = connect(next, added.id, e.to).doc
      else if (e.to === partId) next = connect(next, e.from, added.id).doc
    }
    return { doc: settle(next), id: added.id }
  })
  editor.seal()
  if (result.error) return
  editor.select(partRef(result.id))
  editor.spread()
}

// what of a zone is under the point: a corner of the chosen one, any zone's edge, the chosen one's floor, or null
export function zoneHit(doc, [x, z], chosen) {
  const picked = doc.groups.find((g) => g.id === chosen)
  if (picked) {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        if (Math.hypot(x - picked.pos[0] - (sx * picked.size[0]) / 2, z - picked.pos[2] - (sz * picked.size[1]) / 2) <= CORNER) return { id: picked.id, at: 'corner', sx, sz }
      }
    }
  }
  const off = (g) => [Math.abs(x - g.pos[0]) - g.size[0] / 2, Math.abs(z - g.pos[2]) - g.size[1] / 2]
  const edge = doc.groups.find((g) => {
    const [dx, dz] = off(g)
    return Math.max(dx, dz) <= EDGE && Math.max(dx, dz) >= -EDGE
  })
  if (edge) return { id: edge.id, at: 'edge' }
  return picked && boxAt(doc.groups, [x, 0, z])?.id === picked.id ? { id: picked.id, at: 'inside' } : null
}

// the arrow under the point, as [from, to]; `route` answers the corners an arrow is drawn through
export function arrowAt(doc, [x, z], route = straight) {
  const nodes = new Map(doc.nodes.map((n) => [n.id, n]))
  for (const e of doc.edges) {
    const points = route(nodes.get(e.from), nodes.get(e.to))
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1]
      const [bx, bz] = points[i]
      const length = (bx - ax) ** 2 + (bz - az) ** 2
      const t = length ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / length)) : 0
      if (Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)) <= EDGE) return [e.from, e.to]
    }
  }
  return null
}
// the two ways the views draw an arrow: straight in 2D, across then down in 3D
export function straight(a, b) {
  const line = edgeLine(a, b)
  return [[line.x1, line.z1], [line.x2, line.z2]]
}
export const bent = (a, b) => [[a.pos[0], a.pos[2]], [b.pos[0], a.pos[2]], [b.pos[0], b.pos[2]]]

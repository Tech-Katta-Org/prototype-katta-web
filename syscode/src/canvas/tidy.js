// Why this file: a drawing made part by part ends with arrows across each other; this lays it out as requests flow, from left to right
import { NODE_W } from '@renovate/canvas/geometry.js'

const ACROSS = NODE_W + 4
const DOWN = 6
const CLEAR = NODE_W * 0.7

// Why: an arrow over a part looks like two arrows, one that ends there and one that begins there. A part in the way steps aside
function outOfTheWay(places, edges) {
  const crossed = (id, [x, z]) => edges.some(({ from, to }) => {
    const [a, b] = [places.get(from), places.get(to)]
    if (from === id || to === id || !a || !b) return false
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]]
    const along = ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)
    return along > 0 && along < 1 && Math.hypot(a[0] + along * dx - x, a[1] + along * dz - z) < CLEAR
  })
  const free = (id, [x, z]) => [...places].every(([other, at]) => other === id || at[0] !== x || Math.abs(at[1] - z) >= DOWN)
  for (let round = 0; round < 3; round += 1)
    for (const [id, at] of places) {
      if (!crossed(id, at)) continue
      const next = [1, -1, 2, -2, 3, -3].map((n) => [at[0], at[1] + n * DOWN]).find((one) => free(id, one) && !crossed(id, one))
      if (next) places.set(id, next)
    }
  return places
}

// Why arrows back are left out: a queue may feed the server that fills it, and a circle has no first part
function forward(doc) {
  const out = new Map(doc.nodes.map((n) => [n.id, []]))
  for (const { from, to } of doc.edges) out.get(from)?.push(to)
  const kept = []
  const state = new Map()
  const visit = (id) => {
    state.set(id, 'open')
    for (const to of out.get(id)) {
      if (state.get(to) === 'open') continue
      kept.push([id, to])
      if (!state.has(to)) visit(to)
    }
    state.set(id, 'done')
  }
  const called = new Set(doc.edges.map((e) => e.to))
  for (const n of [...doc.nodes].sort((a, b) => (b.component === 'client') - (a.component === 'client') || called.has(a.id) - called.has(b.id))) if (!state.has(n.id)) visit(n.id)
  return kept
}

// The same document with every part in the column after the last one that calls it. Zones hold their parts by place, so a drawing with zones stays as it is
export function tidied(doc) {
  if (doc.groups.length || !doc.nodes.length) return { doc }
  const placed = (places) => ({ doc: { ...doc, nodes: doc.nodes.map((n) => ({ ...n, pos: [places.get(n.id)[0], n.pos[1] ?? 0, Math.round(places.get(n.id)[1])] })) } })
  // Why a zigzag before the first arrow: in one line every longer arrow drawn next would run over the parts between
  if (!doc.edges.length) {
    const order = [...doc.nodes].sort((a, b) => (b.component === 'client') - (a.component === 'client'))
    return placed(new Map(order.map((n, i) => [n.id, [i * ACROSS, (i % 2) * DOWN]])))
  }
  const arrows = forward(doc)
  const column = new Map(doc.nodes.map((n) => [n.id, 0]))
  for (let again = true, left = doc.nodes.length; again && left >= 0; left -= 1) {
    again = false
    for (const [from, to] of arrows)
      if (column.get(to) <= column.get(from)) {
        column.set(to, column.get(from) + 1)
        again = true
      }
  }
  const columns = []
  for (const n of doc.nodes) (columns[column.get(n.id)] ??= []).push(n.id)
  const middle = (one) => (columns[column.get(one)].indexOf(one) - (columns[column.get(one)].length - 1) / 2) * DOWN
  // Why by the middle of the parts before it: neighbours stay neighbours, and fewer arrows cross
  columns.slice(1).forEach((ids) => {
    const wish = new Map(ids.map((id) => {
      const before = arrows.filter(([, to]) => to === id).map(([from]) => middle(from))
      return [id, before.length ? before.reduce((a, b) => a + b, 0) / before.length : 0]
    }))
    ids.sort((a, b) => wish.get(a) - wish.get(b))
  })
  return placed(outOfTheWay(new Map(doc.nodes.map((n) => [n.id, [column.get(n.id) * ACROSS, middle(n.id)]])), doc.edges))
}

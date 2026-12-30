// Why this file: a drawing made part by part ends with arrows across each other; this lays it out as requests flow, from left to right
import { NODE_W } from '@renovate/canvas/geometry.js'

const ACROSS = NODE_W + 4
const DOWN = 6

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
  return { doc: { ...doc, nodes: doc.nodes.map((n) => ({ ...n, pos: [column.get(n.id) * ACROSS, n.pos[1] ?? 0, Math.round(middle(n.id))] })) } }
}

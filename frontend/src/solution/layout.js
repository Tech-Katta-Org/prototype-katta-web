// layout: a reference solution's drawing ({ parts, arrows }, as the judge reads it) turned into a canvas document the page's 2D editor draws: columns left to
// right by distance from the callers, the parts of a column stacked and centred. Pure, so it is tested without a browser.
import { NODE_H, NODE_W, edgeLine } from '../canvas/geometry.js'
import { SIZE_PROPS } from '../judge2/sizes.js'

// From one column (or row) to the next. Why these gaps: an arrow's head is 1.5 units long, so 4 units leave a line to see; 3 between rows keeps the two
// lines of neighbouring arrows apart. Even numbers, so a column centred on 0 stays on whole units (the server's canvas holds whole numbers).
const COL = NODE_W + 4
const ROW = NODE_H + 3

// The column of each part: the longest path from the callers, so every arrow points right. An arrow that closes a loop is left out of the count (cycle-safe);
// the walk starts at the callers, so the arrow left out is the one that comes back.
const columnsOf = (parts, arrows) => {
  const next = new Map(parts.map((p) => [p.id, []]))
  for (const a of arrows) next.get(a.from)?.push(a.to)
  // a worker goes right of the queue or stream it reads, even in a drawing that draws no arrow for that: the arrow is used here and not added
  for (const p of parts) if (next.has(p.settings?.source)) next.get(p.settings.source).push(p.id)
  const seen = new Map() // id -> 'open' while on the current path, 'done' after
  const forward = []
  const order = []
  const visit = (id) => {
    seen.set(id, 'open')
    for (const to of next.get(id)) {
      if (!next.has(to) || seen.get(to) === 'open') continue
      forward.push([id, to])
      if (!seen.has(to)) visit(to)
    }
    seen.set(id, 'done')
    order.unshift(id)
  }
  for (const p of [...parts].sort((a, b) => (b.kind === 'client') - (a.kind === 'client'))) if (!seen.has(p.id)) visit(p.id)
  const col = new Map(parts.map((p) => [p.id, 0]))
  // `order` is topological, so each part's column is final before its arrows are followed
  for (const id of order) for (const [from, to] of forward) if (from === id) col.set(to, Math.max(col.get(to), col.get(from) + 1))
  return col
}

// Whether the line of an arrow crosses a card (Liang-Barsky clip of the segment against the box)
const crosses = (l, n) => {
  let t0 = 0
  let t1 = 1
  for (const [from, d, mid, half] of [[l.x1, l.x2 - l.x1, n.pos[0], NODE_W / 2 + 0.2], [l.z1, l.z2 - l.z1, n.pos[2], NODE_H / 2 + 0.2]]) {
    if (d === 0) {
      if (Math.abs(from - mid) > half) return false
      continue
    }
    const a = (mid - half - from) / d
    const b = (mid + half - from) / d
    t0 = Math.max(t0, Math.min(a, b))
    t1 = Math.min(t1, Math.max(a, b))
  }
  return t0 < t1
}

// Stacks each column centred, then swaps cards within a column, or moves a run of columns up or down, while that helps. Why: in the drawing's own order an
// arrow that skips a column often runs under a card, where the reader cannot follow it; such a crossing counts far more than length or an off-centre column.
const stack = (columns, arrows) => {
  const lift = columns.map(() => 0)
  const place = () => columns.forEach((list, x) => list.forEach((n, i) => (n.pos = [x * COL, 0, (i - (list.length - 1) / 2 + lift[x]) * ROW])))
  const score = () => {
    place()
    const byId = new Map(columns.flat().map((n) => [n.id, n]))
    let total = 0
    for (const off of lift) total += 4 * Math.abs(off) * ROW
    for (const { from, to } of arrows) {
      const a = byId.get(from)
      const b = byId.get(to)
      total += Math.abs(a.pos[2] - b.pos[2])
      const l = edgeLine(a, b)
      for (const n of byId.values()) if (n !== a && n !== b && crosses(l, n)) total += 1000
    }
    return total
  }
  let best = score()
  const attempt = (change, undo) => {
    change()
    const s = score()
    if (s < best) best = s
    else undo()
  }
  // bounded: each pass must lower the score, and ten are far more than a drawing this small needs
  for (let pass = 0; pass < 10; pass += 1) {
    const before = best
    for (const list of columns) {
      for (let i = 0; i < list.length; i += 1) {
        for (let j = i + 1; j < list.length; j += 1) {
          const swap = () => ([list[i], list[j]] = [list[j], list[i]])
          attempt(swap, swap)
        }
      }
    }
    for (let i = 0; i < columns.length; i += 1) {
      for (let j = i; j < columns.length; j += 1) {
        for (const by of [1, -1, 2, -2]) {
          const move = (step) => () => {
            for (let k = i; k <= j; k += 1) lift[k] += step
          }
          attempt(move(by), move(-by))
        }
      }
    }
    if (best === before) break
  }
  place()
}

// The judge's sizes back into the canvas's settings: SIZE_PROPS read the other way round. A size no setting holds (a cache's replicas) is left to the table.
const propsOf = (part) => {
  const out = {}
  for (const [prop, size] of Object.entries(SIZE_PROPS[part.kind] || {})) if (part.sizes?.[size] !== undefined) out[prop] = part.sizes[size]
  return out
}

// The canvas document (format 1) of a solution's drawing. Each part is labelled with its id, because the files are named after it.
export const toDoc = ({ parts, arrows }) => {
  const nodes = parts.map((p) => {
    const props = propsOf(p)
    return { id: p.id, component: p.component || p.kind, pos: [0, 0, 0], label: p.id, ...(Object.keys(props).length ? { props } : {}), ...(p.caller ? { app: p.caller } : {}) }
  })
  const col = columnsOf(parts, arrows)
  const columns = []
  for (const n of nodes) (columns[col.get(n.id)] ||= []).push(n)
  stack(Array.from(columns, (c) => c || []), arrows)
  return { v: 1, nodes, groups: [], edges: arrows.map(({ from, to }) => ({ from, to })) }
}

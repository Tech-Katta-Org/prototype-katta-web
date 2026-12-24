// Why this file: where a name goes in the small read-only drawing, as plain rectangles [left, top, right, bottom] in px, so a test can read it

// Why 3: a pill that only just misses a part still looks as if it lies on it
const GAP = 3
// Why these weights: a name on a name can't be read, a hidden arrow head loses which way the call goes, a part is only covered
const ON_PILL = 20
const ON_HEAD = 4
const OFF_STAGE = 20

const area = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]))

// Why in this order, with a small price each: above is where a name is looked for, below the next; beside and further out only when those are taken
function spots([left, top, right, bottom], w, h) {
  const x = (left + right) / 2
  const y = (top + bottom) / 2
  const above = top - GAP - h / 2
  const below = bottom + GAP + h / 2
  return [
    [x, above, 0],
    [x, below, 30],
    [right + GAP + w / 2, y, 90],
    [left - GAP - w / 2, y, 90],
    [x, above - h, 120],
    [x, below + h, 140],
  ]
}

// `tags` are { box, w, h }, the part's box on screen and the pill's size; answers each pill's centre, in the same order.
// `taken` are names already placed, `heads` the arrow heads
export function placePills(tags, { width, height, heads = [], taken = [] }) {
  const parts = tags.map((t) => t.box)
  const placed = [...taken]
  const out = []
  // Why the front part first: it is the largest on screen and has the fewest other places for its name
  for (const i of tags.map((_, k) => k).sort((a, b) => parts[b][3] - parts[a][3])) {
    const { box, w, h } = tags[i]
    const inView = box[0] < width && box[2] > 0
    let best = null
    for (const [sx, y, price] of spots(box, w, h)) {
      // Why held inside sideways first: a part at the edge then keeps its name whole and above it.
      // Why only a part in view: the name of one outside would stand at the edge and seem to name something else
      const x = inView ? Math.min(width - w / 2 - 1, Math.max(w / 2 + 1, sx)) : sx
      const pill = [x - w / 2, y - h / 2, x + w / 2, y + h / 2]
      let cost = price + (w * h - area(pill, [0, 0, width, height])) * OFF_STAGE
      for (const p of parts) cost += area(pill, p)
      for (const p of heads) cost += area(pill, p) * ON_HEAD
      for (const p of placed) cost += area(pill, p) * ON_PILL
      if (!best || cost < best.cost) best = { x, y, pill, cost }
    }
    placed.push(best.pill)
    out[i] = [Math.round(best.x), Math.round(best.y)]
  }
  return out
}

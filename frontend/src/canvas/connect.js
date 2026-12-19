// connect: the Connect tool's two-press rule (FRONTEND.md 5.4), shared by both views so they behave the same. Press a part to start an arrow, press another to finish it;
// pressing the same part again cancels. A drag from one part and a release on another is the same two presses, which is why the 3D view needs no special gesture.
export const idle = () => ({ from: null })

// The next state, and the arrow to make when this press completes one.
export const press = (state, id) => {
  if (state.from === null) return { state: { from: id }, connect: null }
  if (state.from === id) return { state: idle(), connect: null }
  return { state: idle(), connect: [state.from, id] }
}

// ---- Miro / Excalidraw-style connecting (FRONTEND.md 5.4) ----
// One rule for both views: the views only say where each part is on the screen (a box in pixels); where the handles sit and which part a drag is "over" is decided here.

// The four sides a handle can sit on, in the order they are drawn.
export const SIDES = ['n', 'e', 's', 'w']
// Hit areas in screen pixels, whatever the zoom: 24 px is the smallest comfortable mouse target, a fingertip needs 44 px (Apple's and Google's touch guidance).
export const HANDLE_HIT = 24
export const HANDLE_HIT_TOUCH = 44
// How far outside a part's box the pointer may be and still count as over it, in screen pixels: it makes a part a forgiving target (the release does not have to land exactly in it).
export const SNAP_MARGIN = 24
// How far a handle's centre sits outside the box edge, so the handle does not hide the part's own border and a press right at the edge still drags the part.
export const HANDLE_OFFSET = 6

export const hitSize = (touch) => (touch ? HANDLE_HIT_TOUCH : HANDLE_HIT)

// The four handle centres of a part's box {x0,y0,x1,y1}: the middle of each side, pushed `offset` pixels outward.
export const handlePoints = (rect, offset = HANDLE_OFFSET) => {
  const cx = (rect.x0 + rect.x1) / 2
  const cy = (rect.y0 + rect.y1) / 2
  return [
    { side: 'n', x: cx, y: rect.y0 - offset },
    { side: 'e', x: rect.x1 + offset, y: cy },
    { side: 's', x: cx, y: rect.y1 + offset },
    { side: 'w', x: rect.x0 - offset, y: cy },
  ]
}

// The middle of the side of `rect` that faces the point (fx, fy), written into `out`: where an arrow that comes from that point should land. Why the dominant axis (compared in box
// proportions): the nearest side to a point off a corner is the one the line from the centre crosses, which is what Miro does and keeps arrows from sliding along an edge.
export const facingPoint = (rect, fx, fy, out) => {
  const cx = (rect.x0 + rect.x1) / 2
  const cy = (rect.y0 + rect.y1) / 2
  const w = rect.x1 - rect.x0 || 1
  const h = rect.y1 - rect.y0 || 1
  const dx = fx - cx
  const dy = fy - cy
  if (Math.abs(dx) * h >= Math.abs(dy) * w) {
    out.x = dx >= 0 ? rect.x1 : rect.x0
    out.y = cy
  } else {
    out.x = cx
    out.y = dy >= 0 ? rect.y1 : rect.y0
  }
  return out
}

// Which part a dragged arrow is over. `rects` is a list of {id,x0,y0,x1,y1} (only the first `count` count: the caller reuses the array, so nothing is allocated per pointer move). A part wins
// when its box grown by `margin` contains the pointer; of several the closest (distance to its box, then to its centre) wins, so a part you are clearly over beats a neighbour that only
// shares the margin. The part the arrow starts at (`selfId`) is never a magnetic target; it is only reported (self: true, no snap) when the pointer is truly inside it, so a release there
// can say "a part cannot connect to itself" instead of silently doing nothing. (fx, fy) is where the arrow starts: the arrow end snaps to the middle of the side facing it.
// Returns `out` ({id, self, x, y}) or null when the pointer is over nothing.
export const snapTarget = (rects, count, px, py, margin, selfId, fx, fy, out) => {
  let best = -1
  let bestD = Infinity
  let bestC = Infinity
  let inSelf = false
  for (let i = 0; i < count; i += 1) {
    const r = rects[i]
    if (r.id === selfId) {
      if (px > r.x0 && px < r.x1 && py > r.y0 && py < r.y1) inSelf = true
      continue
    }
    const dx = Math.max(r.x0 - px, 0, px - r.x1)
    const dy = Math.max(r.y0 - py, 0, py - r.y1)
    if (dx > margin || dy > margin) continue
    const d = Math.hypot(dx, dy)
    const c = Math.hypot((r.x0 + r.x1) / 2 - px, (r.y0 + r.y1) / 2 - py)
    if (d < bestD || (d === bestD && c < bestC)) {
      best = i
      bestD = d
      bestC = c
    }
  }
  if (best >= 0) {
    facingPoint(rects[best], fx, fy, out)
    out.id = rects[best].id
    out.self = false
    return out
  }
  if (inSelf) {
    out.id = selfId
    out.self = true
    out.x = px
    out.y = py
    return out
  }
  return null
}

// clearance: keeps the selected part out from under the part card (FRONTEND.md 4.1, 6.1). The card floats over the drawing (a side column on a desktop, a bottom
// sheet on a phone), so a part near that edge, or its right-edge connect handle, can end up hidden behind it. These are the pure rules; the 2D and 3D views do the panning.

// Why a margin: a part touching the card's edge still looks covered, and a fingertip needs room to reach the handle.
export const CLEAR_PAD = 16

// How far (in pixels) to move the picture so `box` ({ x0, y0, x1, y1 }, in stage pixels) is not under `hidden` ({ x, y, w, h }, in stage pixels), or [0, 0] when it is already clear.
// Why only one axis: the card is a full-height column (desktop) or a full-width sheet (phone), so the other axis never matters, and moving the picture sideways for a
// bottom sheet would be a pointless jump.
// Why it only ever moves the box away from the card: a part that is merely near the stage's far edge is the reader's own placing and is left alone.
// Why the card's side wins when the box is wider than the free strip: a part cut off at the far edge is better than one whose handle is hidden.
export const clearanceShift = (box, hidden, stage, pad = CLEAR_PAD) => {
  if (!hidden || hidden.w <= 0 || hidden.h <= 0) return [0, 0]
  const column = hidden.h >= stage.h - 1 && hidden.w < stage.w - 1
  const sheet = hidden.w >= stage.w - 1 && hidden.h < stage.h - 1
  if (column) {
    // a card that starts at or before 0 sits on the left; otherwise on the right
    if (hidden.x <= 0) return box.x0 < hidden.x + hidden.w + pad ? [hidden.x + hidden.w + pad - box.x0, 0] : [0, 0]
    return box.x1 > hidden.x - pad ? [hidden.x - pad - box.x1, 0] : [0, 0]
  }
  if (sheet) {
    if (hidden.y <= 0) return box.y0 < hidden.y + hidden.h + pad ? [0, hidden.y + hidden.h + pad - box.y0] : [0, 0]
    return box.y1 > hidden.y - pad ? [0, hidden.y - pad - box.y1] : [0, 0]
  }
  return [0, 0]
}

// The part of the stage the card does not cover: { x, y, w, h } in stage pixels. Why: a fit or a pan that aims at the whole stage leaves parts under the card.
// The same two card shapes as above (a column at a side, a sheet along the bottom or top); anything else covers nothing.
export const freeArea = (hidden, stage) => {
  const whole = { x: 0, y: 0, w: stage.w, h: stage.h }
  if (!hidden || hidden.w <= 0 || hidden.h <= 0) return whole
  if (hidden.h >= stage.h - 1 && hidden.w < stage.w - 1) {
    const x = hidden.x <= 0 ? hidden.x + hidden.w : 0
    return { ...whole, x, w: (hidden.x <= 0 ? stage.w : hidden.x) - x }
  }
  if (hidden.w >= stage.w - 1 && hidden.h < stage.h - 1) {
    const y = hidden.y <= 0 ? hidden.y + hidden.h : 0
    return { ...whole, y, h: (hidden.y <= 0 ? stage.h : hidden.y) - y }
  }
  return whole
}

// The zoom and pan that bring `box` (everything drawn, { x0, y0, x1, y1 } in stage pixels) inside `area`, `margin` px from its edges, or null when it is already
// there. `factor` (1 or more) is how much farther the camera goes, about the stage's middle; then (dx, dy) moves the picture. Why it never zooms in: the fit it
// corrects already chose how close to come.
export const fitMove = (box, area, stage, margin) => {
  const inside = box.x0 >= area.x + margin && box.x1 <= area.x + area.w - margin && box.y0 >= area.y + margin && box.y1 <= area.y + area.h - margin
  if (inside) return null
  const factor = Math.max(1, (box.x1 - box.x0) / Math.max(1, area.w - 2 * margin), (box.y1 - box.y0) / Math.max(1, area.h - 2 * margin))
  // where the box's middle lands after zooming about the stage's middle, moved to the area's middle
  const dx = area.x + area.w / 2 - (stage.w / 2 + ((box.x0 + box.x1) / 2 - stage.w / 2) / factor)
  const dy = area.y + area.h / 2 - (stage.h / 2 + ((box.y0 + box.y1) / 2 - stage.h / 2) / factor)
  return { factor, dx, dy }
}

// How much smaller the picture may get to keep every part in sight beside an opening card. Why a limit: past this the names on the parts are too small to read,
// so only the selected part is kept clear then. Why 2.5: a settings panel takes about half of a laptop's canvas, so a design that filled it needs about 2
export const MAX_SHRINK = 2.5

// The move that keeps the whole drawing beside the card (as fitMove), or null when it is all in sight already or could only fit by shrinking too far. Why:
// opening a part's panel moved that one part clear and pushed others off the other edge
export const keepAllMove = (box, covered, stage, margin) => {
  // Why first: a card that hides nothing must not move a picture the reader has placed
  if (!covered || box.x1 <= covered.x || box.x0 >= covered.x + covered.w || box.y1 <= covered.y || box.y0 >= covered.y + covered.h) return null
  const move = fitMove(box, freeArea(covered, stage), stage, margin)
  return move && move.factor <= MAX_SHRINK ? move : null
}

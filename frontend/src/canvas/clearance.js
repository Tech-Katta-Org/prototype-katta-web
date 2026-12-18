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

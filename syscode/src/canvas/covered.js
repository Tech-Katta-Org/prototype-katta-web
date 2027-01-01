// Why this file: Fit must centre the drawing in the part of the panel the settings card does not cover, in both views
import { NODE_H, NODE_W, pxPerUnit } from '@renovate/canvas/geometry.js'

// the narrowest free strip worth framing a drawing in
const LEAST = 200

export function coveredBy(view) {
  const card = view?.parentElement?.querySelector('.settings')
  const right = card ? card.offsetWidth + 8 : 0
  // Why none on a phone: the card covers nearly all of a narrow panel, and a drawing fitted into the rest could not be read
  return right && view.clientWidth - right >= LEAST ? right : 0
}

// Why these: lines lie over the drawing's top (the shown test of a run) and its foot (what to press next), and a fitted drawing put
// parts under them, so that after "Tidy up" the lowest part could not be seen. None on a low drawing, which has no room to give
export const bandsOf = (height) => (height > 240 ? { top: 36, foot: 48 } : { top: 0, foot: 0 })

// Why asked before fitting: a view that shows everything is the reader's and stays. `right` is the width the card covers, `size` the panel's
export function cut(doc, view, size, right) {
  const unit = pxPerUnit(view.dist)
  const boxes = [...doc.nodes.map((n) => [n.pos, [NODE_W, NODE_H]]), ...doc.groups.map((g) => [g.pos, g.size])]
  return boxes.some(([pos, [w, h]]) => {
    const x = size.w / 2 + (pos[0] - view.target[0]) * unit
    const y = size.h / 2 + (pos[2] - view.target[2]) * unit
    return x - (w / 2) * unit < 0 || x + (w / 2) * unit > size.w - right || y - (h / 2) * unit < 0 || y + (h / 2) * unit > size.h
  })
}

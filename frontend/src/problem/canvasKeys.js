// canvasKeys: the canvas's keyboard mode (FRONTEND.md 8) as pure rules: which key moves a part which way, how far, and the text a screen reader gets for the drawing.
// The component (KeyboardParts.jsx) only asks these and acts on the answers, so the keys are tested without a browser and Settings lists them from the same table.

// Listed in Settings next to the page shortcuts, from here, so the list and the behaviour cannot drift (as shortcuts.js does for the top bar's keys)
export const CANVAS_KEYS = Object.freeze([
  { label: 'Canvas: next or previous part', keys: 'Tab / Shift + Tab' },
  { label: 'Canvas: move the selected part', keys: 'Arrow keys (Shift = 5 units)' },
  { label: 'Canvas: open the part card', keys: 'Enter' },
  { label: 'Canvas: delete the selected part', keys: 'Delete' },
])

// the direction of each arrow key on the floor plane [x, z]; Up is away from the viewer (smaller z), as the 2D view draws it
const DIRECTION = Object.freeze({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] })
// Why 5 with Shift: one unit is the grid, and crossing a canvas a unit at a time is slow; Shift is the usual "bigger step" key
export const STEP = 1
export const BIG_STEP = 5

// the new [x, z] of a part for an arrow key, or null when the key is not an arrow (so the caller leaves every other key alone)
export const movedPos = (node, key, shift = false) => {
  const dir = DIRECTION[key]
  if (!dir || !node || !Array.isArray(node.pos)) return null
  const step = shift ? BIG_STEP : STEP
  return [node.pos[0] + dir[0] * step, node.pos[2] + dir[1] * step]
}

// The name a part is announced by: its own label, else its component's title, else the id
export const partName = (node, titleOf) => node.label || titleOf(node.component) || node.id

// The text alternative of the drawing (FRONTEND.md 8): every part, and every arrow as "from to to", so the design can be read without seeing it
export const textAlternative = (doc, titleOf) => {
  const name = (id) => {
    const n = doc.nodes.find((x) => x.id === id)
    return n ? partName(n, titleOf) : id
  }
  return {
    parts: doc.nodes.map((n) => ({ id: n.id, name: partName(n, titleOf), kind: titleOf(n.component) || n.component })),
    arrows: doc.edges.map((e) => ({ key: `${e.from}>${e.to}`, text: `${name(e.from)} calls ${name(e.to)}${e.label ? ` (${e.label})` : ''}` })),
  }
}

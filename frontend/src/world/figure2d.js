// figure2d: the 2D drawing of a system, the same parts and pastels as the 3D scene seen from above (FRONTEND.md 3.3, 5.3). The pure
// layout is here so a test can check it; Figure2D.jsx only draws what this returns. It is the story's view where 3D is off (no WebGL, the
// reader's choice, reduced motion), so it must say everything the 3D says: names, status and the state words.
import { pastelOf } from './palette.js'

// Pixels per world unit and the margin around the drawing: chosen so a box (52 x 36) fits a cell of two units with room for its label.
const UNIT = 52
const PAD = 1.7
const BOX = { w: 52, h: 36 }
// The 3D floor spaces parts widely along the flow (the topic model alone is 3.4 units long); a flat box needs far less, and a drawing that wide would
// have to shrink until its words cannot be read. Only the flow axis (x) is compressed, so rows keep their order and nothing overlaps.
const FLOW = 0.6

// `system`: { parts: { id: { kind, x, z, name } }, paths: { id: [from, to] } }; `state`: { parts: { id: 'ok'|'warn'|'alert'|'dim'|'hidden' }, labels: { id: [value, tone, name] } }.
// Returns null for an empty system, so the caller draws nothing instead of an empty SVG.
export const figureLayout = (system, state = {}) => {
  const all = Object.entries((system && system.parts) || {})
  // a hidden part is not drawn at all in 3D (it has sunk into the floor), so the flat view leaves it out as well
  const entries = all.filter(([id]) => !(state.parts && state.parts[id] === 'hidden'))
  if (!entries.length) return null
  const xs = entries.map(([, p]) => p.x * FLOW)
  const zs = entries.map(([, p]) => p.z)
  const x0 = Math.min(...xs) - PAD
  const z0 = Math.min(...zs) - PAD
  const width = (Math.max(...xs) - Math.min(...xs) + 2 * PAD) * UNIT
  const height = (Math.max(...zs) - Math.min(...zs) + 2 * PAD) * UNIT + 24
  const at = (p) => ({ x: (p.x * FLOW - x0) * UNIT, y: (p.z - z0) * UNIT })
  const shown = new Set(entries.map(([id]) => id))
  const lines = []
  for (const [id, [a, b]] of Object.entries((system && system.paths) || {})) {
    if (!shown.has(a) || !shown.has(b)) continue
    const A = at(system.parts[a])
    const B = at(system.parts[b])
    lines.push({ id, x1: A.x, y1: A.y, x2: B.x, y2: B.y, tone: (state.paths && (state.paths[id] || state.paths[b])) || '' })
  }
  const boxes = entries.map(([id, p]) => {
    const c = at(p)
    const l = state.labels && state.labels[id]
    // A label name that is a question ("What if the notifier is down?") is far wider than a box and would overlap its neighbours in a flat row, so
    // the part keeps its own name, gets a "?" badge, and the question travels in `question` (read aloud, and listed in the step's words).
    const asks = !!(l && l[2] && /\?$/.test(l[2]))
    return {
      id,
      kind: p.kind,
      pastel: pastelOf(p.kind),
      x: c.x - BOX.w / 2,
      y: c.y - BOX.h / 2,
      w: BOX.w,
      h: BOX.h,
      cx: c.x,
      cy: c.y,
      tone: (state.parts && state.parts[id]) || '',
      name: (!asks && l && l[2]) || p.name || p.kind,
      value: (l && l[0]) || '',
      question: asks ? l[2] : '',
    }
  })
  return { width, height, lines, boxes }
}

// The text alternative the 3D canvas and the drawing share (FRONTEND.md 8: "the 3D canvas has a text alternative listing the parts and arrows").
export const describeSystem = (system, state = {}) => {
  const parts = Object.entries((system && system.parts) || {}).filter(([id]) => !(state.parts && state.parts[id] === 'hidden'))
  const names = [...new Set(parts.map(([, p]) => p.name || p.kind))]
  return `Diagram of the system: ${names.join(', ')}.`
}

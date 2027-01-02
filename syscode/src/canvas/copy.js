// Why this file: the rules of "Copy HLD Solution", free of React so they are tested in Node
import { fingerprint, toSaveable } from '@renovate/canvas/doc.js'
import { catalog } from './catalog.js'

// Why cloned, then made saveable: the solution is a shared module object that edits must never reach, and the copy has the form a hand-made drawing is saved in
export const copyOf = (drawing) => toSaveable(structuredClone(drawing), catalog)

// Why the camera is left out: looking round is not a change to the drawing
export const sameDrawing = (a, b) => {
  const unviewed = ({ view, ...doc }) => fingerprint(doc, catalog)
  return unviewed(a) === unviewed(b)
}

// Why positions of the starting clients do not count: every problem opens with them, so only what the reader added or wired is work
export const isStarting = ({ nodes, groups, edges }, callers) =>
  !groups.length && !edges.length && nodes.length <= callers.length && nodes.every((n) => n.component === 'client' && !n.label)

// Why asked only then: a question with nothing behind it would be pressed away without reading, also when it matters
export const losesWork = (current, solution, callers) => !isStarting(current, callers) && !sameDrawing(current, solution)

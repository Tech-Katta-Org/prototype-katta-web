// history: undo and redo for the canvas document (FRONTEND.md 5.4): a stack of earlier documents, at most 100, kept in memory for the visit. Pure, so the rules are tested.
// Only edits to the design count: moving the camera changes the document's `view` and nothing else, and an undo that only moved the camera back would feel like a bug.

// 100 steps (the spec's cap): enough to undo a long session's mistakes, small enough that the copies (they share unchanged arrays) cost nothing
export const LIMIT = 100

export const emptyHistory = () => ({ past: [], future: [] })

// Did the design change between two documents? The editing functions keep the identity of arrays they did not touch (doc.js), so identity is the test and costs nothing.
export const isEdit = (a, b) => a.nodes !== b.nodes || a.groups !== b.groups || a.edges !== b.edges

// Record `before` as the state an undo returns to. A new edit ends the redo line, as in every editor, and the oldest step falls off at the limit.
export const record = (h, before) => ({ past: [...h.past, before].slice(-LIMIT), future: [] })

// The document an undo or redo shows: the target design with the camera the reader has now, so stepping back never moves the view they are looking at.
export const withView = (target, current) => {
  const { view, ...rest } = target
  return current.view === undefined ? rest : { ...rest, view: current.view }
}

// Step back: the last recorded document becomes current and the one that was current is kept for redo. Returns null when there is nothing to undo.
export const undo = (h, current) => {
  if (!h.past.length) return null
  const target = h.past[h.past.length - 1]
  return { history: { past: h.past.slice(0, -1), future: [...h.future, current] }, doc: withView(target, current) }
}

// Step forward again. Returns null when there is nothing to redo.
export const redo = (h, current) => {
  if (!h.future.length) return null
  const target = h.future[h.future.length - 1]
  return { history: { past: [...h.past, current].slice(-LIMIT), future: h.future.slice(0, -1) }, doc: withView(target, current) }
}

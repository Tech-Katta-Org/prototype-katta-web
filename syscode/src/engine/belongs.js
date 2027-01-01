// Why this file: a result belongs to the design it was made for. After "Clear drawing" and new parts, "All 40 tests passed" and advice
// for parts that no longer existed came back. Pure, so it is tested in Node
import { isPassed } from './parts.js'

// Why a birth time and not the id or the name: a part added after another was removed gets the same id and the same name.
// `stored` is { id: birth } of the drawing as it was left; a part that stood there from the start has none, which is 0
export function births(stored = {}, now = Date.now) {
  // Why by the list of parts: Undo and Redo give back the very same list, and with it the parts that were there
  const known = new WeakMap()
  let last = null
  let top = 0
  const fresh = () => (top = Math.max(top + 1, now()))
  const keep = (nodes, map) => {
    known.set(nodes, map)
    return (last = map)
  }
  return {
    // Map id -> birth, of these parts
    see: (nodes) => keep(nodes, known.get(nodes) ?? new Map(nodes.map(({ id }) => [id, last ? (last.get(id) ?? fresh()) : (stored[id] ?? 0)]))),
    // Why: a copied solution reuses the ids of the parts it takes the place of, and none of them is the same part
    renew: (nodes) => keep(nodes, new Map(nodes.map(({ id }) => [id, fresh()]))),
  }
}

// the parts of a design, as a result remembers them; the callers are drawn by the page and are in every design
export const designParts = (doc, born, catalog) => doc.nodes.filter((node) => !isPassed(catalog, node.component)).map(({ id }) => `${id}@${born.get(id) ?? 0}`)

// Why by name and kind: a result saved before parts were remembered has only the drawing that was sent
function keptByName(text, drawing) {
  try {
    const sent = Object.entries(JSON.parse(text).boxes)
    return [sent.filter(([name, box]) => drawing.boxes[name]?.type === box.type).length, sent.length]
  } catch {
    return [0, 0]
  }
}

// Whether the drawing is still the one the result speaks of. Why a third: a design that lost or gained some parts was changed, and
// keeps its result with the note; with one part in four left, or none, it is another design
export function belongs(last, { text, drawing, parts }) {
  // Why first: drawn again exactly as it was sent, the result is true of it, whatever the parts were before
  if (!last || last.text === text) return true
  const [kept, sent] = last.parts ? [last.parts.filter((one) => parts.includes(one)).length, last.parts.length] : keptByName(last.text, drawing)
  return !sent || kept * 3 >= sent
}

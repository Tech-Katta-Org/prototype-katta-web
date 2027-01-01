// Why this file: the edits the views make, written once so 3D, 2D, the card and the keyboard cannot differ
import { addPart } from '@renovate/canvas/assist.js'
import { addNode, connect, freeSpot, moveNode, removeEdge, removeGroup, removeNode, setNodeApp, setNodeParent, setNodeLabel, setNodeProp, setNodeServes, snap } from '@renovate/canvas/doc.js'
import { catalog } from './catalog.js'
import { describer } from './describe.js'
import { partRef, arrowRef } from './editor.js'
import { startingDoc } from './start.js'
import { boxAt, settle } from './zones.js'

// Why the parent follows the position: the judge reads a part's zone from its parent, which must match what is on screen
export function moveTo(editor, id, x, z, key) {
  editor.commit((doc) => {
    const node = doc.nodes.find((n) => n.id === id)
    if (!node || (node.pos[0] === snap(x) && node.pos[2] === snap(z))) return { doc }
    const moved = moveNode(doc, id, [x, z]).doc
    const next = moved.nodes.find((n) => n.id === id)
    const parent = boxAt(moved.groups, next.pos)?.id
    return parent === next.parent ? { doc: moved } : setNodeParent(moved, id, parent)
  }, key)
}

// Why `pos` or `around`: a drop lands where it was let go, a click at a free spot near what the reader is looking at
export function addAt(editor, component, { pos = null, around = [0, 0], callers = [] } = {}) {
  const result = editor.commit((doc) => {
    const added = addPart(doc, catalog, component, { pos, around: around.map(Math.round), wire: false })
    if (added.error) return added
    let next = settle(added.doc, [added.id])
    // with one caller there is nothing to ask
    if (component === 'client' && callers.length === 1) next = setNodeApp(next, added.id, callers[0].id).doc
    if (editor.nameOf) next = setNodeLabel(next, added.id, editor.nameOf(next, added.id)).doc
    return { doc: next, id: added.id }
  })
  editor.seal()
  if (!result.id || result.error) return
  editor.added?.(result.id, null, component)
  // Why no arrow is ever drawn for the reader: some pairs were joined and others not (a database but never the balancer), and which depended on what was
  // selected. Why said: a part that looks joined to nothing must not be a surprise at Run
  const { doc } = editor.getState()
  if (doc.nodes.length > 1) editor.tell(`Added ${describer(doc, { catalog })(doc.nodes.find((n) => n.id === result.id)).title}. Nothing is connected to it: press Connect, or drag the dot at its side to another part.`)
  editor.select(partRef(result.id))
  return result.id
}

export function duplicate(editor, id) {
  const result = editor.commit((doc) => {
    const source = doc.nodes.find((n) => n.id === id)
    const added = addNode(doc, source.component, freeSpot(doc, [source.pos[0], source.pos[2]]))
    if (!added.id) return added
    const { id: _id, pos: _pos, parent: _parent, ...kept } = source
    const nodes = added.doc.nodes.map((n) => (n.id === added.id ? { ...n, ...kept } : n))
    let next = settle({ ...added.doc, nodes }, [added.id])
    if (editor.nameOf) next = setNodeLabel(next, added.id, editor.nameOf(next, added.id)).doc
    return { doc: next, id: added.id }
  })
  editor.seal()
  if (result.error) return
  editor.added?.(result.id, id)
  editor.select(partRef(result.id))
  editor.spread()
}

// Why only the component: the same box filled by another maker's service keeps its name, sizes, zone, serves, place and arrows
export function setService(editor, id, component) {
  editor.commit((doc) => ({ doc: { ...doc, nodes: doc.nodes.map((n) => (n.id === id && catalog.blockOf(component) === catalog.blockOf(n.component) ? { ...n, component } : n)) } }))
  editor.seal()
}

// Why the same box: what is kept by its id, as its code, stays with it when a function becomes a server
export function turnInto(editor, id, block) {
  editor.commit((doc) => ({ doc: { ...doc, nodes: doc.nodes.map((n) => (n.id === id ? { ...n, component: block } : n)) } }))
  editor.seal()
}

export function reverse(editor, from, to) {
  const result = editor.commit((doc) => connect(removeEdge(doc, from, to).doc, to, from))
  editor.seal()
  if (!result.error) editor.select(arrowRef(to, from))
}

// Why the parts inside a removed zone are settled again: they may still stand in an outer box
export function remove(editor, ref = editor.getState().selected) {
  if (!ref) return
  const caller = ref.kind === 'part' && editor.getState().doc.nodes.some((n) => n.id === ref.id && n.component === 'client')
  editor.commit((doc) => {
    if (ref.kind === 'part') return removeNode(doc, ref.id)
    if (ref.kind === 'arrow') return removeEdge(doc, ...ref.id.split('>'))
    const inside = doc.nodes.filter((n) => n.parent === ref.id).map((n) => n.id)
    return { doc: settle(removeGroup(doc, ref.id).doc, inside) }
  })
  editor.seal()
  // Why said: a person deleted it by mistake and noticed four steps later; the line has an Undo
  if (caller) editor.tell('The caller is deleted. All requests come from it, so a design needs it.')
}

export const setName = (editor, id, name) => editor.commit((doc) => setNodeLabel(doc, id, name), `name:${id}`)
export const setSize = (editor, id, def, value) => editor.commit((doc) => setNodeProp(doc, id, def, value), `size:${id}:${def.key}`)
export const setCaller = (editor, id, app) => editor.commit((doc) => setNodeApp(doc, id, app || null))
export const setServes = (editor, id, list) => editor.commit((doc) => setNodeServes(doc, id, list))

// Why back to the starting drawing and not empty: the callers of the problem are never drawn by the reader
export function clearDrawing(editor, callers) {
  const before = editor.getState().doc.nodes.length
  editor.commit(() => ({ doc: startingDoc(callers) }))
  editor.seal()
  // Why said: four people in a row missed a question before it; the line has an Undo
  if (before > editor.getState().doc.nodes.length) editor.tell('The drawing is cleared.')
}

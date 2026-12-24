// Why this file: the edits the views make, written once so 3D, 2D and the keyboard cannot differ
import { moveNode, removeNode, setNodeParent, snap } from '@renovate/canvas/doc.js'

// Why the smallest box: with nested zones and regions a part belongs to the innermost one it stands in
export function boxAt(groups, [x, , z]) {
  const holds = groups.filter((g) => Math.abs(x - g.pos[0]) <= g.size[0] / 2 && Math.abs(z - g.pos[2]) <= g.size[1] / 2)
  return holds.sort((a, b) => a.size[0] * a.size[1] - b.size[0] * b.size[1])[0]
}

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

export const remove = (editor, id) => editor.commit((doc) => removeNode(doc, id))

// one grid unit per press, so the keyboard places parts as exactly as the mouse
const STEPS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

// Why in one place: the same keys work in both views; true means the key was used
export function partKey(editor, event) {
  const { doc, selected } = editor.getState()
  const node = doc.nodes.find((n) => n.id === selected)
  if (!node || event.ctrlKey || event.metaKey || event.altKey) return false
  const step = STEPS[event.key]
  if (step) moveTo(editor, node.id, node.pos[0] + step[0], node.pos[2] + step[1], `keys:${node.id}`)
  else if (event.key === 'Delete' || event.key === 'Backspace') remove(editor, node.id)
  else if (event.key === 'Escape') editor.select(null)
  else return false
  return true
}

// Why both modifiers and both redo keys: Windows, Linux and Mac habits
export function historyKey(editor, event) {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return false
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName) || event.target?.isContentEditable) return false
  const key = event.key.toLowerCase()
  if (key === 'z') (event.shiftKey ? editor.redo : editor.undo)()
  else if (key === 'y') editor.redo()
  else return false
  return true
}

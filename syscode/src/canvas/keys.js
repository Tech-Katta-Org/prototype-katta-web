// Why this file: every key of the canvas in one place, so both views answer the same and the "?" list cannot drift
import { moveTo, remove } from './actions.js'
import { moveZone, settleZones } from './zones.js'

export const KEY_HELP = [
  ['C', 'Connect from the selected part'],
  ['Enter', 'Open the settings of a part (2D)'],
  ['Esc in settings', 'Back to the part (2D)'],
  ['Arrows', 'Move the selection'],
  ['Delete', 'Delete the selection'],
  ['Ctrl/⌘ Z', 'Undo'],
  ['Ctrl/⌘ Shift Z or Y', 'Redo'],
  ['F', 'Fit'],
  ['2 / 3', '2D or 3D view'],
  ['Esc', 'Stop connecting, let go'],
  ['Ctrl/⌘ Enter', 'Run'],
  ['Ctrl/⌘ Shift Enter', 'Submit'],
]

// a text box has its own undo, arrows and letters; a checkbox has none of them
const typing = (target) => (target?.tagName === 'INPUT' && target.type !== 'checkbox') || target?.tagName === 'TEXTAREA' || Boolean(target?.isContentEditable)
// a list uses letters and arrows to choose, but has no undo of its own
const choosing = (target) => target?.tagName === 'SELECT'

// Why on the drawing only: elsewhere the arrow keys must keep scrolling the page
export function moveKey(editor, event) {
  const STEPS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
  const step = STEPS[event.key]
  // the card sits on the drawing, and its fields need the arrow keys themselves
  if (typing(event.target) || choosing(event.target)) return false
  if (!step || event.ctrlKey || event.metaKey || event.altKey) return false
  const { doc, selected } = editor.getState()
  // one grid unit per press, so the keyboard places things as exactly as the mouse
  const list = selected?.kind === 'part' ? doc.nodes : selected?.kind === 'zone' ? doc.groups : []
  const item = list.find((x) => x.id === selected.id)
  if (!item) return false
  const key = `keys:${item.id}`
  if (selected.kind === 'part') moveTo(editor, item.id, item.pos[0] + step[0], item.pos[2] + step[1], key)
  else {
    moveZone(editor, item.id, item.pos[0] + step[0], item.pos[2] + step[1], key)
    settleZones(editor, key)
  }
  return true
}

// Why here with the other keys: 'run', 'submit' or null, so the "?" list and the handler cannot drift.
// Why not from LLD's request box: there Ctrl or Cmd + Enter means Send
export const judgeKey = (event) => (!event.target?.closest?.('textarea[data-keys=send]') && event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.altKey && !event.repeat ? (event.shiftKey ? 'submit' : 'run') : null)

// Why both modifiers and both redo keys: Windows, Linux and Mac habits
export function canvasKey(editor, event, { fit, view }) {
  if (typing(event.target)) return false
  const key = event.key.toLowerCase()
  const { selected, connecting } = editor.getState()
  if (event.ctrlKey || event.metaKey) {
    if (event.altKey || (key !== 'z' && key !== 'y')) return false
    ;(key === 'y' || event.shiftKey ? editor.redo : editor.undo)()
  } else if (event.altKey || choosing(event.target)) return false
  else if ((key === 'delete' || key === 'backspace') && selected) remove(editor)
  // Why said: while Connect is on a click picks no part, so Delete did nothing and looked broken
  else if ((key === 'delete' || key === 'backspace') && connecting) editor.say('Connect is on, so no part is selected. Press Esc, click the part, then press Delete.')
  else if (key === 'escape' && (connecting || selected)) {
    if (connecting) editor.stopConnect()
    else editor.select(null)
  } else if (key === 'c') {
    if (connecting) editor.stopConnect()
    else editor.startConnect(selected?.kind === 'part' ? selected.id : null, true)
  } else if (key === 'f') fit()
  else if (key === '2') view('2d')
  else if (key === '3') view('3d')
  else return false
  return true
}

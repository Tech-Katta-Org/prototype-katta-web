// Why its own file: what the line under the drawing says is tested without a browser
import { describer } from './describe.js'

// Why said: parts in 3D cannot be reached by keyboard, and nothing else says where they can
const TIP = 'Press 2 for the 2D view, where Tab reaches every part.'

// one line under the drawing: why something was refused, or what to do next
// `tip` is for the keyboard in 3D only, so a mouse user never reads it
export function hintOf({ doc, connecting, note }, words, tip) {
  if (connecting) {
    const from = doc.nodes.find((n) => n.id === connecting.from)
    // Why both ends named: the reader must know whether this click is the start or the end of the arrow
    const end = connecting.keep ? 'Esc ends Connect.' : 'Esc cancels.'
    const next = from ? `From ${describer(doc, words)(from).title}. Now click the part it calls (to). ${end}` : `Click the part that calls (from). ${end}`
    // Why the refusal goes first and the rest stays: a missed or refused press must not take away what Connect waits for
    return [note, next, tip && TIP].filter(Boolean).join(' ')
  }
  if (note) return note
  if (tip) return TIP
  return doc.nodes.every((n) => n.component === 'client') && !doc.groups.length ? 'Add a part, then connect it: press Connect, or drag the dot at its side to another part.' : ''
}

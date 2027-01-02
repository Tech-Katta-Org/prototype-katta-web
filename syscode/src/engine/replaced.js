// Why this file: opening a sent or shown design must not lose newer work: what it would replace is said first, and one Undo
// takes all of it back. Pure, so it is tested in Node
import { sameDrawing } from '../canvas/copy.js'
import { readBench } from './files.js'

// Why by name and text: ids are used again, and what the reader sees and loses is a file of a part
const textsOf = (files, code) => JSON.stringify(files.filter((one) => one.kind !== 'settings' && (one.kind === 'code') === code).map((one) => [one.label, one.text]).sort())

// Which of the reader's 'drawing', 'settings' and 'code' the design would change
export function replaces(now, design, { catalog, endpoints = [], rules = [] }) {
  const read = ({ doc, code = {}, settings = {} }) => readBench({ doc, bench: { code, settings }, catalog, endpoints, rules })
  const [mine, theirs] = [read(now), read(design)]
  const { boxes } = theirs.made.drawing
  // Why only parts in both: a part more or fewer is a change of the drawing, not of a setting
  const set = Object.entries(mine.made.drawing.boxes).some(([name, box]) => boxes[name] && JSON.stringify(box) !== JSON.stringify(boxes[name]))
  return [
    !sameDrawing(now.doc, design.doc) && 'drawing',
    // Why the typed tables and rules too: a comment in them is the reader's work, and no box holds it
    (set || textsOf(mine.files, false) !== textsOf(theirs.files, false)) && 'settings',
    textsOf(mine.files, true) !== textsOf(theirs.files, true) && 'code',
  ].filter(Boolean)
}

const listed = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0])

// Why the source is named: "the submitted one" and "the solution's" are different things to swap one's own work for
export const replaceWords = (changed, what) =>
  `Replace your ${listed(changed)} with ${what === 'solution' ? 'the solution' : 'what you submitted'}? One Undo in Design brings ${changed.length > 1 ? 'all of it' : 'it'} back.`

// The reader's code and settings follow the drawing's Undo and Redo across such a replacement
export function createSwaps() {
  // Why by the drawn parts: the editor's history holds the very same lists, and Undo brings the old one back
  const made = new WeakMap()
  return {
    record(from, to, before, after) {
      made.set(to, { from, before, after })
    },
    // What to put when the drawing steps between two lists of parts, or null. `held` is what is there, kept for the way back.
    // Why only the two sides of one replacement: any other edit or Undo must not touch code typed since
    cross(last, now, held) {
      const undone = made.get(last)
      if (undone?.from === now) {
        undone.after = held
        return undone.before
      }
      const redone = made.get(now)
      if (redone?.from !== last) return null
      redone.before = held
      return redone.after
    },
  }
}

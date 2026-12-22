// sent: what one judging (a Run, a Submit or a send) was given, so its result can be marked out of date after an edit. Pure.
import { blankNotes } from './notes.js'
import { hashText } from './paths.js'

// `input` is model.js judgeInput's answer. Why the canvas as text: it holds the parts, sizes and arrows, but no label or position, so moving or renaming
// a part does not make a result old
export const sentOf = (input) => ({ canvas: JSON.stringify(input.canvas), files: input.raw ?? input.files, paths: input.paths })

// Whether two texts of a file are the same to the judge. Why: a note is not judged, so one the page wrote again in other words does not make a result
// old. Line counts must match, as blankNotes keeps them, so an error still points at its line
const sameCode = (now, then) => now === then || (typeof now === 'string' && typeof then === 'string' && blankNotes(now) === blankNotes(then))

// `files` the workspace now, `canvas` the canvas text now. Why text by text and not a hash: an unchanged file is the same string, so this costs nothing
// per keystroke for every file but the edited one, and undoing back makes the result current again
export const isStale = (sent, files, canvas) =>
  Boolean(sent) && (sent.canvas !== canvas || Object.entries(sent.files).some(([name, text]) => !sameCode(files.files[sent.paths[name]], text)))

// A short print of a judging's input, kept in the browser so a Submit can still be marked after a reload. Why the names are sorted: the order the parts
// were drawn in is not a change
export const printOf = (sent) => hashText(JSON.stringify([sent.canvas, Object.keys(sent.files).sort().map((n) => [n, blankNotes(sent.files[n] ?? '')])]))

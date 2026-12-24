// sent: what one judging (a Run, a Submit or a send) was given, so its result can be marked out of date after an edit. Pure.
import { withoutNotes } from './notes.js'
import { displayName, hashText, isOwnFile } from './paths.js'

// `input` is model.js judgeInput's answer. Why the canvas as text: it holds the parts, sizes and arrows, but no label or position, so moving or renaming
// a part does not make a result old
export const sentOf = (input) => ({ canvas: JSON.stringify(input.canvas), files: input.files, paths: input.paths })

// Whether two texts of a file are the same to the judge. Why: a note is only comments, so one the page wrote again in other words does not make a result old
const sameCode = (now, then) => now === then || (typeof now === 'string' && typeof then === 'string' && withoutNotes(now) === withoutNotes(then))

// `files` the workspace now, `canvas` the canvas text now. Why text by text and not a hash: an unchanged file is the same string, so this costs nothing
// per keystroke for every file but the edited one, and undoing back makes the result current again
export const isStale = (sent, files, canvas) =>
  Boolean(sent) && (sent.canvas !== canvas || Object.entries(sent.files).some(([name, text]) => !sameCode(files.files[sent.paths[name]], text)) ||
    // Why: adding the file an import was missing makes the old error out of date. Only the paths are looked at, at most the 40 the workspace holds
    Object.keys(files.files).some((path) => isOwnFile(path) && sent.paths[displayName(path)] !== path))

// A short print of a judging's input, kept in the browser so a Submit can still be marked after a reload. Why the names are sorted: the order the parts
// were drawn in is not a change. Why without the components: prints kept before the canvas carried them must still match; cloudsOf holds them apart
const COMPONENT = /,"component":"[^"]*"/g
export const printOf = (sent) => hashText(JSON.stringify([sent.canvas.replace(COMPONENT, ''), Object.keys(sent.files).sort().map((n) => [n, withoutNotes(sent.files[n] ?? '')])]))

// A short print of which cloud service each part is, kept beside printOf: swapping a queue for another cloud's changes what runs
export const cloudsOf = (sent) => hashText(String(sent.canvas.match(COMPONENT)))

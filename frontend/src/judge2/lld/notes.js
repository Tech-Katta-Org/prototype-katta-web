// notes: the comments at the top of each part's file (owner, 2026-12-22). Their words come from the API (vendor/lld-page.js drawingNotes, held against the
// real runtime by its test); this file puts them in a file, keeps an untouched file in step with the drawing, offers them to an edited one and keeps them
// away from the judge. Pure.
import { hashText, parsePath } from './paths.js'

// The comment mark of each file type. Why "#region" right after it: Monaco folds a Python file's note on these
const MARK = Object.freeze({ py: '#', yaml: '#', sql: '--', cql: '--' })
const TITLE = 'Notes: this file follows your drawing until you edit it'
const END = /^(?:#|--)endregion(?: \[([0-9a-z]+)\])?$/m
const OPEN = /^(?:#|--)region Notes/

// The note's lines as one comment block of the file's own style
const region = (lines, ext) => {
  const mark = MARK[ext]
  return [`${mark}region ${TITLE}`, ...lines.map((l) => (l ? `${mark} ${l}` : mark)), `${mark}endregion`].join('\n')
}

// A starting file: the note, then the starting code. Why the print at the end of the note: it tells an untouched file from an edited one after a reload,
// with nothing stored beside the file
export const startingFile = (lines, body, ext) => {
  if (!lines.length) return body
  const text = `${region(lines, ext)}\n\n${body}`
  return text.replace(END, (end) => `${end} [${hashText(text)}]`)
}

// Whether a file is still exactly as it was generated, so the drawing may rewrite it
export const untouched = (text) => {
  const print = END.exec(text)?.[1]
  return Boolean(print) && hashText(text.replace(` [${print}]`, '')) === print
}

// The connected parts an edited code file has no note for: [{ stem, lines }]. Why by the note's first words and not the whole note: a note the reader
// changed, or one whose endpoints moved on, is not offered a second time
export const missingNotes = (text, parts) =>
  Object.entries(parts)
    .filter(([stem]) => !new RegExp(`^# ${stem}: `, 'm').test(text))
    .map(([stem, lines]) => ({ stem, lines }))

// "Add the notes for <part>": inside the file's note block when it has one, else as a new block at the top. Why nothing else moves: the reader's code is theirs
export const addNotes = (text, lines, path) => {
  const { ext } = parsePath(path)
  const end = END.exec(text)
  if (!end) return `${region(lines, ext)}\n\n${text}`
  const mark = MARK[ext]
  return `${text.slice(0, end.index)}${[mark, ...lines.map((l) => `${mark} ${l}`)].join('\n')}\n${text.slice(end.index)}`
}

// The text as the judge gets it: the comment lines of a note block emptied. Why emptied and not removed: every line number in an error still matches the
// editor. Why comment lines only: nothing that could run is ever taken away, so a note can never change a verdict or count against the judge's size limit
export const blankNotes = (text) => {
  if (!text.includes('region Notes')) return text
  let inside = false
  return text.split('\n').map((line) => {
    if (OPEN.test(line)) inside = true
    if (!inside || !/^(?:#|--)/.test(line)) return line
    if (END.test(line)) inside = false
    return ''
  }).join('\n')
}

// Autocomplete from the very notes the reader sees: after `name.` the calls shown on that opened part, elsewhere the imports and openers. Why from
// the notes: one source, so the list cannot offer what the page does not say works. Returns a source in the editors' shape ({ from, options })
export const completionsFrom = (lines) => {
  const calls = new Map()
  const words = new Set()
  for (const line of lines) {
    for (const [, on, name] of line.matchAll(/\b([a-z_]\w*)\.([a-z_]\w*)\(/gi)) calls.set(on, (calls.get(on) || new Set()).add(name))
    for (const name of /^\s*from katta import (.+)$/.exec(line)?.[1].split(', ') || []) words.add(name)
  }
  const options = [...words].map((label) => ({ label, type: /^[A-Z]/.test(label) ? 'class' : 'function' }))
  return (context) => {
    const dot = context.matchBefore(/\b\w+\.\w*/)
    if (dot) {
      const on = dot.text.slice(0, dot.text.indexOf('.'))
      return calls.has(on) ? { from: dot.from + on.length + 1, options: [...calls.get(on)].map((label) => ({ label, type: 'function', detail: on })) } : null
    }
    const word = context.matchBefore(/\w*/)
    return word && (word.text || context.explicit) && options.length ? { from: word.from, options } : null
  }
}

// notes: the comments at the top of each part's file (owner, 2026-12-22). Their words come from the API (vendor/lld-page.js drawingNotes, held against the
// real runtime by its test); this file puts them in a file, keeps an untouched file in step with the drawing and offers them to an edited one. Pure.
import { hashText, parsePath } from './paths.js'

// The comment mark of each file type. Why "#region" right after it: Monaco folds a Python file's note on these
const MARK = Object.freeze({ py: '#', yaml: '#', sql: '--', cql: '--', cpp: '//', h: '//' })
// Why this title: a reader must see the block is reference text, not their code. Why at most three names: the folded line must stay one short line
const titleOf = (names) => {
  const how = names.length ? `how to call ${names.slice(0, 3).join(', ')}${names.length > 3 ? ' and more' : ''}. Follows` : 'follows'
  return `Notes: ${how} your drawing until you edit this file`
}
// Why "unedited" in the print: it reads as a mark the site keeps, not as noise. Why optional: files made before the word must still be recognised
const END = /^(?:#|--|\/\/)endregion(?: \[(?:unedited )?([0-9a-z]+)\])?$/m
const OPEN = /^(?:#|--|\/\/)region Notes/

// The note's lines as one comment block of the file's own style
const region = (lines, ext, names) => {
  const mark = MARK[ext]
  return [`${mark}region ${titleOf(names)}`, ...lines.map((l) => (l ? `${mark} ${l}` : mark)), `${mark}endregion`].join('\n')
}

// A starting file: the note, then the starting code. Why the print at the end of the note: it tells an untouched file from an edited one after a reload,
// with nothing stored beside the file
// `names`: the connected parts the note says how to call
export const startingFile = (lines, body, ext, names = []) => {
  if (!lines.length) return body
  const text = `${region(lines, ext, names)}\n\n${body}`
  return text.replace(END, (end) => `${end} [unedited ${hashText(text)}]`)
}

// The last line of the note block a file starts with, or 0. Why: the editor opens with the note folded, so the reader first sees the functions to write
export const notesEnd = (text) => {
  if (!OPEN.test(text)) return 0
  const end = END.exec(text)
  return end ? text.slice(0, end.index).split('\n').length : 0
}

// Whether a file is still exactly as it was generated, so the drawing may rewrite it
export const untouched = (text) => {
  const print = END.exec(text)?.[1]
  // Why the whole bracket goes, whatever word it has: the print covers the text as it was before the bracket was added
  return Boolean(print) && hashText(text.replace(END, (end) => end.replace(/ \[.*$/, ''))) === print
}

// The connected parts an edited code file has no note for: [{ stem, lines }]. Why by the note's first words and not the whole note: a note the reader
// changed, or one whose endpoints moved on, is not offered a second time
export const missingNotes = (text, parts) =>
  Object.entries(parts)
    .filter(([stem]) => !new RegExp(`^(?:#|//) ${stem}: `, 'm').test(text))
    .map(([stem, lines]) => ({ stem, lines }))

// The notes of several parts as one block of lines. Why one empty line between: each part's lines start with its own name
export const joinNotes = (offers) => offers.flatMap((o, i) => (i ? ['', ...o.lines] : o.lines))

// A call that opens a part, as the notes write it: `  pair_store = kv("pair_store")`, a document collection with its ["name"] after. A library's client,
// such as boto3.client("s3"), has a dot and is not one of these
const OPENER = /^ {2}\w+ = (\w+)\("([^"]*)"\)(\["[^"]*"\])?$/

// The note with the rule of naming a part under the call that opens it. Why said before it is broken: a name held in a variable is refused at Run, as the
// arrow cannot be checked, and a class of one's own is where a reader reaches for one. In the whole file once for each kind of client
export const withNaming = (note) => {
  const add = (lines) => {
    const said = new Set()
    return lines.flatMap((line) => {
      const m = OPENER.exec(line)
      if (!m || said.has(m[1])) return [line]
      said.add(m[1])
      const call = `${m[1]}("${m[2]}")${m[3] || ''}`
      return [line, `  Keep the name as text, ${call}, never a variable. A class of your own gets the client passed in: MyClass(${call}).`]
    })
  }
  return { ...note, lines: add(note.lines), parts: Object.fromEntries(Object.entries(note.parts).map(([stem, lines]) => [stem, add(lines)])) }
}

// "Add the notes for <part>": inside the file's note block when it has one, else as a new block at the top. Why nothing else moves: the reader's code is theirs
export const addNotes = (text, lines, path, stem) => {
  const { ext } = parsePath(path)
  const end = END.exec(text)
  if (!end) return `${region(lines, ext, stem ? [stem].flat() : [])}\n\n${text}`
  const mark = MARK[ext]
  return `${text.slice(0, end.index)}${[mark, ...lines.map((l) => `${mark} ${l}`)].join('\n')}\n${text.slice(end.index)}`
}

// The text with its note's lines emptied, to tell whether a result is old: a note written again changes nothing that ran. The judge gets the file as the
// editor shows it, never this. Why only a whole block from the first line, every line a comment of one mark: anything else could be the reader's code or
// a string in it, and is compared as it is. The line count is kept, as errors point at lines
export const withoutNotes = (text) => {
  if (!OPEN.test(text)) return text
  const mark = ['#', '//', '--'].find((m) => text.startsWith(m))
  const lines = text.split('\n')
  for (let i = 1; i < lines.length && lines[i].startsWith(mark); i += 1) {
    if (END.test(lines[i])) return [...lines.slice(0, i + 1).fill(''), ...lines.slice(i + 1)].join('\n')
  }
  return text
}

// The class a chain such as `BlobServiceClient().get_container_client()` makes, or null when it is not one the library's lists tell
const classOfChain = (chain, classes, { methods, makes }) => {
  let type = null
  for (const [i, step] of chain.split('.').entries()) {
    const name = /^\w+/.exec(step)?.[0]
    if (!name) return null
    if (i === 0 && classes.has(name)) type = classes.get(name)
    else if (!type) type = Object.hasOwn(methods, name) ? name : null
    else if (name !== 'from_connection_string') type = makes[`${type}.${name}`] ?? null
  }
  return type
}

// The class of each variable the file makes from a cloud library's class. Why read from the text: no Python runs while the reader types. Strings and comments
// go first and every bracket becomes one mark, so a call reads as a chain of names however its arguments are written
export const classesOf = (text, library) => {
  let code = text.replace(/("|')(?:\\.|(?!\1)[^\\\n])*\1|#[^\n]*/g, '')
  for (let before = ''; before !== code; ) {
    before = code
    code = code.replace(/\([^()]*\)|\[[^[\]]*\]/g, '·')
  }
  const classes = new Map()
  // `name = chain` and `with chain as name`, in the file's order, so a variable made from another is known
  for (const m of code.matchAll(/^[ \t]*(\w+)[ \t]*=[ \t]*([\w.·]+)|\bwith[ \t]+([\w.·]+)[ \t]+as[ \t]+(\w+)/gm)) {
    const type = classOfChain(m[2] ?? m[3], classes, library)
    if (type) classes.set(m[1] ?? m[4], type)
  }
  return classes
}

// The libraries' names and methods as one lookup, and their importable names by module. Why once: they change only with a new build
const readSdk = (sdk) => {
  const methods = {}
  const makes = {}
  const names = new Map()
  for (const [module, library] of Object.entries(sdk)) {
    names.set(module, library.names.split(' '))
    for (const [cls, list] of Object.entries(library.methods)) methods[cls] = list.split(' ')
    Object.assign(makes, library.makes)
  }
  return { methods, makes, names }
}
// Why cached by the object: every opened file asks for the same lookup; the empty one stands in when the build gave no library
const EMPTY_SDK = {}
const sdkCache = new WeakMap()
// Why by the first letter: the list shows classes and functions with different icons
const kindOf = (label) => ({ label, type: /^[A-Z]/.test(label) ? 'class' : 'function' })

// Autocomplete from the very notes the reader sees: after `name.` the calls shown on that opened part, elsewhere the imports and openers. Why from
// the notes: one source, so the list cannot offer what the page does not say works. A cloud library adds (`sdk`, from the API) its names after
// `from katta.<cloud> import` and, on a variable made from one of its classes, that class's methods; `text()` is the file as it is now.
// Returns a source in the editors' shape ({ from, options })
// `words`: names to offer besides, for a language whose notes name no imports
export const completionsFrom = (lines, { sdk = EMPTY_SDK, text = () => '', words: more = [] } = {}) => {
  if (!sdkCache.has(sdk)) sdkCache.set(sdk, readSdk(sdk))
  const library = sdkCache.get(sdk)
  const calls = new Map()
  const words = new Set(more)
  for (const line of lines) {
    for (const [, on, name] of line.matchAll(/\b([a-z_]\w*)\.([a-z_]\w*)\(/gi)) calls.set(on, (calls.get(on) || new Set()).add(name))
    for (const name of /^\s*from katta(?:\.\w+)? import (.+)$/.exec(line)?.[1].split(', ') || []) words.add(name)
  }
  const options = [...words].map(kindOf)
  return (context) => {
    const importing = context.matchBefore(/\bfrom[ \t]+katta\.\w+[ \t]+import[ \t(][\w \t,(]*/)
    const names = importing && library.names.get(/katta\.\w+/.exec(importing.text)[0])
    if (names) return { from: context.matchBefore(/\w*/).from, options: names.map(kindOf) }
    const dot = context.matchBefore(/\b\w+\.\w*/)
    if (dot) {
      const on = dot.text.slice(0, dot.text.indexOf('.'))
      // Why the file read only here: after a dot, not on every key
      const type = library.names.size ? classesOf(text(), library).get(on) : null
      const found = [...new Set([...(calls.get(on) || []), ...((type && library.methods[type]) || [])])]
      return found.length ? { from: dot.from + on.length + 1, options: found.map((label) => ({ label, type: 'function', detail: on })) } : null
    }
    const word = context.matchBefore(/\w*/)
    return word && (word.text || context.explicit) && options.length ? { from: word.from, options } : null
  }
}

// files: the pure rules of the files half of a workspace (JUDGE.md 9.1, FRONTEND.md 6): the document's shape and limits, reading and comparing two copies.
// No React and no fetch, so every rule is a test.

// The server's limits (models/Workspace.js), repeated because the browser cannot load that file; a test pins them.
export const FILE_LIMITS = {
  files: 40,
  fileBytes: 20 * 1024,
  totalBytes: 200 * 1024,
  noteBytes: 2 * 1024,
  notesBytes: 40 * 1024,
}
// A file the old judge made is `name.py` or `folder/name.py` (models/Workspace.js FILE_PATH_REGEX): kept when files are read, so the LLD screen can list it under Old files
export const PATH_REGEX = /^[a-z][a-z0-9_]{0,40}(\/[a-z][a-z0-9_]{0,40})?\.py$/
// The LLD judge's saved files (judge2/lld/paths.js), the API's LLD_PATH_REGEX
export const LLD_PATH_REGEX = /^lld\/[a-z0-9]{1,14}\/[a-z][a-z0-9_]{0,40}\.(py|yaml|sql|cql)$/

// the same for a draft in C++, which is a document of its own beside the Python one (the API's LLD_CPP_PATH_REGEX)
export const LLD_CPP_PATH_REGEX = /^lld\/[a-z0-9]{1,14}\/[a-z][a-z0-9_]{0,40}\.(cpp|h|yaml|sql|cql)$/
const LANGUAGES = {
  python: (path) => PATH_REGEX.test(path) || LLD_PATH_REGEX.test(path),
  cpp: (path) => LLD_CPP_PATH_REGEX.test(path),
}

// the document of a problem nobody has written code for yet
export const emptyFiles = (language = 'python') => ({ language, files: {}, notes: {} })

const encoder = new TextEncoder()
// UTF-8 bytes, because the server's limits count what is stored, not characters
export const byteSize = (text) => encoder.encode(text).length

// The server refuses control characters other than tab, newline and carriage return (models/rules textProblem). Pasted text may
// carry them (a form feed, a zero byte), so they are removed at the door and the person is told, instead of a save that fails.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g
export const stripControl = (text) => {
  const clean = text.replace(CONTROL, '')
  return { text: clean, removed: text.length - clean.length }
}

// Reads whatever came from storage or the server into a files document, dropping what the server would refuse (a bad path, a
// non-string), so a damaged draft opens as less code and never crashes the page.
export const normaliseFiles = (raw) => {
  // Why python for a word it does not know: every document from before C++ is Python
  const language = raw && typeof raw === 'object' && raw.language === 'cpp' ? 'cpp' : 'python'
  const out = emptyFiles(language)
  if (!raw || typeof raw !== 'object') return out
  if (raw.files && typeof raw.files === 'object') {
    for (const [path, text] of Object.entries(raw.files)) if (LANGUAGES[language](path) && typeof text === 'string') out.files[path] = text
  }
  if (raw.notes && typeof raw.notes === 'object') {
    for (const [id, text] of Object.entries(raw.notes)) if (typeof text === 'string') out.notes[id] = text
  }
  return out
}

// The server's canonical copy: paths and part ids sorted, empty notes dropped (an empty note is no note). Using the same form
// for the comparable text means "unchanged" means the same thing here and there, so unchanged content is never sent.
// `liveIds` (optional): only notes of parts still on the canvas are kept (JUDGE.md 9.1).
export const canonicalFiles = (doc, liveIds) => {
  const d = normaliseFiles(doc)
  const files = {}
  for (const path of Object.keys(d.files).sort()) files[path] = d.files[path]
  const notes = {}
  for (const id of Object.keys(d.notes).sort()) {
    if (d.notes[id] !== '' && (!liveIds || liveIds.has(id))) notes[id] = d.notes[id]
  }
  return { language: d.language, files, notes }
}
export const filesFingerprint = (doc) => JSON.stringify(canonicalFiles(doc))

// The first limit this document breaks, in the server's own words, or null. Checked before sending so a too-large copy is
// explained at once instead of coming back as a 413.
export const checkFiles = (doc) => {
  const d = normaliseFiles(doc)
  const paths = Object.keys(d.files)
  if (paths.length > FILE_LIMITS.files) return `At most ${FILE_LIMITS.files} files. Remove or share some files.`
  let total = 0
  for (const path of paths) {
    const bytes = byteSize(d.files[path])
    if (bytes > FILE_LIMITS.fileBytes) return `${path} is over ${FILE_LIMITS.fileBytes / 1024} KB. Split it into two files.`
    total += bytes
  }
  if (total > FILE_LIMITS.totalBytes) return `All files together are over ${FILE_LIMITS.totalBytes / 1024} KB.`
  let notes = 0
  for (const text of Object.values(d.notes)) {
    const bytes = byteSize(text)
    if (bytes > FILE_LIMITS.noteBytes) return `A description is over ${FILE_LIMITS.noteBytes / 1024} KB.`
    notes += bytes
  }
  if (notes > FILE_LIMITS.notesBytes) return `All descriptions together are over ${FILE_LIMITS.notesBytes / 1024} KB.`
  return null
}

// What the saved copy should hold: only notes of parts on the canvas are sent, so a deleted part's note does not live on
export const forSave = (doc, canvasDoc) => canonicalFiles(doc, new Set(canvasDoc.nodes.map((n) => n.id)))

// The part card's title: the part's own name, else its component's
export const cardTitle = (node, componentTitle) => node.label || componentTitle

// ---- conflicts ----

// Which files differ between this device's copy and the server's, for the conflict question ("order_service.py is different").
// Returns paths (added, removed or changed) and "descriptions" when only the notes differ.
export const filesDiffer = (a, b) => {
  const x = canonicalFiles(a)
  const y = canonicalFiles(b)
  const out = []
  for (const path of new Set([...Object.keys(x.files), ...Object.keys(y.files)])) {
    if (x.files[path] !== y.files[path]) out.push(path)
  }
  out.sort()
  if (JSON.stringify(x.notes) !== JSON.stringify(y.notes)) out.push('descriptions')
  return out
}

// cuts text to at most `max` UTF-8 bytes without splitting a character (a 2 KB description limit counts bytes, not letters)
export const clipBytes = (text, max) => {
  if (byteSize(text) <= max) return text
  let out = ''
  let used = 0
  for (const ch of text) {
    const b = byteSize(ch)
    if (used + b > max) break
    out += ch
    used += b
  }
  return out
}

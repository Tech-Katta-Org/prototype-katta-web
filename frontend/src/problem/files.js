// files: the pure rules of the files half of a workspace (JUDGE.md 9.1, FRONTEND.md 6): the document's shape and limits,
// which parts have files, how a name is suggested, the template a new file starts from, and which contract functions
// the code defines. No React and no fetch, so every rule is a test.

// The server's limits (models/Workspace.js), repeated because the browser cannot load that file; a test pins them.
export const FILE_LIMITS = {
  files: 40,
  fileBytes: 20 * 1024,
  totalBytes: 200 * 1024,
  noteBytes: 2 * 1024,
  notesBytes: 40 * 1024,
}
export const PATH_REGEX = /^[a-z][a-z0-9_]{0,40}\.py$/

// the document of a problem nobody has written code for yet
export const emptyFiles = () => ({ language: 'python', files: {}, notes: {} })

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
  const out = emptyFiles()
  if (!raw || typeof raw !== 'object') return out
  if (raw.files && typeof raw.files === 'object') {
    for (const [path, text] of Object.entries(raw.files)) if (PATH_REGEX.test(path) && typeof text === 'string') out.files[path] = text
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
  return { language: 'python', files, notes }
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

// ---- names ----

// "Order service" -> "order_service.py": lower case ASCII words joined by _, starting with a letter, short enough to leave room
// for a suffix. Falls back to the kind ("service") for a label with no usable letters ("!!!" or an unlabelled part).
export const suggestName = (label, taken, fallback = 'part') => {
  let stem = String(label || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  if (!/^[a-z]/.test(stem)) stem = stem ? `${fallback}_${stem}` : fallback
  stem = stem.slice(0, 34).replace(/_+$/, '')
  let name = `${stem}.py`
  // a number after the name, not a random one, so the same label gives the same file again
  for (let i = 2; taken.has(name) && i < 1000; i += 1) name = `${stem}_${i}.py`
  return name
}

// ---- which part holds which file ----

// every part that has a file kind: { node, kind, path|null }, in canvas order; the card, the tabs and the wiring read it
export const partsWithFiles = (doc, catalog) => {
  const out = []
  for (const node of doc.nodes) {
    const kind = catalog.fileKind(node.component)
    if (kind) out.push({ node, kind, path: typeof node.file === 'string' ? node.file : null })
  }
  return out
}

// path -> the parts that name it
export const usageByPath = (doc, catalog) => {
  const out = new Map()
  for (const p of partsWithFiles(doc, catalog)) {
    if (!p.path) continue
    if (!out.has(p.path)) out.set(p.path, [])
    out.get(p.path).push(p)
  }
  return out
}

// Whether `path` may be given to this part. A service file may be shared by compute parts (two copies of one service); every
// other kind needs its own file, and two parts on one file is a Compile Error (JUDGE.md 3), so it is refused here with the reason.
export const pathProblem = (doc, catalog, nodeId, path) => {
  if (!PATH_REGEX.test(path)) return 'A file name is lower case letters, digits and _, starts with a letter and ends in .py.'
  const me = partsWithFiles(doc, catalog).find((p) => p.node.id === nodeId)
  if (!me) return 'This part has no file.'
  for (const other of partsWithFiles(doc, catalog)) {
    if (other.node.id === nodeId || other.path !== path) continue
    if (me.kind !== 'service' || other.kind !== 'service') {
      return `${path} already belongs to ${other.node.label || other.node.id}. Only service parts can share a file.`
    }
  }
  return null
}

// the service files other compute parts already use, so a new compute part can pick one to share
export const shareableServiceFiles = (doc, catalog, nodeId) => {
  const out = new Set()
  for (const p of partsWithFiles(doc, catalog)) if (p.kind === 'service' && p.path && p.node.id !== nodeId) out.add(p.path)
  return [...out].sort()
}

// "Server x2 - order_service.py": the label (with a count when parts share the file), then the file name
export const cardTitle = (node, componentTitle, copies, path) => {
  const label = node.label || componentTitle
  return `${label}${copies > 1 ? ` ×${copies}` : ''}${path ? ` · ${path}` : ''}`
}

// ---- templates ----

// the text a new file starts from, from the judge file; an empty file if the judge has no template for the kind (the problem
// has none yet), so opening a part never fails
export const templateFor = (kind, judge) => {
  const t = judge && judge.templates && judge.templates[kind]
  return typeof t === 'string' ? t : ''
}

// ---- code left to write ----

// Whether a file holds code the person wrote: something other than blanks or the untouched template. One rule, so the card's
// "remove without asking" and the canvas's "code left" label never disagree about what counts as written.
// Line endings and trailing blanks are ignored, so a template that only gained an Enter or came back with CRLF still counts as untouched.
const plain = (text) => text.replace(/\r\n?/g, '\n').replace(/[ \t]+$/gm, '').trim()
export const isWritten = (text, kind, judge) => typeof text === 'string' && plain(text) !== '' && plain(text) !== plain(templateFor(kind, judge))

// The ids of the parts whose code is still to write: a part with a file kind and no file, an empty file or the bare template.
// Why: the owner asked for a small label on such parts (prototype-katta-web #143) so a design never looks finished while its
// code is not; parts that never have code (a client, a load balancer, a data pipeline) are never in it.
export const codeLeft = (doc, catalog, files, judge) => {
  const out = new Set()
  const texts = (files && files.files) || {}
  for (const p of partsWithFiles(doc, catalog)) {
    if (!p.path || !isWritten(texts[p.path], p.kind, judge)) out.add(p.node.id)
  }
  return out
}

// Whether Run and Submit will judge the design alone, with no code run: some part is described or still its bare template, or no part has a file. The same rule as the
// judge's own (judge/core/judge.js and classifyParts, JUDGE.md 5.7), repeated because the page says it before a Run; a test compares the two.
export const isDesignOnly = (doc, catalog, files, judge) => {
  const texts = (files && files.files) || {}
  const notes = (files && files.notes) || {}
  const template = templateFor('service', judge)
  const parts = partsWithFiles(doc, catalog).map((p) => ({ ...p, text: p.path ? texts[p.path] : undefined }))
  const described = parts.some((p) => typeof p.text === 'string'
    ? p.kind === 'service' && template !== '' && p.text === template
    : typeof notes[p.node.id] === 'string' && notes[p.node.id].trim() !== '')
  return described || parts.every((p) => typeof p.text !== 'string')
}

// The part "Write code" opens: the first service still to code, since the problem's functions live there, else the first part of any kind; null when all are coded
export const firstToCode = (doc, catalog, files, judge) => {
  const left = codeLeft(doc, catalog, files, judge)
  const parts = partsWithFiles(doc, catalog).filter((p) => left.has(p.node.id))
  const p = parts.find((x) => x.kind === 'service') || parts[0]
  return p ? p.node.id : null
}

// ---- the contract ----

// Whether the code defines a top-level `def name(` (an async def too). A text check, not a run: the table turns black while
// typing, without waiting for the judge (FRONTEND.md 4.3). Comments and strings that merely mention the name do not count,
// because the pattern needs the line to start with def.
const defines = (text, name) => new RegExp(`^(?:async[ \\t]+)?def[ \\t]+${name}[ \\t]*\\(`, 'm').test(text)

// Each contract function with whether some service file defines it. `servicePaths`: the files held by compute parts.
export const contractStatus = (judge, files, servicePaths) => {
  const list = judge && Array.isArray(judge.functions) ? judge.functions : []
  const sources = [...servicePaths].map((p) => files.files[p]).filter((t) => typeof t === 'string')
  return list.map((fn) => ({ ...fn, defined: sources.some((t) => defines(t, fn.name)) }))
}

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

// a file's name without .py: what the SDK calls use to name it (db("orders_db") for orders_db.py)
export const stemOf = (path) => path.slice(0, -3)

// ---- editing the pair (canvas + files) ----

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

// The kind of file a path holds, from the first part that names it (a service file shared by two servers is still a service);
// 'service' for a file no part names, which is what most orphans were
export const kindOfPath = (doc, catalog, path) => {
  const used = usageByPath(doc, catalog).get(path)
  return used ? used[0].kind : 'service'
}

// Gives a part its file: the part names `path`, and the file gets the template unless it already exists (sharing a service
// file, or taking back code left behind by a part that was removed, must never overwrite what is written). Returns the new
// { doc, files } or { error }.
export const attachFile = (doc, catalog, files, nodeId, path, template) => {
  const problem = pathProblem(doc, catalog, nodeId, path)
  if (problem) return { error: problem }
  const next = normaliseFiles(files)
  if (!Object.hasOwn(next.files, path)) {
    if (Object.keys(next.files).length >= FILE_LIMITS.files) return { error: `At most ${FILE_LIMITS.files} files.` }
    next.files[path] = template
  }
  return { doc: { ...doc, nodes: doc.nodes.map((n) => (n.id === nodeId ? { ...n, file: path } : n)) }, files: next }
}

// Takes a file away from one part. The text goes too when no other part names the file, so unreachable code does not keep
// using the 200 KB budget; the caller asks first if the person wrote something.
export const detachFile = (doc, files, nodeId) => {
  const node = doc.nodes.find((n) => n.id === nodeId)
  if (!node || !node.file) return { doc, files }
  const path = node.file
  const nextDoc = { ...doc, nodes: doc.nodes.map((n) => { if (n.id !== nodeId) return n; const { file: _drop, ...rest } = n; return rest }) }
  const stillUsed = nextDoc.nodes.some((n) => n.file === path)
  if (stillUsed) return { doc: nextDoc, files }
  const next = normaliseFiles(files)
  delete next.files[path]
  return { doc: nextDoc, files: next }
}

// Renames a file for every part that runs it (two copies of a service are one file) and moves its text. A name another file
// holds is refused: the rename must never overwrite code.
export const renameFile = (doc, files, oldPath, newPath) => {
  if (!PATH_REGEX.test(newPath)) return { error: 'A file name is lower case letters, digits and _, starts with a letter and ends in .py.' }
  if (newPath === oldPath) return { doc, files }
  const next = normaliseFiles(files)
  if (Object.hasOwn(next.files, newPath) || doc.nodes.some((n) => n.file === newPath)) return { error: `${newPath} already exists.` }
  if (Object.hasOwn(next.files, oldPath)) {
    next.files[newPath] = next.files[oldPath]
    delete next.files[oldPath]
  }
  return { doc: { ...doc, nodes: doc.nodes.map((n) => (n.file === oldPath ? { ...n, file: newPath } : n)) }, files: next }
}

// every part that runs a path, for the title and the description box of a file tab
export const partsOfPath = (doc, catalog, path) => usageByPath(doc, catalog).get(path) || []

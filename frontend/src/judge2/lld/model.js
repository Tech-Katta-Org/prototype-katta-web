// model: the LLD code screen's files and the judge's input, as pure functions (21-JUDGE-REWRITE.md section 4; 23-LLD-JUDGE-PLAN.md section 4).
// One file per part of the drawing; code of a removed part is kept as "Unused files"; anything else in the workspace was written for the old judge and is
// kept as "Old files". Nothing is ever converted here, and a file is
// deleted only when the reader asks for it (deleteFile). The stored names are paths.js's.
import { byteSize, FILE_LIMITS } from '../../problem/files.js'
import { displayName, nodeKey, parsePath } from './paths.js'
import { startingFile, untouched } from './notes.js'
import { innerName, templateOf } from './templates.js'

// The kinds the judge simulates: the canvas block -> the file's extension. Why a closed table: a block with no simulator has no file and is left out of
// a Run, with its name shown.
export const BLOCKS = Object.freeze({
  server: 'py',
  function: 'py',
  worker: 'py',
  scheduler: 'yaml',
  'sql-database': 'sql',
  'wide-column-database': 'cql',
  'key-value-store': 'yaml',
  'document-database': 'yaml',
  'object-storage': 'yaml',
  'search-engine': 'yaml',
  cache: 'yaml',
  queue: 'yaml',
  pubsub: 'yaml',
  'event-stream': 'yaml',
  'load-balancer': 'yaml',
  'api-gateway': 'yaml',
  cdn: 'yaml',
  waf: 'yaml',
  dns: 'yaml',
  'external-service': 'yaml',
})

// Names a part's file may not have. Its name is a Python module name and, in the files of the parts that call it, a variable; the starting text must build
const RESERVED = new Set([
  // the front door, and the modules the judge lets code import (a file of that name would hide the module)
  'main', 'katta', 'abc', 'base64', 'bisect', 'collections', 'copy', 'dataclasses', 'datetime', 'decimal', 'enum', 'functools', 'hashlib', 'heapq', 'hmac',
  'itertools', 'json', 'logging', 'math', 'operator', 'random', 're', 'secrets', 'string', 'time', 'typing', 'urllib', 'uuid',
  // the clients of katta, and the names the starting text itself defines
  'sql', 'redis', 'kv', 'docs', 'cql', 'blob', 'search', 'queue', 'topic', 'stream', 'http', 'httpx', 'client', 'router', 'handler', 'on_message', 'body',
  // the modules of the cloud libraries' code that a variable must not hide (`from katta.azure import functions as func`)
  'func', 'functions', 'exceptions',
  // Python's words, the types the starting text writes, and the words YAML reads as something else
  'and', 'as', 'assert', 'async', 'await', 'break', 'case', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'false', 'finally', 'for', 'from',
  'global', 'if', 'import', 'in', 'is', 'lambda', 'match', 'none', 'nonlocal', 'not', 'null', 'or', 'pass', 'raise', 'return', 'true', 'try', 'type',
  'while', 'with', 'yield', 'str', 'int', 'float', 'bool', 'dict', 'list',
])

// "Links DB!" -> "links_db": lower case ASCII words joined by `_`, starting with a letter, unique among `taken`.
// Why unique without `_` too: some services allow no `_` in a name, so "links_2" and "links2" would be one table
// Why from the label: it is the name the reader gave the part, and it becomes the name the code calls (`sql("links_db")`)
export const stemFor = (label, block, taken) => {
  const clean = (text) => String(text || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
  const fallback = clean(block)
  let stem = clean(label)
  if (!/^[a-z]/.test(stem)) stem = stem ? `${fallback}_${stem}` : fallback
  stem = stem.slice(0, 30).replace(/_+$/, '')
  const squash = (name) => name.replace(/_/g, '')
  const used = new Set([...taken].map(squash))
  let out = stem
  for (let n = 2; used.has(squash(out)) || RESERVED.has(out); n += 1) out = `${stem}_${n}`
  return out
}

// The parts of the canvas with their files, and the workspace's other files by group. `blockOf(component)` is the catalog's. `outsideFile` is the problem's own text of an outside service (lld.yaml outside_service.file): such a part carries it as `fixed`. Cheap (one pass over the
// nodes and one over the paths), so the screen may call it whenever the files change.
export const planFiles = (doc, blockOf, files, outsideFile) => {
  const paths = Object.keys(files.files).sort()
  // keyed by folder and extension, so a part is only ever given a file of its own language
  const byPart = new Map()
  for (const path of paths) {
    const p = parsePath(path)
    if (p && !byPart.has(`${p.key}.${p.ext}`)) byPart.set(`${p.key}.${p.ext}`, path)
  }
  const parts = []
  const skipped = []
  const used = new Set()
  for (const node of doc.nodes) {
    const block = blockOf(node.component)
    if (!block || block === 'client') continue
    const ext = BLOCKS[block]
    if (!ext) {
      skipped.push({ node, block })
      continue
    }
    const path = byPart.get(`${nodeKey(node.id)}.${ext}`) ?? null
    if (path) used.add(path)
    const at = path ? parsePath(path) : null
    // Why marked here: every reader of the plan (editor, judge's input, starting text) must agree that the service is not the reader's to design
    const fixed = block === 'external-service' ? outsideFile : null
    parts.push({ node, block, path, stem: at?.stem ?? null, name: at?.name ?? null, ...(fixed ? { fixed } : {}) })
  }
  const unused = []
  const old = []
  for (const path of paths) {
    if (used.has(path)) continue
    if (parsePath(path)) unused.push(path)
    else old.push(path)
  }
  return { parts, skipped, unused, old }
}

// What a new file starts from needs to know: the parts this one has arrows to and from (with what a call names inside each), and the endpoints it serves
// (the drawing's Serves list)
const contextOf = (part, parts, byId, drawing, problem) => {
  const near = (from, to) => drawing.arrows.filter((a) => a[from] === part.node.id && byId.has(a[to])).map((a) => byId.get(a[to]))
  const servesOf = new Map(drawing.parts.map((p) => [p.id, p.serves]))
  return {
    stem: part.stem,
    name: byId.get(part.node.id).name,
    block: part.block,
    problem,
    serves: servesOf.get(part.node.id) || [],
    servesOf: (stem) => servesOf.get(parts.find((p) => p.stem === stem)?.node.id) || [],
    outgoing: near('from', 'to'),
    incoming: near('to', 'from'),
  }
}

// The drawing in the words the notes need: every part with a name (a client keeps its id), what a call to it names and what it serves, and the arrows
const noteGraph = (parts, drawing, problem, generic) => {
  const nameOf = new Map(parts.filter((p) => p.stem).map((p) => [p.node.id, p.stem]))
  const servesOf = new Map(drawing.parts.map((p) => [p.id, p.serves]))
  // `id`: the judge picks a worker's or function's feed by drawing part id (api notes.js)
  // `component`: which cloud service the part is drawn as, so its note and starting file use that service's library. Left out for a part that keeps the
  // generic shape: the notes then treat it as the generic part of its kind everywhere (its file, its name, its neighbours' notes and code)
  const list = parts.filter((p) => p.stem).map((p) => ({ id: p.node.id, stem: p.stem, block: p.block, component: generic.has(p.node.id) ? undefined : p.node.component, name: innerName(p), serves: servesOf.get(p.node.id) || [] }))
  for (const p of drawing.parts) {
    if (p.kind !== 'client') continue
    nameOf.set(p.id, `client:${p.id}`)
    list.push({ stem: `client:${p.id}`, block: 'client' })
  }
  const arrows = drawing.arrows.filter((a) => nameOf.has(a.from) && nameOf.has(a.to)).map((a) => ({ from: nameOf.get(a.from), to: nameOf.get(a.to) }))
  return { parts: list, arrows, endpoints: problem.endpoints || [] }
}

// Whether a Python text imports a library module ("katta.azure"). Why only at the start of a line: the notes name the library in comments
const importsLibrary = (text, module) => {
  const dot = module.lastIndexOf('.')
  const [from, last] = [module.slice(0, dot), module.slice(dot + 1)]
  const path = module.replaceAll('.', '\\.')
  return new RegExp(`^[ \\t]*(?:from[ \\t]+${path}\\b|import[ \\t]+${path}\\b|from[ \\t]+${from}[ \\t]+import\\b[^#\\n]*\\b${last}\\b)`, 'm').test(text)
}

// Whether a settings file has `name` as a key. Why comments go first: the note at the top names things too
const declares = (text, name) => new RegExp(`(?:^|[{,])[ \\t]*["']?${name}["']?[ \\t]*:`, 'm').test(text.replace(/#.*$/gm, ''))

// The node ids of the cloud parts that keep the generic shape: those whose own code, or code with an arrow to or from them, the reader has edited and it does
// not import their cloud's library, and those whose edited settings file does not declare the name the cloud shape would call. Why: the reader's code may
// open the part by the generic client and its old name, and their settings file is never rewritten; the cloud shape would break either without them touching
// that. `texts` are the workspace's files; `notes` says each component's library and name (from the API's table, page-entry.js)
export const genericShapes = (parts, arrows, texts, notes) => {
  const kept = new Set()
  if (!notes?.libraryOf) return kept
  const byId = new Map(parts.map((p) => [p.node.id, p]))
  // the text of a part's file when the reader has changed it, else null
  const changed = (p) => {
    const text = p.path ? texts[p.path] : undefined
    return text !== undefined && !untouched(text) ? text : null
  }
  // Why remembered: a code file next to many cloud parts is hashed once, and this runs as the reader types
  const edited = new Map()
  const editedCode = (p) => {
    if (!edited.has(p)) edited.set(p, BLOCKS[p.block] === 'py' ? changed(p) : null)
    return edited.get(p)
  }
  for (const p of parts) {
    if (BLOCKS[p.block] !== 'yaml' || !notes.libraryOf(p.node.component)) continue
    const text = changed(p)
    if (text !== null && !declares(text, notes.nameIn(p.node.component, p.stem) ?? innerName(p))) kept.add(p.node.id)
  }
  const look = (id, codeId) => {
    const part = byId.get(id)
    const module = part && !kept.has(id) && notes.libraryOf(part.node.component)
    const code = module && byId.has(codeId) ? editedCode(byId.get(codeId)) : null
    if (code !== null && !importsLibrary(code, module)) kept.add(id)
  }
  // Why its own file too: a function part's plain handler is such code, and the parts that feed it must not start calling it as a cloud app
  for (const p of parts) look(p.node.id, p.node.id)
  for (const a of arrows) {
    look(a.from, a.to)
    look(a.to, a.from)
  }
  return kept
}

// Why one rule: main.py, unused and old files, and a file the problem supplies must never take the reader's typing or a reset
export const readOnlyFile = (part) => !part || Boolean(part.fixed)

// Every part's starting text from the drawing as it is now: its note (`notes` is the API's drawingNotes; none without it) and its starting code. Built once
// for a whole drawing: { textOf(nodeId), noteOf(nodeId), bodyOf(nodeId) }. `texts` are the workspace's files, which decide each cloud part's shape.
export const startingTexts = (parts, drawing, problem, notes, texts = {}) => {
  const note = notes ? notes(noteGraph(parts, drawing, problem, genericShapes(parts, drawing.arrows, texts, notes))) : null
  // Why from the note: a cloud service's naming rules decide what its file declares and what calls name
  const byId = new Map(parts.filter((p) => p.stem).map((p) => [p.node.id, { stem: p.stem, block: p.block, name: note?.nameOf(p.stem) ?? innerName(p) }]))
  const part = (nodeId) => parts.find((p) => p.node.id === nodeId)
  const bodyOf = (nodeId) => templateOf({ ...contextOf(part(nodeId), parts, byId, drawing, problem), cloud: note?.start(part(nodeId).stem), props: part(nodeId).node.props })
  const noteOf = (nodeId) => (note ? note.of(part(nodeId).stem) : { lines: [], parts: {} })
  // Why the problem's text bare, with no note: it must read exactly as what the judge runs
  return { bodyOf, noteOf, textOf: (nodeId) => part(nodeId).fixed ?? startingFile(noteOf(nodeId).lines, bodyOf(nodeId), BLOCKS[part(nodeId).block]) }
}

// The workspace's files with a file for every part that has none, made from the template of its kind. The same object when nothing is missing, so the
// workspace is not marked changed. Why all at once: a template names the other parts, so their names are chosen first, then the texts are written.
export const ensureFiles = (files, doc, blockOf, drawing, problem, notes, outsideFile) => {
  const plan = planFiles(doc, blockOf, files, outsideFile)
  const missing = plan.parts.filter((p) => !p.path)
  // Why over a saved draft: an older save may hold the reader's own version, which the judge ignores, so the screen must not show it
  const replaced = plan.parts.filter((p) => p.path && p.fixed && files.files[p.path] !== p.fixed)
  if (!missing.length && !replaced.length) return files
  const taken = new Set(plan.parts.map((p) => p.stem).filter(Boolean))
  for (const part of missing) {
    part.stem = stemFor(part.node.label, part.block, taken)
    taken.add(part.stem)
  }
  const starting = startingTexts(plan.parts, drawing, problem, notes, files.files)
  const next = { ...files.files }
  for (const part of replaced) next[part.path] = part.fixed
  for (const part of missing) next[`lld/${nodeKey(part.node.id)}/${part.stem}.${BLOCKS[part.block]}`] = starting.textOf(part.node.id)
  return { ...files, files: next }
}

// The workspace after the drawing changed: a file the reader never edited is written again from the drawing as it is now; an edited one is left alone. The
// same object when nothing changes. Why only a file whose note still carries its print: without a note, a reader who removed it cannot be told from a file made
// before notes existed, and the reader's edit wins (those are offered the notes by the button)
export const followDrawing = (files, doc, blockOf, drawing, problem, notes, outsideFile) => {
  const plan = planFiles(doc, blockOf, files, outsideFile)
  const parts = plan.parts.filter((p) => p.path)
  const starting = startingTexts(plan.parts, drawing, problem, notes, files.files)
  const next = {}
  for (const part of parts) {
    const text = files.files[part.path]
    // Why a fixed file passes: it has no reader's edit to protect, and it must never go back to the drawing's template
    if (!part.fixed && !untouched(text)) continue
    const fresh = starting.textOf(part.node.id)
    if (fresh !== text) next[part.path] = fresh
  }
  return Object.keys(next).length ? { ...files, files: { ...files.files, ...next } } : files
}

// The judge's `source` and `trigger` settings, which the reader draws as an arrow rather than typing (24-FORMATS.md sections 11 and 12)
const SOURCES = new Set(['queue', 'event-stream'])
const TRIGGER = { queue: 'queue', pubsub: 'pubsub', scheduler: 'schedule' }
const settingsOf = (part, sizes, incoming) => {
  // Why a queue first for a function: it is the one feed that is both its trigger and its source (as the API's drawing.js)
  const queue = part.block === 'function' ? incoming.find((p) => p.block === 'queue') : null
  const feed = queue || incoming.find((p) => SOURCES.has(p.block))
  if (part.block === 'worker') return feed ? { source: feed.stem } : {}
  if (part.block === 'event-stream') return sizes?.shards ? { partitions: sizes.shards } : {}
  if (part.block !== 'function') return {}
  const by = queue || incoming.find((p) => TRIGGER[p.block])
  const limit = part.node.props?.maxConcurrency
  return {
    ...(by ? { trigger: TRIGGER[by.block] } : {}),
    // the queue or stream it reads: without it the judge never invokes it
    ...(feed ? { source: feed.stem } : {}),
    ...(Number.isInteger(limit) ? { max_concurrency: limit } : {}),
  }
}

// Why by code unit: the HLD gate's hash sorts parts and arrows, so the judged canvas must follow an order the drawing alone fixes (the API's drawing.js)
const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
const byPartId = (a, b) => byText(a.id, b.id)
const byEnds = (a, b) => byText(a.from, b.from) || byText(a.to, b.to)

// Why: main.py lets a caller enter at one part. The API refuses such a Submit (drawing.js callerProblem), so the page says the same words first
export const callerProblem = ({ parts, arrows }) => {
  const enters = new Map()
  for (const c of parts) {
    if (c.kind !== 'client' || !c.caller) continue
    const at = JSON.stringify(arrows.filter((a) => a.from === c.id).map((a) => a.to).sort(byText))
    // Why skipped: a copy with no arrow sends nothing, so it chooses no entry
    if (at === '[]') continue
    if (enters.has(c.caller) && enters.get(c.caller) !== at) return `Two clients of the caller "${c.caller}" have arrows to different parts. A caller enters your design at one part, so point both at the same part`
    enters.set(c.caller, at)
  }
  return null
}

// The judge's input for the design: the HLD drawing (parts with sizes and zones, arrows), each part renamed to the name its file carries and given that
// file (build/canvas.js). `plan` must have a file for every part (ensureFiles). Returns { canvas, files, paths, names } where `paths` maps the judge's file name
// back to the stored path, so an error can open the right file, and `names` each drawing part's id to the name its file carries, which is all Submit sends of the canvas (submit.js; the server builds the same canvas from the drawing). A part with no simulator is left out, with its arrows.
export const judgeInput = (plan, drawing, files) => {
  const byId = new Map(plan.parts.filter((p) => p.path).map((p) => [p.node.id, p]))
  const idOf = new Map()
  const parts = []
  const out = {}
  const paths = {}
  const names = {}
  const into = new Map()
  // Why once each: the hash counts an arrow drawn twice once
  const drawn = [...new Map(drawing.arrows.map((a) => [JSON.stringify([a.from, a.to]), a])).values()].sort(byEnds)
  for (const a of drawn) {
    if (!byId.has(a.to) || !byId.has(a.from)) continue
    if (!into.has(a.to)) into.set(a.to, [])
    into.get(a.to).push(byId.get(a.from))
  }
  for (const p of [...drawing.parts].sort(byPartId)) {
    if (p.kind === 'client') {
      idOf.set(p.id, `client_${p.id}`)
      parts.push({ id: `client_${p.id}`, kind: 'client', caller: p.caller ?? null })
      continue
    }
    const part = byId.get(p.id)
    if (!part) continue
    idOf.set(p.id, part.stem)
    names[p.id] = part.stem
    const settings = settingsOf(part, p.sizes, into.get(p.id) || [])
    // Why the component: it says which cloud the part is, which only the cloud libraries read (the server's canvas carries it too)
    parts.push({ id: part.stem, kind: part.block, component: p.kind, file: part.name, ...(Object.keys(p.sizes || {}).length ? { sizes: p.sizes } : {}), ...(p.zone ? { zone: p.zone } : {}), ...(Object.keys(settings).length ? { settings } : {}) })
    // Why not the workspace's text: a saved result is compared before an old draft has been written over
    out[part.name] = part.fixed ?? files.files[part.path]
    paths[part.name] = part.path
  }
  const arrows = drawn.filter((a) => idOf.has(a.from) && idOf.has(a.to)).map((a) => ({ from: idOf.get(a.from), to: idOf.get(a.to) }))
  return { canvas: { parts, arrows }, files: out, paths, names }
}

// "16 copies · zone a": what the canvas says about one part, shown above its file (sizes are set there, never in a file)
export const sizeLine = (drawing, nodeId) => {
  const part = drawing.parts.find((p) => p.id === nodeId)
  if (!part) return ''
  const words = Object.entries(part.sizes || {}).map(([k, v]) => `${v} ${v === 1 ? k.replace(/ies$/, 'y').replace(/s$/, '') : k}`)
  if (part.zone) words.push(`zone ${part.zone.replace(/^zone-/, '')}`)
  return words.join(' · ')
}

// The first of the server's limits the workspace breaks, in words, or null. Why shown on this screen: a save the server refuses would lose the code silently.
// The advice names only what frees room: unused and old files are saved too, and the reader can delete them
export const saveProblem = (files) => {
  const paths = Object.keys(files.files)
  if (paths.length > FILE_LIMITS.files) return `Too many files to save (${paths.length} of ${FILE_LIMITS.files}). Delete files under Unused files or Old files.`
  const big = paths.find((p) => byteSize(files.files[p]) > FILE_LIMITS.fileBytes)
  return big ? `${displayName(big)} is over ${FILE_LIMITS.fileBytes / 1024} KB and will not save.` : null
}

// Why only the files being sent: an unused or old file is not judged, so it must not block a Submit. A drawing the server would refuse comes first
export const submitProblem = (input) => callerProblem(input.canvas) || saveProblem({ files: input.files })

// Why these words: deleting cannot be undone, so the question says so before it happens
export const deleteQuestion = (name) => `Delete ${name}? The code is gone for good.`

// The workspace without one unused or old file. Why the note goes with the last file of a part that left the drawing: its id may then be given to a
// new part (paths.js codeIds), which must not inherit anything
export const deleteFile = (files, path, doc) => {
  const { [path]: gone, ...rest } = files.files
  const key = parsePath(path)?.key
  const kept = !key || Object.keys(rest).some((p) => parsePath(p)?.key === key) || doc.nodes.some((n) => nodeKey(n.id) === key)
  const notes = kept ? files.notes : Object.fromEntries(Object.entries(files.notes || {}).filter(([id]) => nodeKey(id) !== key))
  return { ...files, files: rest, notes }
}

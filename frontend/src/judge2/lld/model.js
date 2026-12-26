// model: the LLD code screen's files and the judge's input, as pure functions (21-JUDGE-REWRITE.md section 4; 23-LLD-JUDGE-PLAN.md section 4).
// One file per part of the drawing; code of a removed part is kept as "Unused files"; anything else in the workspace was written for the old judge and is
// kept as "Old files". Nothing is ever converted here, and a file is
// deleted only when the reader asks for it (deleteFile). The stored names are paths.js's.
import { byteSize, FILE_LIMITS } from '../../problem/files.js'
import { displayName, isOwnFile, nodeKey, ownPath, parsePath } from './paths.js'
import { startingFile, untouched, withNaming } from './notes.js'
import { innerName, templateOf } from './templates.js'
import { BLOCKS, CALLS, CPP, extOf, SOCKETS } from './kinds.js'

// The kinds that have a file (kinds.js holds them, as the API adds to them)
export { BLOCKS }

// Every module the judge lets code import, by its first name (api sandbox/imports.py, rules.py CLOUD_MODULES and `logging` from astcheck.py): a file of
// that name would hide the module. A unit test holds this list to the API's. Exported for that test
export const JUDGE_MODULES = new Set([
  'katta', 'abc', 'base64', 'bisect', 'collections', 'copy', 'dataclasses', 'datetime', 'decimal', 'enum', 'functools', 'hashlib', 'heapq', 'hmac',
  'itertools', 'json', 'logging', 'math', 'operator', 'random', 're', 'secrets', 'string', 'time', 'typing', 'urllib', 'uuid',
])

// Why apart: Python cannot import a module named after one of its own words
const PYTHON_WORDS = new Set([
  'and', 'as', 'assert', 'async', 'await', 'break', 'case', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from',
  'global', 'if', 'import', 'in', 'is', 'lambda', 'match', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'type', 'while', 'with', 'yield',
])

// Why only for a part's name: it is also a variable in the files that call it. These make good names for a reader's own file
const PART_ONLY = [
  // the clients of katta, and the names the starting text itself defines
  'sql', 'redis', 'kv', 'docs', 'cql', 'blob', 'search', 'queue', 'topic', 'stream', 'http', 'httpx', 'client', 'router', 'handler', 'on_message', 'body',
  // the modules of the cloud libraries' code that a variable must not hide (`from katta.azure import functions as func`)
  'func', 'functions', 'exceptions',
  // the types the starting text writes, and the words YAML reads as something else
  'false', 'none', 'null', 'true', 'str', 'int', 'float', 'bool', 'dict', 'list',
]

// The names a C++ starting file or its library gives to something else, which a client's variable of that name would hide
const CPP_PART_ONLY = new Set(['app', 'fail', 'katta', 'msg', 'on_message', 'query', 'setup', 'std'])

// Names a part's file may not have. Its name is a Python module name and, in the files of the parts that call it, a variable; the starting text must build.
// `main` is the front door's
const RESERVED = new Set(['main', ...JUDGE_MODULES, ...PYTHON_WORDS, ...PART_ONLY])

// "Links DB!" -> "links_db": lower case ASCII words joined by `_`, starting with a letter, unique among `taken`.
// Why unique without `_` too: some services allow no `_` in a name, so "links_2" and "links2" would be one table
// Why from the label: it is the name the reader gave the part, and it becomes the name the code calls (`sql("links_db")`)
export const stemFor = (label, block, taken, language = 'python') => {
  const clean = (text) => String(text || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
  const fallback = clean(block)
  let stem = clean(label)
  if (!/^[a-z]/.test(stem)) stem = stem ? `${fallback}_${stem}` : fallback
  stem = stem.slice(0, 30).replace(/_+$/, '')
  const squash = (name) => name.replace(/_/g, '')
  const used = new Set([...taken].map(squash))
  let out = stem
  for (let n = 2; used.has(squash(out)) || RESERVED.has(out) || CALLS.has(out) || (language === 'cpp' && CPP_PART_ONLY.has(out)); n += 1) out = `${stem}_${n}`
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
    const ext = extOf(block, files.language)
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
  const own = []
  for (const path of paths) {
    if (used.has(path)) continue
    // Why first: a reader's own file belongs to no part and is judged all the same, so it is never "unused"
    if (isOwnFile(path)) own.push(path)
    else if (parsePath(path)) unused.push(path)
    else old.push(path)
  }
  return { parts, skipped, unused, old, own }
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

// The drawing in the words the notes need: every part with a name (a client keeps its id), what a call to it names and what it serves, its file and
// whether the reader edited it, and the arrows. From those the notes decide each cloud part's shape (api notes.js), here and nowhere else
const noteGraph = (parts, drawing, problem, texts) => {
  const nameOf = new Map(parts.filter((p) => p.stem).map((p) => [p.node.id, p.stem]))
  const servesOf = new Map(drawing.parts.map((p) => [p.id, p.serves]))
  // Why sizes: a database with shards or replicas gets a line on how they behave
  const sizesOf = new Map(drawing.parts.map((p) => [p.id, p.sizes]))
  // `id`: the judge picks a worker's or function's feed by drawing part id (api notes.js)
  // `component`: which cloud service the part is drawn as, so its note and starting file use that service's library
  const list = parts.filter((p) => p.stem).map((p) => {
    const text = p.path ? texts[p.path] : undefined
    // Why never a fixed file: the problem wrote it, not the reader
    const edited = text !== undefined && !p.fixed && !untouched(text)
    return { id: p.node.id, stem: p.stem, block: p.block, component: p.node.component, name: innerName(p), serves: servesOf.get(p.node.id) || [], sizes: sizesOf.get(p.node.id), text, edited }
  })
  for (const p of drawing.parts) {
    if (p.kind !== 'client') continue
    nameOf.set(p.id, `client:${p.id}`)
    list.push({ stem: `client:${p.id}`, block: 'client' })
  }
  const arrows = drawing.arrows.filter((a) => nameOf.has(a.from) && nameOf.has(a.to)).map((a) => ({ from: nameOf.get(a.from), to: nameOf.get(a.to) }))
  return { parts: list, arrows, endpoints: problem.endpoints || [] }
}

// Text that changes when a cloud part's shape does (an edit can do that with no change of the drawing), so the screen knows when to make the notes and
// the untouched files again
export const shapeKeyOf = (parts, drawing, problem, notes, texts) => (notes ? notes(noteGraph(parts, drawing, problem, texts)).shape : '')

// Why one rule: main.py, unused and old files, and a file the problem supplies must never take the reader's typing or a reset. A reader's own file
// has no part and is theirs to type in. Why String: the plan's parts are also mapped through this, which passes an index as `path`
// (none means a part's file)
export const readOnlyFile = (part, path = '') => !isOwnFile(String(path)) && (!part || Boolean(part.fixed))

// What every C++ file is told first. Why here and not from the API's notes: those teach Python calls, and a C++ file has its own above each client
const CPP_LINES = [
  'not_written() marks a handler that is still to write; take it out when you write the body.',
  'Each copy of the server is a program of its own: a variable is not shared, so keep data in a part of your drawing.',
  'katta.h brings Json, HttpError, the clients of the parts and the standard library.',
]
// A C++ code file's note: the lines above, and for each part it has an arrow to, how to call it (offered to a file that was edited before the arrow)
const cppNote = (ctx) => ({
  lines: CPP_LINES,
  parts: Object.fromEntries(ctx.outgoing.map(CPP.tools.callsOf).filter(Boolean).map((c) => [c.name, [...c.lines, `  Make it once, at the top of the file: ${c.declare}`]])),
})

// Every part's starting text from the drawing as it is now: its note (`notes` is the API's drawingNotes; none without it) and its starting code. Built once
// for a whole drawing: { textOf(nodeId), noteOf(nodeId), bodyOf(nodeId) }. `texts` are the workspace's files, which decide each cloud part's shape.
export const startingTexts = (parts, drawing, problem, notes, texts = {}, language = 'python') => {
  const note = notes ? notes(noteGraph(parts, drawing, problem, texts)) : null
  // Why from the note: a cloud service's naming rules decide what its file declares and what calls name
  const byId = new Map(parts.filter((p) => p.stem).map((p) => [p.node.id, { stem: p.stem, block: p.block, name: note?.nameOf(p.stem) ?? innerName(p) }]))
  const part = (nodeId) => parts.find((p) => p.node.id === nodeId)
  const isCpp = (nodeId) => extOf(part(nodeId).block, language) === 'cpp'
  const context = (nodeId) => contextOf(part(nodeId), parts, byId, drawing, problem)
  // Why a file even for a kind that C++ cannot do yet: Run then says so for that part, and leaving it out would judge another design
  const cppBody = (nodeId) => CPP.tools.startOf(context(nodeId)) ?? `// ${part(nodeId).stem}.cpp: this kind of part cannot be written in C++ yet. Use a server or a worker, or write this design in Python.\n`
  const bodyOf = (nodeId) => isCpp(nodeId) ? cppBody(nodeId) : templateOf({ ...context(nodeId), cloud: note?.start(part(nodeId).stem), props: part(nodeId).node.props })
  const noteOf = (nodeId) => isCpp(nodeId) ? cppNote(context(nodeId)) : (note ? withNaming(note.of(part(nodeId).stem)) : { lines: [], parts: {} })
  // Why the problem's text bare, with no note: it must read exactly as what the judge runs
  const textOf = (nodeId) => {
    if (part(nodeId).fixed !== undefined && part(nodeId).fixed !== null) return part(nodeId).fixed
    const { lines, parts: connected } = noteOf(nodeId)
    // Why no names for C++: its calls stand above each client and not in the folded note
    return startingFile(lines, bodyOf(nodeId), extOf(part(nodeId).block, language), isCpp(nodeId) ? [] : Object.keys(connected))
  }
  return { bodyOf, noteOf, textOf }
}

// The workspace's files with a file for every part that has none, made from the template of its kind. The same object when nothing is missing, so the
// workspace is not marked changed. Why all at once: a template names the other parts, so their names are chosen first, then the texts are written.
export const ensureFiles = (files, doc, blockOf, drawing, problem, notes, outsideFile) => {
  const plan = planFiles(doc, blockOf, files, outsideFile)
  const missing = plan.parts.filter((p) => !p.path)
  // Why over a saved draft: an older save may hold the reader's own version, which the judge ignores, so the screen must not show it
  const replaced = plan.parts.filter((p) => p.path && p.fixed && files.files[p.path] !== p.fixed)
  if (!missing.length && !replaced.length) return files
  // Why own files too: a part made now must not take the module name of a helper the reader already wrote
  const taken = new Set([...plan.parts.map((p) => p.stem).filter(Boolean), ...plan.own.map((path) => parsePath(path).stem)])
  for (const part of missing) {
    part.stem = stemFor(part.node.label, part.block, taken, files.language)
    taken.add(part.stem)
  }
  const starting = startingTexts(plan.parts, drawing, problem, notes, files.files, files.language)
  const next = { ...files.files }
  for (const part of replaced) next[part.path] = part.fixed
  for (const part of missing) next[`lld/${nodeKey(part.node.id)}/${part.stem}.${extOf(part.block, files.language)}`] = starting.textOf(part.node.id)
  return { ...files, files: next }
}

// The workspace after the drawing changed: a file the reader never edited is written again from the drawing as it is now; an edited one is left alone. The
// same object when nothing changes. Why only a file whose note still carries its print: without a note, a reader who removed it cannot be told from a file made
// before notes existed, and the reader's edit wins (those are offered the notes by the button)
export const followDrawing = (files, doc, blockOf, drawing, problem, notes, outsideFile) => {
  const plan = planFiles(doc, blockOf, files, outsideFile)
  const parts = plan.parts.filter((p) => p.path)
  const starting = startingTexts(plan.parts, drawing, problem, notes, files.files, files.language)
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
  // Why apart: a pipeline reads a stream or a bucket, never a queue (as the API's drawing.js)
  if (part.block === 'data-pipeline') {
    const from = incoming.find((p) => p.block === 'event-stream') || incoming.find((p) => p.block === 'object-storage')
    return from ? { source: from.stem } : {}
  }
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
  // Why left out: a caller's open socket sends no request into the design (the API's entryArrows)
  const sockets = new Set(parts.filter((p) => SOCKETS.has(p.kind)).map((p) => p.id))
  const entries = arrows.filter((a) => !sockets.has(a.to))
  const enters = new Map()
  for (const c of parts) {
    if (c.kind !== 'client' || !c.caller) continue
    const at = JSON.stringify(entries.filter((a) => a.from === c.id).map((a) => a.to).sort(byText))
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
  // Why in the files but not in the canvas or names: a part's code imports them, and no part is judged as one
  for (const path of plan.own) {
    const name = displayName(path)
    // a part's file of the same name wins: it is what the canvas says runs
    if (name in out) continue
    out[name] = files.files[path]
    paths[name] = path
  }
  const arrows = drawn.filter((a) => idOf.has(a.from) && idOf.has(a.to)).map((a) => ({ from: idOf.get(a.from), to: idOf.get(a.to) }))
  return { canvas: { parts, arrows }, files: out, paths, names, ...(files.language === 'cpp' && { language: 'cpp' }) }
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
// The advice names only what frees room: own, unused and old files are saved too, and the reader can delete them
export const saveProblem = (files) => {
  const paths = Object.keys(files.files)
  if (paths.length > FILE_LIMITS.files) return `Too many files to save (${paths.length} of ${FILE_LIMITS.files}). Delete files under Your files, Unused files or Old files.`
  const big = paths.find((p) => byteSize(files.files[p]) > FILE_LIMITS.fileBytes)
  return big ? `${displayName(big)} is over ${FILE_LIMITS.fileBytes / 1024} KB and will not save.` : null
}

// Why only the files being sent: an unused or old file is not judged, so it must not block a Submit. A drawing the server would refuse comes first
export const submitProblem = (input) => callerProblem(input.canvas) || saveProblem({ files: input.files })

// Why these words: deleting cannot be undone, so the question says so before it happens
export const deleteQuestion = (name) => `Delete ${name}? The code is gone for good.`

// The workspace without one own, unused or old file. Why the note goes with the last file of a part that left the drawing: its id may then be given to a
// new part (paths.js codeIds), which must not inherit anything
export const deleteFile = (files, path, doc) => {
  const { [path]: gone, ...rest } = files.files
  const key = isOwnFile(path) ? null : parsePath(path)?.key
  const kept = !key || Object.keys(rest).some((p) => parsePath(p)?.key === key) || doc.nodes.some((n) => nodeKey(n.id) === key)
  const notes = kept ? files.notes : Object.fromEntries(Object.entries(files.notes || {}).filter(([id]) => nodeKey(id) !== key))
  return { ...files, files: rest, notes }
}

// What the reader typed as a file's name, without its ending. Why both forms: people write `booking_domain` and `booking_domain.py` alike
export const ownStem = (name) => name.trim().replace(/\.(?:py|h)$/, '')

// Why 41: the path rule (paths.js, the API's LLD_PATH_REGEX) keeps no longer stem, so the file would be dropped from the save
const OWN_STEM_MAX = 41

// Why the reader is not saved from a bad name by changing it: they type it again in an import, so it must be the name they chose.
// The sentence that says why `name` cannot be a new own file, or the new name of the file at `except`; null when it can
export const ownNameProblem = (name, plan, files, except = null) => {
  const stem = ownStem(name)
  // Why first: at the limit no name would do
  if (!except && Object.keys(files.files).length >= FILE_LIMITS.files) return `Too many files to save (${FILE_LIMITS.files} of ${FILE_LIMITS.files}). Delete files under Your files, Unused files or Old files.`
  if (!stem) return 'Give the file a name.'
  if (!/^[a-z][a-z0-9_]*$/.test(stem)) return 'Use lower case letters, digits and _, starting with a letter, such as booking_domain.'
  if (stem.length > OWN_STEM_MAX) return `Keep the name to ${OWN_STEM_MAX} characters at most.`
  // Why so few rules for C++: a header is included by its whole name, so it may be called as a part is
  if (files.language === 'cpp') {
    if (stem === 'katta') return 'katta.h is the library your code includes. Choose another name.'
    return ownPath(stem, 'cpp') !== except && Object.hasOwn(files.files, ownPath(stem, 'cpp')) ? `You already have ${stem}.h.` : null
  }
  if (stem === 'main') return 'main.py is the front door, made from your drawing. Choose another name.'
  if (PYTHON_WORDS.has(stem)) return `"${stem}" is a word of Python. Choose another name.`
  if (JUDGE_MODULES.has(stem)) return `"${stem}" is a module your code can import, and your file would hide it. Choose another name.`
  // Why unused parts' files too: undo brings such a part back, and its file must not share a name with this one
  const taken = [...plan.parts.map((p) => p.stem), ...plan.unused.map((path) => parsePath(path).stem)]
  if (taken.includes(stem)) return `A part's file is already called ${stem}. Choose another name.`
  return ownPath(stem) !== except && Object.hasOwn(files.files, ownPath(stem)) ? `You already have ${stem}.py.` : null
}

// Why a first line and not an empty file: it shows the one step that is easy to miss, the import in the part's file
export const ownStartText = (stem, language = 'python') => language === 'cpp' ? `// Include this in a part's file: #include "${stem}.h"\n#pragma once\n#include "katta.h"\n` : `# Import this in a part's file, for example: from ${stem} import ${stem.split('_').filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join('')}\n`

// The workspace with a new own file
export const addOwnFile = (files, stem) => ({ ...files, files: { ...files.files, [ownPath(stem, files.language)]: ownStartText(stem, files.language) } })

// The workspace with an own file under another name. Why the text is left as it is, imports too: rewriting the reader's code could change what it means
export const renameOwnFile = (files, path, stem) => {
  const { [path]: text, ...rest } = files.files
  return text === undefined ? files : { ...files, files: { ...rest, [ownPath(stem, files.language)]: text } }
}

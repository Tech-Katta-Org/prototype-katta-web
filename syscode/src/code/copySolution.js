// Why this file: the rules of "Copy LLD Solution", free of React so they are tested in Node. Loaded at the press:
// nothing of LLD may be part of a visit that does not ask for it
import { toDesign } from '@renovate/judge2/hld/design.js'
import { drawingHash } from '@renovate/judge2/lld/gate.js'
import { addKinds } from '@renovate/judge2/lld/kinds.js'
import { ensureFiles, ownStem, planFiles } from '@renovate/judge2/lld/model.js'
import { untouched } from '@renovate/judge2/lld/notes.js'
import { isOwnFile, ownPath, parsePath } from '@renovate/judge2/lld/paths.js'
import { codeKinds, drawingNotes } from '@renovate/judge2/lld/vendor/lld-page.js'
import { emptyFiles } from '@renovate/problem/files.js'
import { catalog } from '../canvas/catalog.js'
import { copyOf, losesWork } from '../canvas/copy.js'
import { createFiles, withSubmitted, withoutSubmitted } from './files.js'

// as useLld.js does when it loads: a plan of the files must know the kinds
addKinds(codeKinds)

// What the files and the judge read of a drawing. Why not the drawing's own fingerprint: a moved part or camera changes no file
export function codeShape(doc, endpoints) {
  const { parts, arrows } = toDesign(doc, catalog, { endpoints })
  const nodes = new Map(doc.nodes.map((node) => [node.id, node]))
  // Why the label and the settings too: a file is named after the label, and a function's limit goes to the judge
  const described = parts.map((part) => JSON.stringify([part, nodes.get(part.id).component, nodes.get(part.id).label || '', nodes.get(part.id).props?.maxConcurrency ?? null]))
  return JSON.stringify([described.sort(), arrows.map((a) => `${a.from}>${a.to}`).sort()])
}

// The shown code under the paths the copied drawing gives its parts. Why from an empty workspace: the names then follow the drawing, not what the reader had
export function solutionFiles(drawing, shown, data, endpoints, language) {
  const doc = copyOf(drawing)
  const outside = data.lld.outside_service?.file
  const made = ensureFiles(emptyFiles(language), doc, catalog.blockOf, toDesign(doc, catalog, { endpoints }), data.problem, drawingNotes, outside)
  const left = new Map(shown.map((file) => [file.name, file.code]))
  const files = {}
  const stems = []
  for (const part of planFiles(doc, catalog.blockOf, made, outside).parts) {
    stems.push(part.stem)
    // Why a read-only file is written too, as the problem wrote it: a reader's older file under that part must give way, be asked about and come back with Undo
    if (part.fixed) files[part.path] = part.fixed
    else if (left.has(part.name)) files[part.path] = left.get(part.name)
    left.delete(part.name)
  }
  // the rest are helpers, which live under "Your files"
  for (const [name, code] of left) files[ownPath(ownStem(name), language)] = code
  return { files, stems }
}

const slot = ({ key, ext }) => `${key}.${ext}`

// What the copy does to the reader's workspace. Why `gone`: a part has one file, so another name for the same part (or a helper named like a part)
// would be judged instead of the copied code, or beside it
export function changeFor(current, { files, stems }) {
  const taken = new Set(Object.keys(files).filter((path) => !isOwnFile(path)).map((path) => slot(parsePath(path))))
  const gone = Object.keys(current.files).filter((path) => {
    const at = parsePath(path)
    if (!at || Object.hasOwn(files, path)) return false
    return isOwnFile(path) ? stems.includes(at.stem) : taken.has(slot(at))
  })
  return { files, notes: {}, gone }
}

// Why untouched files do not count: the site made them, so replacing them loses nothing and needs no question
const replacesWork = (current, { files, gone }) =>
  [...gone, ...Object.keys(files).filter((path) => Object.hasOwn(current.files, path) && current.files[path] !== files[path])].some((path) => !untouched(current.files[path]))

// Why never without a document: an empty C++ workspace must still say that it is C++
const stored = async (backend, slug, language) => {
  const found = await backend.getFiles(slug, language)
  return found.doc || language !== 'cpp' ? found : { ...found, doc: emptyFiles(language) }
}

// The code screen's own store while it is there, else one of the same kind over the backend. Why the same: saving and its conflicts then behave as they do there
export async function openFiles(backend, slug, held, language) {
  return (
    held() ??
    createFiles({
      workspace: await stored(backend, slug, language),
      save: (doc, version) => backend.saveFiles(slug, doc, version),
      keep: backend.keepUnsavedFiles && ((doc, version) => backend.keepUnsavedFiles(slug, doc, version)),
      discard: () => backend.dropUnsavedFiles?.(slug, language),
    })
  )
}

// What a press would replace, for the question
export function atRisk({ store, editor, drawing, wanted, endpoints, callers }) {
  const { doc } = editor.getState()
  const files = store.getState().files
  return {
    drawing: codeShape(doc, endpoints) !== codeShape(drawing, endpoints) && losesWork(doc, drawing, callers),
    code: replacesWork(files, changeFor(files, wanted)),
  }
}

// Why one sentence that names what goes: the reader then knows what Undo is for
export function question(risk) {
  if (!risk.drawing) return "Replace your files with the solution's? Undo here brings yours back. Other files stay."
  const what = risk.code ? 'your drawing and your code' : 'your drawing'
  return `This code only fits the solution's drawing. Replace ${what}? Undo here brings ${risk.code ? 'both' : 'it'} back.`
}

// Why a save that failed is a sentence and not a throw: the copy is on screen and undoable all the same
const save = (store) =>
  store.saveNow().then(
    () => '',
    (error) => (error?.status === 409 ? 'Not saved: your code was also changed somewhere else. Open LLD to choose which to keep.' : `Not saved yet: ${store.getState().reason || 'your code could not be saved.'}`),
  )

// Copies the files, and the drawing when the code does not fit the reader's. `held` says the store is the code screen's own.
// Answers { failed, back } where `back` is the Undo, { failed, refused: true } when nothing was copied, or null when the reader has `left` the problem
export async function copyCode({ store, editor, drawing, wanted, endpoints, held, left = () => false }) {
  const had = editor.getState().doc
  const before = store.getState().files
  const change = changeFor(before, wanted)
  const redraw = codeShape(had, endpoints) !== codeShape(drawing, endpoints)
  // Why files first and both in one tick: the code screen must not make templates for the new parts before the copied files are there
  store.setFiles((files) => withSubmitted(files, change))
  if (redraw) editor.copyIn(drawing)
  const failed = await save(store)
  if (left()) return null
  // Why the drawing goes back: without the code screen nobody holds the files that could not be saved, so the copy would be half done and lost
  if (failed && !held) {
    // the files too: an account keeps an unsent copy in the browser, which must not be the solution's
    store.setFiles(() => before)
    if (redraw) editor.copyIn(had, 'drawing you had')
    await save(store)
    return { failed: `Not copied: ${store.getState().reason || 'your code could not be saved.'}`, refused: true }
  }
  const back = async (files) => {
    files.setFiles((now) => withoutSubmitted(now, before, change))
    // Why only then: a drawing changed since the copy is newer work, as a file typed in since is
    if (redraw && codeShape(editor.getState().doc, endpoints) === codeShape(drawing, endpoints)) editor.copyIn(had, 'drawing you had')
    return save(files)
  }
  return { failed, back }
}

// One press of "Copy LLD Solution", to its end. Answers { ask } for the question, else copyCode's answer with `undo` and the copied drawing's `hash`.
// Why `left` after every await: the page of the next problem has its own store, drawing and mode, which a late answer must not touch (it answers null)
export async function pressCopy({ backend, slug, loadData, editor, drawing, endpoints, callers, held, language, yes, left }) {
  // Why cpp.js too: the names of a C++ design's files come from its starting files
  const [data, code] = await Promise.all([loadData(slug), backend.getSolutionCode(slug, language), language === 'cpp' && import('./cpp.js')])
  if (left()) return null
  const wanted = solutionFiles(drawing, code.files, data, endpoints, language)
  const own = held()
  const store = await openFiles(backend, slug, () => own, language)
  if (left()) return null
  const risk = atRisk({ store, editor, drawing, wanted, endpoints, callers })
  if (!yes && (risk.drawing || risk.code)) return { ask: question(risk) }
  const result = await copyCode({ store, editor, drawing, wanted, endpoints, held: Boolean(own), left })
  if (!result || result.refused) return result
  const undo = async () => {
    const files = await openFiles(backend, slug, held, language)
    return left() ? null : result.back(files)
  }
  return { failed: result.failed, undo, hash: drawingHash(toDesign(copyOf(drawing), catalog, { endpoints })) }
}

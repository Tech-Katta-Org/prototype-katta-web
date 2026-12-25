// Why: "Copy LLD Solution" writes into the reader's work, so it must ask before it replaces any of it, give it back on Undo, and count as nothing solved
import './alias.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fakeStorage, useStorage } from './fake-storage.mjs'

const fresh = () => {
  const storage = fakeStorage()
  useStorage(() => storage)
}
fresh()
const backend = await import('../src/backend/local.js')
const { atRisk, changeFor, codeShape, copyCode, openFiles, question, solutionFiles } = await import('../src/code/copySolution.js')
const { createEditor } = await import('../src/canvas/editor.js')
const { catalog } = await import('../src/canvas/catalog.js')
const { copyOf } = await import('../src/canvas/copy.js')

const slug = 'url-shortener'
const solution = await backend.getSolution(slug)
const { files: shown } = await backend.getSolutionCode(slug)
const { description } = await backend.getProblem(slug)
const data = (await import(`../src/data/lld/${slug}.js`)).default
const { endpoints, callers } = description
const wanted = solutionFiles(solution.doc, shown, data, endpoints)
const none = () => null
const editorOf = (doc = null) => createEditor({ workspace: { doc, version: 0 }, catalog, callers, save: async (_, version) => ({ version: version + 1 }) })
const part = Object.keys(wanted.files)[0]
const given = (editor, store) => ({ editor, store, drawing: solution.doc, wanted, endpoints })

test('an empty problem is copied without a question, saved, and counts as nothing solved', async () => {
  fresh()
  const editor = editorOf()
  const store = await openFiles(backend, slug, none)
  const risk = atRisk({ ...given(editor, store), callers })
  assert.deepEqual(risk, { drawing: false, code: false })
  const { failed } = await copyCode(given(editor, store))
  assert.equal(failed, '')
  assert.equal(codeShape(editor.getState().doc, endpoints), codeShape(solution.doc, endpoints))
  assert.deepEqual((await backend.getFiles(slug)).doc.files, wanted.files)
  assert.deepEqual(await backend.getProgress(), { problems: {}, hldPassed: {}, lldPassed: {} })
  // the gate is the same: a drawing that has not passed stays closed
  assert.equal((await backend.askLldGate(slug, {})).open, false)
})

test('own drawing and code are asked about, and Undo brings both back', async () => {
  fresh()
  const mine = copyOf(solution.doc)
  mine.nodes.find((n) => n.component !== 'client').label = 'Mine'
  const editor = editorOf(mine)
  const other = part.replace(/[^/]+(?=\.\w+$)/, 'my_name')
  const own = { [other]: 'mine = 1\n', 'lld/own/helper.py': 'kept = 1\n' }
  await backend.saveFiles(slug, { language: 'python', files: own, notes: {} }, 0)
  const store = await openFiles(backend, slug, none)
  const risk = atRisk({ ...given(editor, store), callers })
  assert.deepEqual(risk, { drawing: true, code: true })
  assert.match(question(risk), /your drawing and your code/)
  const had = editor.getState().doc
  const { back } = await copyCode(given(editor, store))
  // the reader's name for the same part gives way, or it could be judged instead; a helper of theirs stays
  assert.equal(store.getState().files.files[other], undefined)
  assert.equal(store.getState().files.files['lld/own/helper.py'], 'kept = 1\n')
  await back(await openFiles(backend, slug, () => store))
  assert.deepEqual((await backend.getFiles(slug)).doc.files, own)
  assert.equal(codeShape(editor.getState().doc, endpoints), codeShape(had, endpoints))
})

test('a part that was only moved keeps the reader\'s drawing', async () => {
  fresh()
  const moved = copyOf(solution.doc)
  moved.nodes[0].x += 40
  const editor = editorOf(moved)
  const before = editor.getState().doc
  await copyCode(given(editor, await openFiles(backend, slug, none)))
  assert.equal(editor.getState().doc, before)
})

test('files typed in since the copy survive Undo, and a second name for a part is named as going', async () => {
  fresh()
  const store = await openFiles(backend, slug, none)
  const { back } = await copyCode(given(editorOf(), store))
  store.setFiles((f) => ({ ...f, files: { ...f.files, [part]: 'newer = 1\n' } }))
  await back(store)
  assert.deepEqual(store.getState().files.files, { [part]: 'newer = 1\n' })
  assert.deepEqual(changeFor({ files: { [part.replace(/[^/]+(?=\.\w+$)/, 'x')]: '' } }, wanted).gone.length, 1)
})

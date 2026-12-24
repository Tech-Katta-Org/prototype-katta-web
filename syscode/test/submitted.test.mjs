// Why this file: a submission is listed with its half and can be opened again, and the reader's work in hand is never lost to the kept copies
import assert from 'node:assert/strict'
import test from 'node:test'
import './alias.mjs'
import { fakeStorage, useStorage } from './fake-storage.mjs'

const local = await import('../src/backend/local.js')
const { addUndo, openedWork, rowsOf, undoNote, whenText } = await import('../src/problem/submitted.js')
const { withSubmitted, withoutSubmitted } = await import('../src/code/files.js')
const { headroomWords, servesWords, stageShown } = await import('../src/problem/results.js')
const { sendNote } = await import('../src/code/results/words.js')

// Why a fake judge: what is kept does not depend on the verdict
local.useJudge(async () => ({ result: { verdict: 'design_accepted', testsVersion: 1, tests: [] }, brief: { title: 'Design Accepted', ran: 2, ok: 2, failed: [] } }))
const fresh = () => {
  const storage = fakeStorage()
  useStorage(() => storage)
  return storage
}
const DESIGN = { parts: [{ id: 'n1', kind: 'client', caller: 'app' }], arrows: [] }
const DRAWING = { v: 1, nodes: [{ id: 'n1', component: 'client', pos: [0, 0, 0] }], groups: [], edges: [] }
const CODE = { language: 'python', files: { 'lld/n2/a.py': 'mine' }, notes: {} }
const run = async () => ({ verdict: 'Accepted', testsVersion: 1, results: [{ title: 'a', status: 'pass' }] })

// Why both halves: the profile listed only HLD while its year map counted both
test('both halves are listed, marked, and each row gives back what was sent', async () => {
  fresh()
  await local.submitHld('a', DESIGN, { drawing: DRAWING })
  await local.submitLld('a', { drawing: DESIGN }, { run, work: { files: CODE } })
  assert.deepEqual((await local.listRecords()).submissions.map((s) => s.kind).sort(), ['hld', 'lld'])
  const { rows, account } = await rowsOf(local, 'a')
  assert.equal(account, false)
  const [hld, lld] = ['hld', 'lld'].map((kind) => openedWork(rows.find((r) => r.kind === kind), account))
  assert.equal(hld.drawing.nodes[0].component, 'client')
  assert.deepEqual(lld.files, [{ name: 'lld/n2/a.py', label: 'a.py', code: 'mine' }])
})

// Why: rows from before this, and an account's rows, must say why nothing can be shown
test('a row without its work says so, in the words of where it is stored', async () => {
  fresh()
  await local.submitHld('a', DESIGN)
  const { rows } = await rowsOf(local, 'a')
  assert.match(openedWork(rows[0], false).missing, /not kept in this browser/)
  assert.match(openedWork(rows[0], true).missing, /account does not keep/)
  const api = { listSubmissions: async () => rows, listLldSubmissions: () => Promise.reject({ status: 404 }) }
  assert.deepEqual([(await rowsOf(api, 'a')).account, (await rowsOf(api, 'a')).rows.length], [true, 1])
})

test('the kept work has a limit for one and for all, and a download carries it', async () => {
  const storage = fresh()
  const big = (n) => ({ files: { ...CODE, files: { 'lld/n2/a.py': 'x'.repeat(n) } } })
  await local.submitLld('a', { drawing: DESIGN }, { run, work: big(1) }).catch(() => {})
  await local.submitHld('a', DESIGN, { drawing: DRAWING })
  for (let i = 0; i < 14; i++) await local.submitLld('a', { drawing: DESIGN }, { run, work: big(50_000) })
  await local.submitLld('a', { drawing: DESIGN }, { run, work: big(local.WORK_EACH) })
  assert.ok(storage.getItem('syscode.v1.subwork').length <= local.WORK_ALL)
  const { rows } = await rowsOf(local, 'a')
  assert.equal(rows.length, 16)
  const kept = Object.keys(await local.getSubmitted('a')).length
  assert.ok(kept > 0 && kept < 15)
  const file = await local.exportProgress()
  fresh()
  await local.importProgress(file)
  assert.equal(Object.keys(await local.getSubmitted('a')).length, kept)
})

// Why: copies of old work must never be the reason that the work in hand is not saved
test('a full storage drops the kept copies before it refuses the current drawing', async () => {
  const storage = fresh()
  await local.submitHld('a', DESIGN, { drawing: DRAWING })
  const set = storage.setItem
  storage.setItem = (key, value) => {
    if (storage.data.has('syscode.v1.subwork') && key !== 'syscode.v1.subwork') throw new Error('full')
    return set(key, value)
  }
  await local.saveCanvas('a', DRAWING, 0)
  assert.deepEqual((await local.getWorkspace('a')).doc, DRAWING)
  assert.equal(storage.getItem('syscode.v1.subwork'), null)
})

// Why: "Open as my current code" and its Undo must not cost a file or anything typed since
test('submitted code goes over the workspace and Undo leaves newer work alone', () => {
  const before = { language: 'python', files: { a: 'now', other: 'kept' }, notes: {} }
  const sent = { files: { a: 'then', b: 'then too' }, notes: {} }
  const after = withSubmitted(before, sent)
  assert.deepEqual(after.files, { a: 'then', b: 'then too', other: 'kept' })
  assert.deepEqual(withoutSubmitted(after, before, sent).files, before.files)
  assert.deepEqual(withoutSubmitted({ ...after, files: { ...after.files, b: 'typed' } }, before, sent).files, { a: 'now', b: 'typed', other: 'kept' })
})

test('the words of a result and of a bad request fit the page', () => {
  const result = (breakingMultiplier) => ({ tests: [{ id: 'H-G09', details: { data: { breakingMultiplier, required: 2 } } }] })
  assert.match(headroomWords(result(0.01), 'about 0 ×'), /cannot carry the peak/)
  assert.equal(headroomWords(result(3), 'about 3 ×'), 'about 3 ×')
  const sent = (n) => JSON.stringify({ parts: Array.from({ length: n }, () => ({ serves: [] })) })
  const text = 'GET /a is not served: no server lists it in its Serves list.'
  assert.doesNotMatch(servesWords(text, sent(1)), /Serves list/)
  assert.equal(servesWords(text, sent(2)), text)
  assert.doesNotMatch(servesWords('app reaches API, which does not list GET /a in its Serves list.', sent(1)), /Serves list/)
  assert.deepEqual([stageShown('none', [{ status: 'pass' }]), stageShown('none', [{ status: 'skip' }])], ['partly', 'none'])
  const endpoint = { path: '/u', response: { status: 200 }, examples: [{ request: { query: { userId: '1' } }, response: { status: 200 } }] }
  assert.equal(sendNote('The request is not valid JSON. Write it like {"path": {"code": "abc"}}.', endpoint), 'The request is not valid JSON. Write it like {"query":{"userId":"1"}}.')
  assert.doesNotMatch(sendNote('The request must be an object, like {"path": {"code": "abc"}}.', endpoint), /abc/)
})

// Why: a full storage refused a bookmark or a lesson step while old copies were taking the room
test('a full storage drops the kept copies before it refuses a bookmark or a lesson step', async () => {
  for (const save of [() => local.setMark('a', true), () => local.saveLesson('t', 'l', { step: 1 }), () => local.saveLessonDrawing('t', 'l', DRAWING)]) {
    const storage = fresh()
    await local.submitHld('a', DESIGN, { drawing: DRAWING })
    const set = storage.setItem
    storage.setItem = (key, value) => {
      if (storage.data.has('syscode.v1.subwork')) throw new Error('full')
      return set(key, value)
    }
    await save()
    assert.equal(storage.getItem('syscode.v1.subwork'), null)
  }
})

test('only the restored row says that its code is in, and one Undo takes back both Replaces', () => {
  const done = []
  const first = addUndo(null, 'lld:a', () => done.push('a'))
  assert.deepEqual([undoNote(first, 'lld:a'), undoNote(first, 'lld:b')], ['In your code.', ''])
  addUndo(first, 'lld:b', () => done.push('b')).run()
  assert.deepEqual(done, ['b', 'a'])
})

test('submitted files go by their names, two of one name apart, and times in the site’s date form', () => {
  const doc = { language: 'python', files: { 'lld/n2/a.py': '1', 'lld/n3/a.py': '2' }, notes: {} }
  assert.deepEqual(openedWork({ kind: 'lld', work: { files: doc } }).files.map((f) => f.label), ['a.py', 'a.py (2)'])
  const now = new Date(2026, 11, 30)
  assert.match(whenText(new Date(2026, 11, 24, 21, 43, 49), now), /^24 Dec\D+21:43$/)
  assert.match(whenText(new Date(2025, 0, 2, 9, 5), now), /^2 Jan 2025\D+09:05$/)
})

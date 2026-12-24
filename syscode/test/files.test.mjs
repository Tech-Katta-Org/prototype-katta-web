// Why this file: every promise of the store that keeps a reader's code, without a browser
import test from 'node:test'
import assert from 'node:assert/strict'
import './alias.mjs'

const { createFiles, limitOf, SAVE_AFTER_MS } = await import('../src/code/files.js')

const A = 'lld/n1/a.py'
const doc = (text) => ({ language: 'python', files: { [A]: text }, notes: {} })
const set = (text) => (files) => ({ ...files, files: { ...files.files, [A]: text } })
const fail = (status, message, body) => Object.assign(new Error(message), { status, body })

// Why hand-run timers: the 600 ms wait is checked without waiting
function setup({ workspace = { doc: null, version: 0 }, save } = {}) {
  const saves = []
  const kept = []
  let dropped = 0
  let due = null
  const timers = { setTimeout: (fn, ms) => ((due = { fn, ms }), 1), clearTimeout: () => (due = null) }
  const store = createFiles({
    workspace,
    timers,
    keep: (files, version) => kept.push({ text: files.files[A], version }),
    discard: () => dropped++,
    save: (files, version) => {
      saves.push({ text: files.files[A], version })
      return save ? save(files, version, saves.length) : Promise.resolve({ version: version + 1 })
    },
  })
  const run = async () => {
    const next = due
    due = null
    await next?.fn()
  }
  return { store, saves, kept, run, due: () => due, dropped: () => dropped }
}

// Why: the same wait as the drawing, and one save for a burst of keys
test('typing saves once, after 600 ms of quiet', async () => {
  const { store, saves, run, due } = setup()
  store.setFiles(set('a'))
  store.setFiles(set('ab'))
  assert.equal(due().ms, SAVE_AFTER_MS)
  assert.equal(store.getState().status, 'unsaved')
  await run()
  assert.deepEqual(saves, [{ text: 'ab', version: 0 }])
  assert.equal(store.getState().status, 'saved')
})

// Why: useLld answers the same object when nothing is missing, and that must not count as a change
test('an update that changes nothing saves nothing', () => {
  const { store, due } = setup({ workspace: { doc: doc('a'), version: 1 } })
  store.setFiles((files) => files)
  assert.equal(due(), null)
  assert.equal(store.getState().status, 'saved')
})

test('one save at a time, and what was typed meanwhile is kept and then saved', async () => {
  let release
  const { store, saves, kept, run } = setup({ save: (_, version, n) => (n === 1 ? new Promise((resolve) => (release = () => resolve({ version: 1 }))) : Promise.resolve({ version: version + 1 })) })
  store.setFiles(set('a'))
  const first = run()
  store.setFiles(set('ab'))
  // the page is being left while the first save is still on its way
  store.flush()
  assert.equal(saves.length, 1)
  assert.deepEqual(kept, [{ text: 'ab', version: 0 }])
  release()
  await first
  await run()
  assert.deepEqual(saves[1], { text: 'ab', version: 1 })
  assert.equal(store.getState().status, 'saved')
})

// Why: a closing page runs no later tick
test('leaving saves at once, in the same tick', () => {
  const { store, saves } = setup()
  store.setFiles(set('a'))
  store.flush()
  assert.deepEqual(saves, [{ text: 'a', version: 0 }])
})

// Why: a reader must never lose text to a dead server or full storage
test('a failed save keeps the text, says why and waits for the next edit', async () => {
  const { store, saves, kept, run, due } = setup({ save: (_, version, n) => (n === 1 ? Promise.reject(fail(0, 'No connection.')) : Promise.resolve({ version: version + 1 })) })
  store.setFiles(set('a'))
  await run()
  const state = store.getState()
  assert.deepEqual([state.status, state.reason, state.files.files[A]], ['unsaved', 'No connection.', 'a'])
  assert.deepEqual(kept, [{ text: 'a', version: 0 }])
  assert.equal(due(), null)
  store.setFiles(set('ab'))
  await run()
  assert.equal(saves.length, 2)
  assert.deepEqual([store.getState().status, store.getState().reason], ['saved', ''])
})

// Why: work left unconfirmed must reach the server on the next visit
test('a copy the browser kept is saved again when the problem opens', async () => {
  const { store, saves, run } = setup({ workspace: { doc: doc('kept'), version: 3, unsaved: true } })
  assert.equal(store.getState().status, 'unsaved')
  await run()
  assert.deepEqual(saves, [{ text: 'kept', version: 3 }])
})

// Why: the server refuses a stale version once, as the API does
const conflict = () => setup({ workspace: { doc: doc('old'), version: 1 }, save: (_, version) => (version === 1 ? Promise.reject(fail(409, 'Changed.', { doc: doc('theirs'), version: 5 })) : Promise.resolve({ version: version + 1 })) })

// Why: a copy kept through a sign-out was sent twice, and the second answer was a conflict between two equal copies
test('a 409 whose copy is the text just sent is no conflict', async () => {
  const { store, saves, run, dropped } = setup({ workspace: { doc: doc('kept'), version: 3, unsaved: true }, save: (_, version) => (version === 3 ? Promise.reject(fail(409, 'Changed.', { doc: doc('kept'), version: 4 })) : Promise.resolve({ version: version + 1 })) })
  await run()
  assert.equal(store.getState().status, 'saved')
  assert.equal(dropped(), 1)
  store.setFiles(set('more'))
  await run()
  assert.deepEqual(saves.at(-1), { text: 'more', version: 4 })
})

test('a conflict names the files that differ and keeps both until the reader chooses', async () => {
  const { store, saves, kept, run } = conflict()
  store.setFiles(set('mine'))
  await run()
  assert.equal(store.getState().status, 'conflict')
  assert.deepEqual(store.getState().differ, [A])
  store.setFiles(set('mine, more'))
  await run()
  assert.equal(saves.length, 1)
  assert.equal(kept.at(-1).text, 'mine, more')
  await store.keepMine()
  assert.deepEqual(saves.at(-1), { text: 'mine, more', version: 5 })
  assert.equal(store.getState().status, 'saved')
})

// Why: the copy given up must not come back from this browser on the next visit
test('taking the other copy shows it and drops the one kept here', async () => {
  const { store, saves, run, dropped } = conflict()
  store.setFiles(set('mine'))
  await run()
  store.takeTheirs()
  assert.deepEqual([store.getState().files.files[A], store.getState().status, dropped()], ['theirs', 'saved', 1])
  store.setFiles(set('theirs, more'))
  await run()
  assert.deepEqual(saves.at(-1), { text: 'theirs, more', version: 5 })
})

// Why still sent: the server is the judge of its limits, and the browser's copy is taken whatever its size
test('the size limits are said in words before the server refuses', async () => {
  const { store, saves, run } = setup()
  store.setFiles(set('x'.repeat(21 * 1024)))
  assert.match(store.getState().limit, /a\.py is over 20 KB/)
  await run()
  assert.equal(saves.length, 1)
  const many = Object.fromEntries(Array.from({ length: 41 }, (_, i) => [`lld/own/f${i}.py`, '']))
  assert.match(limitOf({ language: 'python', files: many, notes: {} }), /41 of 40/)
  const total = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`lld/own/f${i}.py`, 'x'.repeat(19 * 1024)]))
  assert.match(limitOf({ language: 'python', files: total, notes: {} }), /200 KB/)
})

// Why: a visitor's only copy is this browser's
test('with the browser backend, code survives a reload', async () => {
  const { fakeStorage } = await import('./fake-storage.mjs')
  globalThis.localStorage = fakeStorage()
  const local = await import('../src/backend/local.js')
  const store = createFiles({ workspace: await local.getFiles('x'), save: (files, version) => local.saveFiles('x', files, version) })
  store.setFiles(set('typed'))
  await store.flush()
  assert.equal((await local.getFiles('x')).doc.files[A], 'typed')
})

// Why: Submit saves first, and a save that failed quietly would have the judge pass code that nobody took
test('saveNow rejects when the save fails or meets a conflict, and resolves once the newest text is taken', async () => {
  let answer = () => Promise.reject(Object.assign(new Error('full'), { error: 'full' }))
  const store = createFiles({ workspace: { doc: null, version: 0 }, save: (doc, version) => answer(doc, version), timers: { setTimeout: () => 0, clearTimeout: () => {} } })
  store.setFiles((f) => ({ ...f, files: { 'lld/a/a.py': 'x' } }))
  await assert.rejects(store.saveNow(), { error: 'full' })
  // Why text typed while a save is out: it must go in a second save before saveNow resolves
  const sent = []
  let release
  answer = (doc) => {
    sent.push(doc.files['lld/a/a.py'])
    return new Promise((done) => (release = () => done({ version: sent.length })))
  }
  const first = store.flush()
  store.setFiles((f) => ({ ...f, files: { 'lld/a/a.py': 'y' } }))
  let over = false
  const all = store.saveNow().then(() => (over = true))
  release()
  await first
  await new Promise((done) => setImmediate(done))
  assert.equal(over, false)
  release()
  await all
  assert.deepEqual(sent, ['x', 'y'])
  answer = () => Promise.reject(Object.assign(new Error('409'), { status: 409, body: { doc: null, version: 9 } }))
  store.setFiles((f) => ({ ...f, files: { 'lld/a/a.py': 'z' } }))
  await assert.rejects(store.saveNow(), { status: 409 })
})

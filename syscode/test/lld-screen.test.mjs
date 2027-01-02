// Why this file: the rules of the LLD screen that need no browser: the mode in the address, the gate, and what the files say about themselves
import test from 'node:test'
import assert from 'node:assert/strict'
import './alias.mjs'
import { fakeStorage } from './fake-storage.mjs'

const mode = await import('../src/problem/mode.js')
const { checkGate } = await import('../src/code/gate.js')

// Why: LLD is open to everybody, HLD stays the start, and only the exact address opens LLD, so reload keeps the mode
test('LLD is offered to everybody, and the address decides the mode', () => {
  assert.equal(mode.LLD_OPEN, true)
  // the lists show one "solved"
  assert.equal(mode.lldOffered(''), false)
  assert.equal(mode.modeOf(''), 'hld')
  // a parameter that only looks like the mode opens nothing
  assert.equal(mode.modeOf('?mode=LLD&q=lld'), 'hld')
  assert.equal(mode.modeOf('?mode=x'), 'hld')
  assert.equal(mode.modeOf('?mode=lld'), 'lld')
  assert.equal(mode.modeOf('?mode=code'), 'lld')
})

// Why: today's links and other parameters must not change
test('switching keeps the rest of the address and gives HLD the address of today', () => {
  assert.equal(mode.modeSearch('', 'lld'), '?mode=code')
  assert.equal(mode.modeSearch('?mode=lld', 'hld'), '')
  assert.equal(mode.modeSearch('?a=1', 'lld'), '?a=1&mode=code')
  assert.equal(mode.modeSearch('?mode=lld&a=1', 'hld'), '?a=1')
})

// Why the exact words: they are what tells a reader what to do next
test('the gate says why it is closed', async () => {
  const gate = (answer) => checkGate(async () => answer, 'x', {})
  assert.deepEqual(await gate({ open: true }), { open: true })
  assert.deepEqual(await gate({ open: false, reason: 'no_record' }), { open: false, message: 'Finish the HLD first', unpassed: true })
  assert.deepEqual(await gate({ open: false, reason: 'design_changed' }), { open: false, message: 'Your design changed: Submit for HLD again', unpassed: true })
  assert.equal((await gate({ open: false, reason: 'new', message: 'Say this' })).message, 'Say this')
})

// Why both sides: a lost connection must not lock a reader out, and a refusal must not be hidden
test('the gate opens when nobody answers and shows the words of a refusal', async () => {
  const failing = (error) => checkGate(async () => Promise.reject(error), 'x', {})
  for (const status of [0, 500, 503, undefined]) assert.deepEqual(await failing({ status, message: 'down' }), { open: true })
  assert.deepEqual(await failing({ status: 401, message: 'Sign in again.' }), { open: false, message: 'Sign in again.' })
  assert.deepEqual(await failing({ status: 429, message: 'Too many tries.' }), { open: false, message: 'Too many tries.' })
})

// Why end to end with local.js: a visitor has no server to ask
test('the browser\'s own gate answers in these words for a visitor', async () => {
  globalThis.localStorage = fakeStorage()
  const local = await import('../src/backend/local.js')
  const drawing = { parts: [], arrows: [] }
  assert.equal((await checkGate(local.askLldGate, 'ticket-booking', drawing)).message, 'Finish the HLD first')
  localStorage.setItem('syscode.v1.solved', JSON.stringify({ 'ticket-booking': new Date().toISOString() }))
  assert.deepEqual(await checkGate(local.askLldGate, 'ticket-booking', drawing), { open: true })
  localStorage.setItem('syscode.v1.passed.ticket-booking', JSON.stringify(['other']))
  assert.equal((await checkGate(local.askLldGate, 'ticket-booking', drawing)).message, 'Your design changed: Submit for HLD again')
})

// Why: state must never rest on colour, and normal typing must not look like a fault
test('a file says in words that it is not saved, too big or wrong, and only then', async () => {
  const { aboutFile, differWords, fileState, saveWords, syntaxOf } = await import('../src/code/rows.js')
  const path = 'lld/n1/a.py'
  const at = (patch) => ({ files: { files: { [path]: 'new' } }, saved: { files: { [path]: 'old' } }, status: 'unsaved', reason: '', ...patch })
  // the wait before a save is not worth a word on every file
  assert.equal(fileState(path, at(), []), '')
  assert.equal(saveWords(at()), 'Saving')
  assert.equal(fileState(path, at({ reason: 'No connection.' }), []), 'Not saved')
  assert.equal(saveWords(at({ reason: 'No connection.' })), 'Not saved')
  assert.equal(fileState(path, at({ status: 'conflict' }), []), 'Not saved')
  assert.equal(fileState(path, at({ files: { files: { [path]: 'x'.repeat(21 * 1024) } } }), []), 'Too big to save')
  assert.equal(fileState(path, at({ saved: { files: { [path]: 'new' } } }), [{ path, line: 1 }]), 'Has an error')
  assert.deepEqual(['a.py', 'a.yaml', 'a.sql', 'a.cql'].map((name) => syntaxOf(`lld/n1/${name}`)), ['python', 'yaml', 'sql', 'sql'])
  assert.equal(syntaxOf('main.py'), 'python')
  assert.match(aboutFile('lld/own/h.py'), /Your own file/)
  assert.match(aboutFile('lld/n9/gone.py'), /not in the design/)
  assert.equal(differWords(['lld/n1/a.py', 'descriptions']), 'Different: a.py, descriptions.')
})

// Why: each part of a drawing that runs must have its file, and be listed with its words on the canvas
test('every part of a solution gets a file and the words the canvas shows', async () => {
  const { ensureFiles, planFiles } = await import('../../frontend/src/judge2/lld/model.js')
  const { toDesign } = await import('../../frontend/src/judge2/hld/design.js')
  const { drawingNotes } = await import('../../frontend/src/judge2/lld/vendor/lld-page.js')
  const { catalog } = await import('../src/canvas/catalog.js')
  const { partWords } = await import('../src/code/rows.js')
  const { default: solution } = await import('../src/data/solutions/ticket-booking.js')
  const { default: description } = await import('../src/data/statements/ticket-booking.js')
  const { default: data } = await import('../src/data/lld/ticket-booking.js')
  const design = toDesign(solution.doc, catalog, { endpoints: description.endpoints })
  const files = ensureFiles({ language: 'python', files: {}, notes: {} }, solution.doc, catalog.blockOf, design, data.problem, drawingNotes)
  const plan = planFiles(solution.doc, catalog.blockOf, files)
  const words = partWords(solution.doc, { description })
  // the files are named after the labels, which are the plain names of the Solutions tab
  assert.deepEqual(plan.parts.map((p) => p.name), ['load_balancer.yaml', 'booking_server.py', 'bookings_database.sql'])
  assert.deepEqual(plan.parts.map((p) => words.get(p.node.id).words), ['Load balancer, x3', 'Booking server, x60', 'Bookings database, 3 shards, +2 replicas'])
})

// Why: a changed number of copies closed LLD until a Submit. The check must open it for a passing drawing only, and record no Submit
test('a changed drawing is checked for LLD without a Submit', async () => {
  globalThis.localStorage = fakeStorage()
  const local = await import('../src/backend/local.js')
  const drawing = (n) => ({ parts: [{ id: 'n1', kind: 'server', sizes: { copies: n } }], arrows: [] })
  localStorage.setItem('syscode.v1.solved', JSON.stringify({ x: new Date().toISOString() }))
  localStorage.setItem('syscode.v1.passed.x', JSON.stringify(['old']))
  local.useJudge(async (_, design) => ({ result: { verdict: design.parts[0].sizes.copies > 2 ? 'design_accepted' : 'does_not_scale' }, brief: {} }))
  await local.recheckHld('x', drawing(1))
  assert.equal((await local.askLldGate('x', drawing(1))).reason, 'design_changed')
  await local.recheckHld('x', drawing(3))
  assert.deepEqual(await local.askLldGate('x', drawing(3)), { open: true })
  assert.deepEqual([localStorage.getItem('syscode.v1.subs.x'), localStorage.getItem('syscode.v1.activity')], [null, null])

  // the result is shown as its own kind, and an account, which has no such door, keeps the button
  const { createJudging } = await import('../src/judge/judging.js')
  const judging = createJudging({ backend: local, runner: { stop() {} }, onSubmitted: () => assert.fail('a check is no Submit') })
  await judging.recheck('x', drawing(3))
  assert.deepEqual([judging.getState().outcome.kind, judging.getState().submits], ['check', 0])
  // a kind without its own count would be stamped "Check NaN"
  assert.equal(judging.getState().outcome.stamp.n, 1)
  const { createRemote } = await import('../src/backend/remote.js')
  assert.equal(createRemote({ request: async () => ({}), user: { id: 'u' } }).recheckHld, undefined)
})

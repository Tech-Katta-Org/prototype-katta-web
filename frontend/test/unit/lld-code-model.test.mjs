// The code screen's rules (src/judge2/lld): how files are named and kept, the judge's input, the "Go for LLD" gate, the result's shapes and the worker's limits.
import test from 'node:test'
import assert from 'node:assert/strict'
import { LLD_PATH_REGEX, normaliseFiles } from '../../src/problem/files.js'
import { ensureFiles, judgeInput, planFiles, saveProblem, sizeLine, stemFor } from '../../src/judge2/lld/model.js'
import { displayName, parsePath, retireFiles } from '../../src/judge2/lld/paths.js'
import { DESIGN_CHANGED, designNote, drawingHash, readPassed, rememberPassed } from '../../src/judge2/lld/gate.js'
import { countText, sortedTests, stageStates, stepsOf } from '../../src/judge2/lld/view.js'
import { createLldRunner } from '../../src/judge2/lld/runner.js'

const problem = { slug: 'demo', endpoints: [{ title: 'Open a link', method: 'GET', path: '/links/{code}', request: { path_params: { code: { type: 'string' } } }, response: { status: 200 } }] }
const blockOf = (c) => c
const node = (id, component, label) => ({ id, component, label })
const doc = { nodes: [node('n1', 'client'), node('n2', 'server', 'Link server'), node('n3', 'sql-database', 'Links DB'), node('n4', 'monitoring')] }
const drawing = {
  parts: [{ id: 'n1', kind: 'client', caller: 'phone' }, { id: 'n2', kind: 'server', sizes: { copies: 2 }, serves: ['GET /links/{code}'] }, { id: 'n3', kind: 'sql-database', sizes: { replicas: 1 }, zone: 'zone-a' }, { id: 'n4', kind: 'monitoring' }],
  arrows: [{ from: 'n1', to: 'n2' }, { from: 'n2', to: 'n3' }, { from: 'n2', to: 'n4' }],
}
const empty = { language: 'python', files: {}, notes: {} }
const made = () => ensureFiles(empty, doc, blockOf, drawing, problem)

// Why: a path the server refuses is dropped from the save without a word, and the reader's code would be gone on reload
test('every part with a simulator gets one file, stored under a path the server accepts, shown by its part\'s name', () => {
  const files = made()
  const paths = Object.keys(files.files)
  assert.deepEqual(paths.map(displayName), ['link_server.py', 'links_db.sql'])
  assert.deepEqual(paths, ['lld/n2/link_server.py', 'lld/n3/links_db.sql'])
  // reading the saved copy back must keep them, or a reload would lose the code
  assert.deepEqual(normaliseFiles(files).files, files.files)
  for (const path of paths) assert.match(path, LLD_PATH_REGEX)
  assert.deepEqual(planFiles(doc, blockOf, files).skipped.map((s) => s.block), ['monitoring'])
})

test('nothing missing means the same object, so opening the screen again does not dirty the workspace', () => {
  const files = made()
  assert.equal(ensureFiles(files, doc, blockOf, drawing, problem), files)
})

// Why: 21 section 4: renaming a part keeps its file, and old code is never converted or dropped
test('a renamed part keeps its file; a removed part\'s file is "unused"; the old judge\'s files are "old" and untouched', () => {
  const files = made()
  files.files['order_service.py'] = 'old code'
  const renamed = { nodes: doc.nodes.map((n) => (n.id === 'n2' ? { ...n, label: 'Other name' } : n)) }
  assert.equal(ensureFiles(files, renamed, blockOf, drawing, problem), files)
  const removed = { nodes: doc.nodes.filter((n) => n.id !== 'n3') }
  const plan = planFiles(removed, blockOf, files)
  assert.deepEqual(plan.unused.map(displayName), ['links_db.sql'])
  assert.deepEqual(plan.old, ['order_service.py'])
  assert.equal(files.files['order_service.py'], 'old code')
})

// Why: the canvas gives a removed part's id to the next part, which must not open the removed part's code
test('a new part on a reused id gets a new file and the old one stays, unused', () => {
  const files = made()
  const moved = retireFiles(files, ['n2'])
  const paths = Object.keys(moved.files)
  for (const path of paths) assert.match(path, LLD_PATH_REGEX)
  assert.equal(paths.filter((p) => parsePath(p).retired).length, 1)
  const again = ensureFiles(moved, doc, blockOf, drawing, problem)
  assert.deepEqual(planFiles(doc, blockOf, again).unused.map(displayName), ['link_server.py'])
  assert.equal(retireFiles(files, ['n9']), files)
})

test('a part\'s name in code comes from its label, is unique and never hides a module or main.py', () => {
  assert.equal(stemFor('Links DB!', 'sql-database', new Set()), 'links_db')
  assert.equal(stemFor('main', 'server', new Set()), 'main_2')
  assert.equal(stemFor('9 lives', 'server', new Set()), 'server_9_lives')
  assert.equal(stemFor('', 'cache', new Set(['cache'])), 'cache_2')
})

test('the judge gets the drawing with each part under its file\'s name, its sizes and zone, and without parts that have no simulator', () => {
  const files = made()
  const input = judgeInput(planFiles(doc, blockOf, files), drawing, files)
  assert.deepEqual(input.canvas.parts, [
    { id: 'client_n1', kind: 'client', caller: 'phone' },
    { id: 'link_server', kind: 'server', file: 'link_server.py', sizes: { copies: 2 } },
    { id: 'links_db', kind: 'sql-database', file: 'links_db.sql', sizes: { replicas: 1 }, zone: 'zone-a' },
  ])
  assert.deepEqual(input.canvas.arrows, [{ from: 'client_n1', to: 'link_server' }, { from: 'link_server', to: 'links_db' }])
  assert.deepEqual(Object.keys(input.files), ['link_server.py', 'links_db.sql'])
  assert.equal(sizeLine(drawing, 'n3'), '1 replica · zone a')
})

// Why: a reader's queue, topic and schedule settings come from their arrows, never from a second place to type them
test('a worker reads the queue with an arrow to it, and a function is triggered by what points at it', () => {
  const d = { nodes: [node('a', 'queue', 'jobs'), node('b', 'worker', 'writer'), node('c', 'function', 'on_tick'), node('d', 'scheduler', 'clock')] }
  const w = { parts: [{ id: 'a', kind: 'queue' }, { id: 'b', kind: 'worker' }, { id: 'c', kind: 'function' }, { id: 'd', kind: 'scheduler' }], arrows: [{ from: 'a', to: 'b' }, { from: 'd', to: 'c' }] }
  const files = ensureFiles(empty, d, blockOf, w, problem)
  const parts = judgeInput(planFiles(d, blockOf, files), w, files).canvas.parts
  assert.deepEqual(parts.find((p) => p.id === 'writer').settings, { source: 'jobs' })
  assert.deepEqual(parts.find((p) => p.id === 'on_tick').settings, { trigger: 'schedule' })
})

test('a file over the server\'s size limit is named before a save drops it', () => {
  const files = made()
  assert.equal(saveProblem(files), null)
  const path = Object.keys(files.files)[0]
  assert.match(saveProblem({ ...files, files: { ...files.files, [path]: 'x'.repeat(21 * 1024) } }), /link_server\.py is over/)
})

const storage = () => {
  const map = new Map()
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) }
}

// Why: 21 section 2 step 10: the code screen opens for the drawing that passed, and says so when the drawing has changed since
test('the gate opens for the drawing that passed here and says the design changed for another', () => {
  const store = storage()
  rememberPassed(store, 'demo', 'u1', { hash: drawingHash(drawing), submissionId: 's1' })
  const passed = readPassed(store, 'demo', 'u1')
  const submission = { id: 's1', passed: true }
  assert.equal(designNote({ drawing, passed, submission }), null)
  const changed = { ...drawing, parts: drawing.parts.map((p) => (p.id === 'n2' ? { ...p, sizes: { copies: 3 } } : p)) }
  assert.equal(designNote({ drawing: changed, passed, submission }), DESIGN_CHANGED)
  // a later pass this browser never saw (another device): the page cannot know, so it opens
  assert.equal(designNote({ drawing: changed, passed, submission: { id: 's2', passed: true } }), null)
  assert.equal(designNote({ drawing: changed, passed: [], submission }), null)
  assert.deepEqual(readPassed(store, 'demo', 'u2'), [])
})

test('the hash ignores the order of parts, arrows and Serves, as the server\'s does', () => {
  const shuffled = { parts: [...drawing.parts].reverse(), arrows: [...drawing.arrows].reverse() }
  assert.equal(drawingHash(shuffled), drawingHash(drawing))
})

test('stages, counts and order of a result', () => {
  const result = { stage: null, results: [{ stage: 'response', status: 'pass' }, { stage: 'behaviour', status: 'fail' }, { stage: 'fault', status: 'skip' }] }
  assert.deepEqual([...stageStates(result).values()], ['pass', 'pass', 'pass', 'fail', 'none', 'none'])
  assert.equal(countText(result), '1 of 2 tests passed')
  assert.deepEqual(sortedTests(result.results).map((t) => t.status), ['fail', 'pass', 'skip'])
  assert.deepEqual([...stageStates({ stage: 'build', results: [] }).values()].slice(0, 2), ['fail', 'none'])
  assert.deepEqual(stepsOf({ traces: [{ hops: [{ part: 'main.py', copy: 1, operation: 'GET /x' }, { part: 'db', copy: 1 }], response: { status_code: 404 } }] })[0].path, 'main.py → db#1')
})

// A worker and timers driven by hand, so the limits are tested without a browser or a wait
const harness = () => {
  const workers = []
  const timers = []
  const loads = []
  const runner = createLldRunner({
    makeWorker: () => {
      const w = { sent: [], ended: false, postMessage: (m) => w.sent.push(m), terminate: () => (w.ended = true), say: (m) => w.onmessage({ data: m }) }
      workers.push(w)
      return w
    },
    boot: { t: 'boot' },
    onLoad: (l) => loads.push(l.state),
    setTimer: (fn) => timers.push(fn) - 1,
    clearTimer: (i) => (timers[i] = null),
  })
  return { runner, workers, timers, loads }
}

// Why: 21 section 12: a Run can be stopped and has a time limit, and the next one works
test('the time limit starts when the Run starts, ends the worker and starts a fresh one', async () => {
  const { runner, workers, timers } = harness()
  const call = runner.call({ t: 'run' })
  assert.equal(timers.length, 0, 'waiting for Python does not count')
  workers[0].say({ t: 'started', id: 1 })
  timers[0]()
  await assert.rejects(call, { kind: 'timeout' })
  assert.equal(workers[0].ended, true)
  assert.deepEqual(workers[1].sent, [{ t: 'boot' }])
})

test('Stop ends the running worker; a late message of the old one answers nothing', async () => {
  const { runner, workers } = harness()
  const call = runner.call({ t: 'run' })
  runner.stop()
  await assert.rejects(call, { kind: 'stopped' })
  const next = runner.call({ t: 'run' })
  workers[0].say({ t: 'done', id: 2, value: 'old' })
  workers[1].say({ t: 'done', id: 2, value: 'new' })
  assert.equal(await next, 'new')
})

test('a worker that cannot load Python fails the Run, and the next Run tries again', async () => {
  const { runner, workers, loads } = harness()
  const call = runner.call({ t: 'run' })
  workers[0].say({ t: 'failed', message: 'offline' })
  await assert.rejects(call, { kind: 'load' })
  assert.equal(loads.at(-1), 'failed')
  void runner.call({ t: 'run' }).catch(() => {})
  assert.equal(workers.length, 2)
  runner.dispose()
  assert.equal(workers[1].ended, true)
})

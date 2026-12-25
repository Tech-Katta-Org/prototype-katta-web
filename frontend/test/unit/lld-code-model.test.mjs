// The code screen's rules (src/judge2/lld): how files are named and kept, the judge's input, the "Go for LLD" gate, the result's shapes and the worker's limits.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { filesFingerprint, LLD_PATH_REGEX, normaliseFiles } from '../../src/problem/files.js'
import { planLoad } from '../../src/autosave.js'
import { addOwnFile, deleteFile, deleteQuestion, ensureFiles, JUDGE_MODULES, ownNameProblem, renameOwnFile, followDrawing, judgeInput, planFiles, readOnlyFile, saveProblem, sizeLine, startingTexts, stemFor, submitProblem } from '../../src/judge2/lld/model.js'
import { startingFile } from '../../src/judge2/lld/notes.js'
import { fromProblemLine, headerOf, limitLine } from '../../src/judge2/lld/header.js'
import { codeIds, displayName, nodeKey, ownPath } from '../../src/judge2/lld/paths.js'
import { isStale, printOf, sentOf } from '../../src/judge2/lld/sent.js'
import { API_DIR, skipNoApi } from '../helpers.mjs'
import { addNode, keepIds } from '../../src/canvas/doc.js'
import * as hist from '../../src/canvas/history.js'
import { MAIN, mainAnswer, mainFailure, wantsMain } from '../../src/judge2/lld/mainpy.js'
import { DESIGN_CHANGED, designNote, drawingHash, readPassed, rememberPassed } from '../../src/judge2/lld/gate.js'
import { countText, sortedTests, stageStates, stepsOf } from '../../src/judge2/lld/view.js'
import { createLldRunner } from '../../src/judge2/lld/runner.js'
import { stopText } from '../../src/judge2/lld/stopText.js'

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

// Why: a reader's code must never be lost or shown as another part's: delete a part, add one, undo twice
test('a removed part\'s id is not given out while its code is saved, so undo finds the code where it was', () => {
  const files = made()
  const start = { ...doc, groups: [], edges: [] }
  const removed = { ...start, nodes: start.nodes.filter((n) => n.id !== 'n2') }
  let history = hist.record(hist.emptyHistory(), start)
  keepIds(codeIds(files))
  const added = addNode(removed, 'server', [0, 0])
  keepIds(new Set())
  assert.equal(added.id, 'n5')
  history = hist.record(history, removed)
  const withNew = ensureFiles(files, added.doc, blockOf, drawing, problem)
  // the new part has a file of its own, and the removed one's waits, unused
  assert.deepEqual(planFiles(added.doc, blockOf, withNew).unused, ['lld/n2/link_server.py'])
  const once = hist.undo(history, added.doc)
  const twice = hist.undo(once.history, once.doc)
  const plan = planFiles(twice.doc, blockOf, withNew)
  assert.equal(plan.parts.find((p) => p.node.id === 'n2').path, 'lld/n2/link_server.py')
  assert.equal(withNew.files['lld/n2/link_server.py'], files.files['lld/n2/link_server.py'])
})

// Why: the rule above holds only if the problem page tells the canvas which ids have code
test('the problem page keeps the ids with code', () => {
  assert.match(readFileSync(new URL('../../src/problem/ProblemPage.jsx', import.meta.url), 'utf8'), /keepIds\(useMemo\(\(\) => codeIds\(ws\.files\)/)
})

test('a part\'s name in code comes from its label, is unique and never hides a module or main.py', () => {
  assert.equal(stemFor('Links DB!', 'sql-database', new Set()), 'links_db')
  assert.equal(stemFor('main', 'server', new Set()), 'main_2')
  assert.equal(stemFor('9 lives', 'server', new Set()), 'server_9_lives')
  assert.equal(stemFor('', 'cache', new Set(['cache'])), 'cache_2')
  // some services allow no `_`, so two names must differ without it too
  assert.equal(stemFor('links2', 'key-value-store', new Set(['links_2'])), 'links2_2')
  // a Python word, a name the starting text defines or a client of katta would give a file that does not build
  for (const word of ['class', 'router', 'sql', 'redis', 'queue', 'stream', 'topic', 'kv', 'docs', 'cql', 'blob', 'search', 'http', 'list', 'str', 'func', 'exceptions']) {
    assert.equal(stemFor(word, 'server', new Set()), `${word}_2`, word)
  }
})

test('the judge gets the drawing with each part under its file\'s name, its sizes and zone, and without parts that have no simulator', () => {
  const files = made()
  const input = judgeInput(planFiles(doc, blockOf, files), drawing, files)
  assert.deepEqual(input.canvas.parts, [
    { id: 'client_n1', kind: 'client', caller: 'phone' },
    // Why the component: it says which cloud a part is, which the judge's cloud libraries read
    { id: 'link_server', kind: 'server', component: 'server', file: 'link_server.py', sizes: { copies: 2 } },
    { id: 'links_db', kind: 'sql-database', component: 'sql-database', file: 'links_db.sql', sizes: { replicas: 1 }, zone: 'zone-a' },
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

// Why: without a source the judge has no event mapping for the function and never runs it
test('a queue-fed function is told which queue it reads', () => {
  const d = { nodes: [node('a', 'queue', 'jobs'), node('b', 'function', 'on_job')] }
  const w = { parts: [{ id: 'a', kind: 'queue' }, { id: 'b', kind: 'function' }], arrows: [{ from: 'a', to: 'b' }] }
  const files = ensureFiles(empty, d, blockOf, w, problem)
  assert.deepEqual(judgeInput(planFiles(d, blockOf, files), w, files).canvas.parts.find((p) => p.id === 'on_job').settings, { trigger: 'queue', source: 'jobs' })
})

// ---- main.py ----

// Why: a part added on the design screen has no file yet when the screen comes back, so main.py cannot be asked for at that moment
test('main.py is asked for again once every part has its file', () => {
  assert.equal(MAIN, 'main.py')
  const held = mainAnswer({ ok: true, text: 'old' }, 'one part')
  const now = { shown: true, main: held, key: 'two parts' }
  assert.equal(wantsMain({ ...now, complete: false }), false)
  assert.equal(wantsMain({ ...now, complete: true }), true)
  assert.equal(wantsMain({ ...now, complete: true, shown: false }), false)
  assert.equal(wantsMain({ ...now, complete: true, key: 'one part' }), false)
})

test('after Stop or the time limit main.py is asked again; a failure is shown and not asked in a loop', async () => {
  const workers = []
  const runner = createLldRunner({ makeWorker: () => { const w = { postMessage() {}, terminate() {} }; workers.push(w); return w }, boot: { t: 'boot' } })
  const asked = runner.call({ t: 'main' }).then(() => null, (err) => mainFailure(err, 'k'))
  runner.stop()
  const after = await asked
  assert.equal(after, null)
  assert.equal(wantsMain({ shown: true, complete: true, main: after, key: 'k' }), true)
  assert.equal(mainFailure({ kind: 'timeout' }, 'k'), null)
  const broken = mainFailure({ kind: 'load', message: 'no Python' }, 'k')
  assert.match(broken.error, /no Python/)
  assert.equal(wantsMain({ shown: true, complete: true, main: broken, key: 'k' }), false)
  runner.dispose()
})

test('a file over the server\'s size limit is named before a save drops it', () => {
  const files = made()
  assert.equal(saveProblem(files), null)
  const path = Object.keys(files.files)[0]
  assert.match(saveProblem({ ...files, files: { ...files.files, [path]: 'x'.repeat(21 * 1024) } }), /link_server\.py is over/)
})

// Why: unused and old files are saved but never sent, so they may block a save (which deleting one frees) and never a Submit
test('files that are not sent do not block Submit, and the advice for too many files is to delete some', () => {
  const extra = Object.fromEntries(Array.from({ length: 41 }, (_, i) => [`old_${i}.py`, 'x']))
  const files = { language: 'python', files: { ...extra, 'huge.py': 'x'.repeat(21 * 1024) }, notes: {} }
  assert.match(saveProblem(files), /Delete files under Your files, Unused files or Old files/)
  const input = { canvas: { parts: [], arrows: [] }, files: { 'link_server.py': 'x' } }
  assert.equal(submitProblem(input), null)
  assert.match(submitProblem({ ...input, files: { 'link_server.py': 'x'.repeat(21 * 1024) } }), /link_server\.py is over/)
})

// Why: a deleted file must not return through the next save or the draft on this device, and its part id is free only when nothing of it is left
test('a deleted file stays deleted, and its part id is reused only when nothing of it remains', () => {
  const files = { language: 'python', files: { 'lld/n9/a.py': 'a', 'lld/n9/b.yaml': 'b', 'main_old.py': 'o' }, notes: { n9: 'about it' } }
  const doc = { nodes: [], groups: [], edges: [] }
  const one = deleteFile(files, 'lld/n9/a.py', doc)
  assert.deepEqual(one.notes, { n9: 'about it' })
  assert.equal(codeIds(one).has('n9'), true)
  const none = deleteFile(deleteFile(one, 'lld/n9/b.yaml', doc), 'main_old.py', doc)
  assert.deepEqual([none.files, none.notes, codeIds(none).has('n9')], [{}, {}, false])
  // Why a part still on the canvas keeps its note: only its stray file was deleted
  assert.deepEqual(deleteFile({ ...files, files: { 'lld/n9/b.yaml': 'b' } }, 'lld/n9/b.yaml', { nodes: [{ id: 'n9' }] }).notes, { n9: 'about it' })
  // the draft written after the delete wins over the server's older copy, so the next save removes it there too
  const plan = planLoad({
    local: { value: { files: normaliseFiles(JSON.parse(JSON.stringify(none))) }, edited: { files: true }, versions: { files: 3 }, bases: { files: filesFingerprint(files) } },
    server: { files: { value: files, version: 3, empty: false } },
    serializers: { files: filesFingerprint },
  })
  assert.deepEqual([plan.files.action, plan.files.init.value.files], ['save-local', {}])
  assert.match(deleteQuestion('a.py'), /gone for good/)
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

// Why two services: the problem's one text must reach every stand-in the reader draws, as the API judge does it
const outDoc = { nodes: [node('n2', 'server', 'web'), node('n5', 'external-service', 'push'), node('n6', 'external-service', 'mail')] }
const outDrawing = { parts: [{ id: 'n2', kind: 'server' }, { id: 'n5', kind: 'external-service' }, { id: 'n6', kind: 'external-service' }], arrows: [{ from: 'n2', to: 'n5' }, { from: 'n2', to: 'n6' }] }
const PROVIDED = 'outside_service:\n  name: push_service\n'
const outMade = (files, outsideFile) => ensureFiles(files, outDoc, blockOf, outDrawing, problem, undefined, outsideFile)

// Why: the judge runs the problem's text whatever is sent, so a saved draft shown or sent would mislead the reader
test('the problem\'s outside service file wins over a saved draft, on every such part', () => {
  const draft = outMade(empty)
  draft.files['lld/n5/push.yaml'] = 'outside_service: { name: mine }\n'
  // the second part has no file yet, the first an edited one
  delete draft.files['lld/n6/mail.yaml']
  const files = outMade(draft, PROVIDED)
  assert.deepEqual([files.files['lld/n5/push.yaml'], files.files['lld/n6/mail.yaml']], [PROVIDED, PROVIDED])
  assert.equal(files.files['lld/n2/web.py'], draft.files['lld/n2/web.py'])
  // nothing left to do must not dirty the workspace on every change of the files
  assert.equal(outMade(files, PROVIDED), files)
  assert.equal(followDrawing(files, outDoc, blockOf, outDrawing, problem, undefined, PROVIDED), files)
  assert.equal(followDrawing(draft, outDoc, blockOf, outDrawing, problem, undefined, PROVIDED).files['lld/n5/push.yaml'], PROVIDED)
  // sent before the draft is written over, it is still the problem's text
  const plan = planFiles(outDoc, blockOf, { ...draft, files: files.files }, PROVIDED)
  const input = judgeInput(plan, outDrawing, { files: { ...files.files, 'lld/n5/push.yaml': 'mine' } })
  assert.deepEqual([input.files['push.yaml'], input.files['mail.yaml']], [PROVIDED, PROVIDED])
  const starting = startingTexts(plan.parts, outDrawing, problem)
  assert.equal(starting.textOf('n5'), PROVIDED)
})

// Why: typing or "Reset to template" in a file the judge ignores would look like a change that counts
test('the problem\'s file is read only and says so; no line claims the judge uses it for the rate', () => {
  const plan = planFiles(outDoc, blockOf, outMade(empty, PROVIDED), PROVIDED)
  const [web, push, mail] = plan.parts
  assert.deepEqual([web, push, mail].map(readOnlyFile), [false, true, true])
  assert.equal(readOnlyFile(undefined), true)
  assert.equal(fromProblemLine(push), 'From the problem, read only. Read it to see how to call the service.')
  assert.equal(fromProblemLine(web), null)
  const catalog = { propsOf: () => [{ key: 'rateLimit', default: 10 }] }
  assert.equal(limitLine(push, PROVIDED, catalog, 20000), null)
})

// Why: most problems set no file, and their readers still write it
test('without the problem\'s file the outside service file is the reader\'s, as before', () => {
  const files = outMade(empty)
  assert.match(files.files['lld/n5/push.yaml'], /GET \/status/)
  files.files['lld/n5/push.yaml'] = 'edited'
  assert.equal(outMade(files), files)
  const push = planFiles(outDoc, blockOf, files).parts[1]
  assert.equal(readOnlyFile(push), false)
  assert.equal(fromProblemLine(push), null)
  const catalog = { propsOf: () => [{ key: 'rateLimit', default: 10 }] }
  assert.match(limitLine(push, 'edited', catalog), /The code judge uses the file/)
  // a rate set by the problem alone: the file is editable, but the claim about it would be false
  assert.equal(limitLine(push, 'edited', catalog, 20000), null)
})

// Why: "Rate limit: none" above a file that says 20,000 a second makes the reader doubt both
test('the settings strip leaves the rate of the problem\'s service to its file', () => {
  const plan = planFiles(outDoc, blockOf, outMade(empty, PROVIDED), PROVIDED)
  const catalog = { propsOf: () => [{ key: 'rateLimit', title: 'Rate limit (0 = none)', kind: 'int', default: 0 }], byId: new Map(), providerTitle: new Map() }
  const doc = { ...outDoc, groups: [], edges: [] }
  const strip = (p) => headerOf({ part: p, plan, doc, drawing: outDrawing, catalog }).other
  assert.deepEqual(strip(plan.parts[1]), ['Rate limit: set by the problem, see the file'])
  assert.match(strip({ ...plan.parts[1], fixed: undefined })[0], /: none /)
})

// ---- the reader's own files (helper modules of no part) ----

const withOwn = () => addOwnFile(made(), 'booking_domain')

// Why: the file must be saved by the server as it is, listed apart, and never offered as "unused"
test('an own file is stored under a path the server accepts and listed as the reader\'s own', () => {
  const files = withOwn()
  assert.match(ownPath('booking_domain'), LLD_PATH_REGEX)
  assert.deepEqual(normaliseFiles(files).files, files.files)
  const plan = planFiles(doc, blockOf, files)
  assert.deepEqual(plan.own, ['lld/own/booking_domain.py'])
  assert.deepEqual(plan.unused, [])
  assert.equal(files.files['lld/own/booking_domain.py'], '# Import this in a part\'s file, for example: from booking_domain import BookingDomain\n')
  assert.equal(readOnlyFile(undefined, 'lld/own/booking_domain.py'), false)
  assert.equal(readOnlyFile(undefined, 'lld/n9/gone.py'), true)
  // the folder is no node's: a node of that id is hashed away from it, and it reserves no id
  assert.notEqual(nodeKey('own'), 'own')
  assert.deepEqual([...codeIds(files)].sort(), ['n2', 'n3'])
})

// Why: Run, a sent request and Submit all send this, and the server takes no canvas part for a helper
test('the judge is given an own file under its plain name, outside the canvas and the names', () => {
  const files = withOwn()
  const input = judgeInput(planFiles(doc, blockOf, files), drawing, files)
  assert.equal(input.files['booking_domain.py'], files.files['lld/own/booking_domain.py'])
  assert.equal(input.paths['booking_domain.py'], 'lld/own/booking_domain.py')
  assert.ok(!JSON.stringify([input.canvas, input.names]).includes('booking_domain'))
})

// Why: an error from a missing import must be marked old once the file is there, and again after a rename or delete
test('a result is old once an own file is added, changed, renamed or deleted', () => {
  const inputOf = (files) => judgeInput(planFiles(doc, blockOf, files), drawing, files)
  const before = made()
  const sent = sentOf(inputOf(before))
  const after = withOwn()
  assert.equal(isStale(sent, before, sent.canvas), false)
  assert.equal(isStale(sent, after, sent.canvas), true)
  const given = sentOf(inputOf(after))
  assert.equal(isStale(given, after, given.canvas), false)
  assert.notEqual(printOf(given), printOf(sent))
  assert.equal(isStale(given, renameOwnFile(after, 'lld/own/booking_domain.py', 'domain'), given.canvas), true)
  assert.equal(isStale(given, deleteFile(after, 'lld/own/booking_domain.py', doc), given.canvas), true)
})

test('an own file\'s name is checked, and each refusal says why', () => {
  const files = withOwn()
  const plan = planFiles(doc, blockOf, files)
  const say = (name, except) => ownNameProblem(name, plan, files, except)
  // why these pass: good file names, though a part may not be called them
  for (const good of ['store', 'store.py', ' rules_2 ', 'handler', 'client', 'router', 'body', 'a'.repeat(41)]) assert.equal(say(good), null, good)
  assert.equal(say(''), 'Give the file a name.')
  for (const bad of ['Booking', '2x', '_x', 'a-b', 'a.yaml', 'a/b']) assert.match(say(bad), /lower case letters/, bad)
  assert.match(say('a'.repeat(42)), /41 characters/)
  assert.match(say('main'), /front door/)
  assert.match(say('class'), /word of Python/)
  assert.match(say('json'), /module your code can import/)
  // a part's stem, whatever the extension
  assert.match(say('link_server'), /A part's file/)
  assert.match(say('links_db'), /A part's file/)
  assert.equal(say('booking_domain.py'), 'You already have booking_domain.py.')
  // renaming a file to its own name is no clash
  assert.equal(say('booking_domain', 'lld/own/booking_domain.py'), null)
  const full = { ...files, files: { ...files.files } }
  for (let i = 0; Object.keys(full.files).length < 40; i += 1) full.files[`lld/own/f${i}.py`] = ''
  assert.match(ownNameProblem('store', plan, full), /Too many files to save \(40 of 40\)/)
  // a rename adds no file, so the limit does not stop it
  assert.equal(ownNameProblem('store', plan, full, 'lld/own/f0.py'), null)
})

// Why: a part named "Booking domain" made later must not take the helper's module name, and changing the parts keeps the helper
test('a new part steps around an own file\'s name, and the own file stays', () => {
  const files = withOwn()
  const more = { nodes: [...doc.nodes, node('n5', 'server', 'Booking domain')] }
  const next = ensureFiles(files, more, blockOf, drawing, problem)
  assert.ok(Object.hasOwn(next.files, 'lld/n5/booking_domain_2.py'))
  assert.equal(next.files['lld/own/booking_domain.py'], files.files['lld/own/booking_domain.py'])
})

test('rename keeps the text, delete removes only that file and no note', () => {
  const files = { ...withOwn(), notes: { n2: 'kept' } }
  const renamed = renameOwnFile(files, 'lld/own/booking_domain.py', 'domain')
  assert.equal(renamed.files['lld/own/domain.py'], files.files['lld/own/booking_domain.py'])
  assert.ok(!Object.hasOwn(renamed.files, 'lld/own/booking_domain.py'))
  const gone = deleteFile(files, 'lld/own/booking_domain.py', doc)
  assert.deepEqual(gone, { ...made(), notes: { n2: 'kept' } })
})

// Why: a module added to the judge's allow list must be refused as a file name here too. Read from the API's source, as the list lives there
test('every module the judge lets code import is refused as an own file\'s name', { skip: skipNoApi }, () => {
  const read = (file) => readFileSync(`${API_DIR}/backend/judge2/lld/runtime/katta/sandbox/${file}`, 'utf8')
  const found = [...read('imports.py').matchAll(/mods\["([a-z0-9_]+)[."]/g), ...read('rules.py').matchAll(/CLOUD_MODULES\[?f?(?: = \{)?"([a-z0-9_]+)\./g)].map((m) => m[1])
  assert.ok(found.includes('json') && found.includes('katta'), 'the allow list is no longer written as this test reads it')
  assert.deepEqual(found.filter((name) => !name.startsWith('_') && !JUDGE_MODULES.has(name)), [])
})

// Why: slow but honest code must get its answer, and a run that is ended must say which test it was at
test('each test restarts the limit, up to a hard end, and a time limit says where the run was', async () => {
  const timers = []
  let clock = 0
  const workers = []
  const runner = createLldRunner({
    makeWorker: () => {
      const w = { postMessage() {}, terminate() {}, say: (m) => w.onmessage({ data: m }) }
      workers.push(w)
      return w
    },
    boot: { t: 'boot' },
    setTimer: (fn, ms) => timers.push({ fn, ms }) - 1,
    clearTimer: () => {},
    now: () => clock,
  })
  const heard = []
  const call = runner.call({ t: 'run' }, (at) => heard.push(at.done))
  workers[0].say({ t: 'started', id: 1 })
  assert.equal(timers.at(-1).ms, 30000)
  clock = 25000
  workers[0].say({ t: 'step', id: 1, done: 4, total: 9, title: 'A', endpoint: 'GET /a', error: null })
  assert.equal(timers.at(-1).ms, 30000)
  clock = 80000
  workers[0].say({ t: 'step', id: 1, done: 5, total: 9, title: 'B', endpoint: 'GET /b', error: { kind: 'TypeError', message: 'boom', file: 'w.py', line: 3 } })
  assert.equal(timers.at(-1).ms, 10000)
  assert.deepEqual(heard, [4, 5])
  timers.at(-1).fn()
  const err = await call.catch((e) => e)
  assert.equal(err.hard, true)
  const said = stopText(err)
  assert.match(said, /after 90 seconds.*"B" \(GET \/b\), after 5 of 9 tests.*w\.py line 3: TypeError: boom/)
  assert.match(stopText({ at: err.at }), /no test finished for 30 seconds/)
  // Why a Submit waits longer for one test: it runs the slower hidden ones
  runner.call({ t: 'submit' }).catch(() => {})
  workers[1].say({ t: 'started', id: 2 })
  assert.equal(timers.at(-1).ms, 60000)
  runner.dispose()
})

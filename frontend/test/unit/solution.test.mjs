// The rules behind the Solution tab (API-DESIGN 3.1.2): when it is offered, how long a problem has been open, whether Copy to Canvas asks first, how one Ctrl+Z undoes a copy that replaced
// the canvas AND the files, the snapshot of the replaced design, and the honest mark that travels with Submit. No browser and no server: storage and the clock are passed in.
import test from 'node:test'
import assert from 'node:assert/strict'
import { emptyDoc, normalise } from '../../src/canvas/doc.js'
import * as hist from '../../src/canvas/history.js'
import { emptyFiles } from '../../src/problem/files.js'
import { purgeUserRecords, readLocal } from '../../src/problem/local.js'
import { submissionBody } from '../../src/problem/submit.js'
import {
  UNLOCK_AFTER_MS, clearSnapshot, createOpenTimer, designDiffers, earlyFromSearch, filesToRedo, filesToUndo, linkCopy, lockOf, planReplace, readOpenMs, readSnapshot, remainingText, viewOnly, writeOpenMs, writeSnapshot,
} from '../../src/problem/solution.js'

// a minimal localStorage stand-in with the surface the modules use
const fakeStorage = (entries = {}) => {
  const map = new Map(Object.entries(entries))
  return {
    get length() { return map.size },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    keys: () => [...map.keys()],
  }
}
const MIN = 60 * 1000

// ---- when the solution is offered ----

// Intent: the order of the checks is the rule: no sign-in beats everything, then any one of the three ways in (submitted, 20 minutes, asked anyway), else locked
test('lockOf: signed out is signin whatever else is true; a submission, 20 minutes or "show anyway" unlock; otherwise locked', () => {
  assert.equal(lockOf({ signedIn: false, submitted: true, openMs: 99 * MIN, early: true }).state, 'signin')
  assert.equal(lockOf({ signedIn: true, submitted: false, openMs: 0 }).state, 'locked')
  assert.equal(lockOf({ signedIn: true, submitted: true, openMs: 0 }).state, 'unlocked')
  assert.equal(lockOf({ signedIn: true, submitted: false, openMs: 0, early: true }).state, 'unlocked')
  assert.equal(lockOf({ signedIn: true, submitted: false, openMs: UNLOCK_AFTER_MS }).state, 'unlocked')
})

// Intent: exactly 20 minutes in total opens it, one millisecond less does not; the time left is what the locked view says
test('lockOf: 20 minutes is the line, and remainingMs counts down to it', () => {
  assert.equal(UNLOCK_AFTER_MS, 20 * MIN)
  const just = lockOf({ signedIn: true, submitted: false, openMs: UNLOCK_AFTER_MS - 1 })
  assert.equal(just.state, 'locked')
  assert.equal(just.remainingMs, 1)
  assert.equal(lockOf({ signedIn: true, submitted: false, openMs: 5 * MIN }).remainingMs, 15 * MIN)
  assert.equal(lockOf({ signedIn: true, submitted: false, openMs: 30 * MIN }).remainingMs, 0)
})

// Intent: while the submissions list is still loading the answer is not known: the tab waits, it does not flash "locked" at a reader who has submitted. A known submission still wins at once.
test('lockOf: an unknown submission state (null) is "checking" until another way in applies', () => {
  assert.equal(lockOf({ signedIn: true, submitted: null, openMs: 0 }).state, 'checking')
  assert.equal(lockOf({ signedIn: true, submitted: null, openMs: UNLOCK_AFTER_MS }).state, 'unlocked')
  assert.equal(lockOf({ signedIn: true, submitted: null, openMs: 0, early: true }).state, 'unlocked')
})

// Intent: ?early=1 and nothing else skips the timer
test('earlyFromSearch reads ?early=1 and nothing else', () => {
  assert.equal(earlyFromSearch('?early=1'), true)
  assert.equal(earlyFromSearch('?a=b&early=1'), true)
  for (const s of ['', '?early=0', '?early=true', '?early=', '?other=1', undefined, null]) assert.equal(earlyFromSearch(s), false, String(s))
})

test('remainingText says minutes and never a countdown in seconds', () => {
  assert.equal(remainingText(0.5 * MIN), 'less than a minute')
  assert.equal(remainingText(1 * MIN), 'less than a minute')
  assert.equal(remainingText(14.2 * MIN), 'about 15 minutes')
  assert.equal(remainingText(20 * MIN), 'about 20 minutes')
})

// ---- how long the problem has been open ----

// Intent: the time is kept per problem and per reader in storage, adds up over visits, and a different reader on the same device starts from nothing
test('open time is stored per problem and per reader and adds up across visits', () => {
  const s = fakeStorage()
  assert.equal(readOpenMs('a', 'u1', s), 0)
  writeOpenMs('a', 'u1', 90000, s)
  assert.equal(readOpenMs('a', 'u1', s), 90000)
  assert.equal(readOpenMs('b', 'u1', s), 0, 'another problem')
  assert.equal(readOpenMs('a', 'u2', s), 0, 'another reader on the same device')
  let t = 0
  const first = createOpenTimer({ slug: 'a', userId: 'u1', storage: s, now: () => t, visible: () => true })
  t = 10000
  first.tick()
  const second = createOpenTimer({ slug: 'a', userId: 'u1', storage: s, now: () => t, visible: () => true })
  assert.equal(second.total(), 100000, 'a new visit starts from what was stored')
})

// Intent: only time on screen counts (a background tab left overnight is not trying), and a long sleep or pause adds one step at most, never the whole gap
test('the timer counts only while visible, at most one step per tick, and resume skips the hidden time', () => {
  const s = fakeStorage()
  let t = 0
  let visible = true
  const changes = []
  const timer = createOpenTimer({ slug: 'a', userId: 'u1', storage: s, now: () => t, visible: () => visible, maxStepMs: 15000, onChange: (n) => changes.push(n) })
  t = 5000
  timer.tick()
  assert.equal(timer.total(), 5000)
  visible = false
  t = 600000
  timer.tick()
  assert.equal(timer.total(), 5000, 'hidden: nothing is added')
  visible = true
  timer.resume()
  t = 603000
  timer.touch()
  timer.tick()
  assert.equal(timer.total(), 8000, 'after resume only the time since resume counts')
  t = 60 * MIN
  timer.touch()
  timer.tick()
  assert.equal(timer.total(), 23000, 'a long gap (a sleeping laptop) adds one step, not an hour')
  assert.equal(readOpenMs('a', 'u1', s), 23000, 'saved on every tick')
  assert.deepEqual(changes, [5000, 8000, 23000])
})

// Intent: a visible tab with no input for over a minute adds nothing, and a tick adds to what another tab stored instead of overwriting it
test('the timer skips idle time and adds to the stored value', () => {
  const s = fakeStorage()
  let t = 0
  const timer = createOpenTimer({ slug: 'a', userId: 'u1', storage: s, now: () => t, visible: () => true })
  t = 5000
  timer.tick()
  t = 90000
  timer.tick()
  assert.equal(timer.total(), 5000, 'no input for over 60 s: nothing is added')
  writeOpenMs('a', 'u1', 50000, s)
  t = 92000
  timer.touch()
  timer.tick()
  assert.equal(readOpenMs('a', 'u1', s), 52000, 'added to the stored 50000, not overwritten by this tab\'s own total')
})

// Intent: twenty minutes of ticks open the solution through the very rule the tab uses, end to end
test('four steps of 5 s a tick for 20 minutes of visible time reach the unlock line', () => {
  const s = fakeStorage()
  let t = 0
  const timer = createOpenTimer({ slug: 'a', userId: 'u1', storage: s, now: () => t, visible: () => true })
  for (let i = 0; i < 240; i += 1) {
    t += 5000
    timer.touch()
    timer.tick()
  }
  assert.equal(timer.total(), UNLOCK_AFTER_MS)
  assert.equal(lockOf({ signedIn: true, submitted: false, openMs: readOpenMs('a', 'u1', s) }).state, 'unlocked')
})

test('damaged or unavailable storage reads as no time and never throws', () => {
  assert.equal(readOpenMs('a', 'u1', fakeStorage({ 'tk:solution:open:a': 'not json' })), 0)
  assert.equal(readOpenMs('a', 'u1', null), 0)
  assert.doesNotThrow(() => writeOpenMs('a', 'u1', 5, null))
  assert.doesNotThrow(() => createOpenTimer({ slug: 'a', userId: 'u1', storage: null, now: () => 0, visible: () => true }).tick())
})

// ---- Copy to Canvas ----

const node = (id) => ({ id, component: 'server', pos: [0, 0, 0] })
const mine = () => ({ v: 1, nodes: [node('mine')], groups: [], edges: [] })
const theirs = () => ({ v: 1, nodes: [node('s1'), node('s2')], groups: [], edges: [{ from: 's1', to: 's2' }] })
const myFiles = () => ({ language: 'python', files: { 'mine.py': 'x = 1\n' }, notes: {} })
const solFiles = () => ({ language: 'python', files: { 'svc.py': 'y = 2\n' }, notes: {} })

// Intent: the question is asked only when there is a design to lose: the starting design (no parts, no code) is replaced silently, any part, group, arrow, file or note is a design
test('designDiffers: the starting design is not a design; parts, arrows, code or a note are', () => {
  assert.equal(designDiffers(emptyDoc(), emptyFiles()), false)
  assert.equal(designDiffers({ ...emptyDoc(), view: { target: [0, 0, 0], dist: 30, yaw: 0, pitch: 90 } }, emptyFiles()), false, 'a moved camera is not a design')
  assert.equal(designDiffers(mine(), emptyFiles()), true)
  assert.equal(designDiffers({ ...emptyDoc(), groups: [{ id: 'g', kind: 'zone', pos: [0, 0, 0], size: [4, 4] }] }, emptyFiles()), true)
  assert.equal(designDiffers(emptyDoc(), myFiles()), true)
  assert.equal(designDiffers(emptyDoc(), { language: 'python', files: {}, notes: { a: 'a note' } }), true)
  assert.equal(designDiffers(emptyDoc(), { language: 'python', files: {}, notes: { a: '' } }), false, 'an emptied note is nothing')
})

// Intent: the replacement is worked out first: the solution as the page holds it, and the snapshot of what is being replaced, only when there is something of the reader's to keep
test('planReplace: the solution replaces the design, and the snapshot is the design replaced, only when asked for and only when there is one', () => {
  const sol = { canvas: theirs(), files: solFiles() }
  const withSnap = planReplace({ canvas: mine(), files: myFiles() }, sol, { snapshotFirst: true })
  assert.deepEqual(withSnap.canvas.nodes.map((n) => n.id), ['s1', 's2'])
  assert.deepEqual(Object.keys(withSnap.files.files), ['svc.py'])
  assert.deepEqual(withSnap.snapshot.canvas.nodes.map((n) => n.id), ['mine'])
  assert.deepEqual(withSnap.snapshot.files.files, myFiles().files)
  assert.equal(planReplace({ canvas: mine(), files: myFiles() }, sol, { snapshotFirst: false }).snapshot, null, 'a restore keeps no snapshot of the solution')
  assert.equal(planReplace({ canvas: emptyDoc(), files: emptyFiles() }, sol, { snapshotFirst: true }).snapshot, null, 'nothing of the reader\'s to keep')
})

// Intent: the camera is the only thing a read-only preview lets change; a part moved or an arrow drawn is dropped
test('viewOnly keeps a camera move and drops any edit to the design', () => {
  const d = theirs()
  const moved = { ...d, view: { target: [1, 0, 1], dist: 20, yaw: 5, pitch: 40 } }
  assert.equal(viewOnly(d, moved), moved)
  assert.equal(viewOnly(d, { ...d, nodes: d.nodes.map((n) => ({ ...n, pos: [9, 0, 9] })) }), d)
  assert.equal(viewOnly(d, { ...d, edges: [] }), d)
  assert.equal(viewOnly(d, { ...d, groups: [{ id: 'g' }] }), d)
})

// the page's copy in miniature: one edit on the history (what `edit` does), the link between the entry and the files on each side of it
const copy = (state, sol, { snapshotFirst = true } = {}) => {
  const plan = planReplace({ canvas: state.canvas, files: state.files }, sol, { snapshotFirst })
  return {
    canvas: plan.canvas,
    files: plan.files,
    history: hist.record(state.history, state.canvas),
    links: linkCopy(state.links, { before: state.canvas, after: plan.canvas, filesBefore: state.files, filesAfter: plan.files }),
    snapshot: plan.snapshot,
  }
}
// the page's undo and redo in miniature
const undo = (s) => {
  const f = filesToUndo(s.links, s.history.past)
  const r = hist.undo(s.history, s.canvas)
  return r ? { ...s, canvas: r.doc, history: r.history, files: f && s.files === f.expect ? f.files : s.files } : s
}
const redo = (s) => {
  const f = filesToRedo(s.links, s.history.future)
  const r = hist.redo(s.history, s.canvas)
  return r ? { ...s, canvas: r.doc, history: r.history, files: f && s.files === f.expect ? f.files : s.files } : s
}
const start = () => ({ canvas: mine(), files: myFiles(), history: hist.emptyHistory(), links: [] })
const SOL = () => ({ canvas: theirs(), files: solFiles() })

// Intent: the headline behaviour: after a copy the canvas and the files are the solution's; ONE undo gives back both of the reader's, and ONE redo gives back both of the solution's
test('Copy to Canvas replaces canvas and files together; one undo reverts both and one redo restores both', () => {
  const s0 = start()
  const s1 = copy(s0, SOL())
  assert.deepEqual(s1.canvas.nodes.map((n) => n.id), ['s1', 's2'])
  assert.deepEqual(Object.keys(s1.files.files), ['svc.py'])
  assert.equal(s1.history.past.length, 1, 'one edit on the history, not two')
  const s2 = undo(s1)
  assert.deepEqual(s2.canvas.nodes.map((n) => n.id), ['mine'])
  assert.deepEqual(s2.files, myFiles())
  assert.equal(s2.history.past.length, 0)
  const s3 = redo(s2)
  assert.deepEqual(s3.canvas.nodes.map((n) => n.id), ['s1', 's2'])
  assert.deepEqual(s3.files, solFiles())
})

// Intent: the link finds its entry by the design's arrays, so a camera move after the copy (a new document object, the same parts) does not lose it; an edit after the copy needs
// its own undo first, and only the undo that reaches the copy brings the files back
test('the undo reaches the files through a later camera move, and only when it pops the copy itself', () => {
  let s = copy(start(), SOL())
  // the reader looks around: a new document, the same parts (not an edit, so nothing is recorded)
  s = { ...s, canvas: { ...s.canvas, view: { target: [3, 0, 3], dist: 25, yaw: 10, pitch: 50 } } }
  // then edits the solution's design: a recorded step on top of the copy
  const edited = { ...s.canvas, nodes: [...s.canvas.nodes, node('extra')] }
  s = { ...s, history: hist.record(s.history, s.canvas), canvas: edited }
  assert.equal(filesToUndo(s.links, s.history.past), null, 'the top of the history is the edit, not the copy')
  s = undo(s)
  assert.deepEqual(s.canvas.nodes.map((n) => n.id), ['s1', 's2'])
  assert.deepEqual(Object.keys(s.files.files), ['svc.py'], 'undoing the later edit leaves the solution\'s files')
  s = undo(s)
  assert.deepEqual(s.canvas.nodes.map((n) => n.id), ['mine'])
  assert.deepEqual(s.files, myFiles(), 'the undo that pops the copy brings the old files')
})

// Intent: an undo that has nothing to do with a copy never touches the files
test('with no copy in the history an undo leaves the files alone', () => {
  assert.equal(filesToUndo([], []), null)
  assert.equal(filesToUndo([], [mine()]), null)
  assert.equal(filesToRedo([], [mine()]), null)
  const link = { before: theirs(), after: theirs(), filesBefore: myFiles(), filesAfter: solFiles() }
  assert.equal(filesToUndo([link], [mine()]), null, 'a different design is not the copy')
})

// Intent: the snapshot is the reader's design as it was, kept per problem and per reader, restorable as one more replacement (which can itself be undone), and gone with Start over or a sign-out
test('the snapshot keeps the replaced design, restores it as one edit, and is per problem and per reader', () => {
  const store = fakeStorage()
  const s1 = copy(start(), SOL())
  assert.ok(s1.snapshot)
  assert.equal(writeSnapshot('p', 'u1', { canvas: s1.snapshot.canvas, files: s1.snapshot.files, at: '2026-12-19T10:00:00.000Z' }, store), true)
  const snap = readSnapshot('p', 'u1', store)
  assert.equal(snap.at, '2026-12-19T10:00:00.000Z')
  assert.equal(readSnapshot('p', 'u2', store), null, 'another reader')
  assert.equal(readSnapshot('q', 'u1', store), null, 'another problem')
  // restore: a plain replacement with no new snapshot, one history step, undoable
  const restored = copy(s1, { canvas: snap.canvas, files: snap.files }, { snapshotFirst: false })
  assert.deepEqual(restored.canvas.nodes.map((n) => n.id), ['mine'])
  assert.deepEqual(restored.files, myFiles())
  assert.equal(restored.snapshot, null)
  const back = undo(restored)
  assert.deepEqual(back.canvas.nodes.map((n) => n.id), ['s1', 's2'], 'Ctrl+Z brings the solution back')
  assert.deepEqual(Object.keys(back.files.files), ['svc.py'])
  clearSnapshot('p', 'u1', store)
  assert.equal(readSnapshot('p', 'u1', store), null)
})

test('a snapshot that cannot be stored says so, and a damaged one reads as none', () => {
  const full = { ...fakeStorage(), setItem: () => { throw new Error('quota') } }
  assert.equal(writeSnapshot('p', 'u1', { canvas: mine(), files: myFiles() }, full), false)
  assert.equal(readSnapshot('p', 'u1', fakeStorage({ 'tk:solution:snap:u1:p': '{"user":"u1","canvas":5}' })), null)
  assert.equal(readSnapshot('p', 'u1', null), null)
})

// Intent: a shared device: signing out removes this reader's time and snapshot with their workspace records, and leaves another reader's alone
test('sign-out purge removes the reader\'s solution records (time and snapshot) and keeps others\'', () => {
  const s = fakeStorage()
  writeOpenMs('a', 'u1', 5000, s)
  writeSnapshot('a', 'u1', { canvas: mine(), files: myFiles() }, s)
  writeOpenMs('b', 'u2', 5000, s)
  assert.equal(purgeUserRecords('u1', s), 2)
  assert.deepEqual(s.keys(), ['tk:solution:open:b'])
})

// ---- the honest mark ----

// Intent: the flag is stored in the workspace record and read back as exactly true; a record without it, or with a truthy non-true value, is "no"
test('the stored workspace record carries fromSolution, true only when it is exactly true', () => {
  const rec = (extra) => fakeStorage({ 'tk:problem:p': JSON.stringify({ v: 1, user: 'u1', canvas: null, answer: '', ...extra }) })
  assert.equal(readLocal('p', false, rec({ fromSolution: true })).fromSolution, true)
  assert.equal(readLocal('p', false, rec({})).fromSolution, false)
  assert.equal(readLocal('p', false, rec({ fromSolution: 'yes' })).fromSolution, false)
  assert.equal(readLocal('p', false, rec({ fromSolution: 1 })).fromSolution, false)
})

// Intent: Submit always sends the flag as a boolean (the server refuses anything else), true only after a copy
test('submissionBody always carries fromSolution as a boolean and the press\'s clientId', () => {
  const design = { canvas: { v: 1 }, files: { language: 'python', files: {}, notes: {} } }
  assert.deepEqual(submissionBody({ ...design, fromSolution: true }, 'id-1'), { ...design, fromSolution: true, clientId: 'id-1' })
  assert.equal(submissionBody({ ...design, fromSolution: false }, 'id-2').fromSolution, false)
  assert.equal(submissionBody(design, 'id-3').fromSolution, false, 'unset is no')
  assert.equal(submissionBody({ ...design, fromSolution: 'true' }, 'id-4').fromSolution, false, 'only a real true counts')
  assert.equal('phase' in submissionBody(design, 'id-5'), false, 'no phase is sent unless one is given')
})

test('a normalised canvas from the server keeps its parts and has no camera, so the editor fits the picture', () => {
  const n = normalise({ v: 1, nodes: [node('a')], groups: [], edges: [] })
  assert.equal(n.view, undefined)
  assert.equal(n.nodes.length, 1)
})

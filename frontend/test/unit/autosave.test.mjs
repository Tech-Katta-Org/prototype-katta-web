import test from 'node:test'
import assert from 'node:assert/strict'
import { createSaver, loadRetryDelay, planLoad, reconcileHalf, DEBOUNCE_MS, MAX_WAIT_MS, KEEPALIVE_BODY_LIMIT } from '../../src/autosave.js'
import { ApiError } from '../../src/api.js'

// A fake clock: timers fire only when the test advances time, so "2 s after edits stop" is exact.
const clock = () => {
  let t = 0
  let id = 0
  const timers = new Map()
  return {
    now: () => t,
    setTimer: (fn, ms) => { id += 1; timers.set(id, { at: t + ms, fn }); return id },
    clearTimer: (h) => timers.delete(h),
    async advance(ms) {
      const end = t + ms
      for (;;) {
        const due = [...timers.entries()].filter(([, x]) => x.at <= end).sort((a, b) => a[1].at - b[1].at)[0]
        if (!due) break
        timers.delete(due[0])
        t = Math.max(t, due[1].at)
        due[1].fn()
        await Promise.resolve()
        await Promise.resolve()
      }
      t = end
      await Promise.resolve()
      await Promise.resolve()
    },
    pending: () => timers.size,
  }
}

// a saver whose server is a function the test controls; both halves are plain strings
const setup = (handler = async (name, value, version) => ({ value, version: version + 1 })) => {
  const c = clock()
  const sent = []
  const events = { status: [], saved: [], conflicts: [], unauthorized: 0, sent: [], savedText: [] }
  const half = (name) => ({
    serialize: (v) => v,
    send: async (value, version, opts) => {
      sent.push({ name, value, version, keepalive: Boolean(opts && opts.keepalive) })
      return handler(name, value, version)
    },
    body: (value, version) => JSON.stringify({ [name]: value, version }),
  })
  const saver = createSaver({
    halves: { canvas: half('canvas'), answer: half('answer') },
    onStatus: (s) => events.status.push(s.state),
    onSaved: (name, value, version, replaced, savedText, sentText) => {
      events.saved.push({ name, value, version, replaced })
      events.sent.push(sentText)
      events.savedText.push(savedText)
    },
    onConflict: (name, err) => events.conflicts.push({ name, err }),
    onUnauthorized: () => { events.unauthorized += 1 },
    ...c,
  })
  saver.init('canvas', { value: 'c0', version: 0 })
  saver.init('answer', { value: '', version: 0 })
  return { saver, c, sent, events }
}

test('saves 2 s after edits stop, not before', async () => {
  const { saver, c, sent } = setup()
  saver.edit('answer', 'a')
  await c.advance(DEBOUNCE_MS - 1)
  assert.equal(sent.length, 0)
  await c.advance(1)
  assert.equal(sent.length, 1)
  assert.deepEqual(sent[0], { name: 'answer', value: 'a', version: 0, keepalive: false })
})

test('each edit restarts the 2 s wait', async () => {
  const { saver, c, sent } = setup()
  saver.edit('answer', 'a')
  await c.advance(1500)
  saver.edit('answer', 'ab')
  await c.advance(1500)
  assert.equal(sent.length, 0)
  await c.advance(500)
  assert.equal(sent.length, 1)
  assert.equal(sent[0].value, 'ab')
})

test('continuous edits are saved at least every 10 s', async () => {
  const { saver, c, sent } = setup()
  for (let i = 1; i <= 12; i += 1) {
    saver.edit('answer', `a${i}`)
    await c.advance(1000)
  }
  // edits every second never pause for 2 s, yet a save went out once 10 s of work was unsaved
  assert.equal(sent[0].value, 'a10') // the edit made at t = 9 s, sent when 10 s of work had been waiting
  assert.equal(MAX_WAIT_MS, 10000)
})

test('the version sent is the last known one and advances after each save', async () => {
  const { saver, c, sent } = setup()
  saver.edit('answer', 'a')
  await c.advance(DEBOUNCE_MS)
  saver.edit('answer', 'ab')
  await c.advance(DEBOUNCE_MS)
  assert.deepEqual(sent.map((s) => s.version), [0, 1])
  assert.equal(saver.version('answer'), 2)
})

test('unchanged content is never sent, including an edit that returns to the saved text', async () => {
  const { saver, c, sent } = setup()
  saver.edit('canvas', 'c0')
  await c.advance(5000)
  assert.equal(sent.length, 0)
  saver.edit('answer', 'x')
  saver.edit('answer', '')
  await c.advance(5000)
  assert.equal(sent.length, 0)
  assert.equal(c.pending(), 0)
})

test('the two halves save separately', async () => {
  const { saver, c, sent } = setup()
  saver.edit('canvas', 'c1')
  await c.advance(DEBOUNCE_MS)
  assert.deepEqual(sent.map((s) => s.name), ['canvas'])
  saver.edit('answer', 'a')
  await c.advance(DEBOUNCE_MS)
  assert.deepEqual(sent.map((s) => s.name), ['canvas', 'answer'])
})

test('the server copy replaces ours only when nothing was typed meanwhile', async () => {
  const { saver, c, events } = setup(async (name, value, version) => ({ value: `${value}!`, version: version + 1 }))
  saver.edit('answer', 'a')
  await c.advance(DEBOUNCE_MS)
  assert.deepEqual(events.saved.at(-1), { name: 'answer', value: 'a!', version: 1, replaced: true })
  // typed while the request was out: the new text stays
  let release
  const slow = setup(() => new Promise((resolve) => { release = () => resolve({ value: 'a!', version: 1 }) }))
  slow.saver.edit('answer', 'a')
  await slow.c.advance(DEBOUNCE_MS)
  slow.saver.edit('answer', 'abc')
  release()
  await slow.c.advance(0)
  assert.equal(slow.events.saved.at(-1).replaced, false)
  assert.equal(slow.events.saved.at(-1).value, 'abc')
})

test('a 409 stops saving, reports the conflict, and "keep mine" resends on the server version', async () => {
  let first = true
  const { saver, c, sent, events } = setup(async (name, value, version) => {
    if (first) {
      first = false
      throw new ApiError(409, 'version_conflict', { body: { workspace: { answer: { text: 'theirs', version: 5 } } } })
    }
    return { value, version: version + 1 }
  })
  saver.edit('answer', 'mine')
  await c.advance(DEBOUNCE_MS)
  assert.equal(events.conflicts.length, 1)
  assert.equal(events.conflicts[0].err.body.workspace.answer.version, 5)
  assert.equal(events.status.at(-1), 'conflict')
  // nothing is retried while the person decides
  saver.edit('answer', 'mine!')
  await c.advance(60000)
  assert.equal(sent.length, 1)
  await saver.keepMine('answer', 5)
  assert.deepEqual(sent.at(-1), { name: 'answer', value: 'mine!', version: 5, keepalive: false })
  assert.equal(events.status.at(-1), 'saved')
})

test('"use the saved copy" takes the server value as the baseline, so nothing is sent', async () => {
  const { saver, c, sent } = setup(async () => { throw new ApiError(409, 'version_conflict', { body: {} }) })
  saver.edit('answer', 'mine')
  await c.advance(DEBOUNCE_MS)
  saver.useServer('answer', { value: 'theirs', version: 5 })
  await c.advance(30000)
  assert.equal(sent.length, 1)
  assert.equal(saver.isDirty('answer'), false)
  assert.equal(saver.version('answer'), 5)
})

test('offline: status says so and the same content is retried later', async () => {
  let fail = true
  const { saver, c, sent, events } = setup(async (name, value, version) => {
    if (fail) throw new ApiError(0, 'Network error')
    return { value, version: version + 1 }
  })
  saver.edit('answer', 'a')
  await c.advance(DEBOUNCE_MS)
  assert.equal(events.status.at(-1), 'offline')
  fail = false
  await c.advance(10000)
  assert.equal(sent.length, 2)
  assert.equal(events.status.at(-1), 'saved')
})

test('a refused copy (400) is not retried until the next edit; 401 reports and stops', async () => {
  const bad = setup(async () => { throw new ApiError(400, 'canvas.nodes[0].pos is wrong') })
  bad.saver.edit('canvas', 'x')
  await bad.c.advance(DEBOUNCE_MS)
  assert.equal(bad.events.status.at(-1), 'error')
  await bad.c.advance(60000)
  assert.equal(bad.sent.length, 1)
  bad.saver.edit('canvas', 'y')
  await bad.c.advance(DEBOUNCE_MS)
  assert.equal(bad.sent.length, 2)

  const out = setup(async () => { throw new ApiError(401, 'Signed out') })
  out.saver.edit('canvas', 'x')
  await out.c.advance(DEBOUNCE_MS)
  assert.equal(out.events.unauthorized, 1)
  await out.c.advance(60000)
  assert.equal(out.sent.length, 1)
})

test('429 waits for Retry-After', async () => {
  let limited = true
  const { saver, c, sent } = setup(async (name, value, version) => {
    if (limited) { limited = false; throw new ApiError(429, 'too_many_requests', { retryAfter: 20 }) }
    return { value, version: version + 1 }
  })
  saver.edit('answer', 'a')
  await c.advance(DEBOUNCE_MS)
  await c.advance(19000)
  assert.equal(sent.length, 1)
  await c.advance(1000)
  assert.equal(sent.length, 2)
})

test('leaving the page sends ONE keepalive request: the canvas when it changed', async () => {
  const { saver, sent } = setup()
  saver.edit('canvas', 'c1')
  saver.edit('answer', 'a1')
  assert.equal(saver.leave(), 'canvas')
  // visibilitychange and pagehide both fire on a close: the second sends nothing
  assert.equal(saver.leave(), null)
  await Promise.resolve()
  assert.equal(sent.length, 1)
  assert.deepEqual(sent[0], { name: 'canvas', value: 'c1', version: 0, keepalive: true })
})

test('leaving sends the answer only when the canvas is unchanged and the body is under 63 KB', async () => {
  const small = setup()
  small.saver.edit('answer', 'hello')
  assert.equal(small.saver.leave(), 'answer')
  assert.equal(small.sent[0].keepalive, true)

  const big = setup()
  big.saver.edit('answer', 'x'.repeat(KEEPALIVE_BODY_LIMIT))
  assert.equal(big.saver.leave(), null)
  assert.equal(big.sent.length, 0)

  // multi-byte text counts in bytes, not characters
  const wide = setup()
  wide.saver.edit('answer', '€'.repeat(Math.ceil(KEEPALIVE_BODY_LIMIT / 3)))
  assert.equal(wide.saver.leave(), null)

  const none = setup()
  assert.equal(none.saver.leave(), null)
})

test('leaving does not send a half that is waiting on a conflict choice', async () => {
  const { saver, c } = setup(async () => { throw new ApiError(409, 'version_conflict', { body: {} }) })
  saver.edit('canvas', 'c1')
  await c.advance(DEBOUNCE_MS)
  assert.equal(saver.leave(), null)
})

test('flush sends everything that is waiting right now (leaving inside the app)', async () => {
  const { saver, sent } = setup()
  saver.edit('canvas', 'c1')
  saver.edit('answer', 'a1')
  await saver.flush()
  assert.deepEqual(sent.map((s) => s.name).sort(), ['answer', 'canvas'])
})

test('reconcile: every row of the page-load rules', () => {
  const base = { hasLocal: true, localFp: 'L', localBase: 'B', localVersion: 2, serverFp: 'S', serverVersion: 2, serverEmpty: false }
  assert.equal(reconcileHalf({ ...base, hasLocal: false }).action, 'use-server')
  assert.equal(reconcileHalf({ ...base, serverFp: 'L' }).action, 'in-sync')
  // this device has no unsaved edits: the newer server copy wins quietly
  assert.equal(reconcileHalf({ ...base, localFp: 'B', serverVersion: 5 }).action, 'use-server')
  // the server has nothing: upload the draft
  assert.equal(reconcileHalf({ ...base, serverEmpty: true, localBase: '', serverVersion: 0 }).action, 'save-local')
  // the server did not move since the last sync: the edits are just unsaved
  assert.equal(reconcileHalf(base).action, 'save-local')
  // both moved: ask
  assert.equal(reconcileHalf({ ...base, serverVersion: 3 }).action, 'conflict')
  // a signed-out draft over saved work: ask
  assert.equal(reconcileHalf({ ...base, localBase: '', localVersion: 0 }).action, 'conflict')
  assert.equal(reconcileHalf(base).version, 2)
})

const strings = { canvas: (v) => v, answer: (v) => v }
const load = (local, server) => planLoad({ local, server, serializers: strings })

test('load: a half this device never edited is not a local copy, so it cannot conflict or be uploaded', async () => {
  // the server has answer "x" at v3; the local record has only a canvas edit (its answer is just an empty default)
  const plan = load(
    { value: { canvas: 'c-mine', answer: '' }, edited: { canvas: true, answer: false }, versions: { canvas: 1, answer: 0 }, bases: { canvas: 'c-old', answer: '' } },
    { canvas: { value: 'c-old', version: 1, empty: false }, answer: { value: 'x', version: 3, empty: false } },
  )
  assert.equal(plan.answer.action, 'use-server')
  assert.equal(plan.answer.conflict, null)
  assert.equal(plan.answer.hold, false)
  // the canvas edit is an ordinary unsaved edit (the server has not moved), not a conflict
  assert.equal(plan.canvas.action, 'save-local')

  // fed to a real saver the way the page does it, the answer is never sent
  const { saver, c, sent } = setup()
  for (const name of ['canvas', 'answer']) saver.init(name, plan[name].init)
  await c.advance(60000)
  assert.deepEqual(sent.map((s) => s.name), ['canvas'])
  assert.equal(saver.version('answer'), 3)
})

test('load: only the halves really in conflict are held and offered', () => {
  const plan = load(
    { value: { canvas: 'c-mine', answer: 'a-mine' }, edited: { canvas: true, answer: true }, versions: { canvas: 1, answer: 2 }, bases: { canvas: 'c-old', answer: 'a-old' } },
    { canvas: { value: 'c-theirs', version: 5, empty: false }, answer: { value: 'a-old', version: 2, empty: false } },
  )
  assert.equal(plan.canvas.action, 'conflict')
  assert.deepEqual(plan.canvas.conflict, { value: 'c-theirs', version: 5 })
  assert.equal(plan.canvas.hold, true)
  assert.equal(plan.answer.action, 'save-local')
  assert.equal(plan.answer.hold, false)
})

test('load: a signed-out draft over empty server data is uploaded; over different saved work it asks', () => {
  const local = { value: { canvas: 'c1', answer: 'draft' }, edited: { canvas: true, answer: true }, versions: { canvas: 0, answer: 0 }, bases: { canvas: '', answer: '' } }
  const empty = load(local, { canvas: { value: '', version: 0, empty: true }, answer: { value: '', version: 0, empty: true } })
  assert.equal(empty.answer.action, 'save-local')
  const saved = load(local, { canvas: { value: 'c9', version: 4, empty: false }, answer: { value: 'saved', version: 2, empty: false } })
  assert.equal(saved.answer.action, 'conflict')
})

test('a failed first load retries at 2 s, 5 s, 10 s and then every 30 s', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 10].map(loadRetryDelay), [2000, 5000, 10000, 30000, 30000, 30000])
})

// a server whose answer the test releases by hand, to hold a request "in flight"
const held = () => {
  const waiting = []
  const handler = (name, value, version) => new Promise((resolve) => waiting.push(() => resolve({ value, version: version + 1 })))
  return { handler, release: () => waiting.splice(0).forEach((f) => f()), count: () => waiting.length }
}

test('leave: a half whose request is already out is skipped, and the other dirty half is sent', async () => {
  const h = held()
  const { saver, c, sent } = setup(h.handler)
  saver.edit('canvas', 'c1')
  await c.advance(DEBOUNCE_MS) // the canvas request is now in flight
  saver.edit('canvas', 'c2') // dirty again, but its request is out
  saver.edit('answer', 'a1')
  assert.equal(saver.leave(), 'answer')
  assert.equal(sent.at(-1).name, 'answer')
  assert.equal(sent.at(-1).keepalive, true)
  h.release()
})

test('flush waits for a request that is out, then sends what was typed meanwhile, and says if anything is unsaved', async () => {
  const h = held()
  const { saver, c, sent } = setup(h.handler)
  saver.edit('answer', 'a1')
  await c.advance(DEBOUNCE_MS)
  saver.edit('answer', 'a1+')
  let result = null
  const done = saver.flush().then((r) => { result = r })
  await Promise.resolve()
  assert.equal(result, null, 'still waiting for the first request')
  h.release()
  await c.advance(0)
  await Promise.resolve()
  h.release()
  await done
  assert.deepEqual(sent.map((x) => [x.value, x.version]), [['a1', 0], ['a1+', 1]])
  assert.deepEqual(result, { unsaved: false })
})

test('flush reports unsaved when the server cannot be reached, and does not loop', async () => {
  const { saver, c, sent } = setup(async () => { throw new ApiError(0, 'Network error') })
  saver.edit('answer', 'a1')
  const r = await saver.flush()
  assert.deepEqual(r, { unsaved: true })
  assert.equal(sent.length, 1)
  void c
})

test('start over: waits for the save that is out, sends nothing meanwhile, and ignores late answers afterwards', async () => {
  const h = held()
  const { saver, c, sent, events } = setup(h.handler)
  saver.edit('answer', 'a1')
  await c.advance(DEBOUNCE_MS)
  let quiet = false
  const q = saver.quiesce().then(() => { quiet = true })
  await Promise.resolve()
  assert.equal(quiet, false, 'the DELETE must wait for the save that is out')
  saver.edit('answer', 'typed during the delete')
  await c.advance(30000)
  assert.equal(sent.length, 1, 'nothing new is sent while paused')
  h.release()
  await q
  assert.equal(quiet, true)
  saver.reset({ canvas: { value: 'c0', version: 0 }, answer: { value: '', version: 0 } })
  assert.equal(saver.version('answer'), 0)
  assert.equal(saver.isDirty('answer'), false)
  // fresh edits save from version 0
  saver.edit('answer', 'fresh')
  await c.advance(DEBOUNCE_MS)
  assert.equal(sent.at(-1).version, 0)
  void events
})

test('a response from before the reset does not set versions or markers', async () => {
  const h = held()
  const { saver, c, events } = setup(h.handler)
  saver.edit('answer', 'old')
  await c.advance(DEBOUNCE_MS)
  saver.reset({ canvas: { value: 'c0', version: 0 }, answer: { value: '', version: 0 } })
  h.release()
  await c.advance(0)
  await Promise.resolve()
  assert.equal(saver.version('answer'), 0)
  assert.equal(events.saved.length, 0)
})

test('leave: a half the server already refused is skipped and the other half gets the closing request', async () => {
  const { saver, c, sent } = setup(async (name) => {
    if (name === 'canvas') throw new ApiError(400, 'canvas.nodes[0].pos is wrong')
    return { value: 'x', version: 1 }
  })
  saver.edit('canvas', 'c1')
  await c.advance(DEBOUNCE_MS) // refused: blocked, still dirty
  saver.edit('answer', 'a1')
  assert.equal(saver.leave(), 'answer')
  assert.equal(sent.at(-1).name, 'answer')
})

test('resume forgets the cached status without publishing, so a failed Start over keeps its error until the next real change', async () => {
  const { saver, c, events } = setup()
  saver.edit('answer', 'a')
  await c.advance(DEBOUNCE_MS) // saved: 'saved' is now the cached status
  await saver.quiesce()
  const before = events.status.length
  saver.resume()
  // publishing here would put 'saved' over the page's own error message that it sets right after resume()
  assert.equal(events.status.length, before, 'resume published nothing')
  // the next real change of state is said even though it equals the status cached before the Start over
  saver.edit('answer', 'a')
  assert.equal(events.status.length, before + 1)
  assert.equal(events.status.at(-1), 'saved')
})

test('onSaved is given what was sent as well as the server\'s saved text', async () => {
  const { saver, c, events } = setup(async (name, value, version) => ({ value: value.toUpperCase(), version: version + 1 }))
  saver.edit('answer', 'abc')
  await c.advance(DEBOUNCE_MS)
  assert.equal(events.sent.at(-1), 'abc')
  assert.equal(events.savedText.at(-1), 'ABC') // the server rewrote it, so the two differ
})

// ---- the third half: files ----

// a saver with all three halves, to pin how the closing page's single request chooses among them
const threeHalves = () => {
  const sent = []
  const half = (name) => ({
    serialize: (v) => v,
    send: async (value, version, opts) => { sent.push({ name, keepalive: Boolean(opts && opts.keepalive) }); return { value, version: version + 1 } },
    body: (value, version) => JSON.stringify({ [name]: value, version }),
  })
  const saver = createSaver({ halves: { canvas: half('canvas'), answer: half('answer'), files: half('files') } })
  for (const n of ['canvas', 'answer', 'files']) saver.init(n, { value: '', version: 0 })
  return { saver, sent }
}

test('leaving sends the files only when the canvas and the answer are unchanged and the body fits 63 KB', async () => {
  const a = threeHalves()
  a.saver.edit('files', 'code')
  assert.equal(a.saver.leave(), 'files')
  assert.equal(a.sent[0].keepalive, true)

  // the canvas goes first, then the answer, then the code: one request only
  const b = threeHalves()
  b.saver.edit('files', 'code')
  b.saver.edit('answer', 'words')
  assert.equal(b.saver.leave(), 'answer')

  // code too big for the closing request waits for the next visit (it is in localStorage) instead of failing the whole request
  const c = threeHalves()
  c.saver.edit('files', 'x'.repeat(KEEPALIVE_BODY_LIMIT))
  assert.equal(c.saver.leave(), null)
})

test('load: every half the page keeps is planned, so the files half reconciles like the others', () => {
  const ser = { canvas: (v) => v, answer: (v) => v, files: (v) => v }
  const plan = planLoad({
    local: { value: { canvas: 'c', answer: 'a', files: 'mine' }, edited: { canvas: false, answer: false, files: true }, versions: { canvas: 1, answer: 1, files: 0 }, bases: { canvas: '', answer: '', files: '' } },
    // the server holds different code at v2 and this device never synced: the person is asked
    server: { canvas: { value: 'c', version: 1, empty: false }, answer: { value: 'a', version: 1, empty: false }, files: { value: 'theirs', version: 2, empty: false } },
    serializers: ser,
  })
  assert.deepEqual(Object.keys(plan), ['canvas', 'answer', 'files'])
  assert.equal(plan.files.action, 'conflict')
  assert.equal(plan.files.hold, true)
  // an empty server half takes this device's code (the sign-in upload)
  const up = planLoad({
    local: { value: { files: 'mine' }, edited: { files: true }, versions: { files: 0 }, bases: { files: '' } },
    server: { files: { value: '', version: 0, empty: true } },
    serializers: { files: (v) => v },
  })
  assert.equal(up.files.action, 'save-local')
  assert.equal(up.files.edited, true)
  // identical code sends nothing
  const same = planLoad({
    local: { value: { files: 'x' }, edited: { files: true }, versions: { files: 0 }, bases: { files: '' } },
    server: { files: { value: 'x', version: 4, empty: false } },
    serializers: { files: (v) => v },
  })
  assert.equal(same.files.action, 'in-sync')
  assert.equal(same.files.edited, false)
})

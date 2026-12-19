// The page's side of Run: a fresh worker for every Run, one loaded spare, the progress passed on, and the 30 s backstop that ends a runaway worker.
// The worker, the timer and the clock are fakes, so nothing here needs a browser or waits for real time.
import test from 'node:test'
import assert from 'node:assert/strict'
import { BACKSTOP_MS, createRunner } from '../../src/judge/client.js'

// A fake Web Worker: the test plays the worker's side by calling say(), and sees what the page sent and whether it was terminated.
const fakeWorkers = () => {
  const made = []
  const makeWorker = () => {
    const w = { sent: [], terminated: false, postMessage: (m) => w.sent.push(m), terminate: () => (w.terminated = true), say: (m) => w.onmessage({ data: m }) }
    made.push(w)
    return w
  }
  return { made, makeWorker }
}
// a manual timer, so the backstop fires when the test says so
const fakeTimer = () => {
  const timers = new Map()
  let n = 0
  return {
    setTimer: (fn, ms) => (timers.set(++n, { fn, ms }), n),
    clearTimer: (id) => timers.delete(id),
    timers,
  }
}
const flush = () => new Promise((r) => setImmediate(r))
const payload = { judge: {}, canvas: {}, files: {} }
// what the page sent to run the judge (the 'boot' message that starts Python is not a Run)
const runsOf = (w) => w.sent.filter((m) => m.t === 'run')

// Intent: a Run shows the loading figure, sends the work only once Python is ready, and returns the judge's own result
test('a Run waits for Python, reports progress, and resolves with the result', async () => {
  const { made, makeWorker } = fakeWorkers()
  const t = fakeTimer()
  const runner = createRunner({ makeWorker, ...t })
  const seen = []
  const p = runner.run(payload, (pct) => seen.push(pct))
  made[0].say({ t: 'progress', pct: 40 })
  made[0].say({ t: 'ready' })
  await flush()
  assert.deepEqual(seen, [0, 40])
  assert.equal(runsOf(made[0]).length, 1)
  const { id } = runsOf(made[0])[0]
  made[0].say({ t: 'started', id })
  made[0].say({ t: 'result', id, result: { verdict: 'Accepted' } })
  assert.deepEqual(await p, { verdict: 'Accepted' })
  runner.dispose()
})

// Intent: JUDGE.md 6.2, every Run gets a fresh worker: the one that ran is ended, and the next Run uses the spare that was loaded meanwhile
test('the worker that ran is ended, and the next Run uses the loaded spare', async () => {
  const { made, makeWorker } = fakeWorkers()
  const runner = createRunner({ makeWorker, ...fakeTimer() })
  const p1 = runner.run(payload)
  made[0].say({ t: 'ready' })
  await flush()
  const id1 = runsOf(made[0])[0].id
  made[0].say({ t: 'started', id: id1 })
  made[0].say({ t: 'result', id: id1, result: { verdict: 'Accepted' } })
  await p1
  assert.equal(made[0].terminated, true, 'the worker that ran must not be reused')
  assert.equal(made.length, 2, 'a spare starts loading as soon as a Run ends')
  made[1].say({ t: 'ready' })
  const p2 = runner.run(payload)
  await flush()
  assert.equal(made.length, 2, 'the second Run takes the spare, it does not start a third worker')
  assert.equal(runsOf(made[1]).length, 1)
  runner.dispose()
  await p2.catch(() => {})
})

// Intent: FRONTEND.md 7.1, the 30 s backstop ends the worker and the reader is told it was cut off, not given a verdict of the code
test('a Run still going after the backstop is ended and answered as a Judge Timeout', async () => {
  const { made, makeWorker } = fakeWorkers()
  const t = fakeTimer()
  const runner = createRunner({ makeWorker, ...t })
  const p = runner.run(payload)
  made[0].say({ t: 'ready' })
  await flush()
  const id = runsOf(made[0])[0].id
  assert.equal(t.timers.size, 0, 'the clock must not run while Python loads')
  made[0].say({ t: 'started', id })
  assert.equal(t.timers.size, 1)
  assert.equal([...t.timers.values()][0].ms, BACKSTOP_MS)
  assert.equal(BACKSTOP_MS, 30000)
  ;[...t.timers.values()][0].fn()
  const r = await p
  assert.equal(r.verdict, 'Judge Timeout')
  assert.match(r.message, /cut off by the time limit/)
  assert.equal(made[0].terminated, true)
  runner.dispose()
})

// Intent: a finished Run clears its timer, or the backstop would later end a worker that is already gone
test('a result clears the backstop timer', async () => {
  const { made, makeWorker } = fakeWorkers()
  const t = fakeTimer()
  const runner = createRunner({ makeWorker, ...t })
  const p = runner.run(payload)
  made[0].say({ t: 'ready' })
  await flush()
  const id = runsOf(made[0])[0].id
  made[0].say({ t: 'started', id })
  made[0].say({ t: 'result', id, result: { verdict: 'Accepted' } })
  await p
  assert.equal(t.timers.size, 0)
  runner.dispose()
})

// Intent: Python that cannot load (a missing file, no network) is an error the page shows, never a verdict, and it frees the worker
test('a worker that fails to load rejects the Run and is ended', async () => {
  const { made, makeWorker } = fakeWorkers()
  const runner = createRunner({ makeWorker, ...fakeTimer() })
  const p = runner.run(payload)
  made[0].say({ t: 'failed', message: 'Python files not found (404)' })
  await assert.rejects(p, /Python files not found/)
  assert.equal(made[0].terminated, true)
  runner.dispose()
})

// Intent: a worker that throws while judging (a bug in the judge, not in the reader's code) is reported, and the next Run still works
test('an error from the judge rejects the Run', async () => {
  const { made, makeWorker } = fakeWorkers()
  const runner = createRunner({ makeWorker, ...fakeTimer() })
  const p = runner.run(payload)
  made[0].say({ t: 'ready' })
  await flush()
  made[0].say({ t: 'error', id: runsOf(made[0])[0].id, message: 'boom' })
  await assert.rejects(p, /boom/)
  runner.dispose()
})

// Intent: leaving the page ends every worker, loaded spare included, so none keeps its memory
test('dispose ends the spare and any running worker', async () => {
  const { made, makeWorker } = fakeWorkers()
  const runner = createRunner({ makeWorker, ...fakeTimer() })
  runner.warm()
  assert.equal(made.length, 1)
  runner.dispose()
  assert.equal(made[0].terminated, true)
  await assert.rejects(runner.run(payload), /closing/)
})

// Intent: a design-only Run never loads Python: it is judged at once, with no wait for 'ready' and no boot message, and it reports no loading figure
test('an HLD Run is sent without waiting for Python and never boots it', async () => {
  const { made, makeWorker } = fakeWorkers()
  const runner = createRunner({ makeWorker, eager: () => false, ...fakeTimer() })
  const seen = []
  const p = runner.run({ ...payload, phase: 'hld' }, (pct) => seen.push(pct))
  await flush()
  assert.equal(made[0].sent.length, 1)
  assert.equal(made[0].sent[0].t, 'run')
  assert.equal(made[0].sent[0].phase, 'hld')
  assert.deepEqual(seen, [100])
  made[0].say({ t: 'result', id: made[0].sent[0].id, result: { verdict: 'Design Accepted', phase: 'hld' } })
  assert.equal((await p).verdict, 'Design Accepted')
  assert.equal(made.length, 1, 'no spare, so no Python download, while the code setting is off')
  runner.dispose()
})

// Intent: a Python download that fails must not break an HLD Run, even when a spare was already loading
test('a failed Python download does not stop an HLD Run', async () => {
  const { made, makeWorker } = fakeWorkers()
  const runner = createRunner({ makeWorker, ...fakeTimer() })
  runner.warm()
  made[0].say({ t: 'failed', message: 'offline' })
  const p = runner.run({ ...payload, phase: 'hld' })
  await flush()
  const sent = made[1].sent[0]
  made[1].say({ t: 'result', id: sent.id, result: { verdict: 'Design Accepted' } })
  assert.equal((await p).verdict, 'Design Accepted')
  assert.equal(made[0].terminated, false, 'the loading spare is left alone for a code Run')
  runner.dispose()
})

// Intent: a code Run asks the worker to load Python, and still waits for it
test('an LLD Run boots Python and waits for it', async () => {
  const { made, makeWorker } = fakeWorkers()
  const runner = createRunner({ makeWorker, ...fakeTimer() })
  const p = runner.run({ ...payload, phase: 'lld' })
  await flush()
  assert.deepEqual(made[0].sent.map((m) => m.t), ['boot'])
  made[0].say({ t: 'ready' })
  await flush()
  assert.equal(runsOf(made[0])[0].phase, 'lld')
  runner.dispose()
  await p.catch(() => {})
})

// Why: a Submit judged on the server must be sent once, found again after a reload or a leave, and refused in words
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import './alias.mjs'
import { fakeStorage, useStorage } from './fake-storage.mjs'
import { fakeApi } from './fake-api.mjs'

const { createHttp } = await import('../src/backend/http.js')
const { createRemote } = await import('../src/backend/remote.js')
const { createLldJudging, LEFT_WAITING } = await import('../src/code/results/judging.js')

const ORIGIN = 'http://syscode.test'
const api = await fakeApi({ origin: ORIGIN, judge: async () => ({ result: { verdict: 'design_accepted', testsVersion: 1 }, brief: {} }) })
after(() => api.close())

const drawing = { parts: [{ id: 'n1', kind: 'client', caller: 'app' }], arrows: [] }
const input = { canvas: { parts: [], arrows: [] }, files: { 'a.py': 'x' }, paths: { 'a.py': 'lld/a/a.py' }, names: {} }
const posts = () => api.state().requests.filter((line) => /^POST .*lld\/submissions$/.test(line)).length
// Why held: a test decides when the next look for the verdict happens
const held = () => {
  const queue = []
  return { queue, timers: { setTimer: (look) => queue.push(look), clearTimer: () => {} } }
}
const fast = { setTimer: (look) => setImmediate(look), clearTimer: clearImmediate }
const until = async (done) => {
  for (let i = 0; i < 500 && !done(); i++) await new Promise((resolve) => setTimeout(resolve, 2))
  assert.ok(done())
}

// one signed-in reader whose drawing passed HLD; `page()` is one load of the problem page
async function reader() {
  api.reset()
  const storage = fakeStorage()
  useStorage(() => storage)
  const cookie = api.signIn('a')
  const request = createHttp({ base: api.url, fetch: (url, init) => fetch(url, { ...init, headers: { ...init.headers, cookie, origin: ORIGIN } }) })
  const page = (timers = fast, code = input) => {
    const backend = createRemote({ request, user: api.account('a').user, timers })
    const log = []
    const engine = { inputNow: () => code, drawing: () => drawing, stop: () => log.push('stop'), call: () => assert.fail('the browser must not judge') }
    const judging = createLldJudging({ backend, engine: () => engine, onSubmitted: () => log.push('submitted') })
    return { backend, judging, log, state: () => judging.getState().submit }
  }
  await page().backend.submitHld('paste-bin', drawing)
  return { page, storage }
}
const save = async () => {}
const kept = (storage) => [...storage.data.keys()].filter((key) => key.includes('pendingSubmit'))

test('a Submit waits for the server, shows the verdict and keeps nothing behind', async () => {
  const { page, storage } = await reader()
  const { judging, state, log, backend } = page()
  await judging.submit('paste-bin', save)
  assert.deepEqual([state().phase, state().outcome.result.verdict, state().outcome.sent.files, posts()], ['done', 'Accepted', input.files, 1])
  assert.deepEqual([log, kept(storage)], [['submitted'], []])
  assert.ok((await backend.getProgress()).lldPassed['paste-bin'])
})

test('a reload while judging finds the same Submit and sends none', async () => {
  const { page } = await reader()
  const { queue, timers } = held()
  const first = page(timers)
  first.judging.submit('paste-bin', save)
  await until(() => queue.length)
  assert.equal(first.state().stage, 'queued')
  first.judging.leave()
  assert.deepEqual([first.state().phase, first.log], ['idle', []])
  const again = page()
  await again.judging.resume('paste-bin')
  assert.deepEqual([again.state().phase, again.state().outcome.result.verdict, again.state().outcome.sent.files, again.judging.getState().last, posts()], ['done', 'Accepted', input.files, 'submit', 1])
  // shown once: the next load has nothing to tell
  const later = page()
  await later.judging.resume('paste-bin')
  assert.equal(later.state().phase, 'idle')
})

test('a Submit that finished while the reader was away is shown on return', async () => {
  const { page } = await reader()
  const { queue, timers } = held()
  const first = page(timers)
  first.judging.submit('paste-bin', save)
  await until(() => queue.length)
  first.judging.leave()
  await page().backend.submitLld('url-shortener', { drawing }).catch(() => {})
  api.state().lld.jobs.get('lld-1').status = 'done'
  Object.assign(api.state().lld.jobs.get('lld-1'), { verdict: 'Wrong Answer', result: { verdict: 'Wrong Answer', results: [], errors: [] } })
  const again = page()
  await again.judging.resume('paste-bin')
  assert.equal(again.state().outcome.result.verdict, 'Wrong Answer')
})

test('a lost answer is found on the server and not sent again', async () => {
  const { page } = await reader()
  api.state().lld.lose = 'reply'
  const { judging, state } = page()
  await judging.submit('paste-bin', save)
  assert.deepEqual([state().phase, posts()], ['done', 1])
})

test('Stop only stops waiting, and the next press picks the same Submit up', async () => {
  const { page } = await reader()
  const { queue, timers } = held()
  const first = page(timers)
  const going = first.judging.submit('paste-bin', save)
  await until(() => queue.length)
  first.judging.stop()
  await going
  assert.deepEqual([first.state().phase, first.state().failure.message, first.log], ['stopped', LEFT_WAITING, []])
  const again = page()
  await again.judging.submit('paste-bin', save)
  assert.deepEqual([again.state().phase, again.state().outcome.sent.files], ['done', input.files])
  assert.equal(api.state().lld.jobs.size, 1)
})

test('no runner, the gate, the limits, a lost connection and a lost session are told in words, and nothing is kept', async () => {
  const { page, storage } = await reader()
  const say = async () => {
    const { judging, state } = page()
    await judging.submit('paste-bin', save)
    assert.equal(state().phase, 'failed')
    return state().failure.message
  }
  api.state().runners = 0
  assert.equal(await say(), 'Submit is not available right now. Run works.')
  assert.equal(posts(), 0)
  api.state().runners = 1
  for (const [refusal, words] of [
    [[409, { error: 'hld_required', reason: 'design_changed' }], /^Your design changed/],
    [[429, { error: 'too_many_requests' }, { 'retry-after': '120' }], /^Too many submissions\. Try again in 2 minutes/],
    [[503, { error: 'judge_busy' }], /^The judge is busy/],
    [[400, { error: 'a file name is not allowed' }], /a file name is not allowed\. Nothing was submitted/],
    [[429, { error: 'submission_pending' }], /^Your last Submit is still being judged/],
  ]) {
    api.state().lld.refuse = refusal
    assert.match(await say(), words)
    assert.deepEqual(kept(storage), [])
  }
  api.endSessions()
  assert.match(await say(), /^Sign in to submit/)
  api.state().down = 500
  assert.doesNotMatch(await say(), /undefined/)
})

test('a remembered Submit the server no longer has leaves the panel free', async () => {
  const { page, storage } = await reader()
  storage.setItem('syscode.v1.u.a.pendingSubmit.paste-bin', JSON.stringify({ id: 'gone', at: Date.now(), sent: null }))
  const { judging, state } = page()
  await judging.resume('paste-bin')
  assert.deepEqual([state().phase, judging.busy(), kept(storage)], ['idle', false, []])
})

const edited = { ...input, files: { 'a.py': 'y' } }

test('a lost press does not take an earlier job for the new code', async () => {
  const { page } = await reader()
  const { queue, timers } = held()
  const first = page(timers)
  first.judging.submit('paste-bin', save)
  await until(() => queue.length)
  first.judging.leave()
  api.state().lld.lose = 'request'
  const again = page(fast, edited)
  await again.judging.submit('paste-bin', save)
  assert.deepEqual([again.state().outcome.sent.files, again.state().outcome.earlier], [input.files, true])
})

test('a press that made no job never shows the one finished just before it', async () => {
  const { page } = await reader()
  await page().judging.submit('paste-bin', save)
  api.state().lld.lose = 'request'
  await page(fast, edited).judging.submit('paste-bin', save)
  const again = page()
  await again.judging.resume('paste-bin')
  assert.equal(again.state().phase, 'idle')
})

test('a record kept before `seen` still loads, with its code unknown', async () => {
  const { page, storage } = await reader()
  await page().judging.submit('paste-bin', save)
  storage.setItem('syscode.v1.u.a.pendingSubmit.paste-bin', JSON.stringify({ id: null, at: Date.now(), sent: { canvas: '', files: {}, paths: {} } }))
  const again = page()
  await again.judging.resume('paste-bin')
  assert.deepEqual([again.state().phase, again.state().outcome.sent], ['done', null])
})

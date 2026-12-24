// Why: deleting cannot be undone, so every answer and every lost answer must end in the truth, and nothing of a reader's work may
// go unless they asked. Only ever against the stand-in API
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import './alias.mjs'
import { createAuth, forgetSignIn, wasSignedIn } from '../src/backend/auth.js'
import { parseBackup, summaryOf } from '../src/backend/backup.js'
import { createGaps } from '../src/backend/gaps.js'
import { createHttp } from '../src/backend/http.js'
import { fakeApi } from './fake-api.mjs'
import { fakeStorage, useStorage } from './fake-storage.mjs'

// Why dynamic: these import by the alias, which is registered only once the imports above have run
const { createRemote } = await import('../src/backend/remote.js')
const { deleteAccount } = await import('../src/backend/deletion.js')
const { accountFile } = await import('../src/backend/download.js')
const local = await import('../src/backend/local.js')
const { inWords } = await import('../src/account/left.js')

const ORIGIN = 'https://prototype.katta.cc'
const api = await fakeApi({ origin: ORIGIN, judge: async () => ({ result: { verdict: 'design_accepted', testsVersion: 1, tests: [] }, brief: { title: 'Accepted', ran: 2, ok: 2, failed: [] } }) })
after(() => api.close())

// Why: Node's fetch keeps no cookies and sends no Origin, and a browser does both
const signedIn = async (id) => {
  const cookie = api.signIn(id)
  const request = createHttp({ base: api.url, fetch: (url, init) => fetch(url, { ...init, headers: { ...init.headers, cookie, origin: ORIGIN } }) })
  const auth = createAuth(request)
  const user = await auth.me()
  return { request, auth, user, remote: createRemote({ request, user }) }
}
// Why fresh for every test: no account or browser copy left by the one before
const start = () => {
  api.reset()
  const fake = fakeStorage()
  useStorage(() => fake)
}
const PHRASE = 'delete my account'
const deletes = () => api.state().requests.filter((line) => line.startsWith('DELETE /v1/me')).length
const doc = { v: 1, nodes: [{ id: 'n1', component: 'cache', pos: [0, 0, 0] }], groups: [], edges: [] }

test('the typed phrase deletes the account, and a wrong one deletes nothing', async () => {
  start()
  const me = await signedIn('a')
  assert.equal((await deleteAccount(me, 'delete')).state, 'kept')
  assert.ok(api.state().users.has('a'))
  assert.deepEqual(await deleteAccount(me, PHRASE), { state: 'deleted' })
  assert.equal(api.state().users.has('a'), false)
  assert.equal(api.state().sessions.size, 0)
})

test('every refusal says that nothing was deleted', async () => {
  start()
  const me = await signedIn('a')
  api.state().limited = { times: 1, seconds: 7 }
  assert.match((await deleteAccount(me, PHRASE)).text, /Wait 7 seconds/)
  api.account('a').user.test = true
  assert.match((await deleteAccount(me, PHRASE)).text, /test account/)
  api.endSessions()
  const out = await deleteAccount(me, PHRASE)
  assert.deepEqual([out.state, /signed out, so nothing was deleted/.test(out.text)], ['kept', true])
  assert.ok(api.state().users.has('a'))
})

test('a lost answer or a server fault is settled by asking who is signed in', async () => {
  start()
  const me = await signedIn('a')
  api.state().lose = 'before'
  assert.match((await deleteAccount(me, PHRASE)).text, /your account is still there/)
  api.state().lose = 'after'
  assert.deepEqual(await deleteAccount(me, PHRASE), { state: 'deleted' })
})

test('with no connection at all the outcome is unknown, and the next try settles it', async () => {
  start()
  const me = await signedIn('a')
  api.state().down = 503
  assert.equal((await deleteAccount(me, PHRASE)).state, 'unknown')
  // deleted meanwhile: the retry is refused as signed out, which after a lost answer means it worked
  api.state().down = null
  api.endSessions()
  assert.deepEqual(await deleteAccount(me, PHRASE, { unsure: true }), { state: 'deleted' })
  assert.ok(deletes() >= 2)
})

test('removing the browser copies takes this account’s only, and the signed-out work only when asked', async () => {
  start()
  local.useJudge(async () => ({ result: { verdict: 'design_accepted' }, brief: { title: 'Accepted', ran: 1, ok: 1, failed: [] } }))
  await local.setMark('paste-bin', true)
  await local.saveNote('paste-bin', 'made before signing in')
  localStorage.setItem('syscode.v1.theme', 'dark')
  const mine = createGaps('a')
  const theirs = createGaps('b')
  mine.keep('paste-bin', doc, 1)
  mine.keepNote('paste-bin', { text: 'not saved' })
  theirs.keep('paste-bin', doc, 1)
  await mine.lessons.saveLesson('system-design', 'one-spare', { step: 2 })
  assert.deepEqual(mine.unconfirmed(), { drawings: 1, code: 0, notes: 1 })

  assert.ok(mine.removeUnconfirmed())
  assert.deepEqual(mine.unconfirmed(), { drawings: 0, code: 0, notes: 0 })
  assert.ok((await mine.lessons.getLessons())['system-design/one-spare'], 'sign-out keeps the lessons')
  assert.ok(mine.removeAll())
  assert.deepEqual(await mine.lessons.getLessons(), {})
  assert.equal(theirs.unconfirmed().drawings, 1)
  assert.equal(await local.getNote('paste-bin'), 'made before signing in')

  assert.equal(inWords(local.signedOutWork()), '1 note, 1 bookmark')
  assert.ok(local.removeSignedOutWork())
  assert.equal(inWords(local.signedOutWork()), '')
  assert.equal(localStorage.getItem('syscode.v1.theme'), 'dark', 'the look belongs to the device')
  forgetSignIn()
  assert.equal(wasSignedIn(), false)
})

test('the signed-in download holds the account’s work and unsaved copies, and loads as a progress file', async () => {
  start()
  const me = await signedIn('a')
  await me.remote.setMark('paste-bin', true)
  await me.remote.saveNote('paste-bin', 'in the account')
  await me.remote.saveCanvas('paste-bin', doc, 0)
  await me.remote.submitHld('url-shortener', { parts: [], arrows: [] })
  createGaps('a').keep('rate-limiter', doc, 0)
  await me.remote.saveLessonDrawing('system-design', 'one-spare', doc)

  const text = await accountFile(me)
  const file = parseBackup(text)
  assert.equal(file.account.email, 'a@example.com')
  assert.deepEqual(file.marks, ['paste-bin'])
  assert.equal(file.notes['paste-bin'], 'in the account')
  assert.deepEqual(Object.keys(file.designs).sort(), ['paste-bin', 'rate-limiter'])
  assert.equal(file.submissions['url-shortener'].length, 1)
  assert.ok(file.solved['url-shortener'])
  assert.equal(file.activity.length, 1)
  assert.equal(summaryOf(file).drawings, 2)
  // and a visitor can load it
  await local.importProgress(text)
  assert.equal(await local.getNote('paste-bin'), 'in the account')
})

test('a download that cannot be complete is refused, never cut short', async () => {
  start()
  const me = await signedIn('a')
  api.state().down = 500
  await assert.rejects(accountFile(me), { status: 500 })
})

// Why: the session also ends when another tab signs out; called a deletion, that would wipe unsaved work of an account that still exists
test('after another tab signed out, a retry never claims the account was deleted', async () => {
  start()
  const me = await signedIn('a')
  api.state().down = 503
  assert.equal((await deleteAccount(me, PHRASE)).state, 'unknown')
  api.state().down = null
  me.request.end()
  assert.equal((await deleteAccount(me, PHRASE, { unsure: true })).state, 'unknown')
  assert.ok(api.state().users.has('a'))
})

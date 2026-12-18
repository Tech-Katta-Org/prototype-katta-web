import test from 'node:test'
import assert from 'node:assert/strict'
import * as api from '../../src/api.js'

// a stub fetch that records the call and answers with what the test says
const stub = (status, body, headers = {}) => {
  const calls = []
  const fn = async (url, init) => {
    calls.push({ url, init })
    return {
      status,
      statusText: 'Reason',
      headers: { get: (k) => headers[k] ?? headers[k.toLowerCase()] ?? null },
      json: async () => {
        if (body === undefined) throw new Error('no body')
        return body
      },
    }
  }
  return { fn, calls }
}
const use = (s, extra = {}) => api.configure({ base: 'https://api.example', fetch: s.fn, onUnauthorized: null, ...extra })

test('every call goes to the configured base with credentials included and JSON in and out', async () => {
  const s = stub(200, { ok: 1 })
  use(s)
  await api.putAnswer('p', 'hi', 3)
  const { url, init } = s.calls[0]
  assert.equal(url, 'https://api.example/v1/me/problems/p/workspace/answer')
  assert.equal(init.method, 'PUT')
  assert.equal(init.credentials, 'include')
  assert.equal(init.headers['Content-Type'], 'application/json')
  assert.deepEqual(JSON.parse(init.body), { answer: 'hi', version: 3 })
  assert.equal(init.keepalive, undefined)
})

test('keepalive is passed through only when asked for', async () => {
  const s = stub(200, {})
  use(s)
  await api.putCanvas('p', { v: 1 }, 0, { keepalive: true })
  assert.equal(s.calls[0].init.keepalive, true)
  assert.equal(s.calls[0].init.credentials, 'include')
})

test('query values are sent, empty ones left out; slugs are escaped', async () => {
  const s = stub(200, {})
  use(s)
  await api.getProblems({ difficulty: 'easy' })
  await api.getProblems({ difficulty: '' })
  await api.getProblem('a b/c')
  assert.equal(s.calls[0].url, 'https://api.example/v1/problems?difficulty=easy')
  assert.equal(s.calls[1].url, 'https://api.example/v1/problems')
  assert.equal(s.calls[2].url, 'https://api.example/v1/problems/a%20b%2Fc')
})

test('204 is null and a base with a trailing slash is tidied', async () => {
  const s = stub(204, undefined)
  use(s, { base: 'https://api.example/' })
  assert.equal(await api.signOut(), null)
  assert.equal(s.calls[0].url, 'https://api.example/v1/auth/signout')
})

test('an error answer becomes an ApiError with status, the API text, the body and Retry-After', async () => {
  const s = stub(429, { error: 'too_many_requests' }, { 'Retry-After': '7' })
  use(s)
  await assert.rejects(api.getSite(), (e) => {
    assert.ok(e instanceof api.ApiError)
    assert.equal(e.status, 429)
    assert.equal(e.error, 'too_many_requests')
    assert.equal(e.message, 'too_many_requests')
    assert.equal(e.retryAfter, 7)
    return true
  })
})

test('a 409 keeps the body so the page can show the saved copy', async () => {
  const body = { error: 'version_conflict', workspace: { canvas: { doc: null, version: 4 } } }
  use(stub(409, body))
  await assert.rejects(api.putCanvas('p', {}, 1), (e) => e.status === 409 && e.body.workspace.canvas.version === 4)
})

test('a 400 text from the validator is kept word for word', async () => {
  use(stub(400, { error: 'canvas.nodes[3].pos must be 3 whole numbers' }))
  await assert.rejects(api.putCanvas('p', {}, 1), (e) => e.status === 400 && /nodes\[3\]/.test(e.error))
})

test('a non-JSON error falls back to the status text; a bad Retry-After is null', async () => {
  use(stub(502, undefined, { 'Retry-After': 'soon' }))
  await assert.rejects(api.getSite(), (e) => e.status === 502 && e.error === 'Reason' && e.retryAfter === null)
})

test('a network failure is status 0 and flagged', async () => {
  use({ fn: async () => { throw new TypeError('failed') }, calls: [] })
  await assert.rejects(api.getSite(), (e) => e.status === 0 && e.isNetwork === true)
})

test('a 401 on a personal route calls the unauthorised handler; auth/me 401 is just null', async () => {
  let called = 0
  use(stub(401, { error: 'Signed out' }), { onUnauthorized: () => { called += 1 } })
  await assert.rejects(api.getProgress(), (e) => e.status === 401)
  assert.equal(called, 1)
  assert.equal(await api.getMe(), null)
  assert.equal(called, 1)
})

test('sign-in and delete-account bodies match the API', async () => {
  const s = stub(200, { user: { id: 'u' } })
  use(s)
  await api.signInWithGoogle('cred', 'v1')
  await api.deleteAccount('delete my account')
  assert.deepEqual(JSON.parse(s.calls[0].init.body), { credential: 'cred', termsAccepted: 'v1' })
  assert.equal(s.calls[1].init.method, 'DELETE')
  assert.deepEqual(JSON.parse(s.calls[1].init.body), { confirm: 'delete my account' })
})

test('the files half goes to its own route with its own version, and the judge file is a public GET', async () => {
  const s = stub(200, {})
  use(s)
  const files = { language: 'python', files: { 'a.py': 'x' }, notes: {} }
  await api.putFiles('order status', files, 2, { keepalive: true })
  assert.equal(s.calls[0].url, 'https://api.example/v1/me/problems/order%20status/workspace/files')
  assert.equal(s.calls[0].init.method, 'PUT')
  assert.equal(s.calls[0].init.keepalive, true)
  assert.deepEqual(JSON.parse(s.calls[0].init.body), { files, version: 2 })
  await api.getJudge('order status')
  assert.equal(s.calls[1].url, 'https://api.example/v1/problems/order%20status/judge')
  assert.equal(s.calls[1].init.method, 'GET')
})

// Intent: the three submission routes are the ones of API-DESIGN 3.7, the clientId travels in the body, and a 429's Retry-After reaches the caller for "try again in N s"
test('submission calls hit the submission routes and carry Retry-After on a 429', async () => {
  const s = stub(202, { submission: { id: 'abc', status: 'queued' } })
  use(s)
  const res = await api.postSubmission('order-status', { canvas: { nodes: [] }, files: { files: {} }, clientId: 'c-1' })
  assert.equal(res.submission.id, 'abc')
  assert.equal(s.calls[0].url, 'https://api.example/v1/me/problems/order-status/submissions')
  assert.equal(s.calls[0].init.method, 'POST')
  assert.equal(JSON.parse(s.calls[0].init.body).clientId, 'c-1')
  const g = stub(200, { submissions: [] })
  use(g)
  await api.getSubmissions('order-status')
  await api.getSubmission('order-status', '65f0')
  assert.equal(g.calls[0].url, 'https://api.example/v1/me/problems/order-status/submissions')
  assert.equal(g.calls[1].url, 'https://api.example/v1/me/problems/order-status/submissions/65f0')
  assert.equal(g.calls[1].init.method, 'GET')
  use(stub(429, { error: 'too_many_requests' }, { 'Retry-After': '17' }))
  await assert.rejects(api.postSubmission('p', {}), (err) => err.status === 429 && err.retryAfter === 17 && err.error === 'too_many_requests')
})

// Intent: the profile reads send the year and the browser's zone as query values, leave an empty year out (the API's default window), and use the personal-area
// path so a 401 ends the session like every other /v1/me call
test('getActivity sends year and tz only when set; getProfileStats is a plain read', async () => {
  const s = stub(200, { days: [] })
  use(s)
  await api.getActivity({ year: '2025', tz: 'Asia/Kolkata' })
  await api.getActivity({ year: '', tz: 'America/New_York' })
  await api.getActivity()
  await api.getProfileStats()
  assert.deepEqual(s.calls.map((c) => c.url.replace('https://api.example', '')), [
    '/v1/me/activity?year=2025&tz=Asia%2FKolkata',
    '/v1/me/activity?tz=America%2FNew_York',
    '/v1/me/activity',
    '/v1/me/profile-stats',
  ])
  assert.ok(s.calls.every((c) => c.init.method === 'GET' && c.init.credentials === 'include'))
})

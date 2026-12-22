// The "Send a request" panel's pure rules (judge2/lld/send.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildSend, endpointKey, exampleRequest, freshNote, parseArgs, pathRows, prettyBody, statusTone } from '../../src/judge2/lld/send.js'

// Why: the box is free text, and a mistake in it must be explained, not sent
test('what the reader typed is an object or a plain reason', () => {
  assert.deepEqual(parseArgs('{"code": "abc"}'), { args: { code: 'abc' } })
  assert.deepEqual(parseArgs('{}'), { args: {} })
  assert.match(parseArgs('{"code": ').error, /not valid JSON/)
  assert.match(parseArgs('[1]').error, /must be an object/)
  assert.match(parseArgs('"x"').error, /must be an object/)
  assert.match(parseArgs('null').error, /must be an object/)
})

// Why: the status is the first thing read, and a server error must not look like the reader's own
test('a status gets the colour class of its range', () => {
  assert.deepEqual([200, 201, 301, 404, 410, 422, 500, 501].map(statusTone), ['ok', 'ok', 'info', 'warn', 'warn', 'warn', 'bad', 'bad'])
  assert.equal(statusTone(undefined), 'muted')
})

const OPEN = { title: 'Open a link', method: 'GET', path: '/links/{code}', called_by: ['customer'], response: { status: 200 }, examples: [{ request: { path: { code: 'gone1' } }, response: { status: 404 } }, { request: { path: { code: 'abc123' } }, response: { status: 200 } }] }
const CREATE = { title: 'Create a link', method: 'POST', path: '/links', called_by: ['marketing'], response: { status: 201 }, examples: [{ request: { body: { url: 'https://a.example' } }, response: { status: 201 } }] }

// Why: the box starts with a request that can succeed, in the description's own shape, and main.py gets it on the caller's side
test('the example becomes the request main.py gets', () => {
  assert.equal(endpointKey(OPEN), 'GET /links/{code}')
  assert.deepEqual(JSON.parse(exampleRequest(OPEN)), { path: { code: 'abc123' } })
  assert.equal(exampleRequest({ ...OPEN, examples: undefined }), '{}')
  assert.deepEqual(buildSend(OPEN, '{"path": {"code": "a b/c"}, "query": {"x": "1"}, "headers": {"X-A": "b"}}'), { send: { method: 'GET', path: '/links/a%20b%2Fc', caller: 'customer', query: { x: '1' }, headers: { 'X-A': 'b' } } })
  assert.deepEqual(buildSend(CREATE, exampleRequest(CREATE)), { send: { method: 'POST', path: '/links', caller: 'marketing', body: { url: 'https://a.example' } } })
})

// Why: each mistake of the free text is named, so the reader can fix it before anything runs
test('a request that cannot be sent says why', () => {
  assert.match(buildSend(OPEN, '{}').error, /value for "code" under "path"/)
  assert.match(buildSend(OPEN, '{"path": {"code": "a", "id": 1}}').error, /no "id"/)
  assert.match(buildSend(OPEN, '{"code": "a"}').error, /"code" is not part of a request/)
  assert.match(buildSend(OPEN, '{"path": "a"}').error, /"path" must be an object/)
  assert.match(buildSend(OPEN, '{').error, /not valid JSON/)
})

// Why (21 section 13 row 17): data is kept between sends, so a fresh start must be said, with its reason, and only when data was lost
test('a fresh system is announced with its reason', () => {
  assert.equal(freshNote({ rebuilt: false, before: true }), null)
  assert.equal(freshNote({ rebuilt: true, before: false }), null)
  assert.match(freshNote({ rebuilt: true, before: true, changed: true }), /files or drawing changed/)
  assert.match(freshNote({ rebuilt: true, before: true, changed: false }), /Python was restarted/)
  assert.match(freshNote({ rebuilt: true, before: false, reset: true }), /reset/)
})

// Why: the path is read part by part, with the copy that served and the part where it failed
test('the path names each part, its copy and where it failed', () => {
  const trace = { error: { kind: 'KeyError' }, hops: [{ part: 'main.py', copy: 1, operation: 'GET /x', outcome: 'KeyError' }, { part: 'db', copy: 2, operation: 'SELECT', outcome: 'ok', detail: { sql: 'SELECT 1' } }] }
  assert.deepEqual(pathRows(trace), [{ part: 'main.py', operation: 'GET /x', outcome: 'KeyError', sql: null, failed: true }, { part: 'db#2', operation: 'SELECT', outcome: 'ok', sql: 'SELECT 1', failed: false }])
  assert.deepEqual(pathRows(null), [])
  assert.equal(prettyBody({ a: 1 }), '{\n  "a": 1\n}')
  assert.equal(prettyBody(null), '(empty)')
  assert.match(prettyBody('x'.repeat(50), 10), /\(cut\)$/)
})

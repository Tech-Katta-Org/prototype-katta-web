// The "Send a request" panel's pure rules (judge2/lld/send.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import { parseArgs, statusTone } from '../../src/judge2/lld/send.js'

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

// The old LLD screen's rules (no browser) still used elsewhere: a route counts as its function being written.
import test from 'node:test'
import assert from 'node:assert/strict'
import { contractStatus } from '../../src/problem/files.js'

const judge = { functions: [{ name: 'create_link', client: 'a', params: ['url: str'], http: { method: 'POST', path: '/links' } }] }

test('a route-served function is not a missing function', () => {
  const files = { files: { 'api.py': 'from katta import app\n\n@app.post("/links")\ndef make(url: str):\n    return url\n' } }
  assert.equal(contractStatus(judge, files, ['api.py'])[0].defined, true)
  assert.equal(contractStatus(judge, files, [])[0].defined, false)
})

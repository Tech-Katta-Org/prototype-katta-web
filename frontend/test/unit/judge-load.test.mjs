// The piece of the worker's loading that can be tested without Pyodide: the progress of the download (src/pyodideLoad.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import { prefetchPyodide } from '../../src/pyodideLoad.js'

const body = (chunks) => {
  let i = 0
  return { getReader: () => ({ read: async () => (i < chunks.length ? { done: false, value: { length: chunks[i++] } } : { done: true }) }) }
}

// Intent: the progress line counts the bytes the reader actually receives against the decoded sizes in the manifest, rises to 1 and never past it
test('prefetchPyodide reports progress from 0 to 1 against the manifest sizes', async () => {
  const files = { 'manifest.json': { files: [{ name: 'a', bytes: 60 }, { name: 'b', bytes: 40 }] }, a: [30, 30], b: [40] }
  const doFetch = async (url) => {
    const name = String(url).split('/').pop()
    return name === 'manifest.json' ? { ok: true, json: async () => files[name] } : { ok: true, body: body(files[name]) }
  }
  const seen = []
  await prefetchPyodide('http://x/pyodide/', (p) => seen.push(p), doFetch)
  assert.equal(seen.at(-1), 1)
  assert.ok(seen.every((p) => p >= 0 && p <= 1))
  assert.deepEqual(seen, [...seen].sort((a, b) => a - b))
})

// Intent: a missing Python file (a bad deploy) is an error naming the file, not a worker that waits for ever
test('prefetchPyodide fails clearly when a file is missing', async () => {
  const doFetch = async (url) => (String(url).endsWith('manifest.json') ? { ok: true, json: async () => ({ files: [{ name: 'a', bytes: 1 }] }) } : { ok: false, status: 404 })
  await assert.rejects(prefetchPyodide('http://x/pyodide/', () => {}, doFetch), /Could not load a \(404\)/)
})

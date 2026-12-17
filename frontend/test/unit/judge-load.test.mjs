// The pieces of the worker that can be tested without Pyodide: the components lookup and the progress of the download.
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildLookup } from '../../src/judge/lookup.js'
import { prefetchPyodide } from '../../src/judge/pyodide.js'

const data = {
  blocks: [{ id: 'cache', title: 'Cache', block: 'cache', role: 'cache', props: [{ key: 'nodes', default: 1 }], defaults: { nodes: 1 }, model: { capacity: 1 } }],
  services: [['aws.elasticache', 'Amazon ElastiCache', 'cache']],
}

// Intent: the scale stage reads propsByKey as a Map and a service gets its block's settings under its own id, exactly as the API's lookup does
test('buildLookup gives a block its Map of settings and a service its block', () => {
  const lookup = buildLookup(data)
  assert.ok(lookup.get('cache').propsByKey instanceof Map)
  const svc = lookup.get('aws.elasticache')
  assert.equal(svc.id, 'aws.elasticache')
  assert.equal(svc.title, 'Amazon ElastiCache')
  assert.equal(svc.block, 'cache')
  assert.equal(svc.propsByKey.get('nodes').default, 1)
})

// Intent: a components file and a build that disagree must fail at start, not as a confusing verdict in the middle of a Run
test('buildLookup refuses a service whose block is unknown', () => {
  assert.throws(() => buildLookup({ blocks: [], services: [['x.y', 'Y', 'nope']] }), /unknown block/)
})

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

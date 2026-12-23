// What the API says about its kinds, taken into the page's tables (src/judge2/lld/kinds.js). Pure: no API checkout needed.
import test from 'node:test'
import assert from 'node:assert/strict'
import { addKinds, BLOCKS } from '../../src/judge2/lld/kinds.js'
import { callerProblem, ensureFiles, planFiles, stemFor } from '../../src/judge2/lld/model.js'
import { pathRows } from '../../src/judge2/lld/send.js'

addKinds({ blocks: { server: 'txt', 'new-store': 'yaml' }, calls: ['newstore'], sockets: ['new-socket'], words: { put_thing: 'store a thing' } })

// Why: a kind the API adds needs no change here, and a row the page writes itself must not be overwritten
test('a kind from the API gets a file; the page keeps its own rows', () => {
  assert.equal(BLOCKS.server, 'py')
  const doc = { nodes: [{ id: 'n1', component: 'new-store', label: 'Things' }] }
  const files = ensureFiles({ files: {}, notes: {} }, doc, (c) => c, { parts: [{ id: 'n1', serves: [] }], arrows: [] }, {})
  assert.equal(planFiles(doc, (c) => c, files).parts[0].name, 'things.yaml')
})

// Why: the calling file imports the client by this name, so no part may be called it
test('a client name of the API is not given to a part', () => {
  assert.equal(stemFor('Newstore', 'new-store', []), 'newstore_2')
})

// Why: an open socket is not a way in, so a caller may hold one beside its arrow to the front
test('an arrow to a socket part does not count as where a caller enters', () => {
  const parts = [{ id: 'a', kind: 'client', caller: 'u' }, { id: 'b', kind: 'client', caller: 'u' }, { id: 's', kind: 'new-socket' }, { id: 'l', kind: 'server' }]
  assert.equal(callerProblem({ parts, arrows: [{ from: 'a', to: 'l' }, { from: 'b', to: 'l' }, { from: 'b', to: 's' }] }), null)
})

// Why: the send panel shows the path in plain words, and any other operation as it is
test('a trace operation with words is shown in them', () => {
  assert.deepEqual(pathRows({ hops: [{ part: 'x', copy: 1, operation: 'put_thing' }, { part: 'y', copy: 1, operation: 'SELECT' }] }).map((r) => r.operation), ['store a thing', 'SELECT'])
})

// The pieces of the code screen as static HTML: the marks and the New file button in the tree, and the "Try an endpoint" tab. Intent: each state is told in words
// as well as a mark, and the tab's first sight holds the picker, the example request and the controls. Why the vite loader: the pieces are .jsx.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

let server
let FileTree
let TryEndpoint
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  FileTree = (await server.ssrLoadModule('/src/problem/FileTree.jsx')).FileTree
  TryEndpoint = (await server.ssrLoadModule('/src/problem/TryEndpoint.jsx')).TryEndpoint
})
after(async () => server && server.close())

const node = (id) => ({ id, component: 'server', pos: [0, 0, 0] })
const doc = { nodes: [node('n1')], edges: [] }
const catalog = { roleOf: () => 'compute', blockOf: () => 'server', fileKind: () => 'service', byId: new Map([['server', { title: 'Server' }]]) }

test('the tree marks an endpoint and its file after a Run, and offers New file on a part\'s folder', () => {
  const ep = (name, path, method = 'GET') => ({ name, method, path, errors: [] })
  const a = { ep: ep('a', '/a'), path: 'link_server/routes.py', line: 4, written: true, present: true }
  const b = { ep: ep('b', '/b', 'POST'), path: 'link_server/routes.py', line: 9, written: true, present: true }
  const view = { files: [{ path: 'link_server/routes.py', kind: 'service', parts: [node('n1')], endpoints: [a, b], helpers: ['link_server/codes.py'] }], noCode: [], endpoints: [a, b], unused: [] }
  const states = new Map([['GET /a', { state: 'passed', passed: 1, total: 1 }], ['POST /b', { state: 'failed', passed: 0, total: 2 }]])
  const h = renderToStaticMarkup(createElement(FileTree, { view, doc, catalog, roles: new Map(), active: 'link_server/routes.py', onOpen() {}, onAdd() {}, states, onNewFile() {} }))
  assert.match(h, /link_server\//)
  assert.match(h, /codes\.py/)
  assert.match(h, /aria-label="routes\.py, failed, 1 of 3 tests|aria-label="routes\.py, failed"/)
  assert.match(h, /GET \/a, a, passed, 1 of 1 tests/)
  assert.match(h, /POST \/b, b, failed, 0 of 2 tests/)
  assert.match(h, /New file in link_server/)
  assert.match(h, /lld-bad/)
})

test('without a Run the tree marks only whether the code is written, as before', () => {
  const ep = { name: 'a', method: 'GET', path: '/a', errors: [] }
  const row = { ep, path: 'api.py', line: 0, written: false, present: false }
  const view = { files: [{ path: 'api.py', kind: 'service', parts: [node('n1')], endpoints: [row], helpers: [] }], noCode: [], endpoints: [row], unused: [] }
  const h = renderToStaticMarkup(createElement(FileTree, { view, doc, catalog, roles: new Map(), active: null, onOpen() {}, onAdd() {} }))
  assert.match(h, /, not written"/)
  assert.doesNotMatch(h, /New file/)
})

test('the Try tab starts with the picker, an example request made from the parameters, and the controls', () => {
  const judge = {
    types: {}, clients: [], correctness: [],
    functions: [{ name: 'open_link', client: 'a', params: ['code: str'], returns: 'Link', share: 1, latencyMs: 1, http: { method: 'GET', path: '/links/{code}', status: 200, errors: [] } }],
  }
  const view = { files: [], noCode: [], unused: [], endpoints: [{ ep: { name: 'open_link' }, written: false }] }
  const h = renderToStaticMarkup(createElement(TryEndpoint, { judge, doc, files: { files: {} }, catalog, roles: new Map(), view, onTry: async () => ({ ok: true, steps: [] }), onOpen() {} }))
  assert.match(h, /GET \/links\/\{code\} \(not written\)/)
  for (const s of ['Send', 'Clear', 'Move clock', '+1 min', '+1 hour', '+1 day', 'Empty caches', 'Restart servers', 'Custom time']) assert.ok(h.includes(s), s)
  assert.match(h, /Nothing here is judged/)
})

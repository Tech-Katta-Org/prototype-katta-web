// The LLD screen's pieces as static HTML (no browser): the Endpoints table replaces the Functions table only for a problem with http, and the file list says
// "not written", "written", "not connected", "no code needed" and "Unused files" in words. Why the vite loader: the pieces are .jsx.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { contractStatus } from '../../src/problem/files.js'

let server
let Contract
let FileTree
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  Contract = (await server.ssrLoadModule('/src/problem/Contract.jsx')).Contract
  FileTree = (await server.ssrLoadModule('/src/problem/FileTree.jsx')).FileTree
})
after(async () => server && server.close())

const fn = { name: 'create_link', client: 'a', params: ['url: str'], returns: 'Link', share: 0.5, latencyMs: 200, http: { method: 'POST', path: '/links', status: 200, errors: [{ code: 'alias_taken', status: 409 }] } }
const judge = { types: { Link: { code: 'str', url: 'str' } }, clients: [{ id: 'a', title: 'App' }], functions: [fn] }

test('a problem with endpoints reads Endpoints, with method, path, request, response and errors', () => {
  const html = renderToStaticMarkup(createElement(Contract, { judge, files: { files: {} }, servicePaths: [] }))
  assert.match(html, /<h2>Endpoints<\/h2>/)
  assert.match(html, /POST \/links/)
  assert.match(html, /url: str/)
  assert.match(html, /Link \(code: str, url: str\)/)
  assert.match(html, /409 alias_taken/)
  assert.match(html, /50%/)
  assert.match(html, /200 ms/)
})

test('a problem without http keeps its Functions table exactly', () => {
  const plain = { ...judge, functions: [{ ...fn, http: undefined }] }
  const html = renderToStaticMarkup(createElement(Contract, { judge: plain, files: { files: {} }, servicePaths: [] }))
  assert.match(html, /<h2>Functions to build<\/h2>/)
  assert.match(html, /create_link\(url: str\)/)
  assert.doesNotMatch(html, /Endpoints/)
})

test('a route-served function is not a missing function', () => {
  const files = { files: { 'api.py': 'from katta import app\n\n@app.post("/links")\ndef make(url: str):\n    return url\n' } }
  assert.equal(contractStatus(judge, files, ['api.py'])[0].defined, true)
  assert.equal(contractStatus(judge, files, [])[0].defined, false)
})

test('the file tree names every state in words and leaves out parts that need no code', () => {
  const ep = (name, path) => ({ name, method: 'GET', path, errors: [] })
  const node = (id) => ({ id, component: 'server', pos: [0, 0, 0] })
  const catalog = { roleOf: () => 'compute', blockOf: () => 'server', fileKind: () => 'service', byId: new Map([['server', { title: 'Server' }]]) }
  const view = {
    files: [{ path: 'api.py', kind: 'service', parts: [node('n1')], endpoints: [{ ep: ep('a', '/a'), path: 'api.py', line: 4, written: true, present: true }, { ep: ep('b', '/b'), path: 'api.py', line: 0, written: false, present: false }] }],
    noCode: [{ id: 'n2', component: 'load-balancer', pos: [0, 0, 0] }],
    endpoints: [{ ep: ep('c', '/c'), path: null, written: false, present: false, unreached: true }],
    unused: ['old_server.py'],
  }
  const html = renderToStaticMarkup(createElement(FileTree, { view, doc: { nodes: [node('n1'), view.noCode[0]], edges: [] }, catalog, roles: new Map(), active: 'api.py', onOpen() {}, onAdd() {} }))
  for (const s of ['role="tree"', 'role="treeitem"', 'aria-selected="true"', ', written"', ', not written"', 'Add it here', 'not connected', 'Unused files', 'old_server.py']) assert.ok(html.includes(s), s)
  assert.ok(!html.includes('no code needed'))
})

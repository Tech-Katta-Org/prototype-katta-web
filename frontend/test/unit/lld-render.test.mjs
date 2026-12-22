// The LLD screen's pieces (no browser): a route counts as its function being written, and the file list says "not written", "written", "not connected" and
// "Unused files" in words. Why the vite loader: the file list is .jsx.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { contractStatus } from '../../src/problem/files.js'

let server
let FileTree
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  FileTree = (await server.ssrLoadModule('/src/problem/FileTree.jsx')).FileTree
})
after(async () => server && server.close())

const judge = { functions: [{ name: 'create_link', client: 'a', params: ['url: str'], http: { method: 'POST', path: '/links' } }] }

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

// The read-only Solution preview draws the same 2D editor and 3D view as the Canvas tab but has nothing to connect, so it passes no `link`. Both views must then draw no connect
// handles and must not throw (a render that reads `link.armed` on undefined took down the whole Solution tab).
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

let server
let CanvasEditor
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  CanvasEditor = (await server.ssrLoadModule('/src/problem/CanvasEditor.jsx')).CanvasEditor
})
after(async () => server && server.close())

const noop = () => {}
const doc = { nodes: [], edges: [], groups: [] }

// Intent: the Solution tab's 2D preview renders without a link and shows no handle layer
test('the 2D editor with no link (read-only preview) renders and draws no connect layer', () => {
  const out = renderToStaticMarkup(createElement(CanvasEditor, { doc, onChange: noop, catalog: { byId: new Map() }, selection: null, onSelect: noop, run: null, onNotice: noop, tool: 'select', onPressPart: noop, fitToken: 0, traffic: false, clear: null, clearToken: 0 }))
  assert.match(out, /canvas-svg/)
  assert.doesNotMatch(out, /connect-layer/)
})

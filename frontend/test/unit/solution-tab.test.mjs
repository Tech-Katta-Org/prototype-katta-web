// The Solution tab rendered to static HTML through Vite's loader (as lists-render.test.mjs does): the cover, the shown solution and the words of its table.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { fileNames, sizeRows } from '../../src/solution/words.js'
import { fixtureCatalog } from '../helpers.mjs'

let server
let tab
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  tab = await server.ssrLoadModule('/src/solution/SolutionTab.jsx')
})
after(async () => server && server.close())

const solution = {
  title: 'One `db`', summary: '<img src=x>', how: ['first'], why: ['because'], tradeoffs: ['cost'],
  canvas: { parts: [{ id: 'app', kind: 'client', caller: 'u' }, { id: 'store', kind: 'cache', sizes: { nodes: 2, replicas: 1 }, zone: 'a' }], arrows: [{ from: 'app', to: 'store' }] },
  files: { 'lb.yaml': 'x', 'store.yaml': 'y' },
}

// Why: the answer must not be on screen, or even downloaded, before the reader asks
test('the tab starts covered and loads nothing until asked', () => {
  let loads = 0
  const html = renderToStaticMarkup(createElement(tab.SolutionTab, { slug: 'p', load: () => (loads += 1), catalog: fixtureCatalog }))
  assert.match(html, /Reference solution[\s\S]*Other designs pass too[\s\S]*Show solution/)
  assert.equal(loads, 0)
})

test('a shown solution has its sections in order, code in backticks and no HTML from its texts', () => {
  const html = renderToStaticMarkup(createElement(tab.SolutionView, { solution, catalog: fixtureCatalog }))
  assert.match(html, /<h2[^>]*>One <code>db<\/code><\/h2>[\s\S]*&lt;img src=x&gt;[\s\S]*canvas-svg[\s\S]*Sizes[\s\S]*How it works[\s\S]*Why this design[\s\S]*What it gives up[\s\S]*Files/)
  assert.doesNotMatch(html, /<img/)
  assert.doesNotMatch(html, /connect-layer/)
})

test('the sizes table leaves callers out and says sizes in words; files follow the parts', () => {
  assert.deepEqual(sizeRows(solution.canvas.parts, fixtureCatalog), [{ id: 'store', what: 'Cache', size: '2 nodes, 1 replica, zone a' }])
  assert.deepEqual(fileNames(solution.files, solution.canvas.parts), ['store.yaml', 'lb.yaml'])
})

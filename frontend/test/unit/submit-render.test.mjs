// What the Settings panel and the canvas keyboard list draw (FRONTEND.md 8). The components are JSX, so they are loaded through Vite's server-side loader and
// rendered to static HTML: no browser.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { fixtureCatalog } from '../helpers.mjs'

let server
let M
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  M = {
    SettingsPanel: (await server.ssrLoadModule('/src/problem/SettingsPanel.jsx')).SettingsPanel,
    KeyboardParts: (await server.ssrLoadModule('/src/problem/KeyboardParts.jsx')).KeyboardParts,
  }
})
after(async () => server && server.close())

const doc = { nodes: [{ id: 'n1', component: 'client', label: 'Web app', pos: [0, 0, 0] }, { id: 'n2', component: 'cache', pos: [4, 0, 0] }], groups: [], edges: [{ from: 'n1', to: 'n2' }] }
// Intent: the settings panel offers every control FRONTEND.md 8 lists, labelled, plus the shortcut list from the same table the keys use
// and no theme control: the top bar's switch is the one place the theme changes (owner, 2026-12-19)
test('the Settings panel lists font size, editor keys, timer, 3D quality and the shortcuts, and no theme', () => {
  const h = renderToStaticMarkup(createElement(M.SettingsPanel, { onClose() {} }))
  assert.doesNotMatch(h, /Theme|Follow the system/)
  for (const word of ['Editor font size', 'Editor keys', 'Vim', 'Show a timer', '3D quality', 'Automatic', 'Keyboard shortcuts', 'Ctrl/Cmd + Enter', 'Tab / Shift + Tab', 'role="dialog"']) assert.match(h, new RegExp(word.replace(/[+/]/g, '\\$&')))
})

// Intent: one real button per part in tab order, named by label and kind; arrows are listed in words
test('the keyboard parts list has a button per part and the arrows as text', () => {
  const h = renderToStaticMarkup(createElement(M.KeyboardParts, { doc, catalog: fixtureCatalog, highlight: 'n2', onHighlight() {}, onChange() {}, onEnter() {}, onNotice() {} }))
  assert.equal((h.match(/<button/g) || []).length, 2)
  assert.match(h, /aria-label="Web app, Client"/)
  assert.match(h, /Cache, selected/)
  assert.match(h, /Web app calls Cache/)
})

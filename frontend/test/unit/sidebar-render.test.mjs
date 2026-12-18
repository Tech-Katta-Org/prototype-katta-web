// What the parts list draws in its three shapes (FRONTEND.md 4.1, 4.4, 8): open on a desktop, folded to icons, and the phone's bottom sheet. The component is JSX, so it is loaded through
// Vite's server-side loader and rendered to static HTML: no browser. Behaviour that needs a real browser (focus, Enter, touch) was checked with Playwright and is not repeated here.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { fixtureCatalog } from '../helpers.mjs'

let server
let Sidebar
let CardClose
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  Sidebar = (await server.ssrLoadModule('/src/problem/Sidebar.jsx')).Sidebar
  CardClose = (await server.ssrLoadModule('/src/problem/CardClose.jsx')).CardClose
})
after(async () => server && server.close())

const render = (props) => renderToStaticMarkup(createElement(Sidebar, { catalog: fixtureCatalog, thumbs3d: false, onAdd() {}, ...props }))

// why: the desktop list is unchanged by the phone work: a real + button per row, no sheet controls
test('the open desktop list has a + button per row and no sheet controls', () => {
  const html = render({})
  assert.match(html, /class="icon-btn sm comp-add"/)
  assert.doesNotMatch(html, /sheet-close/)
  assert.doesNotMatch(html, /role="dialog"/)
  assert.doesNotMatch(html, /\shidden=""/)
})

// why: a sheet that is not open must not be reachable by Tab or a screen reader, and `hidden` does that without throwing away the search text
test('a closed sheet is hidden, an open one is a dialog named Parts with a Done button', () => {
  assert.match(render({ sheet: true, open: false }), /<aside[^>]*\shidden=""/)
  const open = render({ sheet: true, open: true })
  assert.doesNotMatch(open, /<aside[^>]*\shidden=""/)
  assert.match(open, /role="dialog"/)
  assert.match(open, /aria-label="Parts"/)
  assert.match(open, /sheet-close/)
  // the fold button is a desktop control
  assert.doesNotMatch(open, /sidebar-fold/)
})

// why: a sheet is as wide as the screen, so it never folds to icons: its rows keep the real + button and need no button role of their own
test('every row of the sheet keeps its + button (a sheet is never folded)', () => {
  const html = render({ sheet: true, open: true })
  assert.equal((html.match(/comp-add/g) || []).length, fixtureCatalog.components.filter((c) => !c.retired).length)
  assert.doesNotMatch(html, /role="button"/)
})

test('the close button of a card says what it does', () => {
  const html = renderToStaticMarkup(createElement(CardClose, { onClose() {} }))
  assert.match(html, /aria-label="Close the card"/)
})

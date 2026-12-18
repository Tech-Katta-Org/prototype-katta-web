// The loading, error and empty states every page shares (ui.jsx, hooks.js, NotFound): they must give a friendly line and a next step, never a raw error.
// The components are JSX, so they are loaded through Vite's server-side loader and rendered to static HTML (no browser), as sidebar-render.test.mjs does.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { OFFLINE_TEXT, SERVER_TEXT, UNREACHABLE_TEXT, errorKind, errorText } from '../../src/hooks.js'
import { ApiError } from '../../src/api.js'

let server
let ui
let NotFound
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  ui = await server.ssrLoadModule('/src/ui.jsx')
  NotFound = (await server.ssrLoadModule('/src/pages/NotFound.jsx')).NotFound
})
after(async () => server && server.close())

// ---------- what kind of failure ----------

// Intent: each failure maps to the one friendly line a reader should see, and a 4xx the API explained keeps its own words
test('errorText turns a network failure, a 5xx and an offline browser into friendly lines', () => {
  assert.equal(errorText(new ApiError(0, 'Network error: could not reach the server'), true), UNREACHABLE_TEXT)
  assert.equal(errorText(new ApiError(0, 'Network error: could not reach the server'), false), OFFLINE_TEXT)
  assert.equal(errorText(new ApiError(503, 'upstream boom'), true), SERVER_TEXT)
  assert.equal(errorText(new ApiError(429, 'Slow down: try again in 5 seconds'), true), 'Slow down: try again in 5 seconds')
})

// Intent: a bare fetch or chunk-load error that never went through api.js (a lazy page) is not shown as "TypeError: Failed to fetch"
test('a bare TypeError or a failed dynamic import counts as unreachable', () => {
  assert.equal(errorKind(new TypeError('Failed to fetch'), true), 'unreachable')
  assert.equal(errorKind(new Error('Failed to fetch dynamically imported module: /a.js'), true), 'unreachable')
  assert.equal(errorText(new TypeError('Failed to fetch'), true), UNREACHABLE_TEXT)
  assert.equal(errorKind(new Error('x is not a function'), true), 'other')
})

test('a 404 is its own kind, so pages can show Not found instead of an error', () => {
  assert.equal(errorKind(new ApiError(404, 'Not found'), true), 'notfound')
})

// ---------- the shared pieces ----------

// Intent: loading says so in words for a screen reader and holds space with bars, so the page does not jump
test('Loading has a status line, aria-busy and the requested number of bars', () => {
  const html = renderToStaticMarkup(createElement(ui.Loading, { what: 'Loading articles', rows: 4 }))
  assert.match(html, /role="status"/)
  assert.match(html, /aria-busy="true"/)
  assert.match(html, /Loading articles…/)
  assert.equal((html.match(/skel-bar/g) || []).length, 4)
})

// Intent: an error shows the friendly text and a Retry only when the page can retry
test('ErrorBox shows friendly text and a Retry button only when given a retry', () => {
  const err = new ApiError(503, 'upstream boom')
  const withRetry = renderToStaticMarkup(createElement(ui.ErrorBox, { error: err, onRetry() {} }))
  assert.match(withRetry, new RegExp(SERVER_TEXT))
  assert.match(withRetry, /Retry/)
  assert.doesNotMatch(withRetry, /upstream boom/)
  assert.doesNotMatch(renderToStaticMarkup(createElement(ui.ErrorBox, { error: err })), /Retry/)
})

test('EmptyState says what is missing and what to do', () => {
  const html = renderToStaticMarkup(createElement(ui.EmptyState, { title: 'No problems match "zzz".' }, 'Try fewer words.'))
  assert.match(html, /No problems match/)
  assert.match(html, /Try fewer words/)
})

// Intent: a missing article or problem points at its own list as well as home
test('NotFound offers the list it belongs to and a way home', () => {
  const html = renderToStaticMarkup(createElement(NotFound, { what: 'problem', to: '/problems', toLabel: 'Browse all problems' }))
  assert.match(html, /could not find that problem/)
  assert.match(html, /Browse all problems/)
  assert.match(html, /Go home/)
  assert.match(renderToStaticMarkup(createElement(NotFound, {})), /that page/)
})

// ---------- the CSS that carries the states ----------

const appCss = readFileSync(new URL('../../src/styles/app.css', import.meta.url), 'utf8')

// Intent: the skeleton shimmer is decoration, so reduced motion turns it off
test('the skeleton shimmer stops under prefers-reduced-motion', () => {
  assert.match(appCss, /prefers-reduced-motion: reduce\) \{ \.skel-bar \{ animation: none/)
})

// Intent: a form field a keyboard reader tabs into shows a ring as strong as a button's
test('fields get a 2px focus-visible ring, not a 1px focus outline', () => {
  assert.match(appCss, /input:focus-visible[^{]*\{ outline: 2px solid var\(--accent\)/)
})

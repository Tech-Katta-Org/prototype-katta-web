// What the Result tab, the Submissions tab, the Settings panel and the canvas keyboard list draw (FRONTEND.md 7.3, 7.4, 8). The components are JSX, so they are loaded through Vite's
// server-side loader and rendered to static HTML: no browser. The results are hand-made in the shape the API stores (JUDGE.md 8.7), hidden tests as title and status only.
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
    ResultTab: (await server.ssrLoadModule('/src/problem/ResultTab.jsx')).ResultTab,
    SubmissionsTab: (await server.ssrLoadModule('/src/problem/SubmissionsTab.jsx')).SubmissionsTab,
    CanvasSummary: (await server.ssrLoadModule('/src/problem/SubmissionsTab.jsx')).CanvasSummary,
    SettingsPanel: (await server.ssrLoadModule('/src/problem/SettingsPanel.jsx')).SettingsPanel,
    KeyboardParts: (await server.ssrLoadModule('/src/problem/KeyboardParts.jsx')).KeyboardParts,
  }
})
after(async () => server && server.close())

const doc = { nodes: [{ id: 'n1', component: 'client', label: 'Web app', pos: [0, 0, 0] }, { id: 'n2', component: 'cache', pos: [4, 0, 0] }], groups: [], edges: [{ from: 'n1', to: 'n2' }] }
const files = { files: {} }
const render = (state, signedIn = true) => renderToStaticMarkup(createElement(M.ResultTab, { state, signedIn, doc, files, onSelect() {}, onOpenFile() {} }))

// a stored Accepted: the visible tests, one hidden test as title and status, the scale in bands
const accepted = {
  id: 's1', status: 'done', verdict: 'Accepted', passed: 2, total: 2, hiddenPassed: true, stage: 'run', message: null, hints: [{ message: 'Add a cache in front of the database' }],
  results: [{ id: 'v1', title: 'Basic', status: 'passed' }, { id: 'v2', title: 'Retry', status: 'passed' }, { id: 'h1', title: 'Secret case', hidden: true, status: 'passed' }],
  scale: {
    estimate: false, bands: true, score: { maxRps: 5000, headroom: 5, atLeastMax: false, bottleneck: 'Database' },
    tests: [
      { id: 'l1', kind: 'load', title: 'Peak', status: 'passed', parts: [{ part: 'n1', name: 'Web app', band: 'under 70 %' }, { part: 'n2', name: 'Cache', band: '70-100 %' }], functions: [{ name: 'get_order', targetMs: 200, within: true }, { name: 'place_order', targetMs: 300, within: false }] },
      { id: 's1', kind: 'stress', title: 'Growth', status: 'passed', headroom: 5, maxRps: 5000, atLeastMax: false },
      { id: 'h9', kind: 'load', title: 'Hidden load', hidden: true, status: 'failed', message: 'a part is over 100 % busy' },
    ],
  },
}

// Intent: the verdict is large with its colour class and its words, visible is passed / total, the hidden line is one sentence, the scale is bands (no percentages, no ms), the hints show
test('an accepted submission shows verdict, visible count, the hidden line, bands and hints', () => {
  const h = render({ phase: 'done', submission: accepted, first: false })
  assert.match(h, /tone-ok/)
  assert.match(h, />Accepted</)
  assert.match(h, /2 \/ 2 visible tests/)
  assert.match(h, /All hidden tests passed/)
  assert.doesNotMatch(h, /Secret case/, 'a passing hidden test is not listed')
  assert.match(h, /under 70 %/)
  assert.match(h, /70-100 %/)
  assert.match(h, /within the target of 200 ms/)
  assert.match(h, /over the target of 300 ms/)
  assert.match(h, /holds[^<]*5[^<]*× the peak/)
  assert.match(h, /Database breaks first/, 'the stored score names the first part to break')
  assert.match(h, /Hidden test Hidden load: <span[^>]*>failed/, 'a hidden scale test is its title and status only')
  assert.match(h, /Hints \(1\)/)
  assert.doesNotMatch(h, /celebration/, 'no celebration for a later Accepted')
})

test('the first Accepted is celebrated in words', () => {
  const h = render({ phase: 'done', submission: accepted, first: true })
  assert.match(h, /data-testid="celebration"/)
  assert.match(h, /Accepted\. You solved this problem/)
})

// Intent: a wrong answer names only the first failed hidden title; nothing else of it is drawn
test('a hidden failure shows only its title', () => {
  const wrong = { id: 's2', status: 'done', verdict: 'Wrong Answer', passed: 2, total: 2, hiddenPassed: false, stage: 'run', message: null, hints: [], failed: { id: 'h1', title: 'Retrying place_order charged the card twice', hidden: true }, results: [{ id: 'h1', title: 'Retrying place_order charged the card twice', hidden: true, status: 'failed' }] }
  const h = render({ phase: 'done', submission: wrong })
  assert.match(h, /tone-bad/)
  assert.match(h, /Hidden test failed: Retrying place_order charged the card twice/)
  assert.doesNotMatch(h, /data-testid="failed-test"/)
})

test('a visible failure says the hidden tests were not run', () => {
  const wrong = { id: 's3', status: 'done', verdict: 'Wrong Answer', passed: 1, total: 2, hiddenPassed: false, stage: 'run', message: null, hints: [], results: [{ id: 'v1', title: 'Basic', status: 'passed' }, { id: 'v2', title: 'Retry', status: 'failed' }] }
  const h = render({ phase: 'done', submission: wrong })
  assert.match(h, /Hidden tests not run/)
  assert.doesNotMatch(h, /hidden failed/i)
})

// Intent: every phase has its words: saving, Queued, Running, an error (plain), signed out
test('the waiting, error and signed-out states have their words', () => {
  assert.match(render({ phase: 'saving' }), /Saving your work/)
  assert.match(render({ phase: 'waiting', status: 'queued' }), />Queued…</)
  assert.match(render({ phase: 'waiting', status: 'running' }), />Running…</)
  const err = render({ phase: 'error', message: 'The judge is busy; try again in a minute.' })
  assert.match(err, /role="alert"/)
  assert.match(err, /The judge is busy/)
  assert.match(render({ phase: 'idle' }), /Submit your design/)
  assert.match(render({ phase: 'idle' }, false), /Sign in to submit/)
})

const list = (rows, extra = {}) => renderToStaticMarkup(createElement(M.SubmissionsTab, { slug: 'p', signedIn: true, list: { state: 'ready', rows }, catalog: fixtureCatalog, onRestore() {}, ...extra }))

// Intent: each row has the colour class AND the word, the visible count, the hidden state, the score band and a button to open it; an in-flight row says Queued
test('the Submissions tab lists verdicts with words, counts, hidden state and the score band', () => {
  const h = list([
    { id: 'a', status: 'done', verdict: 'Accepted', passed: 2, total: 2, hiddenPassed: true, score: { headroom: 5, atLeastMax: false }, createdAt: '2026-12-16T10:00:00Z' },
    { id: 'b', status: 'done', verdict: "Doesn't Scale", passed: 2, total: 2, hiddenPassed: true, score: { headroom: 1.5, atLeastMax: false }, createdAt: '2026-12-16T09:00:00Z' },
    { id: 'c', status: 'queued', verdict: null, passed: null, total: null, hiddenPassed: null, score: null, createdAt: '2026-12-16T11:00:00Z' },
  ])
  assert.match(h, /tone-ok">Accepted</)
  assert.match(h, /tone-warn">Doesn&#x27;t Scale</)
  assert.match(h, /2 \/ 2<!-- --> visible|2 \/ 2 visible/)
  assert.match(h, /hidden: passed/)
  assert.match(h, /5 × the peak/)
  assert.match(h, />Queued</)
  assert.equal((h.match(/<button/g) || []).length, 3, 'each row is a real button')
})

// Intent: found in a real browser pass: two unlabelled servers calling one database make two arrows with the same words, and keying the list by that text made React
// warn about duplicate keys (and drop or repeat rows). Every row needs its own key. The element tree is read directly because the server renderer never checks keys.
test('a stored canvas with two arrows that read the same gives every row its own key', () => {
  const summary = { parts: [{ id: 'a', name: 'App server', kind: 'App server' }], arrows: ['App server calls SQL database', 'App server calls SQL database'] }
  const ul = M.CanvasSummary({ summary })
  const rows = ul.props.children.flat().filter(Boolean)
  const keys = rows.map((r) => r.key)
  assert.equal(keys.length, 3)
  assert.equal(new Set(keys).size, keys.length, `keys must be unique, got ${keys.join(' | ')}`)
  assert.equal((renderToStaticMarkup(ul).match(/App server calls SQL database/g) || []).length, 2)
})

test('the Submissions tab handles signed out, empty and failed lists', () => {
  assert.match(renderToStaticMarkup(createElement(M.SubmissionsTab, { slug: 'p', signedIn: false, list: { state: 'idle', rows: [] }, catalog: fixtureCatalog, onRestore() {} })), /Sign in to see your submissions/)
  assert.match(list([]), /No submissions yet/)
  assert.match(list([], { list: { state: 'error', rows: [], message: 'The judge is busy; try again in a minute.' } }), /role="alert"/)
})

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

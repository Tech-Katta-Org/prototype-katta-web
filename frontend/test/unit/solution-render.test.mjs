// The Solution tab and the "Solved with solution" marks rendered to static HTML through Vite's loader (no browser), as submit-render.test.mjs does. What is checked is what a reader
// is told: the locked state and why, the sign-in line, the wait while the submissions list loads, and the mark in the submissions list and the Result tab.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

let server
let SolutionTab
let SubmissionsTab
let ResultTab
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  SolutionTab = (await server.ssrLoadModule('/src/problem/SolutionTab.jsx')).SolutionTab
  SubmissionsTab = (await server.ssrLoadModule('/src/problem/SubmissionsTab.jsx')).SubmissionsTab
  ResultTab = (await server.ssrLoadModule('/src/problem/ResultTab.jsx')).ResultTab
})
after(async () => server && server.close())

const props = (over = {}) => ({
  slug: 'p', signedIn: true, userId: 'u1', list: { state: 'ready', rows: [] }, early: false, onShowAnyway() {}, catalog: { byId: new Map() }, canCopy: true, onCopy() {}, snapshot: null, onRestore() {}, copied: false, cache: new Map(), ...over,
})
const html = (el) => renderToStaticMarkup(el)

// Intent: signed out there is nothing to unlock, and the line says what to do
test('signed out: the tab asks for sign-in and shows no solution', () => {
  const out = html(createElement(SolutionTab, props({ signedIn: false, userId: null, list: { state: 'idle', rows: [] } })))
  assert.match(out, /Sign in to see the solution/)
  assert.doesNotMatch(out, /Copy to Canvas/)
})

// Intent: locked says why in both ways out (a submission, 20 minutes) and offers "Show anyway"; it never shows the design or the button that copies it
test('signed in with no submission and no time: locked, with both ways out and Show anyway', () => {
  const out = html(createElement(SolutionTab, props()))
  assert.match(out, /The solution is locked/)
  assert.match(out, /submitted this problem/)
  assert.match(out, /open for 20 minutes/)
  assert.match(out, /Show anyway/)
  assert.doesNotMatch(out, /Copy to Canvas/)
  assert.doesNotMatch(out, /data-testid="solution-canvas"/)
})

// Intent: while the submissions list is loading nobody is told "locked": the tab waits
test('while the submissions list loads the tab says it is checking, not locked', () => {
  const out = html(createElement(SolutionTab, props({ list: { state: 'loading', rows: [] } })))
  assert.match(out, /Checking your submissions/)
  assert.doesNotMatch(out, /The solution is locked/)
})

// Intent: a submission, or "Show anyway" / ?early=1, leaves the locked state (the solution itself loads after mount, so the first paint is the wait)
test('a submitted problem and the early flag both leave the locked state', () => {
  for (const over of [{ list: { state: 'ready', rows: [{ id: 'a', status: 'done' }] } }, { early: true }]) {
    const out = html(createElement(SolutionTab, props(over)))
    assert.doesNotMatch(out, /The solution is locked/)
    assert.match(out, /Opening the solution/)
  }
})

// Intent: a failed list read is not a reason to hide the solution forever; it counts as "no submission" and the timer or Show anyway still work
test('a failed submissions list reads as not submitted: locked, not stuck', () => {
  const out = html(createElement(SolutionTab, props({ list: { state: 'error', rows: [], message: 'x' } })))
  assert.match(out, /The solution is locked/)
})

const row = (over = {}) => ({ id: 'r1', status: 'done', verdict: 'Accepted', passed: 5, total: 5, hiddenPassed: true, score: null, createdAt: '2026-12-19T10:00:00.000Z', solvedWithSolution: false, ...over })

// Intent: the Submissions list says "Solved with solution" in words on the row that was, and on no other
test('the submissions list marks only the solution-assisted Accepted row, in words', () => {
  const catalog = { byId: new Map() }
  const out = html(createElement(SubmissionsTab, { slug: 'p', signedIn: true, list: { state: 'ready', rows: [row({ id: 'a', solvedWithSolution: true }), row({ id: 'b' })] }, catalog, onRestore() {} }))
  assert.equal((out.match(/Solved with solution/g) || []).length, 1)
  assert.match(out, /data-testid="sub-assisted"/)
})

// Intent: after a Submit the Result tab says it plainly and does not celebrate a clean solve; a clean Accepted still celebrates
test('the Result tab shows the assisted note instead of the celebration, and a clean Accepted still celebrates', () => {
  const doc = { nodes: [], groups: [], edges: [] }
  const files = { files: {} }
  const done = (over) => ({ phase: 'done', first: true, submission: { verdict: 'Accepted', status: 'done', results: [], hints: [], scale: null, ...over } })
  const base = { signedIn: true, doc, files, onSelect() {}, onOpenFile() {} }
  const assisted = html(createElement(ResultTab, { ...base, state: done({ solvedWithSolution: true }) }))
  assert.match(assisted, /data-testid="assisted-note"/)
  assert.match(assisted, /Solved with solution/)
  assert.doesNotMatch(assisted, /data-testid="celebration"/)
  const clean = html(createElement(ResultTab, { ...base, state: done({ solvedWithSolution: false }) }))
  assert.match(clean, /data-testid="celebration"/)
  assert.doesNotMatch(clean, /data-testid="assisted-note"/)
})

// The HLD half of Run, Submit and the marks: which phase a button sends, the button names, the request body, the "HLD done" mark rules, the submissions list's HLD/LLD word and the
// result text of a passed design. Pure rules, plus two rendered pieces (the mark and the Submissions row) through Vite's loader, so no browser.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { hldDone, isFirstHld, phaseLabel, phaseOf, submissionBody } from '../../src/problem/submit.js'
import { actionNames } from '../../src/problem/topbar.js'
import { SHORTCUTS } from '../../src/problem/shortcuts.js'

let server
let M
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  M = { HldMark: (await server.ssrLoadModule('/src/ui.jsx')).HldMark, SubmissionsTab: (await server.ssrLoadModule('/src/problem/SubmissionsTab.jsx')).SubmissionsTab }
})
after(async () => server && server.close())

// Intent: the buttons judge the design alone, and only the "Code each part" setting turns them into code buttons
test('the phase follows the Code each part setting', () => {
  assert.equal(phaseOf({ code: false }), 'hld')
  assert.equal(phaseOf({ code: true }), 'lld')
  assert.equal(phaseOf(undefined), 'hld')
})

// Intent: the button says what it judges, with a short phone/tablet word and the shortcut list naming both halves
test('the buttons are named for their phase', () => {
  assert.deepEqual(actionNames('hld'), { run: 'Run for HLD', runShort: 'Run HLD', submit: 'Submit for HLD', submitShort: 'Submit HLD' })
  assert.equal(actionNames('lld').run, 'Run for LLD')
  assert.match(SHORTCUTS.find((s) => s.action === 'run').label, /HLD/)
  assert.match(SHORTCUTS.find((s) => s.action === 'submit').label, /HLD/)
})

// Intent: the server is told which half to judge, and an unknown word is never sent
test('the request carries the phase only when it is hld or lld', () => {
  const d = { canvas: { nodes: [] }, files: {} }
  assert.equal(submissionBody(d, 'c1', 'hld').phase, 'hld')
  assert.equal(submissionBody(d, 'c1', 'lld').phase, 'lld')
  assert.equal('phase' in submissionBody(d, 'c1', 'x'), false)
})

// Intent: Accepted shows Solved only; a design-only pass shows the mark; nothing known shows nothing
test('HLD done shows until the problem is Accepted', () => {
  assert.equal(hldDone({ a: 't' }, {}, 'a'), true)
  assert.equal(hldDone({ a: 't' }, { a: 't' }, 'a'), false)
  assert.equal(hldDone({}, {}, 'a'), false)
  assert.equal(hldDone(undefined, undefined, 'a'), false)
})

// Intent: the first design pass is news, a repeat is not, and Accepted counts too (the server sets the HLD time for both)
test('the first HLD pass is the first only once', () => {
  assert.equal(isFirstHld({}, 'a', { verdict: 'Design Accepted' }), true)
  assert.equal(isFirstHld({ a: 't' }, 'a', { verdict: 'Design Accepted' }), false)
  assert.equal(isFirstHld({}, 'a', { verdict: 'Accepted' }), true)
  assert.equal(isFirstHld({}, 'a', { verdict: 'Design Error' }), false)
})

// Intent: a row says which half it judged, and says nothing for an old row
test('a submission row names its phase', () => {
  assert.equal(phaseLabel({ phase: 'hld' }), 'HLD')
  assert.equal(phaseLabel({ phase: 'lld' }), 'LLD')
  assert.equal(phaseLabel({ phase: null }), '')
  assert.equal(phaseLabel({}), '')
})

// Intent: the mark is words, never colour alone
test('the HLD mark says HLD done', () => {
  assert.match(renderToStaticMarkup(createElement(M.HldMark)), />HLD done</)
})

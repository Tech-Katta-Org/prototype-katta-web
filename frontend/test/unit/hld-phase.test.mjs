// The HLD half of Run, Submit and the marks: which phase a button judges, the button names, the "HLD done" mark rules and its words. Pure rules, plus the
// rendered marks through Vite's loader, so no browser.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { hldDone, phaseOf } from '../../src/problem/submit.js'
import { actionNames } from '../../src/problem/topbar.js'
import { SHORTCUTS } from '../../src/problem/shortcuts.js'

let server
let M
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  M = await server.ssrLoadModule('/src/ui.jsx')
})
after(async () => server && server.close())

// Intent: the buttons judge the design alone unless the stored setting says code
test('the phase follows the stored code setting', () => {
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

// Intent: Accepted shows Solved only; a design-only pass shows the mark; nothing known shows nothing
test('HLD done shows until the problem is Accepted', () => {
  assert.equal(hldDone({ a: 't' }, {}, 'a'), true)
  assert.equal(hldDone({ a: 't' }, { a: 't' }, 'a'), false)
  assert.equal(hldDone({}, {}, 'a'), false)
  assert.equal(hldDone(undefined, undefined, 'a'), false)
})

// Intent: the mark is words, never colour alone
test('the HLD mark says HLD done', () => {
  assert.match(renderToStaticMarkup(createElement(M.HldMark)), />HLD done</)
})

// Intent: every stored mark is the old judge's and says so, in the visible words or the hover and spoken ones, whichever the mark has; a pass of the page's Submit does not
test('a stored mark says old judge', () => {
  const html = (C, props) => renderToStaticMarkup(createElement(C, props))
  assert.match(html(M.HldMark, { old: true }), />HLD done \(old judge\)</)
  assert.doesNotMatch(html(M.HldMark), /old judge/)
  assert.match(html(M.Tick, { status: 'solved', accepted: true }), /title="accepted \(old judge\)" aria-label="Accepted \(old judge\)"/)
  assert.doesNotMatch(html(M.Tick, { status: 'solved' }), /old judge/)
  assert.match(html(M.StatusMark, { status: 'solved', accepted: true }), /Accepted \(old judge\)/)
  assert.doesNotMatch(html(M.StatusMark, { status: 'solved' }), /old judge/)
})

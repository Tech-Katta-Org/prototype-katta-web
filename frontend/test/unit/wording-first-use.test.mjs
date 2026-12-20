// The words of a result for a first-time reader (first-user test, pains 4, 6 and 9): the design pass says what it checked, a count appears only for code that ran,
// the hidden-tests line never contradicts the list under it, and the line about what Submit adds is there before the first Submit.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { VERDICT_WORDS, countText, verdictTitle, verdictWords } from '../../src/problem/result.js'
import { hiddenSummary, listsHiddenTests, rowVerdict, visibleCount } from '../../src/problem/submit.js'

let server
let M
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  M = { TestResult: (await server.ssrLoadModule('/src/problem/TestResult.jsx')).TestResult, ResultTab: (await server.ssrLoadModule('/src/problem/ResultTab.jsx')) }
})
after(async () => server && server.close())

const design = { verdict: 'Design Accepted', stage: 'scale', passed: 0, total: 5, hiddenPassed: false, results: [], hld: true, message: 'the design holds every load, stress and failure test', scale: { tests: [{ id: 'h1', kind: 'load', title: 'Rush hour', hidden: true, status: 'passed' }] } }
const doc = { nodes: [], groups: [], edges: [] }
const show = (result, extra = {}) => renderToStaticMarkup(createElement(M.TestResult, { run: { phase: 'done', result }, doc, files: { files: {} }, onSelect() {}, onOpenFile() {}, ...extra }))

// why: a design pass beside "0 / 5 tests" read as a half pass; no code ran
test('a passed design says "Design checks passed" and shows no code test count', () => {
  assert.equal(verdictWords('Design Accepted'), 'Design checks passed')
  assert.equal(verdictTitle(design), 'Design checks passed')
  assert.equal(countText(design, true), null)
  const h = show(design, { submitted: true })
  assert.match(h, /Design checks passed/)
  assert.doesNotMatch(h, /Design Accepted/)
  assert.doesNotMatch(h, /0 \/ 5/)
  // the colour still follows the stored verdict
  assert.match(h, /tone-info/)
})

// why: only the design verdict is renamed; code results keep their words and counts
test('code results keep their count and every other verdict keeps its words', () => {
  assert.equal(countText({ verdict: 'Wrong Answer', passed: 2, total: 5 }, false), '2 / 5 tests')
  assert.equal(countText({ verdict: 'Accepted', passed: 5, total: 5 }, true), '5 / 5 visible tests')
  assert.equal(countText({ verdict: 'Accepted', passed: 0, total: 0 }, false), null)
  assert.equal(verdictWords("Doesn't Scale"), "Doesn't Scale")
  assert.deepEqual(Object.keys(VERDICT_WORDS), ['Design Accepted'])
  // the Submissions list says the same words and shows no count for a design pass
  assert.equal(rowVerdict({ status: 'done', verdict: 'Design Accepted' }), 'Design checks passed')
  assert.equal(visibleCount({ verdict: 'Design Accepted', passed: 0, total: 5 }), '')
  assert.equal(visibleCount({ verdict: 'Wrong Answer', passed: 1, total: 5 }), '1 / 5')
})

// why: "Hidden tests not run" under a list of hidden tests is false
test('"Hidden tests not run" is never said beside a list of hidden tests', () => {
  assert.equal(listsHiddenTests(design), true)
  assert.equal(hiddenSummary(design).kind, 'none')
  assert.doesNotMatch(show(design, { submitted: true }), /Hidden tests not run/)
  // with no hidden test listed it still says so, as before
  assert.deepEqual(hiddenSummary({ verdict: 'Wrong Answer', hiddenPassed: false, results: [{ id: 'v1', status: 'failed' }] }), { kind: 'notrun', text: 'Hidden tests not run' })
  assert.equal(listsHiddenTests(null), false)
})

// why: a failed code Submit never reaches the hidden tests (they are marked skipped and not drawn), so the reader must still be told they were not run
test('a failed LLD Submit with skipped hidden rows still says the hidden tests were not run', () => {
  const failedLld = { verdict: 'Wrong Answer', passed: 1, total: 2, hiddenPassed: false, results: [{ id: 'v1', title: 'Basic', status: 'failed' }, { id: 'h1', title: 'Hidden one', hidden: true, status: 'skipped' }], scale: { tests: [{ id: 'h2', kind: 'load', title: 'Rush', hidden: true, status: 'skipped' }] } }
  assert.equal(listsHiddenTests(failedLld), false)
  assert.deepEqual(hiddenSummary(failedLld), { kind: 'notrun', text: 'Hidden tests not run' })
  // hidden correctness rows alone are not drawn after a Submit, so they never count as "listed"
  assert.equal(listsHiddenTests({ results: [{ id: 'h1', hidden: true, status: 'passed' }] }), false)
  // a design result with a skipped hidden scale test is not "listed" either
  assert.equal(listsHiddenTests({ scale: { tests: [{ hidden: true, status: 'skipped' }] } }), false)
})

// why: the reader is told before the first Submit what it adds beyond Run
test('the line about what Submit adds shows before the first Submit only', () => {
  const idle = { phase: 'idle' }
  const render = (firstHld) => renderToStaticMarkup(createElement(M.ResultTab.ResultTab, { state: idle, signedIn: true, doc, files: { files: {} }, onSelect() {}, onOpenFile() {}, firstHld }))
  assert.match(render(true), /Submit also tries 3x the peak and one part, or one zone, going down\./)
  assert.doesNotMatch(render(false), /Submit also tries/)
  assert.equal(M.ResultTab.SUBMIT_EXTRA, 'Submit also tries 3x the peak and one part, or one zone, going down.')
})

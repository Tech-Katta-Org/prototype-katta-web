// Why: what each state of the LLD results says, drawn from real judge results, so a change in renovate's result shape is noticed here
import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { findApi } from '../dev/data.mjs'
import './alias.mjs'
import './jsx.mjs'

const { LldResults } = await import('../src/code/results/LldResults.jsx')
const { countErrors, errorGroups, pathIn, shownOf, verdictText } = await import('../src/code/results/words.js')

const base = join(findApi(), 'content/problems2')
const { loadDesigns } = createRequire(join(findApi(), 'backend/package.json'))('./judge2/lld/calibrate/designs.js')
const { sentOf } = await import('../../frontend/src/judge2/lld/sent.js')
const { exampleRequest, buildSend, endpointKey } = await import('../../frontend/src/judge2/lld/send.js')
const judge = await import('../../frontend/src/judge2/lld/vendor/lld-judge.js')
const { default: runtimeFiles } = await import('../../frontend/src/judge2/lld/vendor/lld-runtime.js')
const { default: data } = await (await import('../src/data/lld.js')).LLD['url-shortener']()
const { loadPyodide } = await import('../node_modules/pyodide/pyodide.mjs')

// Why one Python for the file: starting it takes seconds
const runtime = judge.createBrowserRuntime(await loadPyodide({ env: { ...judge.PYODIDE_ENV }, stdout: () => {}, stderr: () => {} }), runtimeFiles)
const designs = loadDesigns('url-shortener', { root: base })
const FILE = 'link_server.py'
const judged = async (design) => {
  const { canvas, files } = design
  const paths = Object.fromEntries(Object.keys(files).map((name) => [name, `lld/x/${name}`]))
  const input = { canvas, files, paths }
  return { input, sent: sentOf(input), files: { files: Object.fromEntries(Object.entries(files).map(([n, t]) => [paths[n], t])) }, result: await judge.runBrowser({ data, canvas, files, runtime }) }
}
const inHandlers = (body) => designs.design('correct/sql-cache-aside', (f) => ({ ...f, [FILE]: f[FILE].replace(/(def (open_link|create_link)\(.*\n)/g, `$1${body}`) }))
const pass = await judged(designs.design('correct/sql-cache-aside'))
const fail = await judged(designs.design('wrong/no-expiry-check'))
const crash = await judged(inHandlers('    x = {}["nope"]\n'))
const broken = await judged(inHandlers('    def (\n'))

const send = (replies = []) => ({ endpoints: data.problem.endpoints, picked: endpointKey(data.problem.endpoints[0]), text: '{}', replies, busy: false, note: '', edited: false, kept: { current: null } })
const draw = (run, over = {}) =>
  renderToStaticMarkup(
    createElement(LldResults, {
      load: { state: 'ready', pct: 100 },
      run: run.result ? { phase: 'done', result: run.result, sent: run.sent } : run,
      submit: { phase: 'idle', outcome: null, failure: null },
      last: 'run',
      presses: 0,
      hiddenTests: false,
      files: run.files ?? { files: {} },
      canvas: run.sent?.canvas ?? '',
      names: new Map(),
      titles: new Map(data.visible.map((t) => [t.id, t.title])),
      send: send(),
      ...over,
    }),
  )

// Why: a visitor has no hidden tests, so no line may say or promise that they ran
test('a passing Run and Submit, without claiming hidden tests', () => {
  const html = draw(pass)
  assert.match(html, /Visible tests passed/)
  assert.doesNotMatch(html, /hidden test/i)
  const submitted = draw({ phase: 'idle' }, { last: 'submit', submit: { phase: 'done', outcome: { result: pass.result, sent: pass.sent, saved: true } }, files: pass.files, canvas: pass.sent.canvas })
  // the words HLD uses
  assert.match(submitted, /Passed all visible tests\.(?! Hidden)/)
  assert.match(submitted, /<h2>Accepted<\/h2><strong class="nohidden">Hidden tests did not run<\/strong>/)
  // the sent request's claim and the skip reason are the page's own words
  const skipped = draw({ phase: 'done', result: { ...pass.result, results: [{ id: 'x', title: 'Caches', summary: 'Caches: your design has no cache', status: 'skip', visibility: 'visible', endpoints: [] }] }, sent: pass.sent })
  assert.match(skipped, /skipped: no cache/)
  assert.match(skipped, /Not run: your design has no cache\./)
  assert.equal(verdictText(pass.result, { submitted: false, hiddenTests: false }), '')
})

// Why: the failed row is what the reader works from
test('a failed test shows what was sent, expected and came back, with a word for the failure', () => {
  const html = draw(fail)
  for (const words of [/<details open="">/, /<dt>Sent<\/dt>/, /<dt>Expected<\/dt>/, /<dt>Got<\/dt>/, /Failed/, /\d+ passed, \d+ failed/]) assert.match(html, words)
  assert.ok(html.indexOf('<li class="fail"><details') < html.indexOf('<li class="pass"><details'), 'failed first')
})

// Why: nobody could see what a passed test sends, and a generic repeat stood above the test that shows the fault
test('a passed visible test opens to its requests, a hidden one does not, and a generic repeat names the test it repeats', () => {
  assert.match(draw(pass), /<li class="pass"><details><summary class="row">[\s\S]*?<div class="detail"><ol><li><code>/)
  const trace = { hops: [{ operation: 'GET /x', part: 'a', copy: 1 }] }
  const row = (id, extra) => ({ id, title: `title ${id}`, status: 'pass', visibility: 'visible', endpoints: [], summary: id, traces: [trace], ...extra })
  const results = [
    row('L-G05', { generic: 'L-G05', status: 'fail', details: { reason: 'r', source: 'L-S-a' } }),
    row('L-S-a', { status: 'fail', details: { reason: 'own' } }),
    row('L-S-h', { visibility: 'hidden', traces: undefined }),
  ]
  const html = draw({ phase: 'done', result: { ...pass.result, verdict: 'Wrong Answer', results }, sent: pass.sent })
  assert.ok(html.indexOf('<b>title L-S-a') < html.indexOf('<b>title L-G05'))
  assert.match(html, /repeats: title L-S-a/)
  assert.match(html, /<li class="pass"><div class="row">/)
})

// Why: an error is only useful if a press leads to its line
test('errors carry the stored path and line, in the Errors tab and its count', () => {
  for (const run of [crash, broken]) {
    const state = { run: { phase: 'done', result: run.result, sent: run.sent }, submit: { outcome: null }, replies: [] }
    const groups = errorGroups(state, run.files, run.sent.canvas)
    assert.ok(countErrors(groups) > 0)
    assert.equal(groups[0].list[0].path, `lld/x/${FILE}`)
    assert.ok(groups[0].list[0].line > 0)
    assert.equal(groups[0].old, false)
    assert.equal(errorGroups(state, { files: {} }, run.sent.canvas)[0].list[0].path, null)
    assert.match(draw(run), new RegExp(`<button type="button" class="link where">${FILE} line \\d+`))
  }
  assert.match(draw(broken), /To fix/)
  assert.equal(pathIn('main.py', null, { files: {} }), 'main.py')
})

// Why: an old verdict must not pass for one of the code on screen
test('an edit marks the result and its errors as old', () => {
  const files = { files: { ...pass.files.files, [`lld/x/${FILE}`]: '# changed\nx = 1\n' } }
  assert.match(draw(pass, { files }), /You changed your code or drawing since\. Run again/)
})

// Why: each way of ending needs its own sentence and a way on
test('loading, running, stopped, time limit, load and judge failure', () => {
  assert.match(draw({ phase: 'idle' }, { load: { state: 'loading', pct: 40 } }), /Loading Python \(40%\)/)
  const loading = draw({ phase: 'running' }, { load: { state: 'loading', pct: 40 } })
  assert.match(loading, /aria-valuenow="40"/)
  assert.match(draw({ phase: 'running' }), /Running the visible tests/)
  assert.match(draw({ phase: 'stopped' }), /class="note" role="status"><p>Stopped\. Nothing was judged/)
  for (const [phase, words] of [['timeout', /30 seconds/], ['load', /Python could not load/], ['error', /judge could not run/]]) {
    const html = draw({ phase, message: 'boom' })
    assert.match(html, words)
    assert.match(html, /role="alert"/)
  }
  // a load failure shows before any press
  assert.match(draw({ phase: 'idle' }, { load: { state: 'failed', message: 'offline' } }), /Python could not load/)
  // Why: the browser's own "Failed to fetch" tells a reader nothing the sentence has not said
  assert.doesNotMatch(draw({ phase: 'idle' }, { load: { state: 'failed', message: 'Failed to fetch' } }), /Failed to fetch/)
  assert.doesNotMatch(draw({ phase: 'load', message: 'Failed to fetch' }), /Failed to fetch/)
})

// Why: the wait is long on a server, and a limit has no failed test to open
test('a Submit says where it is, and a limit says what to do', () => {
  const at = (submit) => draw({ phase: 'idle' }, { last: 'submit', load: { state: 'loading', pct: 1 }, submit: { phase: 'running', outcome: null, failure: null, ...submit } })
  assert.match(at({ server: true, stage: 'queued' }), /Submitting: waiting in line.*about 2 minutes.*Stop waiting/)
  assert.match(at({ server: true, stage: 'running' }), /Submitting: your code is being judged/)
  for (const [verdict, words] of [['Time Limit Exceeded', /ran longer/], ['Memory Limit Exceeded', /more memory/]]) assert.match(verdictText({ verdict, results: [] }, { submitted: true, hiddenTests: true }), words)
  const shown = shownOf({ last: 'submit', run: { phase: 'idle' }, submit: { phase: 'failed', failure: { message: 'No.' }, outcome: null }, load: { state: 'ready' } })
  assert.deepEqual([shown.ended, shown.failed], ['No.', true])
  assert.match(draw({ phase: 'idle' }), /Submit runs the visible tests here/)
})

// Why: a job from another device has no known code, and its verdict must not pass for the code on screen
test('a result of unknown or earlier code says so, and its errors are old', () => {
  const at = (outcome) => draw({ phase: 'idle' }, { last: 'submit', submit: { phase: 'done', outcome: { saved: true, ...outcome }, failure: null } })
  assert.match(at({ result: pass.result, sent: null }), /may be for other code/)
  assert.match(at({ result: pass.result, sent: pass.sent, earlier: true }), /Your new code was not submitted/)
  const groups = errorGroups({ run: { phase: 'idle' }, submit: { outcome: { result: crash.result, sent: null } }, replies: [] }, crash.files, crash.sent.canvas)
  assert.equal(groups[0].old, true)
})

// Why: the reply's shape is the judge's; a status, a time, a body and the parts must all come out of it
test('a sent request shows status, time, body and what each part did', async () => {
  const endpoint = data.problem.endpoints[0]
  const { send: request } = buildSend(endpoint, exampleRequest(endpoint))
  const reply = await judge.sendBrowser({ data, canvas: pass.input.canvas, files: pass.input.files, runtime, endpoint: endpointKey(endpoint), send: request })
  const html = draw({ phase: 'idle' }, { send: send([{ n: 1, request, reply, sent: pass.sent }]), files: pass.files, canvas: pass.sent.canvas })
  for (const words of [/What each part did/, /Start fresh/, /\d+ ms/, /link_server#\d/, new RegExp(`Answer ${reply.trace.response.status_code}`)]) assert.match(html, words)
})

// Why: the page's Submit keys are read before the box sees them, and in "Send a request" they mean Send
test('Ctrl + Enter in the request box is left to the box', async () => {
  const { judgeKey } = await import('../src/canvas/keys.js')
  const press = (target) => judgeKey({ key: 'Enter', ctrlKey: true, target })
  assert.equal(press({ closest: (selector) => (selector === 'textarea[data-keys=send]' ? {} : null) }), null)
  assert.equal(press({ closest: () => null }), 'run')
})

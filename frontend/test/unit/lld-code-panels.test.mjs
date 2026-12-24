// The Submit tab and the "Send a request" panel (judge2/lld/SubmitPanel.jsx, SendPanel.jsx), drawn to static HTML through Vite's server-side loader.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

let server
let SubmitPanel
let SendPanel
let Files
let OwnFiles
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  ;({ SubmitPanel } = await server.ssrLoadModule('/src/judge2/lld/SubmitPanel.jsx'))
  ;({ SendPanel } = await server.ssrLoadModule('/src/judge2/lld/SendPanel.jsx'))
  ;({ Files, OwnFiles } = await server.ssrLoadModule('/src/judge2/lld/FileList.jsx'))
})
after(async () => server && server.close())

const view = (submit, more = {}) => renderToStaticMarkup(createElement(SubmitPanel, { submit: { phase: 'idle', ...submit }, signedIn: true, stale: false, names: new Map(), canOpen: () => true, onOpen: () => {}, ...more }))

// Why: every state of a Submit has words: what it does, where it is, why it was refused
test('the Submit tab says what Submit does, where it is and why it was refused', () => {
  assert.match(view({}, { signedIn: false }), /Sign in to submit/)
  assert.match(view({}), /10 a minute and 100 a day/)
  assert.match(view({ phase: 'waiting', submission: { status: 'queued' } }), /Waiting in line/)
  assert.match(view({ phase: 'waiting', submission: { status: 'running' } }), /running your design/)
  assert.match(view({ phase: 'error', message: 'The judge is busy' }), /role="alert"[^>]*>The judge is busy/)
  assert.match(view({ phase: 'idle', solved: true }), /Solved/)
})

// Why (21 section 7.4): of a hidden test only the title is shown; visible ones as on Run
test('a Submit result lists hidden tests by title only', () => {
  const result = {
    verdict: 'Wrong Answer', stage: 'behaviour', errors: [], endpoints: {}, parts: {},
    results: [
      { id: 'v', title: 'A new link opens', visibility: 'visible', status: 'pass', stage: 'behaviour' },
      { id: 'h', title: 'Two creates at once', summary: 'SECRET', visibility: 'hidden', status: 'fail', details: { reason: 'SECRET' } },
    ],
  }
  const html = view({ phase: 'done', result, submission: {}, from: 'earlier', match: 'unknown' }, { stale: true })
  assert.match(html, /Wrong Answer/)
  assert.match(html, /Hidden tests/)
  assert.match(html, /Two creates at once/)
  assert.doesNotMatch(html, /SECRET/)
  assert.match(html, /A hidden test failed/)
  assert.match(html, /may not match your files now/)
  assert.match(html, /after this Submit/)
  assert.doesNotMatch(html, /aria-label="Stages"/)
})

const ENDPOINT = { title: 'Open a link', method: 'GET', path: '/links/{code}' }
const send = (replies) => ({ endpoints: [ENDPOINT], picked: 'GET /links/{code}', text: '{}', replies, kept: { current: null }, note: '', busy: false })
const draw = (replies) => renderToStaticMarkup(createElement(SendPanel, { send: send(replies), files: { files: {} }, canvas: '', names: new Map(), canOpen: () => true, onOpen: () => {}, onSend: () => {} }))
const SENT = { canvas: '', files: {}, paths: {} }

// Why (21 section 5): the answer, whether it fits the description, the path part by part and what the code printed
test('a reply shows the status, the path, the logs and the error line; a build error its file', () => {
  const trace = { response: { status_code: 500, body: { detail: 'Internal Server Error' } }, error: { kind: 'KeyError', message: 'x', file: 'link_server.py', line: 6 }, logs: ['looking'], hops: [{ part: 'main.py', copy: 1, operation: 'GET /links/a', outcome: 'ok' }] }
  const html = draw([{ n: 1, request: { method: 'GET', path: '/links/a' }, sent: SENT, reply: { ok: true, trace, background: [], problems: ['the description lists no 500 answer for this request'] } }])
  for (const part of [/try-status bad">500/, /main\.py/, /looking/, /link_server\.py line 6/, /Does not match the description/]) assert.match(html, part)
  const broken = draw([{ n: 2, request: { method: 'GET', path: '/links/a' }, sent: SENT, reply: { ok: false, stage: 'build', errors: [{ file: 'link_server.py', line: 2, message: 'invalid syntax' }] } }])
  assert.match(broken, /a file does not build/)
  assert.match(broken, /link_server\.py line 2/)
})

// Why: a refused drawing is said on the tab before any press, and only unused and old files get a Delete, as a real button a keyboard reaches
test('the Submit tab says a refusal before the press, and a removable file has a Delete button', () => {
  assert.match(view({}, { refusal: 'Two clients differ' }), /data-testid="lld-submit-refusal">Two clients differ\./)
  const rows = [{ id: 'lld/n9/a.py', name: 'a.py' }]
  const list = (more) => renderToStaticMarkup(createElement(Files, { title: 'Unused files', rows, active: null, onOpen: () => {}, ...more }))
  assert.match(list({ onDelete: () => {} }), /<button type="button"[^>]*aria-label="Delete a\.py"/)
  assert.doesNotMatch(list({}), /Delete/)
})

// Why (first-user test): the headline did not say what failed, failed tests were below passed ones, hidden titles led nowhere, and a test id was shown
test('a result names the failed tests, shows them first, and leads each hidden title to its rule', async () => {
  const { LldResult } = await server.ssrLoadModule('/src/judge2/lld/LldResult.jsx')
  const hidden = (id, title, status) => ({ id, title, visibility: 'hidden', status })
  const result = {
    verdict: 'Wrong Answer', stage: 'behaviour', errors: [], endpoints: {}, parts: {},
    results: [
      { id: 'L-S-x-01', title: 'A seat can be held', visibility: 'visible', status: 'pass', stage: 'behaviour' },
      { id: 'L-S-x-02', title: 'A held seat shows', visibility: 'visible', status: 'fail', stage: 'behaviour', details: { reason: 'no', source: 'set-up of L-S-x-01' } },
      hidden('L-G05', 'Every copy gives the same answers', 'fail'),
      hidden('L-S-x-09', 'Two people, one seat', 'fail'),
      { ...hidden('L-S-x-10', 'A seat is sold once', 'fail'), why: 'The problem says a seat is never sold twice.', endpoints: ['POST /bookings'] },
    ],
  }
  const html = renderToStaticMarkup(createElement(LldResult, { result, submitted: true, names: new Map(), canOpen: () => true, onOpen: () => {}, demands: [{ tests: ['L-G05'], text: 'Give the same answers from every copy.' }], titles: new Map([['L-S-x-01', 'A seat can be held']]) }))
  assert.match(html, /Failed: A held seat shows, Every copy gives the same answers, Two people, one seat/)
  assert.ok(html.indexOf('A held seat shows') < html.indexOf('>Visible tests<'), 'failed tests come first')
  assert.match(html, /Give the same answers from every copy\./)
  // the last line stays for a result stored before a hidden test carried its rule
  assert.match(html, /own rules/)
  assert.match(html, /never sold twice\.<\/p><p[^>]*>Endpoints: POST \/bookings/)
  assert.match(html, /come from the test (&quot;|")A seat can be held/)
  assert.doesNotMatch(html, /L-S-x-01/)
})

// Why: the first own file is added from an empty group, so the button and the one line of help must be there with no rows
test('"Your files" is shown with no file, and each file has Rename and Delete as real buttons', () => {
  const list = (rows) => renderToStaticMarkup(createElement(OwnFiles, { rows, active: null, check: () => null, onOpen: () => {}, onAdd: () => {}, onRename: () => {}, onDelete: () => {} }))
  assert.match(list([]), /Your files.*Put classes and functions.*>Add file<\/button>/)
  const some = list([{ id: 'lld/own/a.py', name: 'a.py' }])
  for (const word of ['Rename', 'Delete']) assert.match(some, new RegExp(`<button type="button"[^>]*aria-label="${word} a\\.py"`))
  assert.doesNotMatch(some, /Put classes/)
})

// Why (third first-user test): one full store failed six tests, its sentence read six times, the test of a dead balancer blamed the balancer, and each row
// had an empty "Path:"
test('failed tests with one cause say it once; a test that stops a part does not blame that part', async () => {
  const { LldResult } = await server.ssrLoadModule('/src/judge2/lld/LldResult.jsx')
  const full = (n, busy) => `pair_store: ${n} writes a second arrive and it takes 40,000 (${busy} % busy). Each POST /swipes makes 1 write of pair_store.`
  const failed = (id, title, stage, reason) => ({ id, title, stage, visibility: 'visible', status: 'fail', summary: `${title}: ${reason}`, details: { reason, path: [] } })
  const results = [
    failed('a', 'Headroom', 'design', `The design breaks at about 0.7 x the peak; it must take 2 x. At 2 x: ${full('108,000', 270)}`),
    failed('b', 'The peak', 'design', full('54,000', 135)),
    failed('c', 'A part dies at the peak', 'fault', `At 10 s one node of lb dies, and 40 s later 26 % of requests still fail (the limit is 1 %). ${full('54,000', 135)}`),
    // another ceiling on the same part is another cause
    failed('d', 'Slow database', 'fault', 'pair_store: 54,000 writes a second arrive and it takes 8,000 (675 % busy).'),
  ]
  const draw = (list) => renderToStaticMarkup(createElement(LldResult, { result: { verdict: "Doesn't Scale", stage: 'design', errors: [], endpoints: {}, parts: {}, results: list }, names: new Map(), canOpen: () => true, onOpen: () => {} }))
  const html = draw(results)
  assert.match(html, /One cause for 3 failed tests:<\/strong> pair_store: 54,000 writes/)
  assert.match(html, /Headroom: The design breaks at about 0\.7 x the peak; it must take 2 x\.<\/summary>/)
  assert.match(html, /The peak<\/summary>/)
  assert.match(html, /A part dies at the peak: It fails for the cause above, not for the part that dies\./)
  // what a row leaves out is still inside it: it can hold advice of its own
  const heads = html.replace(/<\/summary>[\s\S]*?<\/details>/g, '')
  assert.doesNotMatch(heads, /node of lb|108,000/)
  assert.match(html, /one node of lb dies/)
  assert.match(html, /Slow database: pair_store: 54,000 writes a second arrive and it takes 8,000/)
  assert.doesNotMatch(html, /Path:/)
  // one test alone keeps its whole text
  assert.doesNotMatch(draw([results[2]]), /One cause/)
  assert.match(draw([results[2]]), /one node of lb dies/)
  // full only at twice the peak: the dead part may well be what fills it at the peak, so it is still named
  assert.doesNotMatch(draw([results[0], results[2]]), /not for the part that dies/)
  // only tests that stop a part share it: nothing shows it was full before, so what they stopped is still said
  assert.match(draw([results[2], { ...results[2], id: 'e', title: 'Again' }]), /one node of lb dies/)
})

// Why: the Result panel must show what the new judge engine really answers; the fixtures are three of its results for "hotel rooms", unchanged
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import './alias.mjs'
import './jsx.mjs'

const { causesOf, figuresOf, headOf, isEngineResult } = await import('../src/problem/engineResult.js')
const { ResultsPanel } = await import('../src/problem/ResultsPanel.jsx')
const { requestsOf, valueOf } = await import('../src/problem/engineRequests.js')
const real = JSON.parse(readFileSync(new URL('./fixtures/engine-results.json', import.meta.url)))

// the panel as a reader has it after a Submit
const draw = (result, over = {}) =>
  renderToStaticMarkup(createElement(ResultsPanel, { problem: null, judging: { phase: 'done', busy: false, kind: 'submit', verdicts: 1, outcome: { kind: 'submit', result }, ...over } }))
const ended = (ending, detail) => ({ ending, detail, tests: [], speed: null, monthly_cost: null })

// Why: today's judge keeps its own view, and a mix-up would break every problem on the site
test('only the new engine\'s results are taken for its own', () => {
  assert.ok(isEngineResult(real.pass))
  assert.ok(!isEngineResult({ verdict: 'design_accepted', verdictTitle: 'Accepted', tests: [] }))
  assert.ok(!isEngineResult(undefined))
})

// Why: nine failed tests with one mistake must read as one thing to fix
test('failed tests are grouped under the mistake that caused them', () => {
  const [cause, ...others] = causesOf(real.manyTests.tests)
  assert.equal(others.length, 0)
  assert.equal(cause.tests.length, real.manyTests.tests.filter((t) => !t.passed).length)
  assert.equal(cause.why, 'The free list is more than 5 seconds old or wrong')
  assert.equal(headOf(real.manyTests).line, `One problem caused all ${cause.tests.length} failed tests.`)
  assert.equal(cause.detail, 'A room booked before that is listed as free.')
  assert.equal(headOf(real.oneCause).line, 'One problem caused both failed tests.')
  const mixed = [{ name: 'a', passed: false, reason: 'one: x', story: [] }, { name: 'b', passed: false, reason: 'two', story: [] }]
  assert.deepEqual([causesOf(mixed).length, headOf({ ending: 'judged', tests: mixed }).line], [2, '2 problems to fix.'])
})

// Why: the engine's own marks and endless lists would hide the step that matters
test('a story is short, in order and without the engine\'s marks', () => {
  for (const { story } of [real.oneCause, real.manyTests].flatMap((r) => causesOf(r.tests))) {
    assert.ok(story.length > 1)
    for (const { at, words } of story) {
      assert.match(at, /^[\d.]+ s$/)
      assert.ok(words.length <= 161 && !/\bt\d+-/.test(words), words)
    }
    assert.match(story.at(-1).words, /^A customer notices/)
  }
})

test('the panel shows the count, the mistake, what happened, speed and cost', () => {
  const html = draw(real.oneCause)
  for (const text of ['18 of 20 tests passed', 'The same night of a room was sold twice', 'What happened', 'A customer notices', '$869 a month', ' ms']) assert.ok(html.includes(text), text)
  assert.ok(html.includes('Verdict: 18 of 20 tests passed'), 'a screen reader hears it')
  const good = draw(real.pass)
  assert.ok(good.includes('All 20 tests passed') && !good.includes('To fix'))
  assert.ok(draw(real.pass, { stale: true }).includes('Your design changed after this result.'))
  assert.match(draw(real.pass, { stale: true }), /class="verdict old"><h2>Before your change: All \d+ tests passed/)
})

// Why: a reader must not read our gap or our failure as a mistake of the design, nor a missing cost as free
test('a design that was not judged says so, without numbers', () => {
  const gap = draw(ended('not_supported', 'Cache.Engine: this setting is not supported yet'))
  assert.ok(gap.includes('Not judged') && gap.includes('Cache.Engine') && !gap.includes('Speed and cost'))
  assert.ok(!draw(ended('our_fault', 'the engine failed')).includes('the engine failed'))
  assert.ok(draw(ended('stopped', 'the run took longer than 120 seconds')).includes('120 seconds'))
  assert.deepEqual(figuresOf({ speed: null, monthly_cost: 0.2 }), [['This design on AWS at the stated load', 'under $1 a month']])
  const [slow, , ...kinds] = figuresOf({ speed: { median_seconds: 0.01, p95_seconds: 0.02, p99_seconds: 0.05 }, monthly_cost: 121, cost_parts: { servers: 21, 'databases, caches and search': 100 } })
  assert.match(slow[0], /99 of 100/)
  assert.equal(slow[1], '50 ms')
  assert.deepEqual(kinds, [['of it, databases, caches and search', '$100'], ['of it, servers', '$21']])
})

// Why: a design can pass with one machine, and the reader must still learn what that means
test('reliability, scalability and security stand beside the tests', async () => {
  const { isIdle, pillarsOf } = await import('../src/problem/engineResult.js')
  const mark = (name, about, reason = 'held') => ({ name, about, passed: true, reason, broke_at: null, story: [] })
  const tests = [mark('normal', 'works'), mark('a machine stops', 'reliability'), mark('message twice', 'reliability', 'nothing to test here: your design has no queue or topic')]
  const review = [{ about: 'reliability', good: true, text: 'App goes on' }, { about: 'reliability', good: false, text: 'Db is one machine' }, { about: 'security', good: true, text: 'every part' }]
  assert.deepEqual(pillarsOf({ tests }), [])
  const [first, second] = pillarsOf({ tests, review })
  assert.deepEqual([first.key, first.tests, first.findings[0].words, second.key], ['reliability', [1, 1], 'Db is one machine', 'security'])
  assert.deepEqual(tests.map(isIdle), [false, false, true])
  const page = draw({ ending: 'judged', tests, review, speed: null, monthly_cost: null })
  assert.match(page, /How good it is/)
  assert.match(page, /Not needed, as your design has no such part: message twice/)
})

// Why: "0 of 1 tests passed" stood above addresses that were all within their limit, and the reason was read as advice
test('a failed test is pointed to from the group it counts in, and told once', () => {
  const reason = 'At the full 4,000 requests a second App needs about 6 processors and has 1, less than a fifth. For the full peak, raise Copies.'
  const tests = [{ name: 'burst', about: 'scalability', passed: false, reason, broke_at: null, story: [] }]
  const page = draw({ ending: 'judged', tests, review: [], address_speeds: [['GET /a', 400, 0.017, 0.1]], speed: null, monthly_cost: null })
  const [fix, good] = [page.indexOf('To fix'), page.indexOf('How good it is')]
  assert.ok(fix >= 0 && good > fix)
  assert.match(page.slice(good), /0 of 1 tests passed.*Why they failed is under “To fix”/s)
  assert.doesNotMatch(page.slice(good), /needs about 6 processors/)
})

// Why: a quick Run read as "Good" about scale, and only Submit said the design was too small
test('a quick run says nothing good about what it did not test', () => {
  const tests = [{ name: 'normal', about: 'works', passed: true, reason: 'held', broke_at: null, story: [] }]
  const review = [{ about: 'scalability', good: true, text: 'App needs about 3 processors and has 12' }, { about: 'reliability', good: false, text: 'Db is one machine' }, { about: 'security', good: true, text: 'every part' }]
  const result = { ending: 'judged', tests, review, speed: null, monthly_cost: null }
  const page = draw(result, { kind: 'run', outcome: { kind: 'run', quick: true, result } })
  assert.doesNotMatch(page, /has 12/)
  assert.match(page, /not tested in this run; Submit tests it/)
  assert.match(page, /Db is one machine/)
  assert.match(page, /Every part/)
  assert.match(draw(result), /has 12/)
})

test('a slow answer says where its time went, uncut', () => {
  const story = ['on average a request took 400 ms in App', `try this first: ${'more copies '.repeat(20)}`]
  const page = draw({ ending: 'judged', tests: [{ name: 'burst', about: 'scalability', passed: false, reason: 'too slow.', broke_at: 1, story }], speed: null, monthly_cost: null })
  assert.match(page, /Where the time went/)
  assert.doesNotMatch(page, /…/)
})

// Before: "port 5432 failed: Connectio…", and no way to read on
test('a long step can be read to its end', () => {
  const long = `App fails with an error: ${'connection refused by the server '.repeat(12)}at last`
  const [cause] = causesOf([{ name: 'a', passed: false, reason: 'It failed.', story: [`3.00 s: ${long}`, '4.00 s: short'] }])
  assert.ok(cause.story[0].words.length < 170 && cause.story[0].all.endsWith('at last'))
  assert.equal(cause.story[1].all, undefined)
})

// a failed test as the judge sends it with its requests
const take = (over) => ({ at: 31.86, send: 'POST /takes/$take/done', path: 'POST /takes/A3zhr8/done', body: null, status: 200, answer: { ok: true }, expected: null, ...over })
const failed = (over) => ({ name: 'two workers', passed: false, reason: 'A job was done twice: request 2 took it again.', broke_at: null, story: ['1.00 s: App reads Jobs'], ...over })
const judged = (...tests) => ({ ending: 'judged', tests, speed: null, monthly_cost: null })

// Why: the reader must see each request, what came and what should have come, with the reason before all of it
test('a failed test lists its requests in order, after the reason', () => {
  const requests = [
    take({ at: 1, path: 'POST /jobs', body: { id: 't14079-j1' }, status: 201, answer: { job_id: 'PDuF' } }),
    take({ status: 409, answer: { error: 'taken' }, expected: 'status 200, job_id = the 1st job\'s', wrong: true }),
    take({ path: 'GET /jobs/PDuF', status: null, answer: null }),
  ]
  const page = draw(judged(failed({ requests })))
  const places = ['A job was done twice', 'Request 2 is the wrong one.', '1.00 s', 'POST /jobs', 'status 201', '31.86 s', 'This one is wrong', 'status 409', 'status 200, job_id', 'No answer came', 'What happened inside', 'App reads Jobs'].map((text) => page.indexOf(text, page.indexOf('To fix')))
  assert.deepEqual(places, [...places].sort((a, b) => a - b))
  assert.ok(places[0] > 0)
  assert.equal(page.match(/This one is wrong/g).length, 1)
  assert.match(page, /<details class="inside"><summary>What happened inside/)
  assert.doesNotMatch(page, /t14079|>What happened</)
})

// Why: with two requests at once a reader must know that either order is allowed, and what each gives
test('requests sent at one moment stand together with both right orders', () => {
  const a = { send: 'POST /a', path: 'POST /a', together: 1 }
  const b = { send: 'POST /b', path: 'POST /b', together: 1 }
  const answers = [{ send: 'POST /a', status: 200, answer: { seat: 1 } }, { send: 'POST /b', status: 409, answer: null }]
  const orders = [{ first: 'POST /a', then: 'POST /b', answers }, { first: 'POST /b', then: 'POST /a', answers: [...answers].reverse() }]
  const page = draw(judged(failed({ requests: [take({ path: 'POST /before' }), take(a), take({ ...b, wrong: true })], orders })))
  assert.match(page, /These 2 requests were sent at the same moment/)
  assert.match(page, /Right would be one of these/)
  assert.ok(page.includes('Request 2, POST /a first, then Request 3, POST /b'))
  assert.ok(page.includes('Request 3, POST /b first, then Request 2, POST /a'))
  assert.ok(page.indexOf('class="together"') > page.indexOf('POST /before'))
  // two alike can't be told apart by number
  const same = requestsOf({ requests: [take({ together: 1 }), take({ together: 1 })], orders: [{ first: 'POST /takes/$take/done', then: 'POST /takes/$take/done', answers: [] }] })
  assert.equal(same.blocks[0].orders[0].first, 'POST /takes/$take/done')
})

// Why: results kept in the browser and the old judge have no requests, and must read as before
test('a result without requests looks as before', () => {
  const page = draw(real.oneCause)
  assert.match(page, /<h4>What happened<\/h4>/)
  assert.doesNotMatch(page, /class="requests"|What happened inside/)
  for (const requests of [undefined, null, [], 'x', {}, [null, 3, 'x', []]]) assert.equal(requestsOf({ requests }), null)
  assert.equal(draw(judged(failed({ requests: [] }))), draw(judged(failed())))
})

// Why: the steps and requests shown together must come from the same test of a mistake
test('a mistake shows the requests of the first of its tests that has them', () => {
  const [cause] = causesOf([failed({ name: 'old', story: ['1.00 s: old step'] }), failed({ name: 'new', requests: [take()], story: ['2.00 s: new step'] })])
  assert.deepEqual([cause.asked.test, cause.story[0].words, cause.tests], ['New', 'New step', ['Old', 'New']])
})

// Why: a judge of another version must not blank the panel
test('odd shapes are shown as text and break nothing', () => {
  const requests = [{ at: 'soon', path: 7, body: [1, 2], status: '500', answer: 'plain <b>text</b>', expected: { status: 200 }, wrong: 'yes', together: 'a' }, {}]
  const page = draw(judged(failed({ requests, orders: [null, { answers: 'x' }, 4] })))
  assert.ok(page.includes('[1,2]') && page.includes('status 500') && page.includes('No answer came') && page.includes('Right would be'))
  assert.ok(page.includes('plain &lt;b&gt;text&lt;/b&gt;') && !page.includes('<b>text</b>'))
  assert.doesNotMatch(page, /This one is wrong|same moment|soon|NaN|undefined|\[object/)
  const deep = {}
  deep.self = deep
  assert.equal(valueOf(deep).words, '')
})

// Why: one huge body must not bury the list, and its end must still be readable
test('long values fold and very long ones are bounded', () => {
  const long = { list: `${'seat '.repeat(100)}the end` }
  const page = draw(judged(failed({ requests: [take({ body: long, path: `GET /${'a'.repeat(1000)}` })] })))
  assert.match(page, /<details class="value long">/)
  assert.ok(page.includes('the end</') || page.includes('the end&quot;'))
  assert.ok(!page.includes('a'.repeat(400)))
  assert.ok(valueOf('x'.repeat(100_000)).all.length < 4100)
  const many = requestsOf({ requests: Array.from({ length: 200 }, (_, i) => take({ path: `GET /${i}` })) })
  assert.deepEqual([many.blocks.length, many.full, many.blocks[0].requests[0].path], [60, true, 'GET /140'])
})

// Why: "request N" in the judge's texts counts the whole story, also the part that was cut off
test('a cut list keeps the judge\'s numbers', () => {
  const requests = [take({ number: 41 }), take({ number: 42, wrong: true })]
  const asked = requestsOf({ requests })
  assert.deepEqual([asked.blocks.map((b) => b.requests[0].number), asked.wrong, asked.full], [[41, 42], [42], true])
  assert.match(draw(judged(failed({ requests }))), /Request 42 is the wrong one/)
  assert.equal(requestsOf({ requests: Array.from({ length: 60 }, (_, i) => take({ number: i + 1 })) }).full, false)
  // anything but a whole number from 1 counts as none
  for (const number of [0, -1, 1.5, '7', null]) assert.equal(requestsOf({ requests: [take({ number })] }).blocks[0].requests[0].number, 1)
})

// Why: two equal requests sent at once have one `send`, and the orders must still say which is which
test('two equal requests at one moment are told apart by number', () => {
  const requests = [take({ number: 8, together: 1 }), take({ number: 9, together: 1 })]
  const send = 'POST /takes/$take/done'
  const answers = [{ number: 9, send, status: 200 }, { number: 8, send, status: 409 }]
  const [pair] = requestsOf({ requests, orders: [{ first: send, then: send, first_number: 9, then_number: 8, answers }] }).blocks
  const name = (n) => `Request ${n}, POST /takes/A3zhr8/done`
  const [order] = pair.orders
  assert.deepEqual([order.first, order.then, ...order.answers.map((a) => a.name)], [name(9), name(8), name(9), name(8)])
})

// Why: errors early in a test with a lost machine looked like ones the judge missed
test('errors forgiven while something was away are explained, and only then', () => {
  const early = take({ at: 3, path: 'POST /jobs', status: 500, expected: 'status 201' })
  const wrong = take({ status: 404, expected: 'status 200', wrong: true })
  const reason = 'A job was lost. In this test sqs was away for 10 seconds.'
  const said = /Errors before it are not counted: the design has some time to recover\./
  const page = (requests, why = reason) => draw(judged(failed({ reason: why, requests })))
  assert.match(page([early, wrong]), said)
  for (const why of ['the machine running Api stopped after call 2', "the database's primary was lost and it failed over", "the cache's primary was lost", 'one availability zone was lost'])
    assert.match(page([early, wrong], `A job was lost. In this test ${why}.`), said)
  // no answer is an error too
  assert.match(page([{ ...early, status: null }, wrong]), said)
  // nothing was taken away
  assert.doesNotMatch(page([early, wrong], 'A job was lost.'), said)
  assert.doesNotMatch(page([early, wrong], 'A job was lost. In this test messages were delivered twice.'), said)
  // no earlier error, an error that was the expected answer, or one only after the wrong request
  assert.doesNotMatch(page([take(), wrong]), said)
  assert.doesNotMatch(page([{ ...early, expected: 'status 201 or status 500' }, wrong]), said)
  assert.doesNotMatch(page([wrong, early]), said)
  // tests where the judge counts every such error
  assert.doesNotMatch(page([early, wrong], 'GET /a: the status is 500 while its data does not answer, expected 503. In this test the cache\'s primary was lost.'), said)
})

// Why: a long test's list begins in the middle, and the reader must know that nothing is broken
test('a cut list says how many requests are not shown', () => {
  const page = (first) => draw(judged(failed({ requests: [take({ number: first }), take({ number: first + 1, wrong: true })] })))
  assert.match(page(42), /The first 41 requests are not shown\./)
  assert.ok(page(42).indexOf('not shown') < page(42).indexOf('<b>Request 42</b>'))
  assert.match(page(2), /The first request is not shown\./)
  assert.doesNotMatch(page(1), /not shown|Only the last/)
  // without numbers only a full list tells that it was cut
  assert.match(draw(judged(failed({ requests: Array.from({ length: 60 }, () => take()) }))), /Only the last requests/)
})

// Why: of two requests that do not fit together either may be the wrong one, and calling both wrong would be false
test('several marked requests are told as ones that may be wrong', () => {
  const requests = [take({ number: 3, wrong: true, together: 1 }), take({ number: 4, wrong: true, together: 1 })]
  const page = draw(judged(failed({ requests })))
  assert.match(page, /Requests 3 and 4 do not fit together\. Any of them may be the wrong one\./)
  assert.match(page, /This one may be wrong/)
  assert.doesNotMatch(page, /This one is wrong/)
})

// Why: the judge keeps an early request that may be wrong, so the gap is after it and not at the start
test('the judge\'s own count of left out requests is told', () => {
  const requests = [take({ number: 3, wrong: true }), take({ number: 45 }), take({ number: 46, wrong: true })]
  assert.match(draw(judged(failed({ requests, requests_left_out: 43 }))), /Earlier requests not shown: 43\./)
  assert.match(draw(judged(failed({ requests: [take({ number: 42 })], requests_left_out: 41 }))), /The first 41 requests are not shown\./)
})

// Why: an order worked out by the problem's rules also tells what the reads after the two must show
test('an order shows the answers that follow the two', () => {
  const requests = [take({ number: 1, together: 1 }), take({ number: 2, together: 1 }), take({ number: 3, path: 'GET /list' })]
  const answers = [1, 2, 3].map((number) => ({ number, send: 'x', status: 200 }))
  const [pair] = requestsOf({ requests, orders: [{ first_number: 1, then_number: 2, answers }] }).blocks
  assert.equal(pair.orders[0].answers[2].name, 'Request 3, GET /list')
})

// Why: with no request marked and no right order the reader must still see, beside the list, what to look for
test('a list with nothing marked has the whole reason beside it', () => {
  const requests = [take({ together: 1 }), take({ together: 1 })]
  const reason = 'these t14079-rows must be equal: true, false.'
  const page = draw(judged(failed({ reason, requests })))
  assert.match(page, /<b>Why it failed:<\/b> These rows must be equal: true, false\./)
  assert.match(page, /These 2 requests were sent at the same moment/)
  assert.ok(page.indexOf('Why it failed') < page.indexOf('class="together"'))
  for (const marked of [{ requests: [take({ wrong: true })] }, { requests, orders: [{ first: 'a', then: 'b', answers: [] }] }]) assert.doesNotMatch(draw(judged(failed(marked))), /Why it failed/)
})

// Why: after a refused Run a screen reader heard "All tests passed" of the drawing before
test('what must be repaired is read before a verdict, and an old verdict says it is old', async () => {
  const { spokenState } = await import('../src/engine/EngineResults.jsx')
  assert.equal(spokenState([], 'All tests passed', false), 'Verdict: All tests passed')
  assert.equal(spokenState([{}], 'All tests passed', true), 'Not ready to run: see Before you run. Verdict before your change: All tests passed')
  assert.equal(spokenState([{}], null, false), 'Not ready to run: see Before you run')
  assert.equal(spokenState([], undefined, false), '')
})

// Why: a right answer that came too late was marked "This one is wrong", and people looked for a mistake in it
test('a request that was only too slow is not called wrong', () => {
  const requests = [{ number: 408, path: 'POST /shops/s-1/invoices', status: 201, answer: '{"number": 7}', wrong: true }]
  const html = (reason) => draw({ ...real.manyTests, tests: [{ name: 'burst', kind: 'scalability', passed: false, reason, story: ['on average a request took 139 ms in Api', 'try this first: let Api answer faster'], requests }] })
  const slow = html('in the busiest second 5 of 100 POST /shops/{shop_id}/invoices took longer than 480 ms; 200 ms is allowed.')
  assert.match(slow, /The slowest was request 408\. Its answer came too late/)
  assert.match(slow, /This one was too slow/)
  assert.doesNotMatch(slow, /This one is wrong|is the wrong one/)
  // the cause is open and comes before the requests
  assert.ok(slow.indexOf('Where the time went') > 0 && slow.indexOf('let Api answer faster') < slow.indexOf('Requests of the test'))
  assert.doesNotMatch(slow, /What happened inside/)
  assert.match(html('the status is 500, expected 201'), /This one is wrong/)
  assert.match(html('the status is 500, expected 201'), /What happened inside/)
})

// Why: a deleted part "Files" was offered as "Add the table", and a long wait beside "Run is quick" read as a hang
test('the button names what it adds, and a wait says that a large design takes longer', async () => {
  const { fixWords, progress } = await import('../src/engine/EngineResults.jsx')
  assert.equal(fixWords({ part: 'Files', kind: 'object-storage' }), 'Add the object storage')
  assert.equal(fixWords({ part: 'Users' }), 'Add the part')
  assert.equal(fixWords({ arrow: ['n1', 'n2'] }), 'Draw the arrow')
  assert.equal(progress({ state: 'waiting', ahead: 2, quick: true }), '2 designs are before yours. A large one can take some minutes.')
})

// Why: with Connect on, Delete on a clicked part did nothing and said nothing
test('Delete while Connect is on and nothing is selected says so', async () => {
  const { canvasKey } = await import('../src/canvas/keys.js')
  const said = []
  const editor = { getState: () => ({ selected: null, connecting: { from: null, keep: true } }), say: (words) => said.push(words) }
  assert.equal(canvasKey(editor, { key: 'Delete', target: {} }, {}), true)
  assert.match(said[0], /Connect is on/)
})

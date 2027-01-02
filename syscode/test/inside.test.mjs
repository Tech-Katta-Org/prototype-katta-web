// Why: the panel draws whatever the judge sends in `inside`, so its reading, its sums and its drawing are each held here
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import './alias.mjs'
import './jsx.mjs'
import { fakeStorage, useStorage } from './fake-storage.mjs'

const { readInside, loadOf, namedIn, testTitle, cut, worstOf } = await import('../src/inside/read.js')
const { rowsOf, shownRows, wayOf, PAGE } = await import('../src/inside/requests.js')
const { byFullness, lineOf, pathOf, spoken, stateOf, valueAt } = await import('../src/inside/curve.js')
const { default: InsidePanel } = await import('../src/inside/InsidePanel.jsx')
const { chosenTest, focusGoesBack, heldFor, partFor, testFor } = await import('../src/inside/look.js')
const { writeText, readText, CACHE } = await import('../src/backend/store.js')
const { readLast, saveLast } = await import('../src/backend/designs.js')
const { InsideBar, LookInside } = await import('../src/inside/InsideBar.jsx')
const { ResultsPanel } = await import('../src/problem/ResultsPanel.jsx')

const fixture = (name) => JSON.parse(readFileSync(new URL(`./fixtures/inside-${name}.json`, import.meta.url)))
const failed = fixture('failed')
const passed = fixture('passed')
// the judge's own results, cut to their first 40 requests
const real = [fixture('real-failed'), fixture('real-passed')]
const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')
const old = JSON.parse(readFileSync(new URL('./fixtures/engine-results.json', import.meta.url))).oneCause

const insideOf = (tests, look, over) => ({ tests, test: tests[0], at: 0, stale: false, parts: tests[0].parts.map((p) => p.name), look, open() {}, choose() {}, setLook() {}, close() {}, ...over })
// Why without React's comments: they split the words a reader sees as one
const bare = (html) => html.replaceAll('<!-- -->', '')
const panel = (result, part, tab, request = null) => bare(renderToStaticMarkup(createElement(InsidePanel, { inside: insideOf(readInside(result), { part, tab, request }) })))
const draw = (result, inside) => bare(renderToStaticMarkup(createElement(ResultsPanel, { problem: null, judging: { phase: 'done', busy: false, kind: 'submit', verdicts: 1, inside, outcome: { kind: 'submit', result } } })))

// Why both examples: every tab of every part must draw whatever the judge really sends
test('every part of both examples draws in every tab', () => {
  for (const result of [failed, passed, ...real]) {
    const tests = readInside(result)
    assert.ok(tests.length)
    for (const [at, one] of tests.entries()) {
      for (const part of one.parts) {
        for (const tab of ['load', 'requests', 'log']) {
          const html = renderToStaticMarkup(createElement(InsidePanel, { inside: insideOf(tests, { part: part.name, tab }, { test: one, at }) }))
          assert.ok(html.includes(`Inside ${part.name}`))
          assert.doesNotMatch(html, /NaN|undefined|Infinity|\[object/)
        }
      }
    }
  }
})

test('the panel says what happened, what to try first, the curves, the facts and the log', () => {
  const load = panel(failed, 'App', 'load')
  for (const words of ['App was full', 'Try first: ', 'busy threads', '32 of 32 · full', 'Where the time went', 'waiting in line', 'role="slider"', 'Nearly full']) assert.ok(load.includes(words), words)
  // what was wrong with another part stands on that one's page
  assert.ok(!load.includes('Db was away') && panel(failed, 'Db', 'load').includes('s: Db was away'))
  assert.match(panel(failed, 'App', 'log'), /Error: .*gave up[\s\S]*3 more lines were left out/)
  const requests = panel(failed, 'App', 'requests', 0)
  for (const words of ['<table>', 'In this part', '3 of 4', 'Judged second only', 'class="in-when">judged<', 'POST /people/{person_id}/code', 'The way of request 1321:', 'waits in line', '>Db</button>']) assert.ok(requests.includes(words), words)
})

// Why: requests of a part are those with a visit there, and overlapping calls must not count twice
test('requests are read, timed, sorted and filtered by part', () => {
  const [one] = readInside(failed)
  const rows = rowsOf(one, 'App')
  assert.deepEqual(rows.map((r) => [r.number, r.here, r.failed]), [[1321, 700, false], [1322, 40, false], [1323, 900, true], [1324, 5, true]])
  assert.deepEqual(rowsOf(one, 'Db').map((r) => r.number), [1321, 1323])
  assert.deepEqual(shownRows(rows).map((r) => r.number), [1323, 1321, 1322, 1324])
  assert.deepEqual(shownRows(rows, { sort: 'sent' }).map((r) => r.number), [1324, 1321, 1322, 1323])
  // no answer is the longest of all
  assert.equal(shownRows(rows, { sort: 'took' })[0].number, 1323)
  assert.deepEqual(shownRows(rows, { failed: true }).map((r) => r.number), [1323, 1324])
  assert.deepEqual(shownRows(rows, { address: 'GET /people/{person_id}' }).map((r) => r.number), [1322, 1324])
  const way = wayOf(one, 0)
  assert.deepEqual([way.total, way.steps.map((s) => s.part)], [716, ['Balancer', 'App', 'App', 'Db']])
  assert.equal(wayOf(one, 99), null)
  // the longest step that holds no other, and the step that names another part
  assert.deepEqual(way.steps.map((s) => [s.longest, s.call]), [[false, false], [true, false], [false, false], [false, false]])
  const spans = { ...one, visits: [{ request: 0, part: 'App', after: 0, ms: 90, what: 'all of it' }, { request: 0, part: 'App', after: 5, ms: 20, what: 'calls Db' }] }
  assert.deepEqual(wayOf(spans, 0).steps.map((s) => [s.longest, s.call]), [[false, false], [true, true]])
})

// Why: a long test must not put thousands of rows on the page
test('two thousand requests show a page at a time', () => {
  const big = structuredClone(failed)
  big.inside[0].requests = Array.from({ length: 2000 }, (_, i) => [i + 1, i / 100, 0, 200, 10])
  big.inside[0].visits = Array.from({ length: 2000 }, (_, i) => [i, 1, 0, 10, 0, false])
  const html = panel(big, 'App', 'requests')
  assert.ok(html.includes('2,000 of 2,000') && html.includes('Page 1 of 20'))
  assert.equal(html.match(/<tr/g).length, PAGE + 1)
  // the reader who comes with a chosen request lands on its page
  assert.ok(panel(big, 'App', 'requests', 1500).includes('Page 16 of 20'))
})

// Why: a level holds until the next point and a flow is 0 in between; a curve drawn the other way lies
test('curves of levels and of flows', () => {
  const level = { holds: true, points: [[0, 1], [3, 5]], peak: 5, limit: 10, refused: 0 }
  const flow = { holds: false, points: [[1, 4], [5, 2]], peak: 4, limit: null, refused: 0 }
  assert.deepEqual(lineOf(level, 6), [[0, 0], [0, 0], [0, 1], [3, 1], [3, 5], [6, 5]])
  assert.deepEqual(lineOf(flow, 8), [[0, 0], [1, 4], [2, 0], [4, 0], [5, 2], [6, 0], [7, 0]])
  assert.deepEqual([valueAt(level, 2), valueAt(level, 3), valueAt(level, 5), valueAt(flow, 1), valueAt(flow, 2)], [1, 5, 5, 4, 0])
  assert.match(pathOf(level, 6, 300, 100), /^M0 100 .* L300 /)
  assert.match(pathOf(flow, 8, 300, 100, true), / Z$/)
  assert.equal(pathOf({ ...flow, points: [] }, 1, 300, 100), 'M0 100')
})

test('curves come most full first and say their state', () => {
  const of = (name, peak, limit, refused = 0) => ({ name, one: '', peak, limit, refused, at: 2, guess: false })
  assert.deepEqual(byFullness([of('free', 9, null), of('low', 1, 10), of('full', 10, 10), of('near', 7, 10)]).map((m) => m.name), ['full', 'near', 'low', 'free'])
  assert.deepEqual([stateOf(of('a', 69, 100)), stateOf(of('a', 70, 100)), stateOf(of('a', 100, 100)), stateOf(of('a', 1, 100, 2)), stateOf(of('a', 5, null))], ['fine', 'near', 'full', 'full', ''])
  assert.equal(spoken(of('busy', 3, 10, 2)), 'busy: most 3 of 10 at second 2, 2 refused')
})

test('the drawing gets a state and a word for each part by its name', () => {
  const [one] = readInside(failed)
  const load = loadOf(one, new Map([['n1', 'App'], ['n2', 'Db'], ['n3', 'Other']]))
  assert.deepEqual([...load.values()].map((v) => v.word), ['Full', 'Nearly full'])
  assert.equal(testTitle(one), 'Busiest second (failed)')
  assert.equal(testTitle(readInside(failed)[1]), 'The database fails over (failed)')
  assert.deepEqual(namedIn('Db was away, not Dbs or MyApp', ['App', 'Db']), ['Db'])
  assert.equal(cut('x'.repeat(400)).length, 301)
})

// Why: a part with errors that had room must not be called Full, but must stand out as much
test('a part that had errors is told as that, in the words and the red of the drawing', () => {
  const [one] = readInside({ inside: [{ test: 'crash', parts: [{ name: 'Rank', state: 'failed', says: 'Rank failed: it gave up' }] }] })
  assert.deepEqual([...loadOf(one, new Map([['n1', 'Rank']])).values()], [{ name: 'Rank', state: 'failed', word: 'Had errors' }])
  const css = readFileSync(new URL('../src/inside/inside.css', import.meta.url), 'utf8')
  assert.match(css, /\.in-full, \.in-failed, \.in-slow \{ --tone: var\(--fail\) \}/)
  for (const where of ['.node.in-failed:', '.tag3.in-failed span,', '.tag3.in-failed span::before', '.node.in-slow:', '.tag3.in-slow span,']) assert.ok(css.includes(where), where)
})

// Why: the part opened first is the one to look at
test('the part opened first is the full one, then the one with errors, then the nearly full one', () => {
  const of = (...states) => worstOf(states.map((state) => ({ name: state, state }))).name
  assert.deepEqual([of('fine', 'near', 'failed', 'full'), of('fine', 'near', 'failed'), of('fine', 'near', 'slow'), of('fine', 'near'), of('fine')], ['full', 'failed', 'slow', 'near', 'fine'])
})

// Why: an old result, or an old judge, has no `inside`; none of the panel shows and nothing breaks
test('a result without inside shows as before', () => {
  assert.equal(readInside(old), null)
  assert.equal(readInside({ ...old, inside: [] }), null)
  const html = draw(old, null)
  assert.ok(html.includes('18 of 20 tests passed') && !html.includes('Look inside'))
  assert.equal(renderToStaticMarkup(createElement(InsideBar, { inside: null })), '')
})

test('the result has the button and a link at each part it names, and a changed drawing says why they went', () => {
  const inside = insideOf(readInside(failed), null)
  const html = renderToStaticMarkup(createElement(LookInside, { inside }))
  assert.ok(html.includes('Look inside the parts') && html.includes('App'))
  assert.ok(draw(failed, inside).includes('Look inside Db'))
  const stale = renderToStaticMarkup(createElement(InsideBar, { inside: { ...inside, stale: true } }))
  assert.match(stale, /You changed the design after the run/)
  assert.equal(renderToStaticMarkup(createElement(LookInside, { inside: { ...inside, stale: true } })), '')
})

// Why: strange data must never give a white page, and words from a design must never be run as HTML
test('broken and strange data is dropped or shown as plain text', () => {
  for (const bad of [null, 5, 'x', {}, [null], [{ parts: 'x' }], [{ parts: [null, 3, {}] }]]) assert.equal(readInside({ inside: bad }), null)
  const odd = {
    inside: [{
      until: 'x', second: 'y', test: 7, trouble: [null, { at: 'x' }], addresses: [null, {}], whats: 3,
      requests: [null, 'x', [1, 'x', 99, 'x', -1]], visits: [null, [0, 0], [2, 0, 'x', NaN, 9, 1], [99, 0, 0, 1, 0]],
      parts: [{ name: '<img src=x onerror=1>', state: 'toString', says: { a: 1 }, measures: [null, { points: [['a'], null, [1, Infinity], [2, -5]], limit: 0, peak: 'x' }], facts: [{ rows: [null, [{}, [], 'zzz']] }], log: [null, [1], 'x'] }],
    }],
  }
  const [one] = readInside(odd)
  assert.deepEqual([one.until >= 1, one.parts[0].state, one.parts[0].measures[0].points], [true, '', [[2, 0]]])
  assert.equal(loadOf(one, new Map([['n1', '<img src=x onerror=1>']])).size, 0)
  for (const tab of ['load', 'requests', 'log']) {
    const html = panel(odd, '<img src=x onerror=1>', tab, 2)
    assert.ok(!html.includes('<img') && !/NaN|Infinity|\[object/.test(html), html)
  }
})

// Why: kept with every problem, the requests of a few runs would fill the browser's storage and stop drawings being saved
test('only the latest run keeps its insides in the browser', () => {
  const storage = fakeStorage()
  useStorage(() => storage)
  const run = (text) => ({ text, result: { ending: 'judged', tests: [], inside: failed.inside } })
  saveLast('a', run('one'))
  saveLast('b', run('two'))
  assert.equal(readLast('a').result.inside, undefined)
  assert.equal(readLast('b').result.inside.length, failed.inside.length)
  saveLast('b', { text: 'two', result: { ending: 'judged', tests: [] } })
  assert.equal(readLast('b').result.inside, undefined)
})

// Why: an Undo brought the panel back by itself, and it took the focus from the drawing
test('a stale run forgets the open panel, and a new run starts closed', () => {
  const result = {}
  const held = { result, at: 1, look: { part: 'App', request: 3 } }
  assert.equal(heldFor(held, result, false), held)
  const forgot = heldFor(held, result, true)
  assert.equal(forgot.look, null)
  assert.equal(heldFor(forgot, result, false).look, null)
  assert.deepEqual(heldFor(held, {}, false).look, null)
})

// Why: the same place in another test's list is another request
test('choosing another test lets go of the chosen request', () => {
  assert.deepEqual(chosenTest({ at: 0, look: { part: 'App', tab: 'requests', request: 3 } }, 1), { at: 1, look: { part: 'App', tab: 'requests', request: null } })
  assert.equal(chosenTest({ at: 0, look: null }, 1).look, null)
})

// Why: a link under a failed test must not open another test's numbers
test('a link under a failed test opens that test', () => {
  const tests = readInside(failed)
  assert.equal(testFor(tests, 0, 'Db', ['The database fails over']), 1)
  assert.equal(testFor(tests, 1, 'Db', ['Burst at the stated rate']), 0)
  assert.equal(testFor(tests, 1, 'Db'), 1)
  assert.equal(testFor(tests, 1, 'Db', ['A test with no insides']), 1)
  assert.match(read('problem/EngineVerdict.jsx'), /<PartLinks inside=\{inside\} tests=\{cause\.tests\}/)
})

// Why: typing in the code closed the panel, the focus jumped to the result and the rest of the words were lost
test('the focus moves to the result only when it went with the panel', () => {
  const page = {}
  assert.ok(focusGoesBack(true, false, page, page))
  assert.ok(!focusGoesBack(true, false, { editor: true }, page))
  assert.ok(!focusGoesBack(false, false, page, page))
  assert.ok(!focusGoesBack(true, true, page, page))
})

// Why: after a run that failed, or during one, "Look inside" did nothing: the panel was hidden for as long as that lasted
test('a run or its failure closes the panel once and does not keep it shut', () => {
  const pane = read('engine/EngineResults.jsx')
  assert.match(pane, /const looking = Boolean\(inside\?\.look\)\n/)
  assert.match(pane, /if \(running \|\| failure\) inside\?\.close\(\)\n {2}\}, \[running, failure\]\)/)
})

// Why: the insides filled the storage, and then drawings and code could not be saved
test('the insides are given up before any other write is refused', () => {
  const storage = fakeStorage()
  const set = storage.setItem
  // room for 1000 letters in all
  storage.setItem = (key, value) => {
    const others = [...storage.data].filter(([other]) => other !== key).reduce((sum, [, text]) => sum + text.length, 0)
    if (others + value.length > 1000) throw new Error('full')
    set(key, value)
  }
  useStorage(() => storage)
  assert.ok(writeText(CACHE, 'x'.repeat(900)))
  assert.ok(writeText('design.a', 'y'.repeat(500)))
  assert.equal(readText(CACHE, () => true, null), null)
  // the old insides go before a new result is written
  writeText(CACHE, 'x'.repeat(400))
  assert.ok(saveLast('a', { text: 't', result: { ending: 'judged', tests: [] } }))
  assert.equal(readText(CACHE, () => true, null), null)
  assert.ok(!writeText('design.b', 'z'.repeat(2000)))
})

// Why: "the longest step" pointed at a wrong one when a step of 0 ms, or a call beside another, fell inside its time
test('only a whole span of a part is passed over as the longest step', () => {
  const [one] = readInside(failed)
  const way = (visits) => wayOf({ ...one, visits: visits.map(([part, after, ms]) => ({ request: 0, part, after, ms, what: '' })) }, 0).steps.map((s) => s.longest)
  assert.deepEqual(way([['App', 0, 90], ['App', 10, 0], ['Db', 95, 5]]), [true, false, false])
  assert.deepEqual(way([['App', 0, 100], ['App', 5, 60], ['App', 10, 20]]), [false, true, false])
  assert.deepEqual(way([['Balancer', 0, 100], ['App', 2, 96], ['App', 2, 70], ['Db', 80, 10]]), [false, false, true, false])
  assert.deepEqual(way([['App', 0, 5], ['Db', 10, 80], ['Balancer', 20, 10]]), [false, true, false])
})

// Why: with requests cut for size, "no request visited this part" is a false claim
test('an empty list says when requests were left out', () => {
  const cut = structuredClone(failed)
  cut.inside[0].visits = []
  cut.inside[0].left_out = 12
  assert.ok(panel(cut, 'App', 'requests').includes('None of the kept requests visited this part. 12 requests of this test were left out'))
})

// a result saved before every machine was a part: App has three of them, one lost, one at work, one that only waited
const older = () => {
  const result = structuredClone(failed)
  const [look] = result.inside
  const at = look.parts.findIndex((part) => part.name === 'App')
  const like = { measures: [], facts: [], log: [], log_left_out: 0 }
  look.parts[at].machines = [
    { ...like, name: 'Copy 1, zone a', state: 'stopped', says: 'lost at second 8 with its zone; worked on 1 request. Copy 2 went on with the work', log: [[8, 'App is stopped', true]] },
    { ...like, name: 'Copy 2, zone b', state: 'fine', says: 'worked on 2 requests', measures: [{ name: 'busy threads', one: '', peak: 3, at: 2, limit: 32, guess: false, refused: 0, points: [[2, 3]], holds: true }] },
    { ...like, name: 'Standby, zone b', state: 'idle', says: 'waited, kept every write' },
  ]
  // the first request was taken by the first machine, every other by the second
  look.visits = look.visits.map((visit) => (visit[1] === at ? [...visit.slice(0, 6), visit[0] === 0 ? 0 : 1] : visit))
  return result
}
const machines = fixture('machines')
const names = (test) => test.parts.map((part) => part.name)
const pressed = (html) => [...html.matchAll(/aria-pressed="true"[^>]*><b>([^<]*)</g)].map((found) => found[1])
const shown = (result, at, look) => {
  const tests = readInside(result)
  return bare(renderToStaticMarkup(createElement(InsidePanel, { inside: insideOf(tests, { tab: 'load', ...look }, { test: tests[at], at }) })))
}

// Why: "every component and service should act individual" (owner, 2027-01-02): one row, and a page tells of its own part only
test('every machine is a part like any other, in one row', () => {
  const [, lost] = readInside(machines)
  assert.deepEqual(names(lost), ['Api 1', 'Api 2', 'Api 3', 'Api 4', 'Api 5', 'Balancer', 'Db 1', 'Db 2'])
  const html = shown(machines, 1, { part: 'Api 1' })
  assert.ok(html.includes('Inside Api 1</h3>') && html.includes('Api 1 worked on 1 request until it was lost at second 2 with its zone'))
  assert.deepEqual(pressed(html), ['Api 1'])
  assert.equal(html.match(/class="in-parts"/g).length, 1)
  assert.ok(html.includes('<b>Api 4</b><span>Starting</span>') && html.includes('At 2 s: Api 1 was lost with its zone'))
  assert.ok(!html.includes('Db was away') && !html.includes('went on with the work'))
  assert.ok(shown(machines, 1, { part: 'Db 2' }).includes('2 s to 32 s: Db 2 was taking over and not ready yet'))
})

// Why: the owner asked for it more than once. An older result is told in today's words too
test('no page of the panel says copy', () => {
  for (const result of [machines, older(), failed, passed, ...real]) {
    for (const [at, one] of readInside(result).entries()) {
      for (const part of one.parts) for (const tab of ['load', 'requests', 'log']) assert.doesNotMatch(shown(result, at, { part: part.name, tab, request: tab === 'requests' ? 0 : null }), /\bcop(y|ies)\b/i)
    }
  }
  assert.equal(testTitle({ test: 'every copy is asked after a change: a', second: null, passed: true }), 'Every machine is asked after a change: a (passed)')
})

// Why: the drawing has one box for three machines, and a sentence says "App was full"; both open the machine to look at
test('a drawn part opens the one of its machines to look at', () => {
  const [busy, lost] = readInside(machines)
  assert.equal(partFor(lost, { part: 'Db' }).name, 'Db 1')
  assert.equal(partFor(lost, { part: 'Api' }).name, 'Api 2')
  // the busiest second never had a machine 4: then the one to look at of the same drawn part
  assert.equal(partFor(busy, { part: 'Api 4', box: 'Api' }).box, 'Api')
  assert.equal(partFor(busy, { part: 'gone', box: null }), busy.parts[0])
  // also after the link of a step: it took only the name, and another test then opened an unrelated part
  assert.match(read('inside/RequestList.jsx'), /onPart\(test\.parts\.find\(\(one\) => one\.name === step\.part\)\)/)
  assert.match(read('inside/InsidePanel.jsx'), /onPart=\{\(one\) => inside\.setLook\(\{ part: one\.name, box: one\.box/)
  assert.deepEqual([...loadOf(lost, new Map([['n1', 'Api'], ['n2', 'Db']])).values()].map((one) => [one.name, one.word]), [['Api', 'Had errors'], ['Db', 'Fine']])
  assert.match(read('inside/useInside.js'), /one\.boxes\.map\(\(box\) => box\.name\)/)
  assert.equal(worstOf([{ name: 'a', state: 'fine' }, { name: 'b', state: 'stopped' }]).name, 'b')
})

// Why: forty machines are forty presses of Tab to the curves, and forty chips would fill the screen
test('a row of forty machines has one stop for Tab and a height of its own', () => {
  const many = structuredClone(machines)
  const [look] = many.inside
  for (let i = 4; i <= 40; i++) look.parts.push({ ...look.parts[0], name: `Api ${i}` })
  const html = shown(many, 0, { part: 'Api 40' })
  const row = html.slice(html.indexOf('class="in-parts"'), html.indexOf('</div>', html.indexOf('class="in-parts"')))
  assert.equal(row.match(/tabindex="0"/g).length, 1)
  assert.deepEqual(pressed(html), ['Api 40'])
  const css = read('inside/inside.css')
  assert.match(css, /\.in-parts \{[^}]*max-height: \d+px; overflow: auto/)
  assert.match(css, /max-width: 640px\) \{[^@]*\.in-parts \{ flex-wrap: nowrap \}/)
})

test('the requests of a machine are its own, and the way of one names the machine', () => {
  const [busy] = readInside(machines)
  const of = (name) => rowsOf(busy, name).map((row) => row.id)
  const all = ['Api 1', 'Api 2', 'Api 3'].flatMap(of)
  assert.equal(all.length, 12)
  assert.equal(new Set(all).size, 12)
  const way = wayOf(busy, 0)
  assert.ok(way.steps.some((step) => /^Api \d$/.test(step.part)) && way.steps.some((step) => step.part === 'Db 1'))
  // "Api 1 calls Db" at Api 1 is a call to another part; "waits for a processor" is none
  assert.ok(way.steps.some((step) => step.part.startsWith('Api') && step.call && step.what.includes(' Db')))
  assert.ok(!way.steps.some((step) => step.what === 'waits for a processor' && step.call))
})

// Why: results in the browsers and on the server were made before, and must open in today's form
test('a result with the older list of machines opens as single parts', () => {
  const [one] = readInside(older())
  assert.deepEqual(one.parts.filter((part) => part.box === 'App').map((part) => [part.name, part.state, part.says]), [
    ['App 1', 'stopped', 'App 1: lost at second 8 with its zone; worked on 1 request'], ['App 2', 'fine', 'App 2: worked on 2 requests'], ['App 3', 'idle', 'App 3: waited, kept every write'],
  ])
  assert.deepEqual(rowsOf(one, 'App 1').map((r) => r.number), [1321])
  assert.deepEqual(rowsOf(one, 'App 2').map((r) => r.number), [1322, 1323, 1324])
  assert.deepEqual(one.boxes.find((box) => box.name === 'App'), { name: 'App', state: 'full', open: 'App 1' })
  // a function's own workers were listed too: it is one part
  const inner = older()
  inner.inside[0].parts.find((part) => part.name === 'App').machines[1].measures[0].name = 'seconds at work'
  assert.ok(names(readInside(inner)[0]).includes('App'))
  const odd = older()
  odd.inside[0].parts.find((part) => part.name === 'App').machines = [{ name: 5, measures: 'x' }, { name: '<img src=x>', state: 'toString', log: 'x', says: 7 }]
  const html = shown(odd, 0, { part: 'App 2' })
  assert.ok(!html.includes('<img') && !/NaN|undefined|\[object/.test(html), html)
})

// Why this file: the repairs from the UI audit of 2 January 2027, one test or more for each, so that none comes back
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import './alias.mjs'
import './jsx.mjs'

const { EngineVerdict } = await import('../src/problem/EngineVerdict.jsx')

// Why one builder: every case needs the same frame of a result and differs only in its tests
const failed = (name, reason, more = {}) => ({ name, reason, passed: false, broke_at: 1, story: [], ...more })
const passing = (name) => ({ name, passed: true, reason: 'held', broke_at: null, story: [] })
const judged = (tests, more = {}) => ({ ending: 'judged', tests, speed: null, monthly_cost: null, ...more })
const verdict = (result, more = {}) => renderToStaticMarkup(createElement(EngineVerdict, { judging: { outcome: { result }, verdicts: 'x', ...more } }))
const inside = { stale: false, parts: ['App', 'Db'], at: 0, tests: [{ test: 'normal', passed: false, second: null, parts: [{ name: 'Db', box: 'Db', state: 'fine' }] }], open() {}, choose() {} }
inside.test = inside.tests[0]

// Why: at 1366 by 768 the test picker and four "Fine" parts stood above the mistake, which was below the edge
test('after a failure "To fix" comes first, and after a pass the parts stay under the headline', () => {
  const bad = verdict(judged([failed('normal', 'the status is 500, expected 200.')]), { inside })
  assert.ok(bad.indexOf('To fix') > 0 && bad.indexOf('To fix') < bad.indexOf('Test shown:'))
  assert.ok(bad.indexOf('Test shown:') < bad.indexOf('Look inside the parts'))
  const good = verdict(judged([passing('normal')]), { inside })
  assert.ok(good.indexOf('Look inside the parts') > 0 && good.indexOf('Look inside the parts') < good.indexOf('Passed</h3>'))
})

const { causesOf, headOf, pillarsOf } = await import('../src/problem/engineResult.js')

// Why as the audit saw it: one lost machine of the database failed six tests under four different complaints
const AWAY = 'Db was away for 5 minutes: the database\'s one machine was lost, and without a standby a new one has to come up. It has one machine. A standby of PostgreSQL takes about 90 s, and this problem allows 30 s: choose Aurora with a standby, which is back in about 30 s.'
const lost = (complaint, ours = 'the database\'s main machine was lost') => `${complaint}. In this test ${ours}. ${AWAY}`
const six = [
  failed('the database fails over', lost('GET /pastes/{x1}: the status is 500, expected 200')),
  failed('an availability zone is lost', lost('GET /pastes/{x1}: the status is 500, expected 200', 'one availability zone was lost')),
  failed('after the answers', lost('a teammate opens the id of request 1 (1KX9UJ5K…): the status is 500, expected 200')),
  failed('after the answers, zone', lost('a teammate opens the id of request 1 (vufxO3ob…): the status is 500, expected 200')),
  failed('an engineer pastes', lost('an engineer pastes \'the log of today\': the status is 500, expected 200')),
  failed('codes', '4 pastes were made, but only 2 ids were given.'),
]

test('tests with one cause are one card, and the headline counts causes', () => {
  const causes = causesOf(six)
  assert.equal(causes.length, 2)
  assert.equal(causes[0].why, 'Db was away for 5 minutes: the database\'s one machine was lost, and without a standby a new one has to come up')
  assert.equal(causes[0].tests.length, 5)
  assert.equal(headOf(judged(six)).line, '2 problems caused all 6 failed tests.')
  const page = verdict(judged(six))
  assert.equal(page.match(/class="fail"/g).length, 2)
  assert.match(page, /5 tests failed/)
  assert.match(page, /First seen as: GET \/pastes\/\{x1\}: the status is 500, expected 200\./)
})

// Why: a solver saw "5 problems" and only 4 cards. Every failed test must be found under exactly one card
test('the cards cover every failed test, each once', () => {
  const real = JSON.parse(readFileSync(new URL('./fixtures/engine-results.json', import.meta.url)))
  const runs = [six, real.oneCause.tests, real.manyTests.tests, [failed('a', 'x: y.'), failed('b', 'x: z.'), failed('c', 'GET /a: 1.'), failed('d', 'GET /a: 2.'), passing('e')]]
  for (const tests of runs) {
    const wanted = tests.filter((one) => !one.passed).map((one) => one.name.slice(0, 1).toUpperCase() + one.name.slice(1)).sort()
    assert.deepEqual(causesOf(tests).flatMap((one) => one.tests).sort(), wanted)
    assert.equal(new Set(causesOf(tests).map((one) => one.key)).size, causesOf(tests).length)
  }
})

// Why never a guess: the same words about another part, or about no named part, are another thing to repair
test('another part, another explanation or no named part stays a card of its own', () => {
  const other = [failed('a', 'x: 500. App was away for 5 minutes: its machine was lost.'), failed('b', 'x: 500. Db was away for 5 minutes: its machine was lost.')]
  assert.equal(causesOf(other).length, 2)
  const behind = 'A read was answered by a copy (a replica or reader address) that was still behind the writer.'
  assert.equal(causesOf([failed('a', `first mistake. ${behind}`), failed('b', `second mistake. ${behind}`)]).length, 2)
  // what the test itself broke is no explanation, also when it reads like one
  assert.equal(causesOf([failed('a', 'one thing. In this test DynamoDB was away for 3 minutes.'), failed('b', 'another. In this test DynamoDB was away for 3 minutes.')]).length, 2)
})

test('"How good it is" does not tell again what "To fix" told', () => {
  const alone = 'Db is one machine: when that is lost, Db is away until a new one is up. A standby of PostgreSQL takes about 90 s, and this problem allows 30 s: choose Aurora with a standby in a second zone'
  const review = [{ about: 'reliability', good: false, text: alone }, { about: 'reliability', good: false, text: 'App is one machine: when that is lost, App is away until a new one is up. Give it more' }]
  const tests = [{ ...six[0], about: 'reliability' }]
  const [reliability] = pillarsOf({ tests, review })
  assert.deepEqual(reliability.findings.map((one) => one.words.slice(0, 3)), ['App'])
  const page = verdict(judged(tests, { review }))
  assert.equal(page.match(/one machine was lost/g).length, 1)
})

const { createEditor } = await import('../src/canvas/editor.js')
const { catalog } = await import('../src/canvas/catalog.js')
const { createSwaps, replaces, replaceWords } = await import('../src/engine/replaced.js')

// Why a database beside a server: its engine and standby are settings, which the old check never looked at
const design = (settings = {}, code = { n2: 'x = 1\n' }) => ({
  doc: { v: 1, nodes: [{ id: 'n1', component: 'client', pos: [0, 0, 0] }, { id: 'n2', component: 'server', pos: [10, 0, 0], label: 'App' }, { id: 'n3', component: 'sql-database', pos: [20, 0, 0], label: 'Db' }], edges: [{ from: 'n2', to: 'n3' }], groups: [] },
  code: { n3: 'items: {key: id}\n', ...code },
  settings,
})

test('opening a sent design says what of the drawing, the settings and the code it replaces', () => {
  const sent = design()
  assert.deepEqual(replaces(design(), sent, { catalog }), [])
  assert.deepEqual(replaces(design({ n3: { multi_az: true } }), sent, { catalog }), ['settings'])
  assert.deepEqual(replaces(design({}, { n2: 'x = 2\n' }), sent, { catalog }), ['code'])
  const moved = design({ n3: { multi_az: true } }, { n2: 'x = 2\n' })
  moved.doc.nodes[1].pos = [11, 0, 0]
  assert.deepEqual(replaces(moved, sent, { catalog }), ['drawing', 'settings', 'code'])
  assert.equal(replaceWords(['drawing', 'settings', 'code'], 'submitted design'), 'Replace your drawing, settings and code with what you submitted? One Undo in Design brings all of it back.')
  assert.equal(replaceWords(['code'], 'solution'), 'Replace your code with the solution? One Undo in Design brings it back.')
})

// Why: with the same drawing the newer code was replaced without a step, and Undo stayed grey
test('one Undo takes back code and settings also when the drawing is the same', () => {
  const editor = createEditor({ workspace: { doc: design().doc, version: 1 }, catalog, callers: [], save: async () => ({ version: 2 }), timers: { setTimeout: () => 0, clearTimeout: () => {} } })
  const before = editor.getState().doc.nodes
  editor.copyIn(design().doc, 'submitted design')
  assert.equal(editor.getState().canUndo, false)
  editor.copyIn(design().doc, 'submitted design', true)
  const after = editor.getState().doc.nodes
  assert.notEqual(after, before)
  assert.equal(editor.getState().canUndo, true)
  const swaps = createSwaps()
  const [mine, sent, typed] = [{ code: 'mine' }, { code: 'sent' }, { code: 'typed after' }]
  swaps.record(before, after, mine, sent)
  editor.undo()
  assert.equal(swaps.cross(after, editor.getState().doc.nodes, typed), mine)
  editor.redo()
  // Redo brings what stood there when Undo was pressed, with the words typed since
  assert.equal(swaps.cross(before, editor.getState().doc.nodes, mine), typed)
})

// Why: code typed after opening a design went back to the sent one when a move of a part was undone
test('another edit and its Undo leave code and settings alone', () => {
  const swaps = createSwaps()
  const [before, after, moved] = [[], [], []]
  swaps.record(before, after, { code: 'mine' }, { code: 'sent' })
  assert.equal(swaps.cross(after, moved, { code: 'typed' }), null)
  assert.equal(swaps.cross(moved, after, { code: 'typed' }), null)
})

const { parse } = await import('yaml')
const { readBench, unreached } = await import('../src/engine/files.js')
const { fromDrawing } = await import('../src/engine/fromDrawing.js')
const { EngineResults } = await import('../src/engine/EngineResults.jsx')
const warned = ({ doc, code, settings }) => unreached(readBench({ doc, bench: { code, settings }, catalog, endpoints: [] }).files, doc, catalog)

test('a design with no arrows from the customers is warned about', () => {
  const api = '@router.get("/x")\ndef x():\n    return {}\n'
  const drawn = design({}, { n2: api })
  assert.deepEqual(warned(drawn), [{ id: 'n2', line: 0, words: 'No arrows lead from a customer to App.' }])
  drawn.doc.edges.push({ from: 'n1', to: 'n2' })
  assert.deepEqual(warned(drawn), [])
  // a balancer on the way counts, and one with no arrow on to the server does not
  drawn.doc.nodes.push({ id: 'n4', component: 'load-balancer', pos: [5, 0, 5], label: 'Balancer' })
  drawn.doc.edges = [{ from: 'n1', to: 'n4' }, { from: 'n4', to: 'n2' }]
  assert.deepEqual(warned(drawn), [])
  drawn.doc.edges.pop()
  assert.equal(warned(drawn).length, 1)
})

// Why every shown solution: a warning on a right design would send its reader to repair what is not broken
test('no shown solution of any problem gets the warning', async () => {
  const { readdirSync } = await import('node:fs')
  const dir = new URL('../src/engine/solutions/', import.meta.url)
  const names = readdirSync(dir).filter((name) => name.endsWith('.yaml'))
  assert.ok(names.length > 50)
  for (const name of names) assert.deepEqual(warned(fromDrawing(parse(readFileSync(new URL(name, dir), 'utf8')), [{ id: 'a' }, { id: 'b' }])), [], name)
})

// Why: it is advice; Run stays as it is and the screen reader is not told that the design can not run
test('the warning stands under "Before you run" and stops nothing', () => {
  const page = renderToStaticMarkup(createElement(EngineResults, { problem: null, run: { state: null, last: null, failure: null }, problems: [], warnings: [{ id: 'n2', line: 0, words: 'No arrows lead from a customer to App.' }], names: new Map(), full: null }))
  assert.match(page, /Before you run.*No arrows lead from a customer to App\./s)
  assert.doesNotMatch(page, /Not ready to run/)
})

const { wrongCopy } = await import('../src/inside/look.js')
const { repairOf } = await import('../src/problem/engineResult.js')
const { EngineContext } = await import('../src/engine/context.js')

// Why: "Look inside App" opened copy 1, green, while the wrong request had gone to copy 2
test('Look inside opens the copy that had the wrong request', () => {
  const copies = [{ name: 'App 1', box: 'App' }, { name: 'App 2', box: 'App' }]
  const tests = [{ test: 'normal', parts: copies, requests: [{ number: 1 }, { number: 2 }], visits: [{ request: 0, part: 'App 1' }, { request: 1, part: 'App 2' }] }]
  assert.deepEqual(wrongCopy(tests, 'App', { test: 'Normal', number: 2 }), { at: 0, part: 'App 2', request: 1 })
  // a run that does not say leaves the choice as it was
  for (const asked of [null, { test: 'Other', number: 2 }, { test: 'Normal', number: 9 }]) assert.equal(wrongCopy(tests, 'App', asked), null)
  assert.equal(wrongCopy(tests, 'Db', { test: 'Normal', number: 2 }), null)
})

test('a failure card leads to the code file or the setting that the judge names, and guesses none', () => {
  assert.deepEqual(repairOf('The server App failed with an error: KeyError: \'x\'.'), { part: 'App', kind: 'code', line: 0 })
  assert.deepEqual(repairOf('App, line 3: Db has no table pastes'), { part: 'App', kind: 'code', line: 3 })
  assert.deepEqual(repairOf(AWAY), { part: 'Db', kind: 'settings', line: 0 })
  assert.equal(repairOf('the status is 500, expected 200'), null)
  const engine = { names: new Map([['n2', 'App'], ['n3', 'Db']]), drawing: { code: { App: 'x' } }, open() {}, show() {} }
  const card = (reason) => renderToStaticMarkup(createElement(EngineContext.Provider, { value: engine }, createElement(EngineVerdict, { judging: { outcome: { result: judged([failed('a', reason)]) }, verdicts: 'x', inside } })))
  const code = card('x: 500. The server App failed with an error: boom.')
  // first the file, then the way inside
  assert.ok(code.indexOf('Open App.py') > 0 && code.indexOf('Open App.py') < code.indexOf('Look inside App'))
  assert.match(card(`x: 500. ${AWAY}`), /Open the settings of Db/)
  assert.doesNotMatch(card('x: 500.'), /Open /)
})

const { applyFilters, DEFAULTS } = await import('../src/problems/filters.js')

// Why: "caching" found nothing, right under a tag "caching 18"
test('search finds topics and companies as well as titles', () => {
  const list = [
    { slug: 'a', number: 1, title: 'Design an App Store', difficulty: 'easy', topics: ['caching'] },
    { slug: 'b', number: 2, title: 'Design Uber Eats search', difficulty: 'hard', topics: ['real-time'] },
  ]
  const found = (q) => applyFilters(list, { ...DEFAULTS, q }, { progress: { problems: {}, hldPassed: {} }, marks: new Set() }).map((p) => p.slug)
  assert.deepEqual(found('Caching'), ['a'])
  assert.deepEqual(found('cach'), ['a'])
  assert.deepEqual(found('real time'), ['b'])
  assert.deepEqual(found('apple'), ['a'])
  assert.deepEqual(found('uber'), ['b'])
  // not by a part in the middle of a name, nor by one or two signs
  assert.deepEqual(found('ching'), [])
  assert.deepEqual(found('ca'), [])
})

const { addPast, pastRows } = await import('../src/backend/benches.js')

// Why: the year said "2 submissions" while the tab under it said "No submissions yet"
test('the profile lists the Submits that this browser keeps', () => {
  const kept = new Map()
  globalThis.localStorage = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value), removeItem: (key) => kept.delete(key) }
  const one = (at, passed) => ({ at, passed, total: 33, doc: {}, bench: { code: {}, settings: {} } })
  addPast('a', one('2027-01-01T10:00:00.000Z', 33))
  addPast('b', one('2027-01-02T10:00:00.000Z', 27))
  assert.deepEqual(pastRows(['a', 'b', 'c']).map((row) => [row.slug, row.title, row.passed]), [['b', '27 of 33 tests', false], ['a', '33 of 33 tests', true]])
  delete globalThis.localStorage
})

const { ViewTabs } = await import('../src/problem/ProblemBar.jsx')

// Why: on a phone "Design" and "Code" seemed to do nothing, as the panel that changed was far below
test('a phone has four tabs and shows the one panel that is chosen', () => {
  const page = renderToStaticMarkup(createElement(ViewTabs, { at: 'code', choose() {} }))
  assert.deepEqual([...page.matchAll(/aria-pressed="(\w+)">(\w+)</g)].map((m) => [m[2], m[1]]), [['Problem', 'false'], ['Design', 'false'], ['Code', 'true'], ['Result', 'false']])
  const css = readFileSync(new URL('../src/problem/problem.css', import.meta.url), 'utf8')
  for (const rule of [/\[data-view=problem\] \.rightcol \{ display: none \}/, /\[data-view=result\] \.rightcol > :is\(\.panel\.canvas, \.panel\.code\) \{ display: none \}/, /\.panel\.results \{ display: none \}/]) assert.match(css, rule)
})

const { placeOf } = await import('../src/engine/drawing.js')
const { LeftPanel } = await import('../src/problem/LeftPanel.jsx')

// Why: the message named a "load_balancer part", which the list of parts calls "Load balancer"
test('the words: a part by its name in the list, Notes in one place, Run keeps its width', () => {
  assert.equal(placeOf('customers reach a server through a load_balancer part', new Map()).words, 'Customers reach a server through a Load balancer')
  const load = { status: 'loading', data: null }
  // Why set: the panel reads its first tab from the address
  globalThis.location = { search: '' }
  const panel = renderToStaticMarkup(createElement(LeftPanel, { load, mode: 'hld' }))
  delete globalThis.location
  assert.equal(panel.match(/>Notes</g).length, 1)
  const css = readFileSync(new URL('../src/problem/problem.css', import.meta.url), 'utf8')
  assert.match(css, /\.actions \.word > \* \{ grid-area: 1 \/ 1 \}/)
  assert.match(readFileSync(new URL('../src/problem/ProblemBar.jsx', import.meta.url), 'utf8'), /<Word shown="Stop"/)
})

const { Win } = await import('../src/engine/EngineResults.jsx')

// Why: passing read like a line of a log, and "Next" was a small link above the win
test('after a pass speed and cost stand beside the last try, then the main button "Next problem"', () => {
  const result = { speed: { p99_seconds: 0.012, p95_seconds: 0.01, median_seconds: 0.005 }, monthly_cost: 801 }
  const page = renderToStaticMarkup(createElement(Win, { result, before: { speed: { p99_seconds: 0.02 }, monthly_cost: 900 }, next: { slug: 'news-feed', title: 'Design a news feed' } }))
  assert.match(page, /This try<\/dt><dd>99 of 100 answers within 12 ms, \$801 a month.*Your last try<\/dt><dd>99 of 100 answers within 20 ms, \$900 a month.*class="btn primary"[^>]*>Next problem<\/a><span class="quiet">Design a news feed/s)
  // a try kept before speed and cost were, or none, is not compared
  assert.doesNotMatch(renderToStaticMarkup(createElement(Win, { result, before: { passed: 3 } })), /Your last try|Next problem/)
  const good = verdict(judged([passing('a')]), { win: createElement(Win, { result }) })
  assert.match(good, /class="verdict ok won"/)
})

const { EngineCard } = await import('../src/engine/EngineCard.jsx')

// Why: the first part opened a panel with about nine settings over the drawing and the result
test('a part\'s panel shows name, "Write its code" and Copies, the rest folds under "More settings"', () => {
  const doc = design().doc
  const engine = { settings: {}, problems: [], names: new Map([['n2', 'App'], ['n3', 'Db']]), drawing: { boxes: {}, arrows: {} } }
  const card = (marked) => renderToStaticMarkup(createElement(EngineCard, { editor: {}, doc, node: doc.nodes[1], engine, marked }))
  const [top, folded] = card(false).split('<details class="more"')
  assert.match(top, /Name in code.*Write its code.*Copies/s)
  assert.doesNotMatch(top, /Processor|Duplicate|Runs as/)
  assert.match(folded, /More settings.*Runs as.*Processor.*Connect from here.*Duplicate/s)
  assert.doesNotMatch(folded, /^ open/)
  // a link of the result to a setting opens them
  assert.match(card(true), /<details class="more" open=""/)
  assert.match(readFileSync(new URL('../src/canvas/Canvas.jsx', import.meta.url), 'utf8'), /requestAnimationFrame\(fitAll\)/)
})

const { stateWords } = await import('../src/inside/read.js')

// Why: "GET /pastes/{x1}" names no problem, "Waited" did not say for what, and the choice of the test stood twice
test('a failure is named by its cause with the request under it, and a waiting part says for what', () => {
  const [cause] = causesOf([failed('a', 'GET /pastes/{x1}: the status is 500, expected 200.')])
  assert.deepEqual([cause.why, cause.request, cause.detail], ['The status is 500, expected 200', 'GET /pastes/{x1}', ''])
  assert.equal(causesOf([failed('a', 'a teammate opens the id: the status is 500, expected 200.'), failed('b', 'a teammate opens the id: the status is 404, expected 200.')]).length, 2)
  const page = verdict(judged([failed('a', 'GET /a: the status is 500, expected 200.')]))
  assert.ok(page.indexOf('<b>The status is 500, expected 200') > 0 && page.indexOf('<b>The status is 500') < page.indexOf('<p>GET /a</p>'))
  assert.equal(stateWords({ state: 'idle', says: 'Db waited: no request came to it' }), 'Not used in this test')
  assert.equal(stateWords({ state: 'idle' }), 'Not used in this test')
  assert.equal(stateWords({ state: 'idle', says: 'Db, the standby, waited and kept every write' }), 'Waited and kept every write')
  assert.equal(stateWords({ state: 'fine' }), 'Fine')
  assert.match(readFileSync(new URL('../src/inside/inside.css', import.meta.url), 'utf8'), /\.in-bar \.in-test \{ display: none \}/)
})

const { pictureLast, PICTURE_ONLY } = await import('../src/canvas/Palette.jsx')
const { sectionsOf } = await import('../src/canvas/groups.js')
const { isPassed } = await import('../src/engine/parts.js')

// Why: parts the judge runs nothing for stood between parts that work
test('the parts that are only for the picture stand in one group at the end of the list', () => {
  const all = sectionsOf('plain')
  const grouped = pictureLast(all)
  assert.equal(grouped.at(-1).title, PICTURE_ONLY)
  for (const section of grouped.slice(0, -1)) assert.ok(section.parts.every(({ id }) => !isPassed(catalog, id) || catalog.blockOf(id) === 'client'), section.title)
  assert.ok(grouped.at(-1).parts.every(({ id }) => isPassed(catalog, id)))
  const ids = (sections) => sections.flatMap((one) => one.parts.map((part) => part.id)).sort()
  assert.deepEqual(ids(grouped), ids(all))
})

const { HowToCode, contentsOf } = await import('../src/engine/HowToCode.jsx')

// Why: "How to code" is very long, and the words of a search engine were explained only in the list over the editor
test('"How to code" has a table of contents, the drawn parts first, and tells where, between and order_by', () => {
  const [drawn, others] = contentsOf(['sql_database', 'server'])
  assert.deepEqual(drawn.map(([id]) => id), ['request', 'sql'])
  assert.equal(drawn.length + others.length, 14)
  const page = renderToStaticMarkup(createElement(HowToCode, { types: ['sql_database'] }))
  for (const [id] of [...drawn, ...others]) assert.ok(page.includes(`id="how-${id}"`), id)
  assert.ok(page.indexOf('For the parts you drew') < page.indexOf('Answer a request'))
  assert.match(page, /keeps only records with exactly that value.*None leaves an end open.*largest first/s)
})

const { wayName } = await import('../src/engine/fromDrawing.js')
const { keptCauses } = await import('../src/problem/engineResult.js')

// Why: "First way", "Second way" said nothing, and a failed submission did not say what had failed
test('every way is named by its parts, each problem\'s ways apart, and a Submit keeps its causes', async () => {
  const { readdirSync } = await import('node:fs')
  const dir = new URL('../src/engine/solutions/', import.meta.url)
  const named = new Map()
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.yaml'))) {
    const slug = file.replace(/(--\w[\w-]*)?\.yaml$/, '')
    named.set(slug, [...(named.get(slug) ?? []), wayName(parse(readFileSync(new URL(file, dir), 'utf8')).boxes)])
  }
  for (const [slug, names] of named) assert.equal(new Set(names).size, names.length, `${slug}: ${names}`)
  assert.deepEqual(named.get('paste-bin').sort(), ['Functions and one table', 'Functions, one table and a CDN'])
  assert.deepEqual(keptCauses(six).map((one) => [one.why.slice(0, 12), one.tests]), [['Db was away ', 5], ['4 pastes wer', 1]])
})

const { readMore } = await import('../src/problem/readMore.js')

// Why: the lesson on a lost database stood ready, and no failure led to it. A link must be real: the article and its heading
test('a cause with an article says "Read:", and each link is to a heading that is there', async () => {
  const causes = [AWAY, '12 calls were refused: the database takes at most 112 connections.', 'A read was answered by a copy (a replica or reader address) that was still behind the writer.']
  for (const cause of causes) {
    const [, track, slug, part] = /^\/learn\/([\w-]+)\/([\w-]+)#([\w-]+)$/.exec(readMore(cause).to)
    assert.equal(track, 'system-design')
    const { default: article } = await import(`../src/data/articles/${slug}.js`)
    assert.ok(article.headings.some((one) => one.id === part), `${slug} ${part}`)
  }
  assert.equal(readMore('the status is 500, expected 200'), null)
  assert.match(verdict(judged([failed('a', `x: 500. ${AWAY}`)])), /Read: <a class="link" href="\/p\/syscode\/learn\/system-design\/postgresql#h-the-machine-dies">The machine dies \(PostgreSQL\)/)
})

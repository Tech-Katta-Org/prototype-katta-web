// What test users of the site found on the page: a short settings card, old results for a new design, a list that moved under the
// mouse, the wrong file opened, values under comments, a tidy drawing out of view, and words that did not match
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import './alias.mjs'
import './jsx.mjs'

const { fitCard, roomFor, scrollsOn, STACKED } = await import('../src/canvas/room.js')

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')

// Why a card made by hand: Node has no layout; the numbers are those of a 1440 by 700 window
const card = (inPanel) => {
  const heard = {}
  const el = { style: {}, parentElement: {}, scrollTop: 0, scrollHeight: 900, clientHeight: 300, closest: () => inPanel, getBoundingClientRect: () => ({ top: 132 }), addEventListener: (name, fn) => (heard[name] = fn), removeEventListener: (name) => delete heard[name] }
  const view = { innerWidth: 1440, innerHeight: 700, ResizeObserver: class { constructor(fn) { view.sized = fn } observe() { view.sized() } disconnect() {} }, addEventListener() {}, removeEventListener() {} }
  return { el, view, heard }
}

// Why: the card was 280 px of a 700 px window, and "Kind" took several scrolls
test('the card of a part takes the height down to the foot of the window', () => {
  assert.equal(roomFor(132, 700), 560)
  assert.equal(roomFor(690, 700), 160)
  const { el, view } = card(true)
  fitCard(el, view)
  assert.equal(el.style.maxHeight, '560px')
  // stacked, the page scrolls, so the stylesheet's own limit stays
  view.innerWidth = STACKED
  view.sized()
  assert.equal(el.style.maxHeight, '')
  const lesson = card(null)
  fitCard(lesson.el, lesson.view)
  assert.equal(lesson.el.style.maxHeight, undefined)
  assert.match(read('canvas/canvas.css'), /\.panel\.canvas:has\(\.settings\) \{ overflow: visible \}/)
})

// Why: at the card's end the wheel went on to what is around it, and the drawing moved out of view
test('the wheel over the card scrolls the card alone', () => {
  assert.deepEqual([scrollsOn({ scrollTop: 0, scrollHeight: 900, clientHeight: 300 }, 1), scrollsOn({ scrollTop: 600, scrollHeight: 900, clientHeight: 300 }, 1), scrollsOn({ scrollTop: 0, scrollHeight: 300, clientHeight: 300 }, -1)], [true, false, false])
  const { el, view, heard } = card(true)
  const stop = fitCard(el, view)
  const roll = (deltaY, ctrlKey = false) => {
    let kept = false
    heard.wheel({ deltaY, ctrlKey, preventDefault: () => (kept = true) })
    return kept
  }
  assert.deepEqual([roll(100), roll(-100), roll(-100, true)], [false, true, false])
  el.scrollTop = 600
  assert.equal(roll(100), true)
  stop()
  assert.equal(heard.wheel, undefined)
  assert.match(read('canvas/canvas.css'), /overscroll-behavior: contain/)
})

const { belongs, births, designParts } = await import('../src/engine/belongs.js')
const { catalog } = await import('../src/canvas/catalog.js')

// Why as the editor gives them: a new list for each change, the same list again after Undo
const nodes = (...ids) => ids.map((id) => ({ id, component: id === 'n1' ? 'client' : 'server' }))

// Why: after "Clear drawing" and new parts, "All 40 tests passed" and advice for parts that were gone came back
test('a result is shown only while its design is still drawn', () => {
  let clock = 100
  const born = births({}, () => (clock += 1))
  const parts = (list) => designParts({ nodes: list }, born.see(list), catalog)
  const first = nodes('n1', 'n2', 'n3', 'n4', 'n5')
  const last = { text: 'sent', parts: parts(first) }
  assert.equal(last.parts.length, 4)
  const shown = (list, text = 'changed') => belongs(last, { text, parts: parts(list) })
  const cleared = nodes('n1')
  assert.equal(shown(cleared), false)
  // the same ids and names again, and still other parts
  const again = nodes('n1', 'n2', 'n3', 'n4', 'n5')
  assert.equal(shown(again), false)
  // Undo gives the old list back, and the result with it
  assert.equal(shown(first), true)
  assert.equal(shown(again), false)
  // changed, not replaced: one part left of four is hardly any, two are a changed design
  assert.deepEqual([shown(first), shown(nodes('n1', 'n2')), shown(first), shown(nodes('n1', 'n2', 'n3'))], [true, false, true, true])
  // drawn exactly as sent, it is true whatever was removed before
  assert.equal(shown(again, 'sent'), true)
  // a copied solution reuses ids, and none of them is the same part
  born.renew(first)
  assert.equal(shown(first), false)
})

// Why: a reload must not turn a new part back into the one whose place it took, and older results remember no parts
test('births are kept over a reload, and an older result is told by names and kinds', () => {
  const born = births({ n2: 7 })
  assert.deepEqual(designParts({ nodes: nodes('n1', 'n2', 'n3') }, born.see(nodes('n1', 'n2', 'n3')), catalog), ['n2@7', 'n3@0'])
  const old = { text: JSON.stringify({ boxes: { App: { type: 'server' }, Db: { type: 'table' } } }) }
  assert.equal(belongs(old, { text: 'x', drawing: { boxes: {} } }), false)
  assert.equal(belongs(old, { text: 'x', drawing: { boxes: { App: { type: 'server' } } } }), true)
  assert.equal(belongs(null, { text: 'x' }), true)
  assert.equal(belongs({ text: 'broken' }, { text: 'x', drawing: { boxes: {} } }), true)
  assert.match(read('pages/EngineProblem.jsx'), /!belongs\(run\.last/)
  assert.match(read('build/useRun.js'), /follow\(async \(\) => open\.id, open\.text, open\.quick === true, open\.parts\)/)
})

// Why: the note about a changed design came above the board, the list of parts moved, and a click added a second load balancer
test('the note about the shown run lies on the drawing, so nothing under the mouse moves', () => {
  const canvas = read('canvas/Canvas.jsx')
  assert.ok(canvas.indexOf('<InsideBar ') > canvas.indexOf('className="draw"'))
  assert.ok(canvas.indexOf('<InsideBar ') > canvas.indexOf('<Palette '))
  assert.match(read('inside/inside.css'), /\.draw > \.in-bar \{ position: absolute; top: 0/)
})

const { firstFile, readBench } = await import('../src/engine/files.js')
const { PARTS } = await import('../src/engine/parts.js')
const { settingsText } = await import('../src/engine/settingsFile.js')

// Why: "Code" opened the settings of the last chosen store, and a beginner typed the function's code there
test('code opens on the function that answers a caller, and a settings file is no place for code', () => {
  const part = (id, component, more) => ({ id, component, pos: [0, 0, 0], props: {}, ...more })
  const doc = { v: 1, groups: [], nodes: [part('n1', 'client', { app: 'web' }), part('n2', 'queue'), part('n3', 'function'), part('n4', 'function'), part('n5', 'load-balancer')], edges: [{ from: 'n1', to: 'n5' }, { from: 'n5', to: 'n4' }, { from: 'n4', to: 'n2' }, { from: 'n2', to: 'n3' }] }
  const { files } = readBench({ doc, bench: { code: {}, settings: {} }, catalog, endpoints: [], rules: [] })
  // not the first drawn function, which the queue starts
  assert.equal(firstFile(files, doc, catalog).id, 'n4')
  assert.equal(firstFile(files, { ...doc, edges: [] }, catalog).kind, 'code')
  assert.equal(firstFile([], doc, catalog), undefined)
  assert.equal(firstFile(files.filter((file) => file.kind !== 'code'), doc, catalog), undefined)
  const page = read('pages/EngineProblem.jsx')
  // what these two do is tested in engine.test.mjs
  assert.match(page, /shownFileOf\(files, \{ peek, active, first \}\)/)
  assert.equal(page.match(/pickedFile\(/g).length, 2)
  assert.match(page, /if \(!coding\) setPeek\(null\)/)
  // with no function yet, no store's file stands open by itself: the page offers to add one
  assert.match(read('engine/CodePanel.jsx'), /files\.some\(\(one\) => one\.kind === 'code'\) \? files\[0\] : undefined/)
})

// Why: "nodes: 1" stood below a long block of comments
test('a settings file says that code goes elsewhere, then its values, then what they mean', () => {
  const lines = settingsText({ id: 'n1', part: PARTS['search-engine'], name: 'Search', title: 'Search engine' }).split('\n')
  assert.deepEqual(lines.slice(0, 4), ['# Only settings here. Code goes in the .py file of a function or a server.', '', 'instance: t3.small.search', 'nodes: 1'])
  assert.ok(lines.indexOf('# Search: Search engine') > 4 && lines.some((line) => line.startsWith('#   nodes: Nodes (')))
  assert.match(settingsText({ id: 'n1', part: PARTS['object-storage'], name: 'Files', title: 'Object storage' }), /^# Only settings.*\n\n# There is nothing to set here\./)
})

const { bandsOf } = await import('../src/canvas/covered.js')
const { makeCamera } = await import('../src/scene/camera.js')
const THREE = await import('three')

// Why: after "Tidy up" the lowest part of a tall drawing lay under the line that says what to press next
test('a fitted drawing keeps clear of the lines over its top and foot', () => {
  assert.deepEqual([bandsOf(355), bandsOf(200)], [{ top: 36, foot: 48 }, { top: 0, foot: 0 }])
  const points = [[-20, -12], [20, -12], [-20, 12], [20, 12]].map(([x, z]) => new THREE.Vector3(x, 0, z))
  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog(0, 30, 90)
  const camera = makeCamera(scene)
  const heights = (bands) => {
    camera.fit(points, 800, 355, bands)
    const ys = points.map((p) => ((1 - p.clone().project(camera.camera).y) / 2) * 355)
    return [Math.min(...ys), Math.max(...ys)]
  }
  const [top, foot] = heights(bandsOf(355))
  assert.ok(top >= 36 && foot <= 355 - 48, `${top} ${foot}`)
  assert.match(read('canvas/Flat.jsx'), /h: size\.h - top - foot/)
  assert.match(read('canvas/View3D.jsx'), /bandsOf\(host\.current\.clientHeight\)/)
})

const { toDrawing, withJudge } = await import('../src/engine/drawing.js')
const { settingWords } = await import('../src/engine/parts.js')
const { causesOf } = await import('../src/problem/engineResult.js')
const { requestsOf } = await import('../src/problem/engineRequests.js')
const { Requests } = await import('../src/problem/Requests.jsx')
const { createElement } = await import('react')
const { renderToStaticMarkup } = await import('react-dom/server')

// Why: requests 2 to 10 got 500, then "Request 11 is the wrong one", and nothing said that 30 seconds are allowed
test('a failed failover test says that the time to recover is allowed', () => {
  const ask = (number, status, wrong) => ({ number, send: 'POST /jobs', path: 'POST /jobs', status, expected: 'status 201', wrong })
  const asked = requestsOf({ requests: [ask(1, 201), ask(2, 500), ask(3, 500, true)], reason: "A job was lost. In this test the database's main machine was lost." })
  assert.equal(asked.forgiven, true)
  const said = (recoversIn) => renderToStaticMarkup(createElement(Requests, { asked: { ...asked, test: 'T' }, recoversIn })).replaceAll('<!-- -->', '')
  assert.match(said(30), /Errors before it are not counted: after something breaks, the design has 30 seconds to be well again\./)
  assert.match(said(undefined), /the design has some time to recover\./)
  // Why: each of them showed 500 beside an expected 201, as if the judge had missed four mistakes
  assert.deepEqual(asked.blocks.flatMap((block) => block.requests.map((one) => Boolean(one.allowed))), [false, true, false])
  assert.equal(said(30).match(/Allowed here: within the 30 seconds to be well again/g).length, 1)
  assert.match(read('engine/EngineResults.jsx'), /recoversIn: problem\?\.description\.targets\?\.recoverWithinS/)
})

// Why: the advice said "CPU 2048, Memory 4096" where the settings say "Processor" and "2"
test('advice is told in the words of the settings', () => {
  const advice = "more Copies can't do it: set CPU 2048, Memory 4096, Processes 2 and Copies 9"
  assert.equal(settingWords(advice), "more Copies can't do it: set Processor 2, Memory 4096 MB, Processes 2 and Copies 9")
  assert.equal(settingWords('take a bigger CPU with as many Processes, CPU 256, CPU 7'), 'take a bigger Processor with as many Processes, Processor 1/4, CPU 7')
  assert.equal(settingWords('Memory 4096 MB'), 'Memory 4096 MB')
  // a solver looked for keep_errors_for on the card, where it has another name
  assert.equal(settingWords('its time for errors (keep_errors_for) is 0'), 'its time for errors (“Keeps an error, seconds”) is 0')
  // a solver looked for db.r6g.4xlarge in the Size list, which shows gigabytes
  assert.equal(settingWords('choose a bigger Size in its settings, such as db.r6g.4xlarge, or ask it less'), 'choose a bigger Size in its settings, such as “128 GB, 16 processors, 5,000 connections”, or ask it less')
  assert.equal(settingWords('all of it in memory: its size db.r6g.large holds 13 GiB. Choose a size such as db.r6g.4xlarge'), 'all of it in memory: its size “13 GB” holds 13 GiB. Choose a size such as “106 GB”')
  // without a choice it has the smallest, whose name is also one of a SQL database
  assert.equal(settingWords('all of it in memory, and its size db.t4g.small holds 1.37 GiB'), 'all of it in memory, and its size “Smallest” holds 1.37 GiB')
  assert.equal(settingWords('r7g.large.search and cache.r6g.large, not x.y.z'), '“2 processors, 16 GB” and “13 GB”, not x.y.z')
  const [cause] = causesOf([{ name: 'burst', passed: false, reason: `App is too small: ${advice}.`, story: [] }])
  assert.match(cause.detail, /set Processor 2, Memory 4096 MB/i)
})

// Why: "Only one cache part is supported yet" came long after a second cache was added, named and wired
test('a second part of a kind that the judge takes once is told when it is added', () => {
  const add = (...components) => toDrawing({ doc: { nodes: components.map((component, i) => ({ id: `n${i + 1}`, component, pos: [0, 0, 0] })), edges: [], groups: [] }, bench: { code: {}, settings: {} }, catalog }).problems
  assert.deepEqual(add('cache', 'queue', 'queue', 'key-value-store', 'key-value-store'), [])
  for (const [component, words] of [['cache', 'cache'], ['cdn', 'CDN'], ['sql-database', 'SQL database'], ['document-database', 'document database'], ['load-balancer', 'load balancer']])
    assert.deepEqual(add(component, component).map(({ id, words }) => [id, words]), [['n2', `Only one ${words} is supported yet. Delete this one.`]])
  const judged = [{ id: null, line: 0, words: 'Only one cache part is supported yet' }, { id: null, line: 0, words: 'Another thing' }]
  assert.deepEqual(withJudge(add('cache', 'cache'), judged).map((one) => one.words), ['Only one cache is supported yet. Delete this one.', 'Another thing'])
})

// Why: readers wrote remember= on read_many and print(), and did not know that "sort" in a message is the setting on the page
test('the help says what read_many and print can not do, and both names of the sort setting', async () => {
  const { PLAIN_WORDS, wordsOf } = await import('../src/engine/words.js')
  for (const given of [{}, { sort: 'text' }]) assert.match(wordsOf('dynamodb', given).find(([word]) => word === 'read_many')[2], /No remember= here/)
  assert.match(PLAIN_WORDS.find(([word]) => word === 'len')[2], /log is the logarithm.*print\(\) does that/)
  assert.match(PARTS['key-value-store'].settings[0].hint, /"sort: text" is Text order/)
  const help = read('engine/HowToCode.jsx')
  for (const words of ['Many records under one key', '“sort: text” means Text order', '<code>read_many</code> has not', 'print() writes a line']) assert.ok(help.includes(words), words)
})

// Why: of three problems the first one's eleven requests filled the panel, and the other two were found by scrolling only
test('with several problems the requests of each wait behind one press', async () => {
  const { EngineVerdict } = await import('../src/problem/EngineVerdict.jsx')
  const failing = (name, reason) => ({ name, passed: false, reason, story: [], requests: [{ number: 1, send: 'GET /a', path: 'GET /a', status: 200 }, { number: 2, send: 'GET /a', path: 'GET /a', status: 404, wrong: true }] })
  const page = (...tests) => renderToStaticMarkup(createElement(EngineVerdict, { judging: { outcome: { result: { ending: 'judged', tests } } } })).replaceAll('<!-- -->', '')
  const folded = /<summary>Show the 2 requests of this test \(number 2 is the wrong one\)<\/summary>/g
  assert.equal(page(failing('a', 'An order was lost.'), failing('b', 'An order was there twice.')).match(folded).length, 2)
  assert.doesNotMatch(page(failing('a', 'An order was lost.')), folded)
})

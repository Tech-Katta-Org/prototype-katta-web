// What test users of the site found on the page: lost clicks in 3D, a hidden Delete, warm-up taken for judged, bare numbers and untrue words
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as THREE from 'three'
import './alias.mjs'
import './jsx.mjs'

const { makeCamera } = await import('../src/scene/camera.js')
const { makePointing } = await import('../src/scene/pointing.js')
const { createEditor } = await import('../src/canvas/editor.js')
const { beginPress } = await import('../src/canvas/press.js')
const { hintOf } = await import('../src/canvas/hint.js')
const { catalog } = await import('../src/canvas/catalog.js')
const { readInside, judgedWords } = await import('../src/inside/read.js')
const { onlyJudged, rowsOf, shownRows } = await import('../src/inside/requests.js')
const { peakWords } = await import('../src/inside/curve.js')
const { default: InsidePanel } = await import('../src/inside/InsidePanel.jsx')
const { progress } = await import('../src/build/useRun.js')
const { INSIDE_LIMITS } = await import('../src/problem/statement.js')
const { HowToCode } = await import('../src/engine/HowToCode.jsx')
const { figuresOf, pillarsOf } = await import('../src/problem/engineResult.js')
const { draftOf, processorWords } = await import('../src/engine/parts.js')

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')
// Why without React's comments: they split the words a reader sees as one
const bare = (html) => html.replaceAll('<!-- -->', '')

// Why a model of two bars with room between: a rack or a shelf is built like that, and a click in the room went to the floor
test('a click between the pieces of a part, or just over it, picks the part', () => {
  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog(0, 30, 90)
  const camera = makeCamera(scene)
  camera.set({ az: 0, el: 40, dist: 20, t: [0, 0] })
  const part = (id, x, z) => {
    const hits = [-0.8, 0.8].map((at) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1, 1).translate(at, 0.5, 0))
      mesh.position.set(x, 0, z)
      mesh.userData.part = id
      mesh.updateMatrixWorld()
      return mesh
    })
    return { id, x, z, model: { hits, top: 1 } }
  }
  const parts = { all: new Map([part('n1', 0, 0), part('n2', 0, -3)].map((one) => [one.id, one])) }
  const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) }
  const { pickAt } = makePointing({ canvas, camera, parts, scale: 1 })
  const at = (x, y, z) => {
    const v = new THREE.Vector3(x, y, z).project(camera.camera)
    return [((v.x + 1) / 2) * 800, ((1 - v.y) / 2) * 600]
  }
  assert.equal(pickAt(...at(0, 0.5, 0.5)), 'n1')
  assert.equal(pickAt(...at(0, 1.2, 0)), 'n1')
  assert.equal(pickAt(...at(0, 0.5, -2.5)), 'n2')
  assert.equal(pickAt(...at(5, 0, 0)), null)
})

// Why: a name's second line is as much the name, and the chosen part's dot lay over its neighbour
test('both lines of a name count, and the dot takes no press while Connect waits', () => {
  assert.match(read('scene/labels.js'), /\[\.\.\.el\.children\]\.some/)
  assert.match(read('canvas/gestures.js'), /connecting \? null : \(e\.target\.dataset\?\.handle/)
})

// Why: a press that drew nothing said nothing, so users took Connect for broken
test('Connect says why a press drew no arrow, and still what it waits for', () => {
  const doc = { v: 1, nodes: ['load-balancer', 'server'].map((component, i) => ({ id: `n${i + 1}`, component, pos: [i * 4, 0, 0], props: {} })), edges: [], groups: [] }
  const editor = createEditor({ workspace: { doc, version: 1 }, catalog, callers: [], save: async () => ({ version: 2 }), timers: { setTimeout: () => 0, clearTimeout: () => {} } })
  const click = (id) => beginPress(editor, { id, point: [50, 50] }).end(id, false)
  const line = () => hintOf(editor.getState(), { catalog, callers: [], endpoints: [], plain: true })
  editor.toggleConnect()
  click(null)
  assert.match(line(), /^No part there\. Click the part that calls/)
  click('n1')
  assert.match(line(), /^From .*Now click the part it calls/)
  click('n1')
  assert.match(line(), /^A part cannot connect to itself/)
  for (const id of ['n1', 'n2', 'n1', 'n2']) click(id)
  assert.match(line(), /^That arrow already exists\. Click the part that calls/)
  editor.stopConnect()
  editor.startConnect('n1')
  click(null)
  assert.equal(line(), 'No part there, so no arrow was made.')
})

// Why: Delete lay below the fold of a 900 px window, and a selected name was told only by a thin edge
test('Delete stays at the foot of the card, and the chosen name is filled', () => {
  assert.match(read('canvas/canvas.css'), /\.settings > \.danger \{ position: sticky; bottom: 0/)
  assert.match(read('scene/scene.css'), /\.tag3\.on:not\(\.bad, \.warn\) b \{ background: var\(--pill-ink\); color: var\(--pill-bg\) \}/)
})

// Why a judged time that begins inside a clock second: the judge's one second does, and `second` then names only its fuller half
const result = (requests, second, judged) => ({
  inside: [{
    test: 'burst', second, until: 30, ...(judged !== undefined && { judged }),
    parts: [{ name: 'App', state: 'fine', measures: [{ name: 'busy', one: '', peak: 5, at: 5, limit: 32, points: [[5, 5]] }, { name: 'requests', one: '', peak: 472, at: 16, holds: false, points: [[16, 472]] }] }],
    addresses: ['GET /a'],
    requests: requests.map(([sent, status, took], i) => [i + 1, sent, 0, status, took]),
    visits: requests.map((_, i) => [i, 0, 0, 5, 0, i === 3]),
  }],
})
const SENT = [[5, 200, 900], [16.2, 201, 10], [16.9, 503, 10], [17.1, 201, 10]]
const sample = result(SENT, 16, [16.2, 17.1])
const panel = (given, tab, request = null) => {
  const tests = readInside(given)
  return bare(renderToStaticMarkup(createElement(InsidePanel, { inside: { tests, test: tests[0], at: 0, parts: ['App'], look: { part: 'App', tab, request }, setLook() {}, choose() {} } })))
}

// Why: slow warm-up requests in the list were taken for ones the judge had passed
test('the judged time is said, shaded, and told for each request', () => {
  const [one] = readInside(sample)
  assert.deepEqual(one.judged, [16.2, 17.1])
  assert.equal(judgedWords(one), 'Only requests sent from 16.2 s to 17.1 s are judged; the ones before only warm the design up.')
  assert.equal(judgedWords(readInside(result(SENT, 24, [24.0, 24.998]))[0]), 'Only requests sent from 24 s to 25 s are judged; the ones before only warm the design up.')
  assert.equal(readInside(result([[3, 200, 1]], null, null))[0].judged, null)
  const rows = rowsOf(one, 'App')
  assert.deepEqual(rows.map((row) => row.judged), [false, true, true, true])
  assert.equal(shownRows(rows, { judged: true }).length, 3)
  // on at first, but never when it would hide the request the reader came with
  assert.deepEqual([onlyJudged(rows, null), onlyJudged(rows, 1), onlyJudged(rows, 0)], [true, true, false])
  assert.ok(panel(sample, 'requests').includes('3 of 4'))
  const warm = panel(sample, 'requests', 0)
  assert.ok(warm.includes('4 of 4') && warm.includes('warm-up') && warm.includes('It was warm-up, so it is not judged.'))
  assert.ok(panel(sample, 'requests', 1).includes('It was judged.'))
  const load = panel(sample, 'load')
  assert.ok(load.includes('The light strip is when the judged requests were sent.') && load.includes('Only requests sent from 16.2 s'))
  assert.match(read('inside/Load.jsx'), /band\(\.\.\.strip\)/)
})

// Why: the live page said 8.1 s to 9.1 s were judged, while the slow request that failed the test was sent at 24.21 s
test('without the judge naming the time, no time is named, no row is warm-up and nothing is filtered', () => {
  for (const judged of [undefined, null, [9.1, 8.1], [8.1], 'x']) assert.equal(readInside(result(SENT, 16, judged))[0].judged, null)
  const old = result([[8.1, 200, 10], [24.21, 200, 900]], 24)
  const rows = rowsOf(readInside(old)[0], 'App')
  assert.deepEqual(rows.map((row) => [row.judged, row.when]), [[false, ''], [false, '']])
  const html = panel(old, 'requests', 0) + panel(old, 'load')
  for (const words of ['are judged', 'warm-up', 'Judged second only', 'It was judged', 'not judged', 'judged requests']) assert.ok(!html.includes(words), words)
  assert.ok(html.includes('2 of 2') && html.includes('The light strip is the fullest second.'))
  // sent after the judged ones: not judged, and no warm-up either
  const late = rowsOf(readInside(result([[24.2, 200, 1], [26, 200, 1]], 24, [24, 24.998]))[0], 'App')
  assert.deepEqual(late.map((row) => row.when), ['judged', 'not judged'])
})

// Why: a request answered at a second try read "201 failed"
test('failed is told by the answer alone, and trouble on the way apart from it', () => {
  const [one] = readInside(sample)
  const rows = rowsOf(one, 'App')
  assert.deepEqual(rows.map((row) => [row.failed, row.trouble]), [[false, false], [false, false], [true, false], [false, true]])
  assert.deepEqual(shownRows(rows, { failed: true }).map((row) => row.number), [3])
  assert.deepEqual(shownRows(rows, { trouble: true }).map((row) => row.number), [4])
  const html = panel(sample, 'requests')
  for (const words of ['>Failed<', 'Had trouble', '201<span class="in-trouble-word">, trouble on the way</span>']) assert.ok(html.replace(/<input[^>]*>/g, '').replace(/<\/?label[^>]*>/g, '<>').includes(words), words)
})

// Why: 472, 25 and 482 stood bare and users added them up
test('a curve says what its big number is, and at which second', () => {
  assert.equal(peakWords({ holds: false, at: 16.4 }), 'The most in one second, at second 16')
  assert.equal(peakWords({ holds: true, at: null }), 'The most at one time')
  const load = panel(sample, 'load')
  assert.ok(load.includes('The most in one second, at second 16') && load.includes('numbers don’t add up'))
})

// Why: a run may wait for others and take longer than "a minute or two"
test('a long run says that heavier designs take up to five minutes', () => {
  assert.match(progress({ state: 'running', seconds: 60 }), /about a minute, sometimes two\.$/)
  assert.equal(progress({ state: 'running', seconds: 120 }), 'Running your design for 120 s. Heavier designs take up to five minutes.')
  assert.match(progress({ state: 'running', seconds: 10, quick: true }), /under a minute/)
  assert.match(progress({ state: 'waiting', ahead: 1 }), /^One design is before yours/)
  assert.equal(progress({ state: 'sending' }), 'Sending your design.')
})

// Why: an endpoint's rules may name a refusal that its list of errors does not
test('the limits sentence holds for an error and for a rule', () => {
  assert.match(INSIDE_LIMITS, /an error or a rule for it/)
})

// Why: each of these was found out only from a run
test('the code help says how records, statements and texts behave', () => {
  const html = renderToStaticMarkup(createElement(HowToCode))
  for (const words of ['field can’t be called id or sort', 'statement as one text', 'capital letters come before small ones']) assert.ok(html.includes(words), words)
})

// Why a row of each kind: too slow must stand out, and a broken row must not claim a speed
test('each address has its speed under Scalability, and nothing changes without them', () => {
  const given = { tests: [], review: [], address_speeds: [['GET /a', 400, 0.017, 0.1], ['POST /b', 20, 0.4, 0.2], ['x'], null, ['GET /c', 0, 0, 1]] }
  const [pillar, ...rest] = pillarsOf(given)
  assert.equal(rest.length, 0)
  assert.equal(pillar.key, 'scalability')
  assert.deepEqual(pillar.speeds, [{ address: 'GET /a', slow: false, words: '95 of 100 within 17 ms, allowed 100 ms' }, { address: 'POST /b', slow: true, words: '95 of 100 within 400 ms, allowed 200 ms' }])
  assert.deepEqual(pillarsOf({ tests: [], review: [] }), [])
  assert.match(read('problem/EngineVerdict.jsx'), /speeds=\{one\.speeds\}/)
})

// Why: after 30 was typed the note below still said "2 copies"
test('the notes of a card follow the number while it is typed', () => {
  const range = { min: 1, max: 40 }
  assert.deepEqual([draftOf('30', range), draftOf('300', range), draftOf('', range)], [30, 40, undefined])
  assert.match(processorWords({ type: 'server' }, { tasks: draftOf('30', range) }), /^30 copies/)
  assert.match(read('engine/EngineCard.jsx'), /onDraft\(draftOf\(next, setting\)\)/)
})

// Why: the judge is to give more kinds of part a line of their own in the costs, and the page must not drop one it does not know
test('every line of the costs is shown, whatever it is called', () => {
  const rows = figuresOf({ monthly_cost: 30, cost_parts: { 'key-value tables': 20, functions: 10 } })
  assert.deepEqual(rows.slice(1).map(([name]) => name), ['of it, key-value tables', 'of it, functions'])
})

// Why a page of our own making: the order of the names in it is the order they are painted in, which is the point
const fakePage = () => {
  const el = () => {
    const node = {
      children: [], style: {}, dataset: {}, parent: null, textContent: '', className: '', hidden: false, rect: { left: 0, right: 10, top: 0, bottom: 10, width: 10 },
      setAttribute() {},
      get firstChild() { return node.children[0] },
      get lastChild() { return node.children.at(-1) },
      append(...kids) { kids.forEach((kid) => node.appendChild(kid)) },
      appendChild(kid) { kid.remove(); kid.parent = node; node.children.push(kid) },
      remove() { if (node.parent) node.parent.children.splice(node.parent.children.indexOf(node), 1); node.parent = null },
      getBoundingClientRect: () => node.rect,
      compareDocumentPosition: (other) => (node.parent.children.indexOf(other) > node.parent.children.indexOf(node) ? 4 : 2),
    }
    return node
  }
  return el
}

test('the name painted on top wins a click, and no dot shows while Connect waits', async () => {
  const el = fakePage()
  const was = globalThis.document
  globalThis.document = { createElement: el }
  try {
    const { makeLabels } = await import('../src/scene/labels.js')
    const host = el()
    const names = makeLabels(host)
    const parts = new Map(['n1', 'n2'].map((id) => [id, { id, x: 0, z: 0, model: { top: 1 }, look: { title: id } }]))
    const draw = (over) => names.update({ parts, paths: new Map(), zones: new Map(), camera: new THREE.PerspectiveCamera(), width: 100, height: 100, pxPerUnit: 100, states: {}, ...over })
    const layer = host.children[0]
    const dot = () => layer.children.some((one) => one.className === 'handle3')
    draw({})
    assert.equal(names.partAt(5, 5), 'n2')
    // far out only the chosen part keeps its name; back in, the other is added again, over it
    draw({ pxPerUnit: 1, selected: 'n2' })
    draw({ selected: 'n2' })
    assert.equal(names.partAt(5, 5), 'n1')
    assert.ok(dot())
    draw({ selected: 'n2', connecting: true })
    assert.ok(!dot())
    assert.match(read('canvas/View3D.jsx'), /view\.setConnecting\(Boolean\(connecting\)\)/)
  } finally {
    globalThis.document = was
  }
})

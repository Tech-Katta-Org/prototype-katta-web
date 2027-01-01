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
  assert.match(page, /\?\? firstFile\(files, doc, catalog\)/)
  assert.match(page, /if \(!coding\) setPeek\(null\)/)
  // with no function yet, no store's file stands open by itself: the page offers to add one
  assert.match(read('engine/CodePanel.jsx'), /files\.some\(\(one\) => one\.kind === 'code'\) \? files\[0\] : undefined/)
  assert.match(page, /one\.id === id && one\.kind !== 'code'/)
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

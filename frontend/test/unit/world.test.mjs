// world: the 3D engine's pure parts and its rules (FRONTEND.md 5.2, 5.3, 10): the quality watchdog, the colours, the 3D | 2D choice, the lazy
// world's start rules and the 2D drawing's layout. world.js itself needs a GPU, so it is checked in the browser (the screenshots and the poster script).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Q_TTL, judge, newWatch, parseQuality, startQuality } from '../../src/world/quality.js'
import { KIND_PASTEL, LEGEND, PASTEL, kindColours, pastelOf } from '../../src/world/palette.js'
import { CANVAS_KEY, KEY, WHY_TEXT, chooseView, setView2d, view2d } from '../../src/world/view-pref.js'
import { describeSystem, figureLayout } from '../../src/world/figure2d.js'

// ---------- quality ----------

// why: a stale or broken stored level must not pin a phone low for ever, and an old bare number (kept for ever by an earlier version) is ignored
test('a remembered quality level is read only while fresh and well formed', () => {
  const now = 1_000_000_000
  assert.equal(parseQuality(`2@${now - 1000}`, now), 2)
  assert.equal(parseQuality(`2@${now - Q_TTL - 1}`, now), null)
  assert.equal(parseQuality('2', now), null)
  assert.equal(parseQuality('4@1', now), null)
  assert.equal(parseQuality(null, now), null)
})

// why: two slow readings in a row step down, one does not, so a single hiccup (a tab waking up) does not lower the quality
test('the watchdog steps down after two slow readings in a row, not after one', () => {
  const w = newWatch()
  assert.equal(judge(w, 30, 0, 20000), null)
  assert.equal(judge(w, 10, 0, 20000), null) // a fast reading resets the slow count
  assert.equal(judge(w, 30, 0, 20000), null)
  assert.equal(judge(w, 30, 0, 20000), 'down')
})

// why: the spec's floor is about 45 fps (22 ms a frame); a device at exactly the edge must not flap
test('the 22 ms limit is "slower than", so 22 ms exactly is not slow', () => {
  const w = newWatch()
  assert.equal(judge(w, 22, 0, 0), null)
  assert.equal(judge(w, 22, 0, 0), null)
  assert.equal(judge(w, 22.5, 1, 0), null)
  assert.equal(judge(w, 22.5, 1, 0), 'down')
})

// why: a step up must wait 15 s after any change and happen at most three times, or a device at the edge flaps between two levels
test('the watchdog steps up after three fast readings, never within 15 s of a change, at most three times', () => {
  const w = newWatch()
  for (let k = 0; k < 3; k++) assert.equal(judge(w, 10, 2, 5000), null) // too soon after a change
  assert.equal(judge(w, 10, 2, 20000), 'up')
  for (let n = 0; n < 2; n++) {
    for (let k = 0; k < 2; k++) judge(w, 10, 2, 20000)
    assert.equal(judge(w, 10, 2, 20000), 'up')
  }
  for (let k = 0; k < 5; k++) assert.equal(judge(w, 10, 2, 20000), null) // the fourth step up never comes
})

// why: at level 3 frames are held to 30 fps, so speed cannot show recovery; only eight quiet readings (time) bring it back up
test('at the lowest level only eight readings step up, and it never steps down further', () => {
  const w = newWatch()
  for (let k = 0; k < 7; k++) assert.equal(judge(w, 33, 3, 20000), null)
  assert.equal(judge(w, 33, 3, 20000), 'up')
  const w2 = newWatch()
  for (let k = 0; k < 6; k++) assert.equal(judge(w2, 99, 3, 0), null)
})

// why: a weak phone should start light so its first seconds are smooth, and a strong device should not start light
test('a phone with few cores starts without shadows, and little memory or Data Saver starts at level 1', () => {
  assert.equal(startQuality({ hardwareConcurrency: 8, deviceMemory: 8 }), 0)
  // 4 cores or fewer is a weak device: the heavy shadows are off from the first frame, not after two slow readings
  assert.equal(startQuality({ hardwareConcurrency: 4 }), 2)
  assert.equal(startQuality({ hardwareConcurrency: 2, deviceMemory: 8 }), 2)
  assert.equal(startQuality({ deviceMemory: 2 }), 1)
  assert.equal(startQuality({ connection: { saveData: true } }), 1)
  assert.equal(startQuality({}), 0)
})

// ---------- palette ----------

const tokens = readFileSync(new URL('../../src/styles/tokens.css', import.meta.url), 'utf8')
const [lightCss, darkCss] = tokens.split('[data-theme="dark"] {')

// why: three.js cannot read CSS variables, so the pastels exist twice; if the copies drift a part is one colour in 3D and another in 2D
test('the palette matches the pastels in tokens.css, light and dark', () => {
  for (const [name, [fill, edge]] of Object.entries(PASTEL.light)) {
    const m = new RegExp(`--${name}: (#[0-9A-Fa-f]{6}); --${name}-edge: (#[0-9A-Fa-f]{6});`).exec(lightCss)
    assert.ok(m, `light ${name} in tokens.css`)
    assert.deepEqual([m[1].toUpperCase(), m[2].toUpperCase()], [fill, edge], `light ${name}`)
  }
  for (const [name, [fill, edge]] of Object.entries(PASTEL.dark)) {
    const e = new RegExp(`--${name}-edge: (#[0-9A-Fa-f]{6})`).exec(darkCss)
    assert.ok(e, `dark ${name} edge in tokens.css`)
    assert.equal(e[1].toUpperCase(), edge, `dark ${name} edge`)
    const f = new RegExp(`--${name}: (#[0-9A-Fa-f]{6})`).exec(darkCss) // only mist changes its fill in dark
    const lightFill = new RegExp(`--${name}: (#[0-9A-Fa-f]{6})`).exec(lightCss)[1]
    assert.equal((f ? f[1] : lightFill).toUpperCase(), fill, `dark ${name} fill`)
  }
})

// why: every kind has one colour in the story, the canvas and the legend; a kind mapped to a missing pastel would crash the render loop
test('every kind maps to a real pastel and the same one as the CSS kind variable', () => {
  for (const [kind, pastel] of Object.entries(KIND_PASTEL)) {
    assert.ok(PASTEL.light[pastel] && PASTEL.dark[pastel], kind)
    assert.match(tokens, new RegExp(`--k-${kind}: var\\(--${pastel}\\)`), `--k-${kind}`)
  }
  assert.equal(pastelOf('nonsense'), 'lilac')
  assert.deepEqual(kindColours('db', false), PASTEL.light.mint)
  assert.deepEqual(kindColours('db', true), PASTEL.dark.mint)
})

// why: the legend chips must name only kinds the story really draws
test('the legend lists kinds that have a colour', () => {
  for (const [kind] of LEGEND) assert.ok(KIND_PASTEL[kind], kind)
})

// ---------- the 3D | 2D choice ----------

// why: the spec's rules (5.3): 2D with no WebGL, a lost context, the reader's choice, or reduced motion until they ask for 3D; 3D otherwise
test('chooseView follows the 3D | 2D rules and says why', () => {
  assert.deepEqual(chooseView(), { mode: '3d', why: '' })
  assert.deepEqual(chooseView({ webgl: false }), { mode: '2d', why: 'no-webgl' })
  assert.deepEqual(chooseView({ contextLost: true }), { mode: '2d', why: 'context-lost' })
  assert.deepEqual(chooseView({ prefers2d: true }), { mode: '2d', why: 'view-2d' })
  assert.deepEqual(chooseView({ reduced: true }), { mode: '2d', why: 'reduced-motion' })
  assert.deepEqual(chooseView({ reduced: true, played3d: true }), { mode: '3d', why: '' })
})

// why: a browser that cannot draw is flat whatever the reader wanted, so "no WebGL" must win over a 3D request
test('no WebGL beats everything else, and reduced motion alone does not beat a stored 2D choice', () => {
  assert.equal(chooseView({ webgl: false, reduced: true, played3d: true }).why, 'no-webgl')
  assert.equal(chooseView({ prefers2d: true, reduced: true }).why, 'view-2d')
})

// why: the switch "says why" (5.3), so every reason chooseView can return needs words
test('every reason has a sentence', () => {
  for (const why of ['no-webgl', 'context-lost', 'view-2d', 'reduced-motion', 'load-failed']) assert.ok(WHY_TEXT[why], why)
})

const fakeStore = () => {
  const m = new Map()
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }
}

// why: the canvas and the stories share one choice through two keys, the same names tech.katta.cc uses, so the choice carries between the sites
test('the 2D choice is written under tk-view-2d and tk-design-view, and 3D clears it', () => {
  const s = fakeStore()
  assert.equal(view2d(s), false)
  setView2d(true, s)
  assert.equal(s.m.get('tk-view-2d'), '1')
  assert.equal(s.m.get('tk-design-view'), '2d')
  assert.equal(view2d(s), true)
  setView2d(false, s)
  assert.equal(s.m.has('tk-view-2d'), false)
  assert.equal(s.m.get('tk-design-view'), '3d')
  assert.equal(view2d(s), false)
  assert.equal(KEY, 'tk-view-2d')
  assert.equal(CANVAS_KEY, 'tk-design-view')
})

// why: with storage blocked (private mode) the button must still work for the visit instead of throwing inside a click handler
test('blocked storage keeps the choice in memory for the visit', () => {
  const blocked = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') }, removeItem: () => { throw new Error('blocked') } }
  setView2d(true, blocked)
  assert.equal(view2d(blocked), true)
  setView2d(false, blocked)
  assert.equal(view2d(blocked), false)
})

// ---------- the 2D drawing ----------

const sys = {
  parts: { a: { kind: 'laptop', x: 0, z: 0, name: 'Phones' }, b: { kind: 'db', x: 4, z: 2, name: 'orders_db' }, c: { kind: 'cache', x: 2, z: 4, name: 'Cache' } },
  paths: { ab: ['a', 'b'], bc: ['b', 'c'] },
}

// why: the flat view must say what the 3D says: every part, its status, its label and its arrows
test('figureLayout places every part, with its pastel, status and label, and every arrow', () => {
  const l = figureLayout(sys, { parts: { b: 'alert' }, labels: { b: ['writes take 900 ms', 'alert'] } })
  assert.equal(l.boxes.length, 3)
  assert.equal(l.lines.length, 2)
  const b = l.boxes.find((x) => x.id === 'b')
  assert.equal(b.pastel, 'mint')
  assert.equal(b.tone, 'alert')
  assert.equal(b.value, 'writes take 900 ms')
  assert.ok(l.boxes.every((x) => x.x >= 0 && x.y >= 0 && x.x + x.w <= l.width && x.y + x.h <= l.height), 'every box is inside the drawing')
})

// why: a hidden part has sunk into the floor in 3D, so it and its arrows must not be drawn in 2D either
test('a hidden part and its arrows are left out', () => {
  const l = figureLayout(sys, { parts: { b: 'hidden' } })
  assert.deepEqual(l.boxes.map((x) => x.id).sort(), ['a', 'c'])
  assert.equal(l.lines.length, 0)
})

// why: a label name replaces the part's name, as the 3D label does
test('a label with a plain name replaces the part name', () => {
  const l = figureLayout(sys, { labels: { a: ['', '', 'Customers'] } })
  assert.equal(l.boxes.find((x) => x.id === 'a').name, 'Customers')
})

// why: an interviewer's question is far wider than a box, so in the flat row it would overlap its neighbours; it must travel as `question`
test('a question label keeps the part name and is carried as the question', () => {
  const l = figureLayout(sys, { labels: { a: ['', '', 'What if it fails?'] } })
  const a = l.boxes.find((x) => x.id === 'a')
  assert.equal(a.name, 'Phones')
  assert.equal(a.question, 'What if it fails?')
})

// why: an empty system must draw nothing instead of an empty SVG that a screen reader would announce
test('an empty system has no layout', () => {
  assert.equal(figureLayout({ parts: {}, paths: {} }), null)
  assert.equal(figureLayout(null), null)
})

// why: FRONTEND.md 8 asks for a text alternative that lists the parts; duplicates would make it read the same name twice
test('the text alternative lists each part name once and skips hidden parts', () => {
  const two = { parts: { ...sys.parts, d: { kind: 'cache', x: 6, z: 0, name: 'Cache' } }, paths: {} }
  assert.equal(describeSystem(two), 'Diagram of the system: Phones, orders_db, Cache.')
  assert.equal(describeSystem(two, { parts: { a: 'hidden' } }), 'Diagram of the system: orders_db, Cache.')
})

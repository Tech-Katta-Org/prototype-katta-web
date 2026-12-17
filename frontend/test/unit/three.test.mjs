import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Q_TTL, judge, newWatch, parseQuality } from '../../src/three/quality.js'
import { KIND_PASTEL, PASTEL, kindColours } from '../../src/three/palette.js'
import { CAM_RATE, STATE_RATE, camsFor, chapterOf, clamp, ease, fracOf, frameOf, lerpCam, sceneAt, stepAt, wordsAt } from '../../src/three/scroll.js'
import { svgFigure } from '../../src/three/figure2d.js'

// ---------- quality: the watchdog that steps the 3D down on a slow device ----------

// why: a stored level older than 12 hours says nothing about this device today, and a bare value is from before the time was kept
test('parseQuality accepts a fresh level and refuses stale, bare or malformed values', () => {
  const now = 1_000_000_000_000
  assert.equal(parseQuality(`2@${now - 1000}`, now), 2)
  assert.equal(parseQuality(`0@${now}`, now), 0)
  assert.equal(parseQuality(`2@${now - Q_TTL - 1}`, now), null)
  assert.equal(parseQuality('2', now), null)
  assert.equal(parseQuality('4@1', now), null)
  assert.equal(parseQuality(null, now), null)
})

// why: one slow moment (a page still loading) must not drop the quality; only two readings in a row do
test('judge steps down after two slow readings in a row, not after one', () => {
  const w = newWatch()
  assert.equal(judge(w, 30, 0, 20000), null)
  assert.equal(judge(w, 10, 0, 20000), null) // a fast reading resets the slow streak
  assert.equal(judge(w, 30, 0, 20000), null)
  assert.equal(judge(w, 30, 0, 20000), 'down')
})

// why: stepping up too eagerly makes a borderline phone flip-flop; three fast readings, 15 s apart from a change, three times at most
test('judge steps up after three fast readings, never within 15 s of a change, at most three times', () => {
  const w = newWatch()
  for (let i = 0; i < 5; i += 1) assert.equal(judge(w, 10, 2, 5000), null) // too soon after a change
  const ups = []
  for (let i = 0; i < 30; i += 1) ups.push(judge(w, 10, 3 - Math.min(2, ups.filter(Boolean).length), 20000))
  assert.equal(ups.filter((v) => v === 'up').length, 3)
  const w0 = newWatch()
  for (let i = 0; i < 6; i += 1) assert.equal(judge(w0, 10, 0, 99999), null) // already at the best level
})

// why: at the lowest level frames are held to 30 fps, so the fast test cannot tell anything; only eight quiet readings (time) earn a step up
test('judge needs eight readings to leave the lowest level', () => {
  const w = newWatch()
  for (let i = 0; i < 7; i += 1) assert.equal(judge(w, 33, 3, 99999), null)
  assert.equal(judge(w, 33, 3, 99999), 'up')
})

// ---------- palette: one colour per kind, equal to the CSS tokens ----------

const tokens = readFileSync(new URL('../../src/styles/tokens.css', import.meta.url), 'utf8')
const block = (open) => tokens.slice(tokens.indexOf(open), tokens.indexOf('}', tokens.indexOf(open)))
const cssVar = (css, name) => (new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(css) || [])[1]

// why: the 3D models read this file and the page reads tokens.css; if they drift, a part has two colours in one picture
test('palette fills and edges equal the tokens in both themes', () => {
  const light = block(':root {')
  const dark = block('[data-theme="dark"] {')
  for (const [name, [fill, edge]] of Object.entries(PASTEL.light)) {
    assert.equal(cssVar(light, name)?.toLowerCase(), fill.toLowerCase(), `light ${name}`)
    assert.equal(cssVar(light, `${name}-edge`)?.toLowerCase(), edge.toLowerCase(), `light ${name}-edge`)
  }
  for (const [name, [fill, edge]] of Object.entries(PASTEL.dark)) {
    // the dark theme keeps the light fills and only changes the edges (and mist, whose fill darkens)
    assert.equal((cssVar(dark, name) || cssVar(light, name)).toLowerCase(), fill.toLowerCase(), `dark ${name}`)
    assert.equal(cssVar(dark, `${name}-edge`)?.toLowerCase(), edge.toLowerCase(), `dark ${name}-edge`)
  }
})

// why: the kind-to-colour table is how every role of FRONTEND.md 5.2 gets its colour; the CSS and the JS must agree on it
test('KIND_PASTEL matches the --k-* tokens and kindColours follows the theme', () => {
  for (const [kind, pastel] of Object.entries(KIND_PASTEL)) assert.match(tokens, new RegExp(`--k-${kind}:\\s*var\\(--${pastel}\\)`), kind)
  assert.deepEqual(kindColours('db', false), PASTEL.light.mint)
  assert.deepEqual(kindColours('db', true), PASTEL.dark.mint)
  assert.deepEqual(kindColours('nonsense', false), PASTEL.light.lilac) // an unknown kind is the small block's colour, never undefined
})

// ---------- scroll: the story maths ----------

test('clamp, ease and lerpCam are exact at the ends and blend between', () => {
  assert.equal(clamp(-1), 0)
  assert.equal(clamp(2), 1)
  assert.equal(ease(0), 0)
  assert.equal(ease(1), 1)
  assert.equal(ease(0.5), 0.5)
  const a = { t: [0, 0], dist: 10, az: 0, el: 0, sx: 0, sy: 0, phoneSy: 0 }
  const b = { t: [10, 20], dist: 20, az: 90, el: 30, sx: 1, sy: 1, phoneSy: 1 }
  assert.deepEqual(lerpCam(a, b, 0.5), { t: [5, 10], dist: 15, az: 45, el: 15, sx: 0.5, sy: 0.5, phoneSy: 0.5 })
  assert.ok(CAM_RATE > 10 && STATE_RATE > 10) // the picture follows the finger, it does not trail it
})

const TOPS = [0, 800, 1900, 3000]
// why: the whole story is "where the page is": these are the boundaries between the opening, a change playing and words being read
test('stepAt is the opening above step 1, then follows the last section that started to come in', () => {
  assert.deepEqual(stepAt(TOPS, 0, 800), { i: 0, a: 1, t: 1 })
  assert.equal(stepAt(TOPS, 100, 800).i, 1)
  assert.equal(stepAt(TOPS, 100, 800).a, 0.125) // its top has travelled 100 of 800 px up from the bottom
  assert.equal(stepAt(TOPS, 1000, 800).t, 1) // the section's top is 200 px above the screen: its words are fully in
  assert.equal(stepAt(TOPS, 1000, 800).i, 1) // step 2 has not started: its top (900) is still below the screen
  assert.equal(stepAt(TOPS, 1000, 800).a, 1)
  assert.equal(stepAt(TOPS, 1200, 800).i, 2) // now its top (700) is on screen: its change plays
  assert.equal(stepAt(TOPS, 3100, 800).i, 3)
  // scrolling back replays the same numbers: nothing depends on history
  assert.deepEqual(stepAt(TOPS, 450, 800), stepAt(TOPS, 450, 800))
})

// why: the incoming words rise while the outgoing lift away, so two chapters never sit on top of each other for long
test('wordsAt: the current step comes in, earlier ones are in and lifted, later ones are not there yet', () => {
  assert.deepEqual(wordsAt(2, 2, 0.1, 0), { tin: 0, out: 0 })
  assert.deepEqual(wordsAt(2, 2, 1, 1), { tin: 1, out: 0 })
  assert.equal(wordsAt(1, 2, 0.1, 0).out, 0) // the previous chapter has not started to lift yet
  assert.equal(wordsAt(1, 2, 1, 0).out, 1)
  assert.equal(wordsAt(3, 2, 1, 1).tin, 0)
  assert.equal(wordsAt(1, 3, 1, 1).out, 1)
})

// why: the strip must say 00 at the top, move on halfway through a change, and end on the last chapter
test('fracOf and chapterOf drive the progress strip', () => {
  assert.equal(fracOf(0, 1, 1), 0)
  assert.equal(fracOf(1, 0, 0), 0)
  assert.equal(fracOf(1, 1, 0), 0.5)
  assert.equal(fracOf(1, 1, 1), 1)
  assert.equal(fracOf(3, 1, 1), 3)
  assert.equal(chapterOf(0.49, 4), 0)
  assert.equal(chapterOf(0.5, 4), 1)
  assert.equal(chapterOf(9, 4), 3)
})

const SYS = { parts: { a: { kind: 'server', x: 0, z: 0 }, b: { kind: 'db', x: 10, z: 4 } } }
test('frameOf centres the parts and keeps a minimum span', () => {
  assert.deepEqual(frameOf(SYS), { t: [5, 2], dist: 10 * 2.2 + 12 })
  assert.equal(frameOf({ parts: { a: { x: 1, z: 1 } } }).dist, 4 * 2.2 + 12)
})

const STEPS = [
  { state: { parts: {} }, cam: { side: false } },
  { state: { parts: { a: 'warn' } }, after: { parts: { a: 'ok' } }, cam: { hold: true, t: [1, 1], dist: 30, phone: { dist: 60 } } },
  { state: { parts: { b: 'alert' } }, cam: { hold: true } },
]
// why: a phone needs its own shot (a long system turned into the depth); a hold shot keeps its distance and only slides aside
test('camsFor applies the phone shot only on a phone and holds the distance', () => {
  const wide = camsFor(STEPS, { t: [0, 0], dist: 40 }, { phone: false })
  const phone = camsFor(STEPS, { t: [0, 0], dist: 40 }, { phone: true })
  assert.equal(wide[1].centre.dist, 30)
  assert.equal(wide[1].aside.dist, 30) // hold: the distance does not change while the words are read
  assert.equal(phone[1].centre.dist, 60)
  assert.equal(wide[0].side, false)
  assert.ok(wide[0].centre.dist < wide[0].aside.dist) // a free shot dollies out while the words are read
  assert.deepEqual(wide[2].centre.t, [0, 0]) // no target of its own: it frames the system
})

// why: the 3D and the 2D read one answer, so a chapter's `after` (the cache arrives) plays with the words in both
test('sceneAt blends the change in phase 1 and the chapter\'s own ending in phase 2', () => {
  const cams = camsFor(STEPS, { t: [0, 0], dist: 40 }, { phone: false })
  const p1 = sceneAt(STEPS, cams, { i: 1, a: 0.5, t: 0 })
  assert.equal(p1.phase, 1)
  assert.deepEqual(p1.from, STEPS[0].state)
  assert.deepEqual(p1.to, STEPS[1].state)
  assert.equal(p1.mix, 0.5)
  const early = sceneAt(STEPS, cams, { i: 1, a: 1, t: 0 })
  assert.deepEqual(early.to, STEPS[1].after)
  assert.deepEqual(early.from, STEPS[1].state)
  assert.equal(early.mix, 0) // the words have not come in: the chapter still shows how it started
  assert.equal(sceneAt(STEPS, cams, { i: 1, a: 1, t: 1 }).mix, 1)
  // a chapter without `after` shows its own state, settled
  const plain = sceneAt(STEPS, cams, { i: 2, a: 1, t: 1 })
  assert.deepEqual(plain.to, STEPS[2].state)
  assert.equal(plain.from, null)
  assert.equal(plain.mix, 1)
  // the opening never slides aside
  assert.equal(sceneAt(STEPS, cams, { i: 0, a: 1, t: 1 }).side, 0)
  // the previous step's end (its `after`) is where the next change starts from
  assert.deepEqual(sceneAt(STEPS, cams, { i: 2, a: 0.2, t: 0 }).from, STEPS[1].after)
})

// ---------- the 2D figure ----------

// why: part names and labels are data that reaches innerHTML, so they are escaped; and a part of the 2D figure must be reachable by keyboard
test('svgFigure escapes names, hides hidden parts and paths to them, and makes parts buttons when interactive', () => {
  const sys = { parts: { a: { kind: 'server', x: 0, z: 0, name: '<b>"x"</b>' }, b: { kind: 'cache', x: 4, z: 0, name: 'Cache' }, c: { kind: 'db', x: 8, z: 0, name: 'DB' } }, paths: { ab: ['a', 'b'], bc: ['b', 'c'], ac: ['a', 'c'] } }
  const svg = svgFigure(sys, { parts: { b: 'hidden', c: 'alert' }, paths: { ac: 'dim' } }, { interactive: true, label: 'A "test" figure' })
  assert.ok(!svg.includes('<b>'))
  assert.ok(svg.includes('&lt;b&gt;&quot;x&quot;&lt;/b&gt;'))
  assert.ok(svg.includes('aria-label="A &quot;test&quot; figure"'))
  assert.ok(!svg.includes('Cache')) // hidden
  assert.equal((svg.match(/<polyline/g) || []).length, 0) // ab and bc touch the hidden part, ac is dimmed away
  assert.equal((svg.match(/role="button" tabindex="0"/g) || []).length, 2)
  assert.ok(svg.includes('#F23B3B')) // an alert part is outlined red, as in 3D
  assert.equal(svgFigure({ parts: {} }), '')
})

test('svgFigure shows a pinned label\'s value and text and dims quiet parts', () => {
  const sys = { parts: { a: { kind: 'server', x: 0, z: 0, name: 'A' } }, paths: {} }
  const svg = svgFigure(sys, { parts: { a: 'dim' }, labels: { a: ['reads pile up', 'warn', 'Why?'] } })
  assert.ok(svg.includes('reads pile up'))
  assert.ok(svg.includes('>Why?<'))
  assert.ok(svg.includes('opacity=".3"'))
  assert.ok(!svg.includes('role="button"')) // not interactive unless asked
})

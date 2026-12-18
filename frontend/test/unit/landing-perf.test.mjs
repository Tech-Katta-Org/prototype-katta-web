// landing-perf: the rules that keep the landing page's scroll smooth (owner feedback 2026-12-18: animations not smooth, glitches near "What's inside",
// scrolling not smooth). Pure functions are tested directly; the rules about what the per-frame path may NOT do (set React state, read layout, run a second
// animation loop) are checked on the source, because a browser is not available here and those mistakes are one added line.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SCROLL_RATE, damp, onChange } from '../../src/landing/story.js'
import { pixelRatioFor } from '../../src/world/quality.js'

const src = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), 'utf8')

// ---------- eased story progress ----------

// why: the words used to jump a wheel notch at a time; the eased value must move toward the scroll, never past it, so the story never shows a step the reader has not reached
test('damp moves toward the target and never overshoots', () => {
  let y = 0
  let prev = 0
  for (let i = 0; i < 200; i++) {
    y = damp(y, 1000, 1 / 60, SCROLL_RATE)
    assert.ok(y >= prev && y <= 1000, `frame ${i}: ${y}`)
    prev = y
  }
  assert.ok(Math.abs(1000 - y) < 0.01, 'arrives')
  assert.ok(damp(0, 1000, 1 / 60, SCROLL_RATE) > 0, 'it moves on the first frame, so the motion starts at once')
  assert.ok(damp(0, 1000, 1 / 60, SCROLL_RATE) < 1000, 'and a single frame does not land, so a wheel notch is spread over frames')
})

// why: a 144 Hz screen must not ease faster than a 60 Hz one: the same time closes the same share of the gap
test('damp is frame-rate independent', () => {
  let a = 0
  for (let i = 0; i < 6; i++) a = damp(a, 100, 1 / 60, SCROLL_RATE) // 100 ms at 60 fps
  let b = 0
  for (let i = 0; i < 14; i++) b = damp(b, 100, 1 / 140, SCROLL_RATE) // 100 ms at 140 fps
  assert.ok(Math.abs(a - b) < 0.01, `${a} vs ${b}`)
})

// why: reduced motion passes an infinite rate: the story must land on the scroll position at once, with no easing
test('damp lands at once for an infinite rate and stays put for no time', () => {
  assert.equal(damp(0, 500, 1 / 60, Infinity), 500)
  assert.equal(damp(40, 500, 0, SCROLL_RATE), 40)
  assert.equal(damp(40, 500, -1, SCROLL_RATE), 40, 'a clock that ran backwards does not push the story backwards')
})

// ---------- React stays out of the per-frame path ----------

// why: the scroll loop reports the step and the card every frame; a React state update per frame would re-render the page 60 times a second
test('onChange passes a value on only when it differs from the last one', () => {
  const seen = []
  const push = onChange(-1, (v) => seen.push(v))
  for (let i = 0; i < 1000; i++) push(2)
  push(3)
  for (let i = 0; i < 1000; i++) push(3)
  push(2)
  assert.deepEqual(seen, [2, 3, 2])
})

// why: the regression the test above guards: the story must reach React only through onChange, never by calling a state setter itself inside the scroll loop
test('Story.jsx never sets step state straight from the scroll loop', () => {
  const s = src('landing/Story.jsx')
  assert.equal(/\bset(I|Cur)\(/.test(s), false, 'setI / setCur are called directly')
  assert.match(s, /onChange\(-1, setI\)/)
  assert.match(s, /onChange\(-1, setCur\)/)
})

// why: reading layout (a rectangle, an offset) right after the engine and the story wrote styles forces the browser to lay the page out again on every frame
test('the story\'s per-frame function reads no layout', () => {
  const s = src('landing/Story.jsx')
  const body = s.slice(s.indexOf('const update = (y)'), s.indexOf('const frame = (now)'))
  assert.ok(body.length > 500, 'found the function')
  assert.equal(/getBoundingClientRect|offsetTop|offsetHeight|clientHeight|getComputedStyle|scrollHeight/.test(body), false)
})

// why: the scroll listener must stay passive and must only schedule a frame, never do the work itself (a handler that works blocks the scroll)
test('the story listens to scroll passively and does its work in one animation frame', () => {
  const s = src('landing/Story.jsx')
  assert.match(s, /addEventListener\('scroll', onScroll, \{ passive: true \}\)/)
  assert.equal((s.match(/requestAnimationFrame\(frame\)/g) || []).length, 2, 'the loop is started in onScroll and continued in frame, nowhere else')
})

// ---------- one loop, not two ----------

// why: the tap ring ran its own requestAnimationFrame loop, measured two rectangles and wrote left and top every frame: a second loop and a layout per frame
test('the tap ring rides on the engine\'s frame and moves by transform', () => {
  const s = src('landing/TapRing.jsx')
  assert.equal(/requestAnimationFrame\(/.test(s), false, 'no loop of its own')
  assert.match(s, /world\.onFrame\(/)
  assert.equal(/style\.(left|top)\s*=/.test(s), false, 'no layout properties')
  assert.match(s, /translate3d/)
})

// ---------- pixel ratio ----------

// why: the landing caps at 1.5 so a 2x or 3x screen does not draw a 2880x1800 antialiased canvas every frame
test('the pixel ratio never exceeds the page\'s own cap, at any quality level', () => {
  for (const q of [0, 1, 2, 3]) for (const dpr of [1, 1.25, 2, 3]) for (const w of [390, 1440]) {
    assert.ok(pixelRatioFor(dpr, q, w, 1.5) <= 1.5, `q${q} dpr${dpr} w${w}`)
  }
  assert.equal(pixelRatioFor(2, 0, 1440, 1.5), 1.5)
  assert.equal(pixelRatioFor(1, 0, 1440, 1.5), 1, 'a 1x screen is not raised')
})

// why: a lower quality level may only lower the ratio, so the watchdog's steps still do their job on top of the cap
test('a lower quality level never draws more pixels than a higher one', () => {
  for (const dpr of [1, 2, 3]) for (const w of [390, 1440]) {
    let last = Infinity
    for (const q of [0, 1, 2, 3]) {
      const r = pixelRatioFor(dpr, q, w, 1.5)
      assert.ok(r <= last, `q${q}`)
      last = r
    }
  }
  assert.equal(pixelRatioFor(3, 3, 1440), 1)
  assert.equal(pixelRatioFor(2, 0, 1440), 2, 'with no page cap the top level keeps its 2x')
})

// why: both landing scenes must pass the cap on, or only the cap in the tests would be 1.5
test('the story and the glimpse both ask for the capped pixel ratio', () => {
  assert.match(src('landing/Story.jsx'), /maxDpr: 1\.5/)
  assert.match(src('landing/Glimpse.jsx'), /maxDpr: 1\.5/)
})

// ---------- the second engine is built in a pause ----------

const fakeBrowser = () => {
  const handlers = {}
  let t = 0
  const timers = []
  globalThis.window = {
    addEventListener: (n, f) => { (handlers[n] ||= []).push(f) },
    removeEventListener: () => {},
    requestIdleCallback: (f) => timers.push({ at: t, f }),
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    sessionStorage: { getItem: () => null, setItem() {} },
    matchMedia: () => ({ matches: false }),
  }
  globalThis.performance = { now: () => t }
  globalThis.setTimeout = (f, ms) => { timers.push({ at: t + ms, f }); return timers.length }
  const advance = (ms) => {
    const end = t + ms
    for (;;) {
      timers.sort((a, b) => a.at - b.at)
      const next = timers.find((x) => x.at <= end)
      if (!next) break
      timers.splice(timers.indexOf(next), 1)
      t = Math.max(t, next.at)
      next.f()
    }
    t = end
  }
  return { advance, scroll: () => handlers.scroll.forEach((f) => f()), now: () => t }
}

// why: the "What's inside" glitch: the second 3D engine used to start at a random idle moment, in the middle of a scroll; it must wait for a pause and then start once
test('whenScrollQuiet waits while the page is scrolling and runs once after the pause', async () => {
  const realTimeout = globalThis.setTimeout
  const realPerf = globalThis.performance
  const b = fakeBrowser()
  try {
    const { whenScrollQuiet, SCROLL_QUIET } = await import('../../src/world/world-lazy.js')
    let calls = 0
    whenScrollQuiet(() => { calls++ })
    b.scroll() // the reader is scrolling as it is asked for
    b.advance(SCROLL_QUIET - 20)
    assert.equal(calls, 0)
    b.scroll()
    b.advance(SCROLL_QUIET - 20)
    assert.equal(calls, 0, 'a new scroll restarts the wait')
    b.advance(SCROLL_QUIET * 3)
    assert.equal(calls, 1, 'runs once the page has been still')
    b.advance(SCROLL_QUIET * 5)
    assert.equal(calls, 1, 'and only once')
  } finally {
    globalThis.setTimeout = realTimeout
    globalThis.performance = realPerf
    delete globalThis.window
  }
})

// why: a scene the reader has left (a route change) must not start its engine later
test('whenScrollQuiet does nothing when the scene is gone', async () => {
  const realTimeout = globalThis.setTimeout
  const realPerf = globalThis.performance
  const b = fakeBrowser()
  try {
    const { whenScrollQuiet, SCROLL_QUIET } = await import('../../src/world/world-lazy.js')
    let calls = 0
    let dead = false
    whenScrollQuiet(() => { calls++ }, () => dead)
    dead = true
    b.advance(SCROLL_QUIET * 4)
    assert.equal(calls, 0)
  } finally {
    globalThis.setTimeout = realTimeout
    globalThis.performance = realPerf
    delete globalThis.window
  }
})

// why: the glimpse's switch room is what removed the page's only layout shift; losing the rule brings the shift back
// why (rem): the room is now 2.875rem, the same 46 px at the design size, so the reserved space also grows with the page on a wide screen
test('the glimpse reserves room for its 2D / 3D button before it exists', () => {
  assert.match(src('landing/Glimpse.jsx'), /className="gl-switch"/)
  assert.match(src('styles/landing.css'), /\.gl-switch \{ min-height: 2\.875rem; \}/)
})

// why: the phone card's blur sat over the moving scene and was invisible under a 90% fill; it must not come back
test('the phone story card has no backdrop blur', () => {
  const css = src('styles/landing.css')
  const card = css.slice(css.indexOf('.step.scrub .card { max-width: none;'))
  assert.equal(/backdrop-filter/.test(card.split('\n')[0]), false)
})

// why: on phones the 2D / 3D button used to switch between top and bottom anchors when the opening ended, which the browser counts as a layout shift; it must move by transform
// why (rem): 96px is now 6rem, the same at the design size; the test checks the rule's shape (a transform), which the unit change does not touch
test('the phone view switch changes place by transform, not by top and bottom', () => {
  const css = src('styles/landing.css')
  assert.match(css, /\.at-hero \.view-switch\.pin \{ transform: translateY\(calc\(100svh - 6rem - 100%\)\); \}/)
  assert.equal(/\.at-hero \.view-switch\.pin \{ top: auto/.test(css), false)
})

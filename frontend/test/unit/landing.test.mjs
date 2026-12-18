// landing: the story's data and maths, and the small pure helpers of the landing page (FRONTEND.md 3.3). No browser: the story is driven by pure
// functions, so a scroll position can be walked through them.
import test from 'node:test'
import assert from 'node:assert/strict'
import { FULL, NAMES, OPENING, PART_INFO, STEPS, askOf, buildSystem, firstOfKind, highlightState, kindOf, nowOf } from '../../src/landing/system.js'
import { CAM_RATE, camsFor, clamp, ease, frameOf, lerpCam, progressOf, revealFor, stepAt, unionOf } from '../../src/landing/story.js'
import { articleFor, cardPosition } from '../../src/landing/card.js'
import { articleLine, problemLine } from '../../src/landing/counts.js'
import { KIND_PASTEL } from '../../src/world/palette.js'

// ---------- the data ----------

// why: a path to a part that does not exist makes the engine skip the path silently, so a typo would hide an arrow without any error
test('every path joins two parts that exist, in both systems', () => {
  for (const sys of [OPENING, FULL]) {
    for (const [id, [a, b]] of Object.entries(sys.paths)) {
      assert.ok(sys.parts[a] && sys.parts[b], `${id}: ${a} -> ${b}`)
    }
  }
})

// why: the opening has no cache, so the cache can rise in step 1; every other part of the opening must also be in the full system, or a part would
// vanish mid-story
test('the opening is the full system minus the cache, and the menu reads the database directly until the cache exists', () => {
  assert.equal(OPENING.parts.cache, undefined)
  assert.ok(FULL.parts.cache)
  for (const id of Object.keys(OPENING.parts)) assert.deepEqual(FULL.parts[id], OPENING.parts[id], id)
  assert.deepEqual(OPENING.paths['menu-db'], ['menu', 'orders_db'])
  assert.equal(FULL.paths['menu-db'], undefined)
  assert.deepEqual(FULL.paths['menu-cache'], ['menu', 'cache'])
  assert.deepEqual(buildSystem().parts, FULL.parts)
})

// why: the story names parts by id in states, labels, fills and path statuses; an id the system does not have is silently ignored by the engine
test('every id a step mentions is a part or path of that step', () => {
  STEPS.forEach((step, n) => {
    const { parts, paths } = step.system
    const st = step.state
    for (const key of ['parts', 'labels', 'fill']) for (const id of Object.keys(st[key] || {})) assert.ok(parts[id], `step ${n} ${key} ${id}`)
    for (const id of Object.keys(st.paths || {})) assert.ok(paths[id] || parts[id], `step ${n} path ${id}`)
  })
})

// why: the progress strip prints "0n / 03", so the step list and the names must agree
test('there are four steps with a name each', () => {
  assert.equal(STEPS.length, 4)
  assert.equal(NAMES.length, STEPS.length)
})

// why: a tapped part with no card text would open an empty card; every kind in the system needs its words and a colour
test('every kind in the system has card text and a colour', () => {
  for (const p of Object.values(FULL.parts)) {
    assert.ok(PART_INFO[p.kind], p.kind)
    assert.ok(PART_INFO[p.kind].what && PART_INFO[p.kind].ask, p.kind)
    assert.ok(KIND_PASTEL[p.kind], p.kind)
  }
  assert.equal(kindOf('orders_db'), 'db')
  assert.equal(kindOf('nope'), null)
})

// why: spec 3.3 step 3: "the stress test's breaking point shown as one part going red"; exactly one part must be red
test('the last step breaks exactly one part, the orders database', () => {
  const alerts = Object.entries(STEPS[3].state.parts).filter(([, s]) => s === 'alert').map(([id]) => id)
  assert.deepEqual(alerts, ['orders_db'])
})

// why: the card's "Now" line is the step's own words when it has them, a status word otherwise, and nothing on the opening (its labels are names)
test('"Now" and "Interviewers ask" come from the step', () => {
  assert.equal(nowOf(0, 'orders_db'), '')
  assert.equal(nowOf(1, 'orders_db'), 'reads pile up')
  assert.equal(nowOf(1, 'lb'), 'healthy')
  assert.equal(nowOf(3, 'menu'), 'busy')
  assert.equal(nowOf(2, 'notifier'), '') // its label is a question, shown as "Interviewers ask" instead
  assert.equal(askOf(2, 'notifier'), 'What if the notifier is down?')
  assert.equal(askOf(1, 'notifier'), PART_INFO.consumer.ask)
})

// why: a legend chip highlights its kind by dimming everything else, and must never un-hide a part the step has hidden
test('highlightState dims other kinds, keeps hidden parts hidden and passes through with no kind', () => {
  const st = { parts: { o0: 'warn', cache: 'hidden', lb: 'ok' } }
  assert.equal(highlightState(st, FULL, ''), st)
  const h = highlightState(st, FULL, 'server')
  assert.equal(h.parts.o0, 'warn')
  assert.equal(h.parts.menu, 'ok')
  assert.equal(h.parts.lb, 'dim')
  assert.equal(h.parts.cache, 'hidden')
  assert.equal(firstOfKind('db'), 'orders_db')
  assert.equal(firstOfKind('zzz'), null)
})

// ---------- the scroll maths ----------

// why: the page positions of four steps on a 800 px screen: the hero fills the first screen, each chapter is 1.4 screens
const tops = [0, 800, 1920, 3040]

test('stepAt: the hero first, then each chapter as its section comes up the screen', () => {
  assert.deepEqual(stepAt(tops, 0, 800), { i: 0, a: 1, t: 1 })
  const early = stepAt(tops, 100, 800) // step 1's top is 700 px down: it has just come into view
  assert.equal(early.i, 1)
  assert.ok(early.a > 0 && early.a < 0.2)
  assert.equal(early.t, 0)
  const top = stepAt(tops, 800, 800) // step 1's top is at the top of the screen: its change has played, its words are coming in
  assert.equal(top.i, 1)
  assert.equal(top.a, 1)
  assert.ok(top.t > 0.4 && top.t < 0.6)
  assert.equal(stepAt(tops, 960, 800).t, 1) // 160 px further: the words are fully in
  assert.equal(stepAt(tops, 1500, 800).i, 2)
})

// why: scrolling backwards must play the story backwards, so the same position always gives the same answer
test('stepAt is a pure function of the scroll position', () => {
  for (const y of [0, 450, 900, 1300, 2000, 3100]) assert.deepEqual(stepAt(tops, y, 800), stepAt(tops, y, 800))
})

// why: the progress strip must never run backwards as the reader scrolls forward
test('progressOf grows with the scroll', () => {
  let last = -1
  for (let y = 0; y <= 3500; y += 50) {
    const { i, a, t } = stepAt(tops, y, 800)
    const p = progressOf(i, a, t)
    assert.ok(p >= last - 1e-9, `at ${y}`)
    last = p
  }
  assert.equal(progressOf(0, 1, 1), 0)
})

test('clamp, ease and lerpCam behave at their ends', () => {
  assert.equal(clamp(-1), 0)
  assert.equal(clamp(2), 1)
  assert.equal(ease(0), 0)
  assert.equal(ease(1), 1)
  assert.equal(ease(0.5), 0.5)
  const a = { t: [0, 0], dist: 10, az: 0, el: 0, sx: 0, sy: 0, phoneSy: 0 }
  const b = { t: [10, 20], dist: 30, az: 40, el: 60, sx: 1, sy: 1, phoneSy: 1 }
  assert.deepEqual(lerpCam(a, b, 0), a)
  assert.deepEqual(lerpCam(a, b, 1), b)
  assert.deepEqual(lerpCam(a, b, 0.5).t, [5, 10])
  assert.ok(CAM_RATE >= 12, 'tight enough to follow the finger')
})

// why: new parts must rise one by one in order from the left, removed parts must sink, and kept parts must not be in the map (they stay up)
test('revealFor raises new parts left to right and sinks removed ones', () => {
  const before = { a: { x: 0, z: 0 }, gone: { x: 1, z: 0 } }
  const after = { a: { x: 0, z: 0 }, n1: { x: 5, z: 0 }, n2: { x: 9, z: 0 } }
  const start = revealFor(before, after, 0)
  assert.equal(start.n1, 0)
  assert.equal(start.gone, 1)
  assert.equal(start.a, undefined)
  const mid = revealFor(before, after, 0.45)
  assert.ok(mid.n1 > mid.n2, 'the left part rises first')
  const end = revealFor(before, after, 1)
  assert.equal(end.n1, 1)
  assert.equal(end.n2, 1)
  assert.equal(end.gone, 0)
})

test('unionOf keeps parts and paths of both steps', () => {
  const u = unionOf(OPENING, FULL)
  assert.ok(u.parts.cache && u.parts.phones)
  assert.ok(u.paths['menu-db'] && u.paths['menu-cache'])
})

// why: each chapter needs two shots (centre while it plays, aside while read) and phones need their own closer framing
test('camsFor gives every step a centre and an aside shot, closer on phones for steps that ask', () => {
  const wide = camsFor(STEPS, 1280)
  const phone = camsFor(STEPS, 390)
  assert.equal(wide.length, STEPS.length)
  for (const c of wide) assert.ok(c.centre && c.aside)
  assert.ok(phone[1].centre.dist > wide[1].centre.dist, 'phoneZoom 1.3 on the hold steps frames wider on a phone')
  assert.equal(wide[1].aside.dist, wide[1].centre.dist, 'a hold step keeps one distance')
  assert.ok(wide[0].centre.dist > 0)
  const f = frameOf(FULL)
  assert.ok(f.dist > 12 && f.t[0] > 0)
})

// ---------- the card and the counts ----------

// why: the card must stay inside the window next to its part, and become a bottom sheet on phones or when its part is not on the screen
test('cardPosition keeps the card in the window and uses a sheet on phones', () => {
  assert.equal(cardPosition({ x: 10, y: 10 }, 390, 800), null)
  assert.equal(cardPosition(null, 1280, 800), null)
  assert.deepEqual(cardPosition({ x: 100, y: 400 }, 1280, 800), { left: 124, top: 340 })
  const edge = cardPosition({ x: 1270, y: 790 }, 1280, 800)
  assert.ok(edge.left + 300 <= 1280 - 16 + 1e-9)
  assert.ok(edge.top + 280 <= 800 + 1e-9)
  assert.equal(cardPosition({ x: 0, y: 0 }, 1280, 800).left, 24)
  assert.equal(cardPosition({ x: 0, y: 0 }, 1280, 800).top, 16)
})

// why: "Learn it" appears only when the article is in the loaded list; the prototype has few articles and a dead link is worse than none
test('articleFor finds the matching article or nothing', () => {
  const list = [{ slug: 'caching', title: 'Caching', section: 'concepts' }]
  assert.equal(articleFor('cache', list).slug, 'caching')
  assert.equal(articleFor('cache', []), null)
  assert.equal(articleFor('cache', null), null)
  assert.equal(articleFor('db', list), null)
  assert.equal(articleFor('nonsense', list), null)
})

// why: the cards show the API's real counts in the sidebar's words; an unknown type must not print "undefined"
test('the count lines use the sections\' names, the right plural and the difficulty order', () => {
  assert.equal(articleLine({ concepts: 2, 'interview-questions': 1 }), '2 concepts · 1 interview guide')
  assert.equal(articleLine({ concepts: 1, other: 5 }), '1 concept')
  assert.equal(articleLine(undefined), '')
  assert.equal(problemLine({ hard: 1, easy: 2 }), '2 Easy · 1 Hard')
  assert.equal(problemLine({}), '')
})

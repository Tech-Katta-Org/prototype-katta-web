// layout: the problem page's panel rules (FRONTEND.md 4.1, 4.2), the keyboard shortcuts and the top bar's random problem. Pure, so no browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import { BAR, DEFAULT_LAYOUT, GUTTER, MIN, canDragH, canDragV, clampH, clampV, dragH, dragV, limitsH, limitsV, nudge, openForFull, parseLayout, resetLayout, serializeLayout, toggleFold, toggleFull, tracks } from '../../src/problem/layout.js'
import { rem } from '../../src/scale.js'
import { SHORTCUTS, shortcutFor } from '../../src/problem/shortcuts.js'
import { listName, randomProblem } from '../../src/problem/topbar.js'

// ---------- dividers ----------

// why: the spec's defaults are 38% / 30%; the first visit must look like the drawing
test('the defaults are the spec\'s 38% and 30%, nothing folded', () => {
  assert.equal(DEFAULT_LAYOUT.h, 38)
  assert.equal(DEFAULT_LAYOUT.v, 30)
  assert.deepEqual({ ...DEFAULT_LAYOUT.folded }, { problem: false, design: false, console: false })
})

// why: no panel goes below its minimum (problem 300, design 360 x 240, console 120): at 1440 wide the problem may not drag under 300 px or the right side under 360
test('the horizontal divider keeps the problem at 300 px and the right side at 360 px', () => {
  const w = 1440
  const lo = clampH(0, w)
  const hi = clampH(100, w)
  assert.ok((lo / 100) * w >= MIN.problem + GUTTER - 1e-6)
  assert.ok(((100 - hi) / 100) * w >= MIN.design.w + GUTTER - 1e-6)
  assert.equal(clampH(50, w), 50)
  assert.deepEqual(limitsH(w), [lo, hi])
})

// why: the console keeps 120 px and the design 240 px, so neither tab bar disappears
test('the vertical divider keeps the console at 120 px and the design at 240 px', () => {
  const h = 800
  assert.ok((clampV(0, h) / 100) * h >= MIN.console + GUTTER - 1e-6)
  assert.ok(((100 - clampV(100, h)) / 100) * h >= MIN.design.h + GUTTER - 1e-6)
  assert.equal(clampV(30, h), 30)
  assert.deepEqual(limitsV(h), [clampV(0, h), clampV(100, h)])
})

// why: a window too small for both minimums must still give a sane number (the problem's minimum yields), not NaN or a panel of negative width
test('too small a window falls back to a safe range instead of crossing the limits', () => {
  const r = clampH(50, 500)
  assert.ok(r >= 10 && r <= 90)
  assert.ok(Number.isFinite(clampV(50, 300)))
  assert.ok(clampH(50, 0) >= 10)
})

// why: the drag converts a pointer position to a percent; the console is measured from the bottom, so dragging the divider UP must grow the console
test('dragging maps the pointer to a percent, and up grows the console', () => {
  assert.equal(dragH(720, 1440), 50)
  assert.ok(dragV(200, 800) > dragV(400, 800))
  assert.equal(dragV(800 * 0.7, 800), 30)
})

// why: a keyboard reader must be able to move a divider (FRONTEND.md 8); arrows step 2%, Home / End go to the limits, and never past them
test('a divider moves 2% per arrow and stops at its limits', () => {
  assert.equal(nudge(40, 'ArrowRight', [20, 60]), 42)
  assert.equal(nudge(40, 'ArrowLeft', [20, 60]), 38)
  assert.equal(nudge(59, 'ArrowRight', [20, 60]), 60)
  assert.equal(nudge(40, 'Home', [20, 60]), 20)
  assert.equal(nudge(40, 'End', [20, 60]), 60)
  assert.equal(nudge(40, 'x', [20, 60]), 40)
})

// ---------- fold and full size ----------

// why: the page remembers which panel is folded (spec 4.1); folding twice must open it again
test('toggleFold folds and unfolds a panel', () => {
  const a = toggleFold(DEFAULT_LAYOUT, 'console')
  assert.equal(a.folded.console, true)
  assert.equal(a.h, 38)
  assert.equal(toggleFold(a, 'console').folded.console, false)
})

// why: with every panel folded the page would be three bars and nothing to read, so the last open panel cannot be folded
test('the last open panel cannot be folded', () => {
  let l = toggleFold(DEFAULT_LAYOUT, 'problem')
  l = toggleFold(l, 'design')
  assert.equal(toggleFold(l, 'console'), l)
  assert.equal(toggleFold(l, 'design').folded.design, false) // opening is always allowed
})

// why: full size is per visit and Esc leaves it; pressing the same button again leaves it, another panel's button moves it
test('full size toggles per panel and moves between panels', () => {
  assert.equal(toggleFull(null, 'design'), 'design')
  assert.equal(toggleFull('design', 'design'), null)
  assert.equal(toggleFull('design', 'console'), 'console')
})

// why: a panel folded to a bar has no room to be full size, so asking for full size on it must open it
test('full size on a folded panel unfolds it', () => {
  const l = toggleFold(DEFAULT_LAYOUT, 'design')
  assert.equal(openForFull(l, 'design').folded.design, false)
  assert.equal(openForFull(l, 'console'), l)
})

// why: the top bar's Layout button must restore exactly the first-visit look
test('reset returns the defaults', () => {
  assert.equal(resetLayout(), DEFAULT_LAYOUT)
})

// ---------- what is remembered ----------

// why: the stored value is read on every visit; a round trip must lose nothing the page remembers (dividers, folds)
test('a layout survives a store and a read', () => {
  const l = { h: 45.25, v: 22, folded: { problem: false, design: false, console: true } }
  const back = parseLayout(serializeLayout(l))
  assert.equal(back.h, 45.3) // rounded to a tenth of a percent: finer than a pixel, so the stored value stays short
  assert.equal(back.v, 22)
  assert.deepEqual(back.folded, l.folded)
})

// why: garbage in localStorage (hand edits, an older shape, a different type) must never crash the page or leave a panel with no size
test('a bad stored value becomes the defaults, field by field', () => {
  assert.equal(parseLayout('{nope'), DEFAULT_LAYOUT)
  assert.equal(parseLayout('null'), DEFAULT_LAYOUT)
  assert.equal(parseLayout(null), DEFAULT_LAYOUT)
  const odd = parseLayout('{"h":"wide","v":9999,"folded":{"console":"yes"}}')
  assert.equal(odd.h, 38)
  assert.equal(odd.v, 95)
  assert.equal(odd.folded.console, false) // only a real true folds
})

// why: a stored layout with every panel folded would open to nothing, and the page could not repair it by itself
test('a stored layout with every panel folded is dropped', () => {
  assert.equal(parseLayout('{"h":40,"v":30,"folded":{"problem":true,"design":true,"console":true}}'), DEFAULT_LAYOUT)
})

// ---------- the grid ----------

// why: the tracks are what the CSS grid reads (the gutter and bars as rem, so they grow with the page); the default must give the problem 38fr and the right side 62fr, and the console 30fr of the right side
test('tracks: default columns and rows', () => {
  const t = tracks(DEFAULT_LAYOUT, null)
  assert.equal(t.cols, `minmax(0, 38fr) ${rem(GUTTER)} minmax(0, 62fr)`)
  assert.equal(t.rows, `minmax(0, 70fr) ${rem(GUTTER)} minmax(0, 30fr)`)
  assert.deepEqual(t.hide, {})
})

// why: a folded panel becomes a thin bar and its neighbour takes the room, so no space is left empty
test('tracks: a folded panel is a bar and the others take the room', () => {
  const p = tracks(toggleFold(DEFAULT_LAYOUT, 'problem'), null)
  assert.equal(p.cols, `${rem(BAR)} ${rem(GUTTER)} minmax(0, 1fr)`)
  const c = tracks(toggleFold(DEFAULT_LAYOUT, 'console'), null)
  assert.equal(c.rows, `minmax(0, 1fr) ${rem(GUTTER)} ${rem(BAR)}`)
  const d = tracks(toggleFold(DEFAULT_LAYOUT, 'design'), null)
  assert.equal(d.rows, `${rem(BAR)} ${rem(GUTTER)} minmax(0, 1fr)`)
})

// why: full size hides the other panels and their dividers; the full panel takes every track
test('tracks: full size hides the others', () => {
  const d = tracks(DEFAULT_LAYOUT, 'design')
  assert.deepEqual(d.hide, { problem: true, console: true, dividerH: true, dividerV: true })
  assert.match(d.cols, /^0px 0px minmax\(0, 1fr\)$/)
  assert.equal(tracks(DEFAULT_LAYOUT, 'problem').hide.design, true)
  assert.equal(tracks(DEFAULT_LAYOUT, 'console').hide.problem, true)
  assert.equal(tracks(DEFAULT_LAYOUT, 'console').rows, '0px 0px minmax(0, 1fr)')
})

// why: a divider next to a folded panel has nothing to move, and none can move while a panel is full size
test('dividers can be dragged only between open panels', () => {
  assert.equal(canDragH(DEFAULT_LAYOUT, null), true)
  assert.equal(canDragH(DEFAULT_LAYOUT, 'design'), false)
  assert.equal(canDragH(toggleFold(DEFAULT_LAYOUT, 'problem'), null), false)
  assert.equal(canDragV(DEFAULT_LAYOUT, null), true)
  assert.equal(canDragV(toggleFold(DEFAULT_LAYOUT, 'console'), null), false)
  assert.equal(canDragV(toggleFold(DEFAULT_LAYOUT, 'design'), null), false)
})

// ---------- shortcuts ----------

const key = (k, extra = {}) => ({ key: k, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...extra })

// why: the spec's three shortcuts, on either Ctrl or Cmd
test('Ctrl or Cmd with \', Enter and S run, submit and save', () => {
  for (const mod of ['ctrlKey', 'metaKey']) {
    assert.equal(shortcutFor(key("'", { [mod]: true })), 'run')
    assert.equal(shortcutFor(key('Enter', { [mod]: true })), 'submit')
    assert.equal(shortcutFor(key('s', { [mod]: true })), 'save')
    assert.equal(shortcutFor(key('S', { [mod]: true })), 'save') // Caps Lock
  }
})

// why: a plain key, an unrelated combination or an Alt / Shift variant belongs to the browser or the editor, so the page must not claim it
test('other keys and modifier variants are left alone', () => {
  assert.equal(shortcutFor(key('s')), null)
  assert.equal(shortcutFor(key('Enter')), null)
  assert.equal(shortcutFor(key('c', { ctrlKey: true })), null)
  assert.equal(shortcutFor(key('s', { ctrlKey: true, shiftKey: true })), null)
  assert.equal(shortcutFor(key('Enter', { ctrlKey: true, altKey: true })), null)
})

// why: Settings lists these from one place, so each action must be listed exactly once with its keys
test('every shortcut action is listed once with its keys', () => {
  assert.deepEqual(SHORTCUTS.map((s) => s.action), ['run', 'submit', 'save', 'undo', 'redo', 'tabout'])
  assert.ok(SHORTCUTS.every((s) => s.keys && s.label))
})

// ---------- the top bar ----------

const problems = [{ slug: 'a' }, { slug: 'b' }, { slug: 'c' }]

// why: ⤮ is "a random unsolved problem" and never the one already open
test('randomProblem picks an unsolved problem other than the current one', () => {
  const solved = { b: { status: 'solved' } }
  for (const r of [0, 0.3, 0.99]) {
    const p = randomProblem(problems, solved, 'a', () => r)
    assert.equal(p.slug, 'c')
  }
  assert.equal(randomProblem(problems, { c: { status: 'attempted' } }, 'a', () => 0).slug, 'b') // attempted is not solved
})

// why: when everything else is solved the button must still go somewhere; with only one problem there is nowhere to go
test('randomProblem falls back to any other problem, and to null when there is none', () => {
  const all = { a: { status: 'solved' }, b: { status: 'solved' }, c: { status: 'solved' } }
  assert.equal(randomProblem(problems, all, 'a', () => 0).slug, 'b')
  assert.equal(randomProblem([{ slug: 'a' }], {}, 'a'), null)
  assert.equal(randomProblem(null, {}, 'a'), null)
  assert.equal(randomProblem(problems, null, 'a', () => 0.999).slug, 'c')
})

test('the list button is named after the default list', () => {
  assert.equal(listName(), 'All problems')
})

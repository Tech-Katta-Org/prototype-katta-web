// lldLayout: the code screen's layout rules (FRONTEND.md 6.4): the stored layout, the strip's buttons and resize limits. Pure, so no browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LLD_LAYOUT, LLD_LAYOUT_KEY, PANEL, SIDE, nudgeSize, panelHeight, parseLldLayout, serializeLldLayout, setPanelHeight, setPanelOpen, setWidth, toggleView } from '../../src/problem/lldLayout.js'
import { LAYOUT_KEY } from '../../src/problem/layout.js'

// ---------- the stored layout ----------

// why: the first visit shows the Files view, 15 rem wide, and the panel folded to its tab row
test('the defaults: Files open at 15 rem, the Problem view wider, the panel closed', () => {
  assert.equal(DEFAULT_LLD_LAYOUT.view, 'files')
  assert.equal(DEFAULT_LLD_LAYOUT.open, true)
  assert.equal(DEFAULT_LLD_LAYOUT.widths.files, 15)
  assert.ok(DEFAULT_LLD_LAYOUT.widths.problem > 20)
  assert.equal(DEFAULT_LLD_LAYOUT.panel.open, false)
})

// why: the HLD screen's saved layout must stay exactly as it was, so the code screen has a key of its own
test('the code screen keeps its layout under its own key, not the design screen\'s', () => {
  assert.equal(LLD_LAYOUT_KEY, 'tk-lld-layout')
  assert.equal(LAYOUT_KEY, 'tk-layout')
})

test('a layout survives a save and a read', () => {
  const l = { view: 'problem', open: false, widths: { files: 18, problem: 30 }, panel: { open: true, h: 14 } }
  assert.deepEqual(parseLldLayout(serializeLldLayout(l)), l)
})

// why: a hand edit or an older shape must never crash the page or leave a view with no size
test('garbage reads as the defaults, field by field, and sizes stay in their limits', () => {
  for (const raw of [null, '', 'x', '[]', '5', '{"view":"nope","open":3,"widths":{"files":"a"},"panel":7}']) assert.deepEqual(parseLldLayout(raw), DEFAULT_LLD_LAYOUT)
  const l = parseLldLayout('{"widths":{"files":999,"problem":-3},"panel":{"h":0}}')
  assert.equal(l.widths.files, SIDE.files.max)
  assert.equal(l.widths.problem, SIDE.problem.min)
  assert.equal(l.panel.h, PANEL.min)
})

// ---------- the strip, the sizes ----------

test('the open view\'s button closes the sidebar; the other one shows its view', () => {
  const a = toggleView(DEFAULT_LLD_LAYOUT, 'files')
  assert.equal(a.open, false)
  const b = toggleView(a, 'files')
  assert.deepEqual([b.open, b.view], [true, 'files'])
  const c = toggleView(b, 'problem')
  assert.deepEqual([c.open, c.view], [true, 'problem'])
  assert.equal(toggleView(toggleView(c, 'files'), 'problem').open, true)
})

// why: each view remembers its own width
test('a width belongs to its view and stays inside the limits', () => {
  const a = setWidth(DEFAULT_LLD_LAYOUT, 'problem', 30)
  assert.equal(a.widths.problem, 30)
  assert.equal(a.widths.files, 15)
  assert.equal(setWidth(a, 'files', 1).widths.files, SIDE.files.min)
  assert.equal(setWidth(a, 'files', 99).widths.files, SIDE.files.max)
  assert.equal(setWidth(a, 'problem', 30), a)
})

test('the panel opens, closes and keeps its height inside the limits', () => {
  const a = setPanelOpen(DEFAULT_LLD_LAYOUT, true)
  assert.equal(a.panel.open, true)
  assert.equal(setPanelOpen(a, true), a)
  assert.equal(setPanelHeight(a, 100).panel.h, PANEL.max)
  assert.equal(setPanelHeight(a, 0).panel.h, PANEL.min)
})

test('arrows nudge a size by a rem, Home and End go to the limits, other keys do nothing', () => {
  const lim = SIDE.files
  assert.equal(nudgeSize(15, 'ArrowRight', lim, 'ArrowRight', 'ArrowLeft'), 16)
  assert.equal(nudgeSize(15, 'ArrowLeft', lim, 'ArrowRight', 'ArrowLeft'), 14)
  assert.equal(nudgeSize(lim.max, 'ArrowRight', lim, 'ArrowRight', 'ArrowLeft'), lim.max)
  assert.equal(nudgeSize(15, 'Home', lim, 'ArrowRight', 'ArrowLeft'), lim.min)
  assert.equal(nudgeSize(15, 'End', lim, 'ArrowRight', 'ArrowLeft'), lim.max)
  assert.equal(nudgeSize(15, 'a', lim, 'ArrowRight', 'ArrowLeft'), null)
})

// why: a result opens at a readable height, and a height the reader dragged to is never taken from them, after a reload too
test('a result opens the panel at 45 % of the window unless the reader chose a height', () => {
  const fresh = DEFAULT_LLD_LAYOUT.panel
  assert.equal(panelHeight(fresh, false, 900, 16), PANEL.def)
  assert.equal(panelHeight(fresh, true, 900, 16), (900 * 0.45) / 16)
  assert.equal(panelHeight(fresh, true, 3000, 16), PANEL.max)
  const chosen = setPanelHeight(DEFAULT_LLD_LAYOUT, 14).panel
  assert.equal(panelHeight(chosen, true, 900, 16), 14)
  // chosen even when it is the default height
  assert.equal(panelHeight(parseLldLayout(serializeLldLayout(setPanelHeight(DEFAULT_LLD_LAYOUT, PANEL.def))).panel, true, 900, 16), PANEL.def)
  // saved before the mark: any other height than the default was dragged to
  assert.equal(parseLldLayout('{"panel":{"h":20}}').panel.sized, true)
  assert.equal(parseLldLayout(`{"panel":{"h":${PANEL.def}}}`).panel.sized, undefined)
})

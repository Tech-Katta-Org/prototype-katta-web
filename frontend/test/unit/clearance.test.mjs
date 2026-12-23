// clearance: the rule that keeps a selected part (and its connect handle) out from under the part card (FRONTEND.md 4.1, 6.1). Pure geometry, no browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import { CLEAR_PAD, MAX_SHRINK, clearanceShift, keepAllMove } from '../../src/canvas/clearance.js'

const stage = { w: 600, h: 400 }
// the desktop card: a 300 px column on the right, full height
const column = { x: 300, y: 0, w: 300, h: 400 }
// the phone card: a sheet on the bottom, full width, 200 px high
const sheet = { x: 0, y: 200, w: 600, h: 200 }
const box = (x0, y0, x1, y1) => ({ x0, y0, x1, y1 })

// why: this is the reported bug: the right-edge connect handle of the selected part sat under the card, so it could not be dragged from
test('a part whose right edge is under the right-hand card is moved left until it clears it, with the margin', () => {
  const [dx, dy] = clearanceShift(box(230, 150, 340, 210), column, stage)
  assert.equal(dy, 0)
  assert.equal(340 + dx, 300 - CLEAR_PAD)
})

// why: a part the card does not touch must not move, or every selection would make the picture jump
test('a part that is already clear does not move', () => {
  assert.deepEqual(clearanceShift(box(100, 150, 200, 210), column, stage), [0, 0])
})

// why: the margin is part of "clear": a handle touching the card's edge is still hard to grab
test('a part that ends inside the margin counts as covered', () => {
  const [dx] = clearanceShift(box(150, 100, 300 - CLEAR_PAD + 1, 160), column, stage)
  assert.equal(dx, -1)
})

// why: the picture only needs to move away from the card; a part near the stage's other edge is where the reader put it
test('a part near the far edge is left alone, even partly off the stage', () => {
  assert.deepEqual(clearanceShift(box(-30, 100, 60, 160), column, stage), [0, 0])
})

// why: on a phone the card is a bottom sheet, so the part moves up, never sideways
test('with a bottom sheet the part moves up and not sideways', () => {
  const [dx, dy] = clearanceShift(box(250, 190, 350, 260), sheet, stage)
  assert.equal(dx, 0)
  assert.equal(260 + dy, 200 - CLEAR_PAD)
})

test('a part above the bottom sheet does not move', () => {
  assert.deepEqual(clearanceShift(box(250, 20, 350, 90), sheet, stage), [0, 0])
})

// why: a card on the left (not built today) is the mirror case; the rule is about the side the card is on, not about "right"
test('a card on the left moves the part right', () => {
  const [dx] = clearanceShift(box(250, 100, 340, 160), { x: 0, y: 0, w: 300, h: 400 }, stage)
  assert.equal(dx, 300 + CLEAR_PAD - 250)
})

// why: no card (or a zero-size one, while it is being measured) means nothing to avoid
test('no card, or an empty one, means no move', () => {
  assert.deepEqual(clearanceShift(box(500, 0, 590, 60), null, stage), [0, 0])
  assert.deepEqual(clearanceShift(box(500, 0, 590, 60), { x: 300, y: 0, w: 0, h: 0 }, stage), [0, 0])
})

// why: a card that is neither a full-height column nor a full-width sheet (a small popover) is not something the rule knows how to dodge, so it must not guess
test('a card that is neither a column nor a sheet is ignored', () => {
  assert.deepEqual(clearanceShift(box(250, 100, 340, 160), { x: 300, y: 50, w: 200, h: 100 }, stage), [0, 0])
})

// Why (first-user test): opening a part's panel moved that part clear and pushed others out of sight. All of them are kept when a small shrink can do it
test('the whole drawing is kept beside the card unless it would have to shrink too far', () => {
  const stage = { w: 600, h: 400 }
  const column = { x: 300, y: 0, w: 300, h: 400 }
  const move = keepAllMove({ x0: 100, y0: 100, x1: 460, y1: 300 }, column, stage, 16)
  assert.ok(move.factor >= 1 && move.factor <= MAX_SHRINK)
  assert.equal(keepAllMove({ x0: 20, y0: 100, x1: 250, y1: 300 }, column, stage, 16), null, 'already in sight')
  assert.equal(keepAllMove({ x0: -400, y0: 100, x1: 900, y1: 300 }, column, stage, 16), null, 'too wide to keep readable')
  // Why (first-user test): a part near the stage's edge made the picture jump although the card covered nothing
  assert.equal(keepAllMove({ x0: 2, y0: 2, x1: 250, y1: 300 }, column, stage, 16), null, 'nothing is under the card')
  assert.ok(keepAllMove({ x0: 20, y0: 100, x1: 580, y1: 300 }, column, stage, 16), 'a design that filled the canvas is still kept whole beside a half-width card')
})

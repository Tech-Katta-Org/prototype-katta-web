// textFit: a part's name wraps to at most two lines that fit its box and ends in an ellipsis beyond that (2D canvas). Why: names like "Background worker"
// or a client called "FoodApp's match and offer systems" ran past the part's box.
import test from 'node:test'
import assert from 'node:assert/strict'
import { fitLines, textWidthEm } from '../../src/canvas/textFit.js'

// the room the 2D editor gives a part's name, in em (CanvasEditor.jsx TITLE_EM)
const ROOM = (6 - 0.6) / 0.78

// Intent: a short name stays one line, untouched
test('a short name is one line as written', () => {
  assert.deepEqual(fitLines('App server', ROOM), ['App server'])
  assert.deepEqual(fitLines('', ROOM), [''])
})

// Intent: the two names that overflowed wrap inside the box, words kept whole, with nothing lost when two lines are enough
test('a long name wraps to two lines that each fit', () => {
  for (const name of ['Background worker', "FoodApp's match and offer systems"]) {
    const lines = fitLines(name, ROOM)
    assert.equal(lines.length, 2, name)
    for (const l of lines) assert.ok(textWidthEm(l) <= ROOM, `${l} fits`)
  }
  assert.deepEqual(fitLines('Background worker', ROOM), ['Background', 'worker'])
})

// Intent: a name too long for two lines ends the second in an ellipsis, and a single word wider than the box is cut rather than overflowing
test('beyond two lines the name ends in an ellipsis', () => {
  const lines = fitLines('The customer facing notification preference and delivery system', ROOM)
  assert.equal(lines.length, 2)
  assert.ok(lines[1].endsWith('…'))
  for (const l of lines) assert.ok(textWidthEm(l) <= ROOM, `${l} fits`)
  const one = fitLines('Supercalifragilisticexpialidociousness', 5, 1)
  assert.equal(one.length, 1)
  assert.ok(one[0].endsWith('…') && textWidthEm(one[0]) <= 5)
  assert.ok(!one[0].includes(' '), 'a cut word is not split by a space')
})

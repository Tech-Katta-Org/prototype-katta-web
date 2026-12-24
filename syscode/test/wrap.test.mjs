// Why: names were cut at 18 letters, and two parts of one name differ only in the number at the end
import './alias.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'

const { wrap } = await import('../src/canvas/names.js')

test('a short name is one line, a longer one two, broken at a space', () => {
  assert.deepEqual(wrap('Load balancer 2'), ['Load balancer 2'])
  assert.deepEqual(wrap('Fan app: the seat map server'), ['Fan app: the', 'seat map server'])
})

test('one long word stays one line, to be pressed to fit', () => {
  assert.deepEqual(wrap('Supercalifragilisticexpialidocious'), ['Supercalifragilisticexpialidocious'])
  assert.deepEqual(wrap('Supercalifragilistic 2'), ['Supercalifragilistic 2'])
})

test('only what two lines cannot hold is cut, and never the number', () => {
  const lines = wrap('Fan app: the seat map server for every concert hall 2')
  assert.equal(lines.length, 2)
  assert.match(lines[1], /… 2$/)
  assert.ok(lines.every((line) => line.length <= 18))
  assert.match(wrap('Fan app: the seat map server for every concert hall')[1], /…$/)
})

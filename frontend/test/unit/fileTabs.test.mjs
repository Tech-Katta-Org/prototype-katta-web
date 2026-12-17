import test from 'node:test'
import assert from 'node:assert/strict'
import { CANVAS, closeTab, initialTabs, openTab, pruneTabs, renameTab, selectTab } from '../../src/problem/fileTabs.js'

test('the canvas is the first and active tab; opening a file adds one after it and switches to it', () => {
  let s = initialTabs()
  assert.equal(s.active, CANVAS)
  s = openTab(s, 'a.py')
  s = openTab(s, 'b.py')
  assert.deepEqual(s, { open: ['a.py', 'b.py'], active: 'b.py' })
  // opening an open file only switches
  assert.deepEqual(openTab(s, 'a.py'), { open: ['a.py', 'b.py'], active: 'a.py' })
})

test('closing the tab you are on goes to its left neighbour, or the canvas', () => {
  const s = { open: ['a.py', 'b.py', 'c.py'], active: 'b.py' }
  assert.deepEqual(closeTab(s, 'b.py'), { open: ['a.py', 'c.py'], active: 'a.py' })
  assert.deepEqual(closeTab({ open: ['a.py'], active: 'a.py' }, 'a.py'), { open: [], active: CANVAS })
  // closing another tab keeps where you are
  assert.deepEqual(closeTab(s, 'c.py'), { open: ['a.py', 'b.py'], active: 'b.py' })
  assert.equal(closeTab(s, 'zzz.py'), s)
})

test('selecting a tab that is not open does nothing', () => {
  const s = { open: ['a.py'], active: CANVAS }
  assert.equal(selectTab(s, 'nope.py'), s)
  assert.equal(selectTab(s, 'a.py').active, 'a.py')
})

test('a file that disappears loses its tab, and the active one falls back to the canvas', () => {
  const s = { open: ['a.py', 'b.py'], active: 'b.py' }
  assert.deepEqual(pruneTabs(s, (p) => p === 'a.py'), { open: ['a.py'], active: CANVAS })
  assert.equal(pruneTabs(s, () => true), s)
})

test('a rename keeps the tab where it was', () => {
  assert.deepEqual(renameTab({ open: ['a.py', 'b.py'], active: 'a.py' }, 'a.py', 'z.py'), { open: ['z.py', 'b.py'], active: 'z.py' })
  const s = { open: ['a.py'], active: CANVAS }
  assert.equal(renameTab(s, 'q.py', 'r.py'), s)
})

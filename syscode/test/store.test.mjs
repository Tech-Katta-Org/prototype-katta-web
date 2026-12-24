import test from 'node:test'
import assert from 'node:assert/strict'
import { read, readText, write, writeText } from '../src/backend/store.js'
import { fakeStorage, useStorage } from './fake-storage.mjs'

const isList = Array.isArray

// Why: renovate shares the origin, so our keys must carry the prefix
test('write and read use the syscode.v1. prefix', () => {
  const storage = fakeStorage()
  useStorage(() => storage)
  assert.equal(write('marks', [1, 2]), true)
  assert.equal(storage.data.get('syscode.v1.marks'), '[1,2]')
  assert.deepEqual(read('marks', isList, []), [1, 2])
  assert.deepEqual(read('nothing', isList, []), [])
})

// Why: a hand-edited or half-written value must never give a blank page
test('broken and invalid values give the fallback', () => {
  const storage = fakeStorage({ 'syscode.v1.broken': '{"a":', 'syscode.v1.shape': '{"a":1}', 'syscode.v1.null': 'null' })
  useStorage(() => storage)
  for (const key of ['broken', 'shape', 'null']) assert.deepEqual(read(key, isList, []), [], key)
  // a validator that trips over a strange value counts as invalid
  assert.equal(read('null', (value) => value.length > 0, 'x'), 'x')
})

// Why: blocked storage throws on access, full storage on write; neither may reach the page
test('a throwing storage never throws out', () => {
  const full = () => ({ getItem: () => null, setItem: () => { throw new Error('quota') } })
  const blocked = () => { throw new Error('blocked') }
  for (const get of [full, blocked]) {
    useStorage(get)
    assert.equal(write('a', 1), false)
    assert.equal(writeText('a', 'x'), false)
    assert.equal(read('a', isList, 'x'), 'x')
    assert.equal(readText('a', () => true, 'x'), 'x')
  }
})

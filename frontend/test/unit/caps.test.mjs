// caps: a problem's limit on a part's number setting shows in the settings box (first-user test, pain 4). Pure rules, no browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import { CAPPED_SETTINGS, capFor, limitsFor } from '../../src/problem/caps.js'

const judge = { caps: { instances: 40, replicas: 1, shards: 1, nodes: 3, managed: { function: 3000 } } }

// why: these are the settings the judge itself clamps; anything else must stay as its block declares
test('only the settings the judge clamps have a cap, and a cap must be a number', () => {
  assert.deepEqual([...CAPPED_SETTINGS], ['instances', 'maxInstances', 'replicas', 'shards', 'nodes', 'partitions'])
  assert.equal(capFor(judge, 'replicas'), 1)
  assert.equal(capFor(judge, 'nodes'), 3)
  assert.equal(capFor(judge, 'ttl'), null)
  assert.equal(capFor(judge, 'managed'), null)
  assert.equal(capFor(judge, 'partitions'), null)
  assert.equal(capFor(null, 'replicas'), null)
  assert.equal(capFor({ caps: { replicas: 'many' } }, 'replicas'), null)
})

// why: the box must not take a number the judge would only cut down
test('the cap lowers the top of the range and says why', () => {
  assert.deepEqual(limitsFor({ key: 'replicas', min: 0, max: 15 }, judge), { min: 0, max: 1, hint: 'This problem allows at most 1' })
  assert.deepEqual(limitsFor({ key: 'instances', min: 1, max: 1000 }, judge), { min: 1, max: 40, hint: 'This problem allows at most 40' })
})

// why: a hint that changes nothing would be noise
test('a cap that changes nothing, or no cap, leaves the block\'s own range and no hint', () => {
  assert.deepEqual(limitsFor({ key: 'nodes', min: 1, max: 3 }, judge), { min: 1, max: 3, hint: '' })
  assert.deepEqual(limitsFor({ key: 'replicas', min: 0, max: 15 }, null), { min: 0, max: 15, hint: '' })
  assert.deepEqual(limitsFor({ key: 'ttl', min: 1, max: 99 }, judge), { min: 1, max: 99, hint: '' })
})

// why: a range whose top is below its bottom would accept nothing
test('a cap under the smallest allowed value never makes an empty range', () => {
  assert.equal(limitsFor({ key: 'shards', min: 2, max: 8 }, judge).max, 2)
})

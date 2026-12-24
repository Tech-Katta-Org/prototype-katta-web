import test from 'node:test'
import assert from 'node:assert/strict'
import { evaluate, NONE } from '../src/landing/demo.js'

// Why: each switch must fail the design first and pass it once fixed, or the demo teaches nothing
test('the three switches fail, then pass', () => {
  assert.equal(evaluate(null, NONE).pass, true)
  for (const key of Object.keys(NONE)) {
    assert.equal(evaluate(key, NONE).pass, false, key)
    assert.equal(evaluate(key, { ...NONE, [key]: true }).pass, true, key)
  }
})

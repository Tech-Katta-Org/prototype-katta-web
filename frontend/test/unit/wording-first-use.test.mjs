// The words of a verdict for a first-time reader (first-user test, pain 4): the design pass says what it checked, and a count appears only for code that ran.
import test from 'node:test'
import assert from 'node:assert/strict'
import { VERDICT_WORDS, countText, verdictTitle, verdictWords } from '../../src/problem/result.js'

const design = { verdict: 'Design Accepted', stage: 'scale', passed: 0, total: 5, hld: true }

// why: a design pass beside "0 / 5 tests" read as a half pass; no code ran
test('a passed design says "Design checks passed" and shows no code test count', () => {
  assert.equal(verdictWords('Design Accepted'), 'Design checks passed')
  assert.equal(verdictTitle(design), 'Design checks passed')
  assert.equal(countText(design, true), null)
})

// why: only the design verdict is renamed; code results keep their words and counts
test('code results keep their count and every other verdict keeps its words', () => {
  assert.equal(countText({ verdict: 'Wrong Answer', passed: 2, total: 5 }, false), '2 / 5 tests')
  assert.equal(countText({ verdict: 'Accepted', passed: 5, total: 5 }, true), '5 / 5 visible tests')
  assert.equal(countText({ verdict: 'Accepted', passed: 0, total: 0 }, false), null)
  assert.equal(verdictWords("Doesn't Scale"), "Doesn't Scale")
  assert.deepEqual(Object.keys(VERDICT_WORDS), ['Design Accepted'])
})

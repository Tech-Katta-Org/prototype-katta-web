import test from 'node:test';
import assert from 'node:assert/strict';
import { INCIDENTS, run } from '../scripts/sim.js';
import { FIXES, START, designFor, chapterCounts } from '../scripts/pages/landing-lab.js';

test('the demo starts failing and no single fix is enough, but the three together hold', () => {
  const inc = INCIDENTS[0];
  assert.equal(run(inc, designFor(new Set())).passed, false);
  for (const f of FIXES) assert.equal(run(inc, designFor(new Set([f.id]))).passed, false, `${f.id} alone`);
  assert.equal(run(inc, designFor(new Set(FIXES.map((f) => f.id)))).passed, true);
  assert.deepEqual(designFor(new Set()), START);
});

test('the chapter counts come from the article list; the start-here guides are not questions', () => {
  const list = [{ section: 'concepts' }, { section: 'concepts' }, { section: 'components' }, { section: 'interview-questions', group: 'start' }, { section: 'interview-questions', group: 'easy' }, { section: 'interview-questions', group: 'hard' }, { section: 'real-systems' }];
  assert.deepEqual(chapterCounts(list), { concepts: 2, components: 1, questions: 2, systems: 1 });
});

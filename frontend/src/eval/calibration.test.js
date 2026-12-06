// Intent of this file: when a problem's content or the judge changes (.api-ref), CI still proves each problem's tests catch wrong designs.
// Calibration of every v2 problem (evaluator.md §14.2): the fixture, and every article whose practice has v: 2.
// (Item 5, the rubric grading its own answers, is v1's test in judge/judge.test.js, which covers every article.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { calibrate } from './calibrate.js';

const content = new URL('../../../content/', import.meta.url);
const lab = { ...JSON.parse(readFileSync(new URL('lab.json', content))), eval: JSON.parse(readFileSync(new URL('eval.json', content))) };
const fixture = JSON.parse(readFileSync(new URL('../../../packages/engine/test-fixtures/url-shortener.v2.json', import.meta.url)));

// every content article with a v2 practice (none yet in phase 2; the first arrives in phase 3)
function v2Articles() {
  const out = [];
  const walk = (url) => { for (const f of readdirSync(url)) { const u = new URL(f, url); if (statSync(u).isDirectory()) walk(new URL(`${f}/`, url)); else if (f.endsWith('.json')) { try { const a = JSON.parse(readFileSync(u)); if (a?.practice?.v === 2) out.push([f, a.practice]); } catch { /* not an article */ } } } };
  walk(new URL('articles/', content));
  return out;
}

const problems = [['fixture: url-shortener.v2', fixture], ...v2Articles()];
// Intent: a problem's tests tell good designs from bad: the reference earns all 50 points and every small mutation of it that is not allowed fails a test.
test('every v2 problem: calibrated (no problems, the reference at 50 points, every disallowed mutant killed)', () => {
  const failed = [];
  for (const [name, practice] of problems) {
    const r = calibrate(practice, lab);
    if (r.problems.length) failed.push(`${name}: ${r.problems.join('; ')}`);
    if (r.reference.designPoints !== 50) failed.push(`${name}: the reference has ${r.reference.designPoints} design points`);
    if (r.mutants.score !== 1) failed.push(`${name}: a mutant that is not allowed survives (score ${r.mutants.score})`);
  }
  assert.deepEqual(failed, []);
});

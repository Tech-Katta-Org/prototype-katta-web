// Intent of this file: the practice problems stay fit to ship when the judge or their content changes.
// The ship rules of the design-space sweep (sweep.js, backend/scripts/sweep-problem.mjs) for the practice problems whose grid is small enough to run
// in a few seconds. The four with grids of 60,000 designs or more (url-shortener, paste-bin, news-feed, ticket-booking, about 7 to 9 s each) are run
// with `node backend/scripts/sweep-problem.mjs <slug>` and their summary goes in the pull request that changes them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sweep, grid } from './sweep.js';

const DIR = new URL('../../../content/problems2/', import.meta.url);
const index = JSON.parse(readFileSync(new URL('index.json', DIR), 'utf8'));
const BIG = new Set(['url-shortener', 'paste-bin', 'news-feed', 'ticket-booking']);

// Intent: across a grid of plausible designs, each practice problem separates good from bad as the ship rules demand.
test('every small practice problem: the sweep says it may ship', () => {
  const failed = [];
  for (const f of index.problems) {
    const p = JSON.parse(readFileSync(new URL(`${f}.json`, DIR), 'utf8'));
    if (BIG.has(p.slug)) continue;
    for (const r of sweep(p).rules.filter((x) => !x.ok)) failed.push(`${p.slug}: ${r.rule}: ${r.value}`);
  }
  assert.deepEqual(failed, []);
});

// Intent: the sweep's grid really contains the reference and its neighbours, so the ship rules test the right designs.
test('the grid has the reference in it, and designs just above and below its servers', () => {
  const p = JSON.parse(readFileSync(new URL('003-rate-limiter.json', DIR), 'utf8'));
  const labels = grid(p).map((d) => d.label);
  assert.ok(labels.some((l) => l.includes('api:10×large')), 'the reference');
  assert.ok(labels.some((l) => l.includes('api:8×large')) && labels.some((l) => l.includes('api:13×large')), 'around it');
});

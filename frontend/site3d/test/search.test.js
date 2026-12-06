// Intent of this file: search finds the right things in the right order.
import test from 'node:test';
import assert from 'node:assert/strict';
import { index, find } from '../scripts/search.js';

const SAMPLE = [
  { section: 'concepts', slug: 'caching', title: 'Caching: speed up reads', dek: 'Redis and TTLs' },
  { section: 'interview-questions', group: 'easy', slug: 'url-shortener', title: 'URL shortener: tiny links', dek: 'Hash and redirect' },
];

// Intent: the index has actions, places, guides, warm-ups and articles, not retired lists.
test('index includes actions, places, guides, warm-ups and articles; not the challenges or the old practice list', () => {
  const items = index(SAMPLE, {
    challenges: [{ id: 'ch1', title: 'Survive IPL', brief: 'Handle spike' }],
    guides: [{ slug: 'sql-vs-nosql', title: 'SQL vs NoSQL', dek: 'Pick a database' }],
  });
  assert.ok(items.some((i) => i.kind === 'Action' && i.href === '#action:theme'));
  assert.ok(items.some((i) => i.kind === 'Place' && i.href === '/drills'));
  assert.ok(!items.some((i) => i.kind === 'Challenge' || i.href.startsWith('/problems/challenge/'))); // out of the lists since 2026-12-05 (SITE-REVIEW.md)
  assert.ok(!items.some((i) => i.href === '/practice'));
  assert.ok(items.some((i) => i.kind === 'Warm-up'));
  assert.ok(items.some((i) => i.kind === 'Guide' && i.href === '/guides/sql-vs-nosql'));
  assert.ok(items.some((i) => i.kind === 'Canvas' && i.href === '/problems/url-shortener'));
});

// Intent: title prefix matches rank above summary matches; group filters apply.
test('find ranks prefix title matches ahead of summary matches and respects group filter', () => {
  const items = index(SAMPLE, {
    guides: [{ slug: 'cache-guide', title: 'Cache eviction', dek: 'LRU vs LFU' }],
  });
  const res = find(items, 'caching', 10, 'all');
  assert.equal(res[0].href, '/learn/concepts/caching');

  const guideOnly = find(items, 'cache', 10, 'guides');
  assert.ok(guideOnly.length >= 1);
  assert.ok(guideOnly.every((i) => i.group === 'guides'));
});

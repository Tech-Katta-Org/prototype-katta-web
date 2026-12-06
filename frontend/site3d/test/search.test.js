// Intent of this file: search finds the right things in the right order.
import test from 'node:test';
import assert from 'node:assert/strict';
import { index, find } from '../scripts/search.js';

const SAMPLE = [
  { section: 'concepts', slug: 'caching', title: 'Caching: speed up reads', dek: 'Redis and TTLs' },
  { section: 'interview-questions', group: 'easy', slug: 'url-shortener', title: 'URL shortener: tiny links', dek: 'Hash and redirect' },
];

// Intent: the index has actions, places, warm-ups and articles, and leaves out the retired lists and what is hidden at launch
// (the drills and decision guides, owner 2026-12-06), so search never leads a first visit to them.
test('index includes actions, places, warm-ups and articles; not the challenges, the old practice list, drills or guides', () => {
  const items = index(SAMPLE);
  assert.ok(items.some((i) => i.kind === 'Action' && i.href === '#action:theme'));
  assert.ok(items.some((i) => i.kind === 'Place'));
  assert.ok(!items.some((i) => i.kind === 'Guide' || /^\/(drills|guides)(\/|$)/.test(i.href)), 'drills and guides are hidden at launch');
  assert.ok(!items.some((i) => i.kind === 'Challenge' || i.href.startsWith('/problems/challenge/'))); // out of the lists since 2026-12-05 (SITE-REVIEW.md)
  assert.ok(!items.some((i) => i.href === '/practice'));
  assert.ok(items.some((i) => i.kind === 'Warm-up'));
  assert.ok(items.some((i) => i.kind === 'Canvas' && i.href === '/problems/url-shortener'));
});

// Intent: title prefix matches rank above summary matches; group filters apply.
test('find ranks prefix title matches ahead of summary matches and respects group filter', () => {
  const items = index(SAMPLE);
  const res = find(items, 'caching', 10, 'all');
  assert.equal(res[0].href, '/learn/concepts/caching');

  const learnOnly = find(items, 'cach', 10, 'learn');
  assert.ok(learnOnly.length >= 1);
  assert.ok(learnOnly.every((i) => i.group === 'learn'));
});

// Intent: a recent search saved before the drills and guides were hidden (2026-12-06) does not lead a returning visitor back to them.
test('the recent list leaves out the hidden drills and guides', () => {
  const saved = [{ title: 'Redis or Kafka?', kind: 'Guide', href: '/guides/redis-vs-kafka' }, { title: 'One-minute drills', kind: 'Place', href: '/drills' }, { title: 'Caching', kind: 'Concept', href: '/learn/concepts/caching' }];
  const store = { 'tk-search-recent': JSON.stringify(saved) };
  globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
  try {
    const hrefs = find(index(SAMPLE), '', 10, 'all').filter((i) => i.kind.startsWith('Recent')).map((i) => i.href);
    assert.deepEqual(hrefs, ['/learn/concepts/caching']);
  } finally { delete globalThis.localStorage; }
});

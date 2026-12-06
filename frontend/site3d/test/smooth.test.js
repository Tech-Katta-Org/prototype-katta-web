// Intent of this file: 3D quality drops on slow devices and recovers without flickering.
// Guards for the smooth-motion work (2026-11-29): the quality level recovers, the stored level expires, and a scroll frame does no layout read.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseQuality, newWatch, judge, Q_TTL } from '../scripts/quality.js';

// Intent: two slow readings lower the quality; one does not.
test('two slow readings step down, one does not', () => {
  const w = newWatch();
  assert.equal(judge(w, 30, 0, 99999), null);
  assert.equal(judge(w, 30, 0, 99999), 'down');
});
// Intent: fast frames raise quality after three readings, not within 15 s and at most three times.
test('fast frames step back up after three readings, but not within 15 s of a change and not more than three times', () => {
  const w = newWatch();
  for (let i = 0; i < 2; i++) assert.equal(judge(w, 15, 2, 99999), null);
  assert.equal(judge(w, 15, 2, 5000), null, 'too soon after a change');
  assert.equal(judge(w, 15, 2, 99999), 'up');
  let ups = 1;
  for (let k = 0; k < 4; k++) { for (let i = 0; i < 3; i++) if (judge(w, 15, 2, 99999) === 'up') ups++; }
  assert.equal(ups, 3);
});
// Intent: a slow reading in between restarts the count.
test('a slow reading in between starts the count again', () => {
  const w = newWatch();
  judge(w, 15, 1, 99999); judge(w, 15, 1, 99999); judge(w, 20, 1, 99999);
  assert.equal(w.fast, 0);
});
// Intent: the lowest level is retried one level up after eight readings.
test('the lowest level (30 fps) is tried one level up after eight readings', () => {
  const w = newWatch(); let r = null;
  for (let i = 0; i < 8; i++) r = judge(w, 33, 3, 99999);
  assert.equal(r, 'up');
});
// Intent: the stored level expires; an old bare value is ignored.
test('the stored level carries its time: it expires, and an old bare value is ignored', () => {
  const now = Date.now();
  assert.equal(parseQuality(`2@${now - 1000}`, now), 2);
  assert.equal(parseQuality(`2@${now - Q_TTL - 1}`, now), null);
  assert.equal(parseQuality('2', now), null);
  assert.equal(parseQuality(null, now), null);
});
// Intent: the landing's scroll story reads no layout during scroll frames (no jank).
test('the story does no layout read in a scroll frame (it reads a cache of section tops)', () => {
  const src = readFileSync(new URL('../scripts/story.js', import.meta.url), 'utf8');
  const body = src.slice(src.indexOf('function update()'), src.indexOf('const onScroll'));
  assert.ok(!/getBoundingClientRect|offsetTop|offsetHeight|clientHeight/.test(body), 'update() must not read layout');
  assert.ok(/const CAM_RATE = 2\d/.test(src) || /CAM_RATE = 2\d/.test(src), 'the picture follows the scroll closely');
});

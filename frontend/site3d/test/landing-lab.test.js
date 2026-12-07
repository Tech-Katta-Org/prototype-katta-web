// Intent of this file: the landing page's canvas glimpse leads to sign-in and shows true counts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chapterCounts, canvasHtml, RAIL, STARTER, starter3d } from '../scripts/pages/landing-lab.js';

// Intent: every part on the glimpse is a button that asks for sign-in.
test('the canvas glimpse: every part of the rail and of the starting design is a button that asks for the sign-in', () => {
  const html = canvasHtml();
  const taps = [...html.matchAll(/<button [^>]*data-cv="([^"]+)"/g)].map((m) => m[1]);
  for (const [, items] of RAIL) for (const [name] of items) assert.ok(taps.includes(name), name);
  for (const [name] of STARTER.nodes) assert.ok(taps.includes(name), name);
  assert.ok(taps.includes('Run') && taps.includes('Submit'));
  assert.match(html, /1 thing to fix/);
});

// Intent: the 3D glimpse draws the same starting design as the flat one (so a tap means the same), on wide screens and phones.
test('the 3D glimpse is the flat starting design plus the missing database, in the same order, row or column', () => {
  for (const phone of [false, true]) {
    const { system, state } = starter3d(phone);
    assert.deepEqual(Object.keys(system.parts), [...STARTER.nodes.map(([n]) => n), 'Database']);
    assert.deepEqual(Object.values(system.paths), [['Clients', 'Load Balancer'], ['Load Balancer', 'Server'], ['Server', 'Database']]);
    assert.equal(state.parts.Database, 'alert');
  }
  assert.ok(canvasHtml().includes('class="cv-stage"'));
});

// Intent: chapter counts come from the article list; Start here guides aren't counted as questions.
test('the chapter counts come from the article list; the start-here guides are not questions', () => {
  const list = [{ section: 'concepts' }, { section: 'concepts' }, { section: 'components' }, { section: 'interview-questions', group: 'start' }, { section: 'interview-questions', group: 'easy' }, { section: 'interview-questions', group: 'hard' }, { section: 'real-systems' }];
  assert.deepEqual(chapterCounts(list), { concepts: 2, components: 1, questions: 2, systems: 1 });
});

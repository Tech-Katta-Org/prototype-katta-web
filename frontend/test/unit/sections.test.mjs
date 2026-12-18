import test from 'node:test'
import assert from 'node:assert/strict'
import { SECTIONS, DEFAULT_SECTION, sectionForType, sectionById, isSection, lessonPath, sectionPath, legacyListTarget, swipeTarget } from '../../src/learn/sections.js'

// why: the old prototype types survive only to forward old /articles?type= links, and this mapping is that bridge (FRONTEND.md 3.8)
test('each legacy type maps to its section, and back', () => {
  assert.equal(sectionForType('concept'), 'concepts')
  assert.equal(sectionForType('component'), 'components')
  assert.equal(sectionForType('design'), 'interview-questions')
  assert.equal(sectionForType('real-system'), 'real-systems')
  for (const s of SECTIONS) assert.equal(sectionById(s.id).legacyType, s.legacyType)
})

// why: an unknown type must not silently land in some section; callers decide
test('an unknown type has no section', () => {
  assert.equal(sectionForType('whatever'), null)
  assert.equal(sectionForType(undefined), null)
  assert.equal(isSection('whatever'), false)
})

test('the sections come in the sidebar order and the default is the first', () => {
  assert.deepEqual(SECTIONS.map((s) => s.id), ['concepts', 'components', 'interview-questions', 'real-systems'])
  assert.equal(DEFAULT_SECTION, 'concepts')
})

// why: lessonPath builds every article link, so it must encode slugs and never produce "undefined"
test('lessonPath puts an article under its section and encodes the slug', () => {
  assert.equal(lessonPath({ section: 'interview-questions', slug: 'order-status' }), '/learn/interview-questions/order-status')
  assert.equal(lessonPath({ section: 'concepts', slug: 'a b' }), '/learn/concepts/a%20b')
  assert.equal(lessonPath({ section: 'mystery', slug: 'x' }), '/learn/concepts/x')
  assert.equal(sectionPath('components'), '/learn/components')
})

// why: old /articles?type= links are redirected by type, and a junk type must still land somewhere sensible
test('the old ?type= filter picks the section, anything else goes to /learn', () => {
  assert.equal(legacyListTarget('?type=design'), '/learn/interview-questions')
  assert.equal(legacyListTarget('?type=real-system'), '/learn/real-systems')
  assert.equal(legacyListTarget('?type=nope'), '/learn')
  assert.equal(legacyListTarget(''), '/learn')
  assert.equal(legacyListTarget(undefined), '/learn')
})

// why: a swipe left goes to the next section and right to the previous, the ends do not wrap, and a vertical scroll, a short move or a slow drag is never a swipe
test('a swipe picks the neighbouring section only for a clear, quick, sideways move', () => {
  assert.equal(swipeTarget('concepts', -120, 10, 200), 'components')
  assert.equal(swipeTarget('components', 120, -10, 200), 'concepts')
  assert.equal(swipeTarget('concepts', 120, 0, 200), null, 'no section before the first')
  assert.equal(swipeTarget('real-systems', -120, 0, 200), null, 'no section after the last')
  assert.equal(swipeTarget('components', -40, 0, 200), null, 'too short')
  assert.equal(swipeTarget('components', -100, 90, 200), null, 'mostly vertical')
  assert.equal(swipeTarget('components', -100, 0, 1500), null, 'too slow')
  assert.equal(swipeTarget('nowhere', -100, 0, 200), null)
})

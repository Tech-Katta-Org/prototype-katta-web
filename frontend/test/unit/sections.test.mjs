import test from 'node:test'
import assert from 'node:assert/strict'
import { SECTIONS, DEFAULT_SECTION, sectionForType, sectionById, isSection, lessonPath, sectionPath, legacyListTarget } from '../../src/learn/sections.js'

// why: this mapping is the whole bridge between the prototype API's types and tech.katta.cc's sections (FRONTEND.md 3.8)
test('each API type maps to its section, and back', () => {
  assert.equal(sectionForType('concept'), 'concepts')
  assert.equal(sectionForType('component'), 'components')
  assert.equal(sectionForType('design'), 'interview-questions')
  assert.equal(sectionForType('real-system'), 'real-systems')
  for (const s of SECTIONS) assert.equal(sectionById(s.id).type, s.type)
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
  assert.equal(lessonPath({ type: 'design', slug: 'order-status' }), '/learn/interview-questions/order-status')
  assert.equal(lessonPath({ type: 'concept', slug: 'a b' }), '/learn/concepts/a%20b')
  assert.equal(lessonPath({ type: 'mystery', slug: 'x' }), '/learn/concepts/x')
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

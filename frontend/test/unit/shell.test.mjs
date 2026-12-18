import test from 'node:test'
import assert from 'node:assert/strict'
import { normalise, queryWords } from '../../src/canvas/search.js'
import { buildSiteIndex, findInSite, highlightParts } from '../../src/shell/searchIndex.js'
import { PLACES, activePlace, frameFor, navPlace, problemTally, sectionTallies } from '../../src/shell/places.js'

const articles = [
  { slug: 'caching', type: 'concept', title: 'Caching', dek: 'Keep hot data close', series: 'Basics' },
  { slug: 'cache-aside', type: 'concept', title: 'Cache aside pattern', dek: 'Read through the cache first', series: 'Basics' },
  { slug: 'redis', type: 'component', title: 'Redis', dek: 'An in-memory cache and more', series: 'Stores' },
  { slug: 'order-guide', type: 'design', title: 'How to answer order status', dek: 'A guide', series: 'Guides' },
  { slug: 'uber', type: 'real-system', title: 'How Uber matches rides', dek: 'Café-style dispatch', series: 'Apps' },
]
const problems = [
  { slug: 'order-status-updates', number: 1, title: 'Order status updates', difficulty: 'medium', topics: ['events', 'caching'] },
  { slug: 'url-shortener', number: 2, title: 'URL shortener', difficulty: 'easy', topics: ['hashing'] },
]
const index = buildSiteIndex(articles, problems)
const titles = (q) => findInSite(index, q).map((i) => i.title)

// why: the two searches must agree on what a word matches, so the canvas search's normaliser is the one used here
test('the shared normaliser lower-cases and drops accents', () => {
  assert.equal(normalise('Café ÉCLAIR'), 'cafe eclair')
  assert.deepEqual(queryWords('  Cache   ASIDE '), ['cache', 'aside'])
  assert.deepEqual(queryWords(''), [])
  assert.equal(normalise(null), '')
})

// why: the dialog shows the kind label from the spec, so the index must carry it for every type
test('every item gets its kind label and its address', () => {
  const byKey = Object.fromEntries(index.map((i) => [i.key, i]))
  assert.equal(byKey['a:caching'].kind, 'Concept')
  assert.equal(byKey['a:redis'].kind, 'Component')
  assert.equal(byKey['a:order-guide'].kind, 'Interview guide')
  assert.equal(byKey['a:uber'].kind, 'Real system')
  assert.equal(byKey['p:url-shortener'].kind, 'Problem')
  assert.equal(byKey['a:order-guide'].href, '/learn/interview-questions/order-guide')
  assert.equal(byKey['p:url-shortener'].href, '/problems/url-shortener')
})

// why: typing "cache" must put the page named Caching before one that only mentions a cache in its dek
test('ranking: a title that starts with the word beats a word in the title, which beats the dek or topics', () => {
  const found = titles('cach')
  assert.equal(found[0], 'Caching')
  assert.ok(found.indexOf('Cache aside pattern') < found.indexOf('Redis'))
  assert.ok(found.includes('Order status updates'), 'a topic match still finds the problem')
  assert.ok(found.indexOf('Redis') < found.indexOf('Order status updates'), 'list order keeps articles ahead of problems on equal rank')
})

test('every word must match, in any order, in title or dek or topics', () => {
  assert.deepEqual(titles('status order'), ['How to answer order status', 'Order status updates'].sort((a, b) => titles('status order').indexOf(a) - titles('status order').indexOf(b)))
  assert.deepEqual(titles('redis cache'), ['Redis'])
  assert.deepEqual(titles('zzz'), [])
})

test('accents and case do not matter, and an empty query finds nothing', () => {
  assert.deepEqual(titles('CAFE'), ['How Uber matches rides'])
  assert.deepEqual(titles('   '), [])
  assert.deepEqual(titles(''), [])
})

test('the result list is capped', () => {
  const many = buildSiteIndex(Array.from({ length: 30 }, (_, i) => ({ slug: `s${i}`, type: 'concept', title: `Cache ${i}`, dek: '' })), [])
  assert.equal(findInSite(many, 'cache', 8).length, 8)
})

// why: titles come from the API and are shown as parts, never as HTML, so a title with markup stays text
test('highlightParts marks matches and treats markup and regex characters as plain text', () => {
  assert.deepEqual(highlightParts('Cache aside', 'cache'), [{ text: 'Cache', hit: true }, { text: ' aside', hit: false }])
  assert.deepEqual(highlightParts('a <b>c</b>', 'zzz'), [{ text: 'a <b>c</b>', hit: false }])
  assert.deepEqual(highlightParts('C++ (basics)', 'c++'), [{ text: 'C++', hit: true }, { text: ' (basics)', hit: false }])
  assert.deepEqual(highlightParts('a (b)', '('), [{ text: 'a ', hit: false }, { text: '(', hit: true }, { text: 'b)', hit: false }])
  assert.deepEqual(highlightParts('x', ''), [{ text: 'x', hit: false }])
})

// why: the sidebar lights one place for every route, and the problem page counts as Problems
test('activePlace and navPlace follow the route', () => {
  assert.equal(activePlace({ name: 'dashboard', params: {} }), 'home')
  assert.equal(activePlace({ name: 'learn', params: { section: 'components' } }), 'components')
  assert.equal(activePlace({ name: 'lesson', params: { section: 'real-systems', slug: 'x' } }), 'real-systems')
  assert.equal(activePlace({ name: 'problem', params: { slug: 'x' } }), 'problems')
  assert.equal(activePlace({ name: 'landing', params: {} }), null)
  assert.equal(navPlace({ name: 'learn', params: { section: 'components' } }), 'learn')
  assert.equal(navPlace({ name: 'problems', params: {} }), 'problems')
  assert.equal(navPlace({ name: 'account', params: {} }), 'you')
  // the profile is part of "You", so the phone tab bar lights You there
  assert.equal(navPlace({ name: 'profile', params: {} }), 'you')
  assert.deepEqual(PLACES.map((p) => p.id), ['home', 'concepts', 'components', 'interview-questions', 'real-systems', 'problems', 'you'])
})

// why: FRONTEND.md 3.2 says where the sidebar and footer appear; the problem page has neither
test('frames: sidebar and footer only where the spec puts them', () => {
  assert.deepEqual(frameFor('problem'), { focus: true, sidebar: false, footer: false })
  assert.deepEqual(frameFor('landing'), { focus: false, sidebar: false, footer: true })
  assert.deepEqual(frameFor('dashboard'), { focus: false, sidebar: true, footer: true })
  assert.deepEqual(frameFor('lesson'), { focus: false, sidebar: true, footer: true })
  assert.deepEqual(frameFor('problems'), { focus: false, sidebar: true, footer: true })
  assert.deepEqual(frameFor('account'), { focus: false, sidebar: false, footer: false })
  assert.deepEqual(frameFor('profile'), { focus: false, sidebar: false, footer: false })
})

// why: the counts are computed in one pass; a progress entry means read, and only a solved problem counts as solved
test('read and solved tallies', () => {
  const t = sectionTallies(articles, { caching: { status: 'read' }, uber: { status: 'read' } })
  assert.deepEqual(t.concepts, { done: 1, total: 2 })
  assert.deepEqual(t['real-systems'], { done: 1, total: 1 })
  assert.deepEqual(t.components, { done: 0, total: 1 })
  assert.deepEqual(sectionTallies(null, null).concepts, { done: 0, total: 0 })
  assert.deepEqual(problemTally(problems, { 'url-shortener': { status: 'solved' }, 'order-status-updates': { status: 'attempted' } }), { done: 1, total: 2 })
  assert.deepEqual(problemTally(undefined, undefined), { done: 0, total: 0 })
})

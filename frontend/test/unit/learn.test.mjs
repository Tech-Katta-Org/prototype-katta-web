import test from 'node:test'
import assert from 'node:assert/strict'
import { buildLearnIndex, headingIds, isNew, labProblem, problemForArticle, splitTitle } from '../../src/learn/order.js'
import { videoUrl } from '../../src/learn/videos.js'

const a = (slug, section, group, extra = {}) => ({ slug, section, group, title: slug, dek: '', updated: '2026-12-01', readingMinutes: 1, ...extra })
// deliberately in the API's order, with a second group, a component that tech.katta.cc regroups and an unknown section, to prove the grouping and the numbering
const list = [
  a('basics', 'concepts', 'core'),
  a('cache-a', 'concepts', 'core'),
  a('cache-b', 'concepts', 'patterns'),
  a('redis', 'components', 'tools'),
  a('kafka-in-practice', 'components', 'tools'),
  a('how-to-answer', 'interview-questions', 'start'),
  a('guide', 'interview-questions', 'medium'),
  a('guide2', 'interview-questions', 'easy'),
  a('uber', 'real-systems', 'case-studies'),
  a('weird', 'mystery', 'core'),
]
const idx = buildLearnIndex(list)

// why: the dashboard, the lesson bar and the sidebar all walk "the site's order", so it has to be exactly this
test('site order: sections in order, groups in the site\'s order within one, unknown sections dropped', () => {
  assert.deepEqual(idx.order.map((i) => i.article.slug), ['basics', 'cache-a', 'cache-b', 'redis', 'kafka-in-practice', 'how-to-answer', 'guide', 'guide2', 'uber'])
})

// why: lesson numbers are positions (group.item), not the API's "no" text (FRONTEND.md 3.8); the numbers on tech.katta.cc are the same
test('lesson numbers are group and item positions, padded', () => {
  const by = (s) => idx.bySlug.get(s)
  assert.equal(by('basics').no, '01.01')
  assert.equal(by('cache-a').no, '01.02')
  assert.equal(by('cache-b').no, '02.01')
  assert.equal(by('cache-a').groupCount, 2)
  assert.equal(by('cache-b').groupLabel, 'Patterns')
  assert.equal(idx.sections.get('concepts').length, 2)
})

// why: the API files every component under one group; the site lists them by what they are, as tech.katta.cc does
test('components are regrouped by kind, and an interview guide\'s answers are one group', () => {
  assert.equal(idx.bySlug.get('redis').groupLabel, 'Data stores and search')
  assert.equal(idx.bySlug.get('kafka-in-practice').groupLabel, 'Streams and workflows')
  assert.equal(idx.bySlug.get('how-to-answer').groupLabel, 'Start here')
  assert.equal(idx.bySlug.get('guide').groupLabel, 'Answers to the problems')
  assert.equal(idx.bySlug.get('guide2').no, '02.02')
})

// why: the lesson bar's arrows cross section borders (the page keeps them inside its section), and stop at the two ends
test('previous and next follow the site order across sections', () => {
  assert.equal(idx.bySlug.get('basics').prev, null)
  assert.equal(idx.bySlug.get('cache-b').next.article.slug, 'redis')
  assert.equal(idx.bySlug.get('redis').prev.article.slug, 'cache-b')
  assert.equal(idx.bySlug.get('uber').next, null)
})

test('an empty or missing list builds an empty index', () => {
  assert.equal(buildLearnIndex(undefined).order.length, 0)
  assert.equal(buildLearnIndex([]).sections.get('concepts').length, 0)
})

// why: the title card's bold and muted lines come from the title (or, for a title with no colon, a table of second lines)
test('splitTitle: the colon splits, the second part is capitalised, a colon-less title uses the table', () => {
  assert.deepEqual(splitTitle('Caching: how it works'), ['Caching', 'How it works'])
  assert.deepEqual(splitTitle('Caching'), ['Caching', ''])
  assert.deepEqual(splitTitle('a: b: c'), ['a', 'B: c'])
  assert.equal(splitTitle('How to answer a system design question', 'how-to-answer')[1], 'Promise, trace, push, settle')
})

// why: "New" is a promise of the last 14 days only; a future date or junk must not show it
test('isNew: within 14 days of the given clock only', () => {
  const now = Date.parse('2026-12-20')
  assert.equal(isNew('2026-12-10', now), true)
  assert.equal(isNew('2026-12-06', now), true)
  assert.equal(isNew('2026-12-05', now), false)
  assert.equal(isNew('2027-01-01', now), false)
  assert.equal(isNew('nope', now), false)
})

// why: contents links point at these ids, so two equal headings must not share one
test('heading ids are slugs, unique when headings repeat', () => {
  assert.deepEqual(headingIds(['Why cache?', 'Why cache?', '???']), ['why-cache', 'why-cache-2', 'section'])
})

// why: a "try it" card must only link to a problem this site has, and a challenge it has no equivalent of resolves to nothing
test('labProblem: mapped and present, else none', () => {
  const links = { 'url-shortener': 'url-shortener', 'menu-search': 'restaurant-search', 'challenge/first-rush': null }
  assert.equal(labProblem('problems/menu-search', links, ['restaurant-search']), 'restaurant-search')
  assert.equal(labProblem('problems/menu-search', links, ['other']), null, 'mapped to a problem the list does not hold')
  assert.equal(labProblem('problems/challenge/first-rush', links, ['x']), null, 'a challenge with no equivalent')
  assert.equal(labProblem('problems/unknown', links, ['unknown']), null, 'not in the links')
})

// why: the "Solve it on the canvas" button must only appear where it leads to a real problem
test('problemForArticle: the lab block wins, then the article\'s own mapping, then a same-named problem, else none', () => {
  const links = { 'ticket-booking': 'ticket-booking', 'menu-search': 'restaurant-search' }
  const lab = { slug: 'x', body: [{ t: 'p' }, { t: 'more', label: 'm', body: [{ t: 'lab', to: 'problems/menu-search' }] }] }
  assert.equal(problemForArticle(lab, links, ['restaurant-search']), 'restaurant-search')
  assert.equal(problemForArticle(lab, links, ['other']), null)
  assert.equal(problemForArticle({ slug: 'ticket-booking', body: [] }, links, new Set(['ticket-booking'])), 'ticket-booking')
  assert.equal(problemForArticle({ slug: 'url-shortener', body: [] }, {}, new Set(['url-shortener'])), 'url-shortener')
  assert.equal(problemForArticle({ slug: 'caching', body: [] }, links, ['url-shortener']), null)
})

// why: no video means the frame says so, and a slug is encoded into the watch address
test('videoUrl: only mapped slugs, encoded', () => {
  assert.equal(videoUrl('caching'), null)
  assert.equal(videoUrl('a b', { 'a b': true }), 'https://video.katta.cc/watch/a%20b')
  assert.equal(videoUrl('constructor', {}), null)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { buildLearnIndex, groupKeyOf, groupLabelOf, headingIds, isNew, problemForArticle, splitTitle } from '../../src/learn/order.js'
import { videoUrl } from '../../src/learn/videos.js'

const a = (slug, type, series, extra = {}) => ({ slug, type, series, title: slug, dek: '', updated: '2026-12-01', readingMinutes: 1, ...extra })
// deliberately out of order, and with a second group, to prove the sort and the numbering
const list = [
  a('uber', 'real-system', '01.01'),
  a('cache-b', 'concept', '02.01'),
  a('cache-a', 'concept', '01.02'),
  a('redis', 'component', '01.01'),
  a('basics', 'concept', '01.01'),
  a('guide', 'design', '01.10'),
  a('guide2', 'design', '01.2'),
  a('weird', 'mystery', '01.01'),
]
const idx = buildLearnIndex(list)

// why: the dashboard, the lesson bar and the sidebar all walk "the site's order", so it has to be exactly this
test('site order: concepts, components, guides, real systems; by series within a section; unknown types dropped', () => {
  assert.deepEqual(idx.order.map((i) => i.article.slug), ['basics', 'cache-a', 'cache-b', 'redis', 'guide2', 'guide', 'uber'])
})

// why: lesson numbers are positions (group.item), not the API's series text (FRONTEND.md 3.8)
test('lesson numbers are group and item positions, padded', () => {
  const by = (s) => idx.bySlug.get(s)
  assert.equal(by('basics').no, '01.01')
  assert.equal(by('cache-a').no, '01.02')
  assert.equal(by('cache-b').no, '02.01')
  assert.equal(by('guide').no, '01.02') // series 01.10 sorts after 01.2 numerically
  assert.equal(by('cache-a').groupCount, 2)
  assert.equal(by('cache-b').groupLabel, 'Part 2')
  assert.equal(idx.sections.get('concepts').length, 2)
})

// why: the lesson bar's arrows cross section borders, and stop at the two ends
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

test('groups and titles', () => {
  assert.equal(groupKeyOf('04.01'), '04')
  assert.equal(groupKeyOf('free text'), 'free text')
  assert.equal(groupLabelOf('04', 1), 'Part 1')
  assert.equal(groupLabelOf('free text', 3), 'free text')
  assert.deepEqual(splitTitle('Caching: how it works'), ['Caching', 'how it works'])
  assert.deepEqual(splitTitle('Caching'), ['Caching', ''])
  assert.deepEqual(splitTitle('a: b: c'), ['a', 'b: c'])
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
  assert.deepEqual(headingIds([{ heading: 'Why cache?' }, { heading: 'Why cache?' }, { heading: '???' }]), ['why-cache', 'why-cache-2', 'section'])
})

// why: the "Solve it on the canvas" button must only appear where it leads to a real problem
test('problemForArticle: the lab block wins, then a same-named problem, else none', () => {
  const lab = { slug: 'x', sections: [{ blocks: [{ t: 'p' }, { t: 'lab', problem: 'order-status-updates' }] }] }
  assert.equal(problemForArticle(lab, ['order-status-updates']), 'order-status-updates')
  assert.equal(problemForArticle(lab, ['other']), null)
  assert.equal(problemForArticle({ slug: 'url-shortener', sections: [] }, new Set(['url-shortener'])), 'url-shortener')
  assert.equal(problemForArticle({ slug: 'caching', sections: [] }, ['url-shortener']), null)
})

// why: no video means no slot at all, and a slug is encoded into the watch address
test('videoUrl: only mapped slugs, encoded', () => {
  assert.equal(videoUrl('caching'), null)
  assert.equal(videoUrl('a b', { 'a b': true }), 'https://video.katta.cc/watch/a%20b')
  assert.equal(videoUrl('constructor', {}), null)
})

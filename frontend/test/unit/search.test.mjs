import test from 'node:test'
import assert from 'node:assert/strict'
import { buildSearchIndex, searchComponents, titleRank } from '../../src/canvas/search.js'
import { fixtureCatalog as cat } from '../helpers.mjs'

const index = buildSearchIndex(cat)
const ids = (groups) => groups.flatMap((g) => g.items.map((c) => c.id))

test('no query lists everything that is not retired, grouped by category in the file order', () => {
  const groups = searchComponents(index, cat, {})
  assert.deepEqual(groups.map((g) => g.category.id), ['edge', 'data'])
  assert.deepEqual(ids(groups), ['client', 'cache', 'aws.elasticache', 'gcp.memorystore'])
})

test('retired components are hidden even when searched by name', () => {
  assert.deepEqual(ids(searchComponents(index, cat, { query: 'old thing' })), [])
})

test('matches title, alias, id, block, provider and category, case-insensitively', () => {
  assert.deepEqual(ids(searchComponents(index, cat, { query: 'ELASTICACHE' })), ['aws.elasticache'])
  assert.deepEqual(ids(searchComponents(index, cat, { query: 'memcached' })), ['aws.elasticache'])
  assert.deepEqual(ids(searchComponents(index, cat, { query: 'gcp.mem' })), ['gcp.memorystore'])
  assert.deepEqual(ids(searchComponents(index, cat, { query: 'google cloud' })), ['gcp.memorystore'])
  assert.deepEqual(ids(searchComponents(index, cat, { query: 'clients and edge' })), ['client'])
  // a service also matches the block it fills
  assert.deepEqual(ids(searchComponents(index, cat, { query: 'cache' })), ['cache', 'aws.elasticache', 'gcp.memorystore'])
})

test('every word must match, in any order', () => {
  assert.deepEqual(ids(searchComponents(index, cat, { query: 'redis aws' })), ['aws.elasticache'])
  assert.deepEqual(ids(searchComponents(index, cat, { query: 'aws redis' })), ['aws.elasticache'])
  assert.deepEqual(ids(searchComponents(index, cat, { query: 'redis azure' })), [])
  assert.deepEqual(ids(searchComponents(index, cat, { query: '   redis   ' })), ['cache', 'aws.elasticache', 'gcp.memorystore'])
})

test('provider chips narrow the list; several chips widen it; generic is a chip', () => {
  assert.deepEqual(ids(searchComponents(index, cat, { providers: new Set(['aws']) })), ['aws.elasticache'])
  assert.deepEqual(ids(searchComponents(index, cat, { providers: new Set(['generic']) })), ['client', 'cache'])
  assert.deepEqual(ids(searchComponents(index, cat, { providers: new Set(['aws', 'gcp']), query: 'redis' })), ['aws.elasticache', 'gcp.memorystore'])
})

test('empty categories are not returned', () => {
  const groups = searchComponents(index, cat, { providers: new Set(['aws']) })
  assert.deepEqual(groups.map((g) => g.category.id), ['data'])
})

// why: searching "Cache" listed the CDN rows first (first-user test, pain 8); a part whose title is the query, then those that start with it, come first
test('exact and prefix title matches come first, in a group of their own, each part once', () => {
  const groups = searchComponents(index, cat, { query: 'cache' })
  assert.equal(groups[0].category.id, 'best')
  assert.deepEqual(groups[0].items.map((c) => c.id), ['cache'])
  const all = ids(groups)
  assert.equal(new Set(all).size, all.length)
  assert.deepEqual(all, ['cache', 'aws.elasticache', 'gcp.memorystore'])
  // no query, no best group
  assert.equal(searchComponents(index, cat, {}).some((g) => g.category.id === 'best'), false)
})

// why: ranking must ignore case, accents and extra blanks, or "Café" would not match "cafe"
test('title rank: exact, then prefix, then anything else; case, accents and extra blanks do not matter', () => {
  assert.equal(titleRank('Cache', 'cache'), 0)
  assert.equal(titleRank('Cache', '  CACHE '), 0)
  assert.equal(titleRank('Cache (Redis)', 'cache'), 1)
  assert.equal(titleRank('Café', 'cafe'), 0)
  assert.equal(titleRank('CDN', 'cache'), 2)
  assert.equal(titleRank('Cache', ''), 2)
})

// why: a part that only mentions the word in an alias must list after parts named by it
test('a prefix match lists before a part that only mentions the word, exact before prefix', () => {
  const mini = { ...cat, categories: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }], categoryTitle: new Map([['a', 'A'], ['b', 'B']]), providerTitle: new Map(), components: [
    { id: 'cdn', title: 'CDN', aliases: ['edge cache'], category: 'a', block: 'cdn', provider: null },
    { id: 'cache-cluster', title: 'Cache cluster', aliases: [], category: 'b', block: 'cache', provider: null },
    { id: 'cache', title: 'Cache', aliases: [], category: 'b', block: 'cache', provider: null },
  ] }
  const groups = searchComponents(buildSearchIndex(mini), mini, { query: 'cache' })
  assert.deepEqual(ids(groups), ['cache', 'cache-cluster', 'cdn'])
})

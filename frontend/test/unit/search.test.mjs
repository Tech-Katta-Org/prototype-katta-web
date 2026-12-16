import test from 'node:test'
import assert from 'node:assert/strict'
import { buildSearchIndex, searchComponents } from '../../src/canvas/search.js'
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

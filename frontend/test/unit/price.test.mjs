// The price estimate is information only: its sizing, its written-out sums, what it says when a size is missing, and that rupees show only with a rate.
// Pure functions, tested against the real price table (src/problem/prices.json), so a wrong number in the table or a wrong sum here fails.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { designParts, dollars, NOT_PRICED, priceEstimate, rupees, UNKNOWN_SIZE } from '../../src/problem/price.js'

const prices = JSON.parse(readFileSync(new URL('../../src/problem/prices.json', import.meta.url), 'utf8'))

const part = (id, block, props = {}, name = id) => ({ id, name, block, kind: block, props })
const judge = (extra = {}) => ({ traffic: { peakRps: 4000 }, functions: [{ name: 'open_link', workingSet: 1000000, ...(extra.fn || {}) }], ...(extra.top || {}) })
const est = (parts, j = judge(), more = {}) => priceEstimate({ judge: j, parts, prices, ...more })

// Intent: the table carries the context doc's numbers and leaves Azure and the rupee rate empty, never guessed
test('the price table has the read numbers, and Azure and the rupee rate are empty', () => {
  assert.equal(prices.region, 'Mumbai')
  assert.equal(prices.checked, '2026-12-20')
  assert.equal(prices.hoursPerMonth, 730)
  assert.equal(prices.inrPerUsd, null)
  assert.match(prices.inrSource, /not read/)
  assert.equal(prices.parts.server.aws.hourUsd, 0.101)
  assert.equal(prices.parts['sql-database'].aws.storageGbMonthUsd, 0.131)
  for (const p of Object.values(prices.parts)) {
    assert.equal(p.azure, null)
    assert.equal(p.azureNote, 'not read yet')
    assert.ok(p.aws.link.startsWith('https://') && p.gcp.link.startsWith('https://') && p.aws.read === '2026-12-20' && p.gcp.read === '2026-12-20')
  }
})

// Intent: each copy of a server is one machine, and the sum is written out the way the brief shows it
test('a server with 3 copies is 3 machines and the sum is written out', () => {
  const r = est([part('n1', 'server', { instances: 3 })]).rows[0]
  assert.equal(r.cells.aws.usd, 221.19)
  assert.equal(r.cells.aws.sum, '3 x $0.101 x 730 h = $221.19')
  assert.equal(r.cells.gcp.sum, '3 x $0.08048436 x 730 h = $176.26')
  assert.equal(r.cells.gcp.usd, 176.26)
  assert.match(r.size, /3 copies/)
})

test('autoscale is priced at the starting copies and says so', () => {
  const r = est([part('n1', 'server', { instances: 2, autoscale: true })]).rows[0]
  assert.match(r.size, /Autoscale is on: priced at the 2 starting copies/)
  assert.equal(r.cells.aws.usd, 147.46)
})

// Intent: the cache is sized from items x item size, rounded up to a node size (AWS) and a band (Google), and replicas mean Standard
test('a cache is sized from the working set and the item size', () => {
  const j = judge({ fn: { itemBytes: 1024 ** 3 / 1000000 * 1.5 } })
  const one = est([part('c', 'cache', { nodes: 1 })], j).rows[0]
  assert.match(one.size, /1,000,000 items = about 2 GiB/)
  assert.equal(one.cells.aws.product, 'ElastiCache, Valkey cache.t3.medium (3.09 GiB)')
  assert.equal(one.cells.gcp.product, 'Memorystore for Redis Basic M1')
  assert.equal(one.cells.gcp.sum, '2 GiB x $0.063 x 730 h = $91.98')
  assert.equal(one.cells.aws.sum, '1 x $0.068 x 730 h = $49.64')
  const two = est([part('c', 'cache', { nodes: 2 })], j).rows[0]
  assert.equal(two.cells.gcp.product, 'Memorystore for Redis Standard M1')
  assert.equal(two.cells.gcp.sum, '2 GiB x $0.11 x 730 h = $160.60')
  assert.equal(two.cells.aws.sum, '2 x $0.068 x 730 h = $99.28')
})

test('a bigger cache moves to the next AWS node and Google band, and one past the biggest is not priced', () => {
  const big = est([part('c', 'cache', { nodes: 2 })], judge({ fn: { itemBytes: 10 * 1024 ** 3 / 1000000 } })).rows[0]
  assert.equal(big.cells.aws.product, 'ElastiCache, Valkey cache.r7g.large (13.07 GiB)')
  assert.equal(big.cells.gcp.product, 'Memorystore for Redis Standard M2')
  assert.equal(big.cells.gcp.sum, '10 GiB x $0.07 x 730 h = $511.00')
  // one node of 7 GiB: only Basic M1 was read, so Standard is shown and the row says so
  const basic = est([part('c', 'cache', { nodes: 1 })], judge({ fn: { itemBytes: 7 * 1024 ** 3 / 1000000 } })).rows[0]
  assert.equal(basic.cells.gcp.product, 'Memorystore for Redis Standard M2')
  assert.match(basic.cells.gcp.note, /Basic price of this size not read/)
  const huge = est([part('c', 'cache', { nodes: 1 })], judge({ fn: { itemBytes: 40 * 1024 ** 3 / 1000000 } })).rows[0]
  assert.equal(huge.cells.aws.usd, null)
  assert.equal(huge.cells.gcp.usd, null)
  assert.match(huge.cells.gcp.note, /more than 35 GiB/)
})

// Intent: a missing size is said out loud and the smallest size is priced
test('a cache with no item size is priced at the smallest size and says so', () => {
  const r = est([part('c', 'cache', { nodes: 1 })]).rows[0]
  assert.match(r.size, new RegExp(UNKNOWN_SIZE))
  assert.match(r.size, /size of an item not known/)
  assert.equal(r.cells.aws.product, 'ElastiCache, Valkey cache.t3.medium (3.09 GiB)')
  assert.equal(r.cells.gcp.sum, '1 GiB x $0.063 x 730 h = $45.99')
  const noSet = est([part('c', 'cache', { nodes: 1 })], { traffic: { peakRps: 1 }, functions: [{ name: 'f' }] }).rows[0]
  assert.match(noSet.size, /working set not known/)
  assert.match(noSet.size, new RegExp(UNKNOWN_SIZE))
})

test('a database is one machine per primary and replica, with storage from the total data', () => {
  const j = judge({ top: { dataBytes: 500 * 1024 ** 3 } })
  const r = est([part('d', 'sql-database', { shards: 1, replicas: 1 })], j).rows[0]
  assert.equal(r.cells.aws.sum, '2 x $0.226 x 730 h + 1000 GB x $0.131 = $460.96')
  assert.equal(r.cells.aws.usd, 460.96)
  assert.equal(r.cells.gcp.sum, '2 x (2 x $0.0496 + 8 x $0.0084) x 730 h + 1000 GiB x $0.204 = $446.94')
  assert.match(r.size, /2 machines \(one shard, 1 replica each\)/)
  assert.match(r.size, /500 GB of data/)
  assert.doesNotMatch(r.size, new RegExp(UNKNOWN_SIZE))
})

test('a database with no data size is priced at 1 GB and says so', () => {
  const r = est([part('d', 'sql-database', { shards: 2, replicas: 0 })]).rows[0]
  assert.match(r.size, new RegExp(UNKNOWN_SIZE))
  assert.equal(r.cells.aws.sum, '2 x $0.226 x 730 h + 1 GB x $0.131 = $330.09')
})

test('a load balancer is charged by the hour and shows the measured load', () => {
  const r = est([part('lb', 'load-balancer')], judge(), { loads: [{ id: 'lb', load: 8000 }], mult: 2 }).rows[0]
  assert.equal(r.cells.aws.sum, '1 x $0.0239 x 730 h = $17.45')
  assert.equal(r.cells.gcp.sum, '1 x $0.025 x 730 h = $18.25')
  assert.match(r.size, /about 8,000 req\/s at 2x the peak/)
  assert.match(r.size, /not counted/)
  assert.doesNotMatch(est([part('lb', 'load-balancer')]).rows[0].size, /req\/s/)
})

// Intent: parts with no price are listed, never dropped and never priced; Azure is always "not read yet"; rows are biggest first and the total adds the priced ones
test('unpriced parts are listed last, Azure is empty, and the total adds the priced rows', () => {
  const res = est([part('q', 'queue', {}, 'Queue'), part('lb', 'load-balancer', {}, 'LB'), part('s', 'server', { instances: 3 }, 'Server')])
  assert.deepEqual(res.rows.map((r) => r.id), ['s', 'lb', 'q'])
  assert.equal(res.rows[2].priced, false)
  assert.equal(res.rows[2].size, NOT_PRICED)
  assert.equal(res.rows[2].cells.aws.usd, null)
  assert.equal(res.totals.aws, 238.64)
  assert.equal(res.totals.gcp, 194.51)
  assert.equal(res.totals.azure, null)
  for (const r of res.rows) assert.equal(r.cells.azure.usd, null)
  assert.equal(res.rows[0].cells.azure.note, 'not read yet')
})

test('a design with only unpriced parts has no total', () => {
  const res = est([part('q', 'queue')])
  assert.equal(res.totals.aws, null)
  assert.equal(res.totals.gcp, null)
})

// Intent: rupees show only when a rate is set
test('rupees show only with a rate', () => {
  assert.equal(rupees(100, null), null)
  assert.equal(rupees(100, undefined), null)
  assert.equal(rupees(100, 0), null)
  assert.equal(rupees(null, 83), null)
  assert.equal(rupees(100, 80), '₹8,000')
  assert.equal(rupees(1000, 80), '₹80,000')
  assert.equal(dollars(1234.5), '$1,234.50')
})

// Intent: parts come from the canvas with the block's defaults filled in; callers and outside services are left out
test('designParts fills defaults and leaves out callers and outside services', () => {
  const comps = { client: { role: 'source', props: [] }, server: { role: 'compute', props: [{ key: 'instances', default: 2 }, { key: 'autoscale', default: false }] }, 'aws-ec2': { role: 'compute', block: 'server', props: [{ key: 'instances', default: 2 }] }, ext: { role: 'sink', props: [] } }
  const catalog = {
    roleOf: (id) => comps[id].role,
    propsOf: (id) => comps[id].props,
    blockOf: (id) => comps[id].block || id,
    blockTitle: (id) => (id === 'server' ? 'Server' : id),
  }
  const doc = { nodes: [{ id: 'n1', component: 'client' }, { id: 'n2', component: 'aws-ec2', props: { instances: 5 } }, { id: 'n3', component: 'server' }, { id: 'n4', component: 'ext' }] }
  const parts = designParts(doc, catalog, new Map([['n2', 'Web box']]))
  assert.deepEqual(parts.map((p) => [p.id, p.name, p.block, p.kind, p.props.instances]), [['n2', 'Web box', 'server', 'Server', 5], ['n3', 'n3', 'server', 'Server', 2]])
})

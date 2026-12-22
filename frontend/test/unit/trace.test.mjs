// The pure reading of a run's trace (FRONTEND.md 7.2), used with the old judge's browser runner: each operation in words and each request's route. No browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import { describeEvent, requestsOf } from '../../src/problem/trace.js'

const trace = {
  steps: [
    { label: 'place_order("c1")', roots: [0, 1] },
    { label: 'expect {"status":"placed"}', roots: [1, 1] },
    { label: 'get_status("o1")', roots: [1, 2] },
  ],
  runs: [{ root: 1, kind: 'call', part: 'customer_service', fn: 'place_order', ok: true }, { root: 2, kind: 'call', part: 'customer_service', fn: 'get_status', ok: true }],
  events: [
    { root: 1, part: 'customer_service', fn: 'place_order', op: 'db_read', target: 'orders_db.Orders', dbOp: 'find_one', access: 'index' },
    { root: 1, part: 'customer_service', fn: 'place_order', op: 'db_write', target: 'orders_db.Orders', dbOp: 'insert' },
    { root: 1, part: 'customer_service', fn: 'place_order', op: 'publish', target: 'order_events' },
    { root: 2, part: 'customer_service', fn: 'get_status', op: 'cache_get', target: 'status_cache', hit: false },
    { root: 2, part: 'customer_service', fn: 'get_status', op: 'db_read', target: 'orders_db.Orders', dbOp: 'get', access: 'key' },
    { root: 2, part: 'customer_service', fn: 'get_status', op: 'cache_set', target: 'status_cache' },
    { root: 2, part: 'customer_service', fn: 'get_status', op: 'external', target: 'pay.charge' },
  ],
  dropped: 0,
}

// Intent: each operation is told in words with a mark, a lookup says how it found the rows, and the route lists every part once
test('trace requests name every operation and the route', () => {
  const [first] = requestsOf(trace, 0)
  assert.deepEqual(first.path, ['customer_service', 'orders_db', 'order_events'])
  assert.deepEqual(first.ops.map((o) => o.text), ['reads orders_db.Orders by index (find_one)', 'writes orders_db.Orders (insert)', 'publishes to order_events'])
  const [second] = requestsOf(trace, 2)
  assert.deepEqual(second.ops.map((o) => o.kind), ['miss', 'read', 'cache-write', 'external'])
  assert.deepEqual(second.path, ['customer_service', 'status_cache', 'orders_db', 'pay'])
  assert.equal(describeEvent({ op: 'cache_get', target: 'c', hit: true }).text, 'cache hit in c')
  assert.equal(describeEvent({ op: 'db_read', target: 's.T', access: 'scan' }).text, 'reads s.T by scanning every row')
  assert.match(describeEvent({ op: 'something_new', target: 'x' }).text, /something_new x/, 'an op this build does not know is still shown')
  assert.deepEqual(requestsOf(trace, 1), [], 'a step that only checks has no request')
})

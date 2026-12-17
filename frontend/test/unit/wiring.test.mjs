import test from 'node:test'
import assert from 'node:assert/strict'
import { buildLayout, wiringProblems } from '../../src/problem/wiring.js'
import { scan } from '../../src/problem/python-check.js'
import { buildCatalog } from '../../src/canvas/catalog.js'

const spec = (id, role) => ({ id, title: id, category: 'x', provider: null, block: null, role, props: [] })
const cat = buildCatalog({
  categories: [{ id: 'x', title: 'X' }],
  providers: [],
  components: [spec('client', 'source'), spec('server', 'compute'), spec('sql-database', 'store'), spec('cache', 'cache'), spec('queue', 'queue'), spec('load-balancer', 'proxy'), spec('external-service', 'sink')],
})
const doc = (rows, edges) => ({ v: 1, nodes: rows.map(([id, component, file]) => ({ id, component, pos: [0, 0, 0], ...(file ? { file } : {}) })), groups: [], edges: edges.map(([from, to]) => ({ from, to })) })
const check = (path, code, d, externals = ['push']) => wiringProblems({ path, calls: scan(code).calls, layout: buildLayout(d, cat), externals: new Set(externals) }).map((p) => p.message)

const base = doc(
  [['s', 'server', 'orders.py'], ['s2', 'server', 'billing.py'], ['d', 'sql-database', 'orders_db.py'], ['c', 'cache', 'hot.py'], ['q', 'queue', 'events.py'], ['lb', 'load-balancer'], ['x', 'external-service']],
  [['s', 'd'], ['s', 'c'], ['s', 'q'], ['q', 's2'], ['s', 'x'], ['s2', 'lb'], ['lb', 'd']],
)

test('a call along an arrow is fine, and so is one through a proxy', () => {
  assert.deepEqual(check('orders.py', 'db("orders_db")\ncache("hot")\npublish("events", 1)\nexternal("push")\n', base), [])
  // billing -> load balancer -> database: proxies do not stop a request
  assert.deepEqual(check('billing.py', 'db("orders_db")\n', base), [])
})

test('a call with no arrow says which arrow to draw', () => {
  assert.deepEqual(check('billing.py', 'cache("hot")\n', base), ['Draw an arrow from this part to hot.'])
  assert.deepEqual(check('orders.py', 'call("billing", "pay")\n', base), ['Draw an arrow from this part to billing.'])
})

test('a name nobody has, or of the wrong kind, is named as such', () => {
  assert.deepEqual(check('orders.py', 'db("missing")\n', base), ['No part on the canvas has the file missing.py.'])
  assert.deepEqual(check('orders.py', 'db("hot")\n', base), ['hot.py is not a schema (database) file.'])
  assert.deepEqual(check('orders.py', 'external("nope")\n', base), ['"nope" is not an outside service of this problem.'])
})

test('a service calling its own file needs no arrow, and a file with no part is not checked', () => {
  assert.deepEqual(check('orders.py', 'call("orders", "f")\n', base), [])
  assert.deepEqual(check('unattached.py', 'db("orders_db")\n', base), [])
})

test('@on needs an arrow from the topic to this part', () => {
  assert.deepEqual(check('billing.py', '@on("events")\ndef h(m): pass\n', base), [])
  assert.deepEqual(check('orders.py', '@on("events")\ndef h(m): pass\n', base), ['Draw an arrow from events to this part so it can listen.'])
})

test('parts sharing one file share their arrows', () => {
  const shared = doc([['a', 'server', 'svc.py'], ['b', 'server', 'svc.py'], ['d', 'sql-database', 'db.py']], [['b', 'd']])
  assert.deepEqual(check('svc.py', 'db("db")\n', shared), [])
})

test('external needs an outside service on the canvas and an arrow to one', () => {
  const none = doc([['s', 'server', 'a.py']], [])
  assert.deepEqual(check('a.py', 'external("push")\n', none), ['Add an external service part to the canvas to call it.'])
  const unwired = doc([['s', 'server', 'a.py'], ['x', 'external-service']], [])
  assert.deepEqual(check('a.py', 'external("push")\n', unwired), ['Draw an arrow from this part to the external service.'])
})

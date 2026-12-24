// Why: an arrow hidden under a part reads as two arrows, and a drag asks for the routes on every move
import './alias.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'

const { routes } = await import('../src/canvas/routes.js')
const { arrowAt, straight } = await import('../src/canvas/zones.js')

const node = (id, x, z) => ({ id, component: 'server', pos: [x, 0, z] })
const docOf = (nodes, ...edges) => ({ nodes, groups: [], edges: edges.map(([from, to]) => ({ from, to })) })
// on the border of a part's 6 by 3 box
const onBorder = ([x, z], n) => (Math.abs(Math.abs(x - n.pos[0]) - 3) < 1e-6 && Math.abs(z - n.pos[2]) <= 1.5 + 1e-6) || (Math.abs(Math.abs(z - n.pos[2]) - 1.5) < 1e-6 && Math.abs(x - n.pos[0]) <= 3 + 1e-6)
// whether any piece of a route goes through the part's own box, looked at in small steps
const through = (points, n) => points.slice(1).some(([x, z], i) => Array.from({ length: 101 }, (_, k) => k / 100).some((t) => {
  const [a, b] = points[i]
  return Math.abs(a + (x - a) * t - n.pos[0]) < 3 && Math.abs(b + (z - b) * t - n.pos[2]) < 1.5
}))

test('an arrow with a free way stays the straight line it was', () => {
  const nodes = [node('a', 0, 0), node('b', 20, 0), node('c', 10, 8)]
  assert.deepEqual(routes(docOf(nodes, ['a', 'b'])).get('a>b'), straight(nodes[0], nodes[1]))
})

test('an arrow goes round a box between, from border to border, and is pressed where it is drawn', () => {
  const nodes = [node('a', 0, 0), node('b', 10, 0), node('c', 20, 0)]
  const doc = docOf(nodes, ['a', 'c'])
  const points = routes(doc).get('a>c')
  assert.ok(points.length > 2)
  assert.ok(!through(points, nodes[1]))
  assert.ok(onBorder(points[0], nodes[0]))
  assert.ok(onBorder(points.at(-1), nodes[2]))
  const [x, z] = [0, 1].map((i) => (points[1][i] + points[2 % points.length][i]) / 2)
  assert.deepEqual(arrowAt(doc, [x, z], () => points), ['a', 'c'])
  assert.equal(arrowAt(doc, [x, z]), null)
})

test('the two arrows of a pair do not lie on each other', () => {
  const nodes = [node('a', 0, 0), node('b', 10, 0), node('c', 20, 0)]
  const found = routes(docOf(nodes, ['a', 'c'], ['c', 'a']))
  const inner = (name) => found.get(name).slice(1, -1).map(String)
  assert.ok(inner('a>c').every((p) => !inner('c>a').includes(p)))
})

// Why: a part shut in on all sides still needs its arrow
test('with no way round the line is straight', () => {
  const nodes = [node('a', 0, 0), node('b', 30, 0), node('l', -5, 0), node('r', 5, 0), node('u', 0, -2), node('d', 0, 2)]
  nodes.push(node('p', -5, -3), node('q', 5, -3), node('s', -5, 3), node('t', 5, 3))
  assert.deepEqual(routes(docOf(nodes, ['a', 'b'])).get('a>b'), straight(nodes[0], nodes[1]))
})

test('a part moved onto a kept way sends the arrow round it', () => {
  const nodes = [node('a', 0, 0), node('b', 10, 0), node('c', 20, 0)]
  const first = routes(docOf(nodes, ['a', 'c'])).get('a>c')
  const corner = first[1]
  const blocker = node('d', Math.round(corner[0]), Math.round(corner[1]))
  const next = routes(docOf([...nodes, blocker], ['a', 'c'])).get('a>c')
  assert.ok(!through(next, blocker))
  assert.ok(!through(next, nodes[1]))
})

test('a drawing with very many parts keeps straight lines', () => {
  const nodes = Array.from({ length: 81 }, (_, i) => node(`n${i}`, i * 10, 0))
  assert.deepEqual(routes(docOf(nodes, ['n0', 'n2'])).get('n0>n2'), straight(nodes[0], nodes[2]))
})

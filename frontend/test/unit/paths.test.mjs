import test from 'node:test'
import assert from 'node:assert/strict'
import { assetUrl, stripBase, withBase } from '../../src/paths.js'
import { matchRoute } from '../../src/router.js'
import { clipToBox, fitView, nodeAt, panBy, toWorld, zoomAt } from '../../src/canvas/geometry.js'

test('withBase prefixes app paths under the hosting base and leaves the root build alone', () => {
  assert.equal(withBase('/problems/x', '/p/renovate/'), '/p/renovate/problems/x')
  assert.equal(withBase('/', '/p/renovate/'), '/p/renovate/')
  assert.equal(withBase('/problems', '/'), '/problems')
})

test('stripBase reads a browser path back, and null means outside the base', () => {
  assert.equal(stripBase('/p/renovate/problems/x', '/p/renovate/'), '/problems/x')
  assert.equal(stripBase('/p/renovate/', '/p/renovate/'), '/')
  assert.equal(stripBase('/p/renovate', '/p/renovate/'), '/')
  assert.equal(stripBase('/p/renovatex', '/p/renovate/'), null)
  assert.equal(stripBase('/other', '/p/renovate/'), null)
  assert.equal(stripBase('/problems', '/'), '/problems')
})

test('routes: every page, slugs decoded, trailing slash tolerated, unknown is notfound', () => {
  assert.deepEqual(matchRoute('/'), { name: 'landing', params: {} })
  assert.deepEqual(matchRoute('/problems/'), { name: 'problems', params: {} })
  assert.deepEqual(matchRoute('/problems/restaurant-search'), { name: 'problem', params: { slug: 'restaurant-search' } })
  // the old address still matches, only to redirect (see router.test.mjs)
  assert.deepEqual(matchRoute('/articles/a%20b'), { name: 'legacyArticle', params: { slug: 'a b' } })
  assert.equal(matchRoute('/account').name, 'account')
  assert.equal(matchRoute('/problems/a/b').name, 'notfound')
  assert.equal(matchRoute('/nope').name, 'notfound')
  assert.equal(matchRoute(null).name, 'notfound')
})

test('geometry: toWorld and zoomAt keep the point under the pointer fixed', () => {
  const view = { target: [10, 0, -4], dist: 30, yaw: 0, pitch: 90 }
  const size = { w: 800, h: 600 }
  assert.deepEqual(toWorld(view, size, 400, 300), [10, -4])
  const [wx, wz] = toWorld(view, size, 123, 456)
  const zoomed = zoomAt(view, size, 123, 456, 0.5)
  const [ax, az] = toWorld(zoomed, size, 123, 456)
  assert.ok(Math.abs(ax - wx) < 1e-9 && Math.abs(az - wz) < 1e-9)
  assert.equal(zoomed.dist, 15)
  assert.equal(zoomAt(view, size, 0, 0, 1e9).dist, 1000)
  assert.equal(panBy(view, 20, 0).target[0], 9)
})

test('geometry: arrows end at the edge of a part, and hit tests find the top part', () => {
  assert.deepEqual(clipToBox(0, 0, 10, 0), [3, 0])
  assert.deepEqual(clipToBox(0, 0, 0, 10), [0, 1.5])
  const nodes = [{ id: 'a', pos: [0, 0, 0] }, { id: 'b', pos: [1, 0, 0] }]
  assert.equal(nodeAt(nodes, 0.5, 0).id, 'b')
  assert.equal(nodeAt(nodes, 50, 50), null)
  assert.equal(fitView({ nodes: [], groups: [] }, { w: 10, h: 10 }).dist, 30)
})

test('a malformed escape in the path is the not-found page, not an exception', () => {
  assert.equal(matchRoute('/problems/%E0').name, 'notfound')
  assert.equal(matchRoute('/articles/%').name, 'notfound')
  assert.equal(matchRoute('/problems/ok%20slug').params.slug, 'ok slug')
})

test('root-relative figure sources follow the hosting prefix; https ones do not', () => {
  assert.equal(assetUrl('/figures/url-shortener/numbers.svg', '/p/renovate/'), '/p/renovate/figures/url-shortener/numbers.svg')
  assert.equal(assetUrl('/figures/a.svg', '/'), '/figures/a.svg')
  assert.equal(assetUrl('https://example.com/a.png', '/p/renovate/'), 'https://example.com/a.png')
})

test('fitView: the whole drawing is shown, never closer than the default distance', () => {
  const size = { w: 800, h: 600 }
  const one = fitView({ nodes: [{ pos: [5, 0, 5] }], groups: [] }, size)
  assert.equal(one.dist, 30) // a single part is not blown up
  assert.deepEqual(one.target, [5, 0, 5])
  // 200 units wide needs a camera much farther away than the default, or the ends are off screen
  const wide = fitView({ nodes: [{ pos: [-100, 0, 0] }, { pos: [100, 0, 0] }], groups: [] }, size)
  assert.ok(wide.dist > 100, `dist ${wide.dist}`)
  const px = 600 / wide.dist
  assert.ok((206 * px) <= size.w, 'the drawing fits the width')
})

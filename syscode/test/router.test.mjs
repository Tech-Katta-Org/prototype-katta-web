import test from 'node:test'
import assert from 'node:assert/strict'
import { href, isPlainClick, parseRoute } from '../src/router.js'

// Why: deep links are answered by the host with the app, so this function alone decides what they show
test('parseRoute knows the pages under the base', () => {
  assert.deepEqual(parseRoute('/p/syscode/'), { page: 'home' })
  assert.deepEqual(parseRoute('/p/syscode'), { page: 'home' })
  assert.deepEqual(parseRoute('/p/syscode/problems'), { page: 'problems' })
  assert.deepEqual(parseRoute('/p/syscode/problems/'), { page: 'problems' })
  assert.deepEqual(parseRoute('/p/syscode/about'), { page: 'about' })
  assert.deepEqual(parseRoute('/p/syscode/plan'), { page: 'plan' })
  assert.deepEqual(parseRoute('/p/syscode/profile/'), { page: 'profile' })
  assert.deepEqual(parseRoute('/p/syscode/problems/url-shortener'), { page: 'problem', slug: 'url-shortener' })
})

// Why: a mistyped address must say so instead of showing a wrong page
test('parseRoute calls everything else not found', () => {
  for (const path of ['/', '/p/syscodex', '/p/renovate/plan', '/p/syscode/nope', '/p/syscode/about/x', '/p/syscode/problems/A_b', '/p/syscode/problems/a/b', '/p/syscode/plan/x', '/p/syscode//plan']) {
    assert.deepEqual(parseRoute(path), { page: 'notFound' }, path)
  }
})

// Why: a wrong base would send every link outside the site
test('href puts the base in front', () => {
  assert.equal(href('/'), '/p/syscode/')
  assert.equal(href('/profile?tab=notes'), '/p/syscode/profile?tab=notes')
})

// Why: open-in-new-tab and similar must stay with the browser
test('only a plain left click is taken over', () => {
  const click = { button: 0, defaultPrevented: false, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false }
  assert.equal(isPlainClick(click), true)
  for (const change of [{ button: 1 }, { defaultPrevented: true }, { metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }]) {
    assert.equal(isPlainClick({ ...click, ...change }), false)
  }
})

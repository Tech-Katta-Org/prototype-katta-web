import test from 'node:test'
import assert from 'node:assert/strict'
import { href, isPlainClick, parseRoute } from '../src/router.js'
import { BASE, pageBase } from '../src/base.js'

// Why: deep links are answered by the host with the app, so this function alone decides what they show
test('parseRoute knows the four pages under the base', () => {
  assert.deepEqual(parseRoute('/p/syscode/'), { page: 'problems' })
  assert.deepEqual(parseRoute('/p/syscode'), { page: 'problems' })
  assert.deepEqual(parseRoute('/p/syscode/plan'), { page: 'plan' })
  assert.deepEqual(parseRoute('/p/syscode/profile/'), { page: 'profile' })
  assert.deepEqual(parseRoute('/p/syscode/problems/url-shortener'), { page: 'problem', slug: 'url-shortener' })
})

// Why: a mistyped address must say so instead of showing a wrong page
test('parseRoute calls everything else not found', () => {
  for (const path of ['/', '/p/syscodex', '/p/renovate/plan', '/p/syscode/nope', '/p/syscode/problems', '/p/syscode/problems/', '/p/syscode/problems/A_b', '/p/syscode/problems/a/b', '/p/syscode/plan/x', '/p/syscode//plan']) {
    assert.deepEqual(parseRoute(path), { page: 'notFound' }, path)
  }
})

// Why: every card links to one of these addresses
test('parseRoute knows the learn pages', () => {
  for (const slug of ['system-design', 'aws']) {
    assert.deepEqual(parseRoute(`/p/syscode/learn/${slug}`), { page: 'learn', slug })
    assert.deepEqual(parseRoute(`/p/syscode/learn/${slug}/`), { page: 'learn', slug })
  }
})

// Why: only listed tracks have a page, and a built-in object name must not count as one
test('parseRoute calls other learn addresses not found', () => {
  for (const path of ['/p/syscode/learn', '/p/syscode/learn/', '/p/syscode/learn/oracle', '/p/syscode/learn/azure', '/p/syscode/learn/gcp', '/p/syscode/learn/AWS', '/p/syscode/learn/constructor', '/p/syscode/learn/aws/x', '/p/syscode/learn//aws']) {
    assert.deepEqual(parseRoute(path), { page: 'notFound' }, path)
  }
})

// Why: every row of the rail links to one of these, and the lessons that left must not answer any more
test('parseRoute knows an article of system design and nothing else at that depth', () => {
  assert.deepEqual(parseRoute('/p/syscode/learn/system-design/redis'), { page: 'learn', slug: 'system-design', lesson: 'redis' })
  for (const path of ['/learn/aws/redis', '/learn/system-design/nope', '/learn/system-design/constructor', '/learn/system-design/redis/x', '/learn/system-design/one-address']) {
    assert.deepEqual(parseRoute(`/p/syscode${path}`), { page: 'notFound' }, path)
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

// Why: the site's own domain has short addresses, and the old address must keep every shared link
test('the own domain has pages at its root, every other host under the old path', () => {
  assert.equal(pageBase('syscode.katta.cc'), '/')
  for (const host of ['prototype.katta.cc', 'localhost', undefined]) assert.equal(pageBase(host), BASE)
  assert.deepEqual(parseRoute('/', false, '/'), { page: 'problems' })
  assert.deepEqual(parseRoute('/plan', false, '/'), { page: 'plan' })
  assert.deepEqual(parseRoute('/problems/url-shortener/', false, '/'), { page: 'problem', slug: 'url-shortener' })
  assert.deepEqual(parseRoute('/nope', false, '/'), { page: 'notFound' })
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { href, isPlainClick, parseRoute } from '../src/router.js'

// Why: deep links are answered by the host with the app, so this function alone decides what they show
test('parseRoute knows the four pages under the base', () => {
  assert.deepEqual(parseRoute('/problems/'), { page: 'problems' })
  assert.deepEqual(parseRoute('/problems'), { page: 'problems' })
  assert.deepEqual(parseRoute('/plan'), { page: 'plan' })
  assert.deepEqual(parseRoute('/profile/'), { page: 'profile' })
  assert.deepEqual(parseRoute('/problems/url-shortener'), { page: 'problem', slug: 'url-shortener' })
})

// Why: a mistyped address must say so instead of showing a wrong page
test('parseRoute calls everything else not found', () => {
  for (const path of ['/', '/p/syscode/plan', '/p/renovate/plan', '/practice/url-shortener', '/nope', '/problems/A_b', '/problems/a/b', '/plan/x', '//plan']) {
    assert.deepEqual(parseRoute(path), { page: 'notFound' }, path)
  }
})

// Why: every card links to one of these addresses
test('parseRoute knows the four learn pages', () => {
  for (const slug of ['system-design', 'aws', 'azure', 'gcp']) {
    assert.deepEqual(parseRoute(`/learn/${slug}`), { page: 'learn', slug })
    assert.deepEqual(parseRoute(`/learn/${slug}/`), { page: 'learn', slug })
  }
})

// Why: only listed tracks have a page, and a built-in object name must not count as one
test('parseRoute calls other learn addresses not found', () => {
  for (const path of ['/learn', '/learn/', '/learn/oracle', '/learn/AWS', '/learn/constructor', '/learn/aws/x', '/learn//aws']) {
    assert.deepEqual(parseRoute(path), { page: 'notFound' }, path)
  }
})

// Why: a wrong base would send every link outside the site
test('href puts the base in front', () => {
  assert.equal(href('/'), '/problems')
  assert.equal(href('/profile?tab=notes'), '/profile?tab=notes')
})

// Why: open-in-new-tab and similar must stay with the browser
test('only a plain left click is taken over', () => {
  const click = { button: 0, defaultPrevented: false, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false }
  assert.equal(isPlainClick(click), true)
  for (const change of [{ button: 1 }, { defaultPrevented: true }, { metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }]) {
    assert.equal(isPlainClick({ ...click, ...change }), false)
  }
})

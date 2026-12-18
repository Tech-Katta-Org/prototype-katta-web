import test from 'node:test'
import assert from 'node:assert/strict'
import { matchRoute } from '../../src/router.js'
import { stripBase } from '../../src/paths.js'

// why: the route table is the app's whole address space; a wrong match blanks a page or hides it behind a 404
test('every page of FRONTEND.md 3.1 matches its address', () => {
  assert.deepEqual(matchRoute('/'), { name: 'landing', params: {} })
  assert.deepEqual(matchRoute('/home'), { name: 'dashboard', params: {} })
  assert.deepEqual(matchRoute('/problems'), { name: 'problems', params: {} })
  assert.deepEqual(matchRoute('/problems/order-status-updates'), { name: 'problem', params: { slug: 'order-status-updates' } })
  assert.deepEqual(matchRoute('/account'), { name: 'account', params: {} })
  assert.deepEqual(matchRoute('/profile'), { name: 'profile', params: {} })
  assert.equal(matchRoute('/profile/x').name, 'notfound')
})

// why: "/learn is Concepts", and pages must never branch on a missing section
test('/learn is the default section and /learn/:section names its own', () => {
  assert.deepEqual(matchRoute('/learn'), { name: 'learn', params: { section: 'concepts' } })
  assert.deepEqual(matchRoute('/learn/components'), { name: 'learn', params: { section: 'components' } })
  assert.deepEqual(matchRoute('/learn/interview-questions'), { name: 'learn', params: { section: 'interview-questions' } })
  assert.deepEqual(matchRoute('/learn/real-systems'), { name: 'learn', params: { section: 'real-systems' } })
})

test('a lesson carries its section and slug', () => {
  assert.deepEqual(matchRoute('/learn/concepts/caching'), { name: 'lesson', params: { section: 'concepts', slug: 'caching' } })
  assert.deepEqual(matchRoute('/learn/real-systems/a%20b'), { name: 'lesson', params: { section: 'real-systems', slug: 'a b' } })
})

// why: a made-up section must be a 404, not an empty list page that looks broken
test('an unknown section is the 404 page, for the list and for a lesson', () => {
  assert.equal(matchRoute('/learn/nonsense').name, 'notfound')
  assert.equal(matchRoute('/learn/nonsense/caching').name, 'notfound')
})

// why: links already shared (/articles...) must keep working, so they are matched (to redirect), not 404'd
test('the old /articles addresses match as legacy pages that redirect', () => {
  assert.deepEqual(matchRoute('/articles'), { name: 'legacyArticles', params: {} })
  assert.deepEqual(matchRoute('/articles/caching'), { name: 'legacyArticle', params: { slug: 'caching' } })
})

test('a trailing slash is the same page and "/" stays "/"', () => {
  assert.equal(matchRoute('/learn/').name, 'learn')
  assert.equal(matchRoute('/home/').name, 'dashboard')
  assert.equal(matchRoute('/').name, 'landing')
})

// why: a malformed escape throws inside decodeURIComponent; that must be a 404, never a blank app
test('unknown paths, bad escapes and addresses outside the base are the 404 page', () => {
  assert.equal(matchRoute('/nothing').name, 'notfound')
  assert.equal(matchRoute('/problems/%E0').name, 'notfound')
  assert.equal(matchRoute('/learn/concepts/%E0').name, 'notfound')
  assert.equal(matchRoute(null).name, 'notfound')
  assert.equal(matchRoute('/learn/concepts/a/b').name, 'notfound')
})

// why: the hosted build lives under /p/renovate/, and the new routes must match behind that prefix too
test('routes match behind the hosting prefix', () => {
  assert.deepEqual(matchRoute(stripBase('/p/renovate/learn/components', '/p/renovate/')), { name: 'learn', params: { section: 'components' } })
  assert.equal(matchRoute(stripBase('/p/renovate/', '/p/renovate/')).name, 'landing')
  assert.equal(matchRoute(stripBase('/learn', '/p/renovate/')).name, 'notfound')
})

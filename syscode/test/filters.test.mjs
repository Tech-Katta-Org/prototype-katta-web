import test from 'node:test'
import assert from 'node:assert/strict'
import { PROBLEMS } from '../src/data/problems.js'
import { GROUPS, PATH, nextInPlan } from '../src/plan/plan.js'
import { companyCounts, mentions } from '../src/problems/companies.js'
import { DEFAULTS, STATUSES, applyFilters, isPlain, parseFilters, statusesFor, toSearch, topicCounts } from '../src/problems/filters.js'

const list = [
  { slug: 'a', number: 1, title: 'Design Uber Eats search', difficulty: 'hard', topics: ['search'] },
  { slug: 'b', number: 2, title: 'Design an App Store', difficulty: 'easy', topics: ['cdn'] },
  { slug: 'c', number: 3, title: 'Design a paste bin', difficulty: 'medium', topics: ['cdn', 'search'] },
]
const data = { progress: { problems: { c: { status: 'attempted' } }, hldPassed: { b: 'x' } }, marks: new Set(['a']) }
const numbers = (patch) => applyFilters(list, { ...DEFAULTS, ...patch }, data).map((p) => p.number)

// Why: each control narrows or orders the list on its own and together
test('search, filters and sort', () => {
  assert.deepEqual(numbers({}), [1, 2, 3])
  assert.deepEqual(numbers({ q: ' 3. design a ' }), [3])
  assert.deepEqual(numbers({ diff: 'easy' }), [2])
  assert.deepEqual(numbers({ status: 'tried' }), [3])
  assert.deepEqual(numbers({ status: 'todo' }), [1])
  assert.deepEqual(numbers({ topic: 'cdn', status: 'solved' }), [2])
  assert.deepEqual(numbers({ company: 'Apple' }), [2])
  assert.deepEqual(numbers({ later: true }), [1])
  assert.deepEqual(numbers({ sort: 'title' }), [3, 2, 1])
  assert.deepEqual(numbers({ sort: 'difficulty' }), [2, 3, 1])
  assert.deepEqual(numbers({ q: 'zzz' }), [])
  assert.deepEqual(topicCounts(list), [['search', 2], ['cdn', 2]])
})

// Why: a reload, Back or a shared link must give the same view
test('the address holds the filters', () => {
  const filters = { q: 'url & more', topic: 'caching', company: 'Cash App', status: 'solved', diff: 'easy', sort: 'title', later: true }
  assert.deepEqual(parseFilters(toSearch(filters)), filters)
  assert.equal(toSearch(DEFAULTS), '')
  assert.deepEqual(parseFilters('?sort=x&status=y&diff=z&company=Nope&later=yes'), DEFAULTS)
  assert.equal(isPlain({ ...DEFAULTS, q: '  ' }), true)
  assert.equal(isPlain({ ...DEFAULTS, sort: 'title' }), false)
})

// Why: a name inside another word is not that company
test('companies are read from the titles', () => {
  assert.equal(mentions('Design Xbox', 'X'), false)
  assert.deepEqual(companyCounts(list), [['Apple', 1], ['Uber', 1]])
})

// Why: the order is part of the plan, and every number in it must exist
test('the study plan order', () => {
  assert.deepEqual(PATH, [3, 4, 5, 25, 69, 6, 7, 8, 27, 30, 10, 12])
  assert.deepEqual(GROUPS.map(([, n]) => n.length), [4, 4, 4])
  const known = new Set(PROBLEMS.map((p) => p.number))
  assert.ok(PATH.every((n) => known.has(n)))
  assert.equal(nextInPlan(new Set()), 3)
  assert.equal(nextInPlan(new Set([3, 4, 25])), 5)
  assert.equal(nextInPlan(new Set(PATH)), undefined)
})

// Why in this order: LLD once offered stays offered for the visit, so the hidden state is asked first
test('"LLD to do" exists only where LLD is offered', () => {
  assert.equal(parseFilters('?status=lld').status, '')
  assert.equal(statusesFor(false), STATUSES)
  assert.equal(parseFilters('?mode=lld&status=lld').status, 'lld')
  const passed = { ...data, progress: { ...data.progress, lldPassed: { b: 'x' } } }
  assert.deepEqual(applyFilters(list, { ...DEFAULTS, status: 'lld' }, passed).map((p) => p.number), [1, 3])
})

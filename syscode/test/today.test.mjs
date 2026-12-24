import test from 'node:test'
import assert from 'node:assert/strict'
import { localDate, shiftDay } from '../src/dates.js'
import { PROBLEMS } from '../src/data/problems.js'
import { todaysProblem } from '../src/today.js'

// Why: everyone must get every problem once per round, never the same one twice running
test('69 days give 69 different problems and then start again', () => {
  const days = Array.from({ length: 70 }, (_, i) => shiftDay('2026-12-20', i))
  const picks = days.map((day) => todaysProblem(PROBLEMS, day).number)
  assert.equal(new Set(picks.slice(0, 69)).size, 69)
  assert.equal(picks[69], picks[0])
  for (let i = 1; i < 70; i++) assert.notEqual(picks[i], picks[i - 1])
  // a length that shares a factor with the step still covers the whole list
  assert.equal(new Set(days.slice(0, 29).map((day) => todaysProblem(PROBLEMS.slice(0, 29), day))).size, 29)
})

// Why: the date is the visitor's own, one minute apart is two days
test('the local date changes at local midnight', () => {
  assert.equal(localDate(new Date(2026, 11, 31, 23, 59)), '2026-12-31')
  assert.equal(localDate(new Date(2027, 0, 1, 0, 0)), '2027-01-01')
})

// Why: an empty answer from a server must show an empty list, not freeze the page
test('an empty list has no problem of the day', () => assert.equal(todaysProblem([], '2026-12-24'), undefined))

import { dayNumber } from './dates.js'

// Why a big step: neighbouring days land far apart in the list, so they differ in number and level
const STEP = 29
const gcd = (a, b) => (b ? gcd(b, a % b) : a)

// Why pure and by date: everybody sees the same problem without a server, and each comes up once per full round
export function todaysProblem(list, day) {
  // an empty list has no problem of the day, and the loop below would never end
  if (!list.length) return undefined
  let step = STEP
  // a step sharing a factor with the length would skip problems
  while (gcd(step, list.length) !== 1) step++
  return list[(dayNumber(day) * step) % list.length]
}

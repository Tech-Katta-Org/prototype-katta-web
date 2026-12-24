// Why this order (31-SYSCODE-PLAN.md section 4): easy to hard, meeting caching, queues and transactions before the two hard ones
export const GROUPS = [
  ['Warm up', [3, 4, 5, 25]],
  ['Caches and queues', [69, 6, 7, 8]],
  ['Money, stock and seats', [27, 30, 10, 12]],
]
export const PATH = GROUPS.flatMap(([, numbers]) => numbers)

// Why: "Continue with N" and the done state come from the first one still unsolved
export const nextInPlan = (solved) => PATH.find((n) => !solved.has(n))

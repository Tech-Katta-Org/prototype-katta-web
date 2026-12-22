// The public data of one problem's code part ({ problem, lld, visible, demands }), or null for a problem with no lld/ folder.
// Why its own module and a dynamic import: the problem page asks only "is there a code part?", which must not load the judge.
export const loadLldData = (slug) => import('./vendor/lld-problems.js').then((m) => m.default[slug] ?? null)

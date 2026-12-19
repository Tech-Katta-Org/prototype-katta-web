// The judge core's design-only wiring rules for the page's own thread (K5 live path checks): the same layout, canvas naming and per-function profiles the
// HLD judge (JUDGE.md 5.7) uses, so the Description's Path column and Run can never disagree on whether a function reaches what it needs.
// Why a second entry and not core-entry.js: that one carries the Python host and the runner, which only the worker needs.
export { buildLayout } from '@katta/judge-core/parts.js'
export { hldCanvas, hldProfiles } from '@katta/judge-core/hld.js'
// K8 Estimate: the scale model itself (its own load spreading, capacity and busy rules), so the Description's estimate can never disagree with Run's scale tests
export { buildScale } from '@katta/judge-core/scale.js'
export { hitRatios } from '@katta/judge-core/profiles.js'
export { statusOf } from '@katta/judge-core/simModel.js'

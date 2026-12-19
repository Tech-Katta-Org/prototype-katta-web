// whatIf (K7): the "Try it" controls of the console. A what-if Run is an ordinary Run of the browser judge on a copy of the public judge file with the traffic
// scaled and, when a part is picked, one more chaos test that kills that part at the peak. Why a copy of the file and not new judge code: the core already
// reads the traffic from `traffic.peakRps` (scale.js) and already takes a chaos `kill` of a part by its id (timeline.js resolveTargets), so the what-if meets
// the very load, stress, failure and chaos rules a normal Run does, and the judge is untouched.

// the traffic choices, as multiples of the problem's peak. Why these three: the peak itself, the generic headroom figure (2 x) and a rush well past it (5 x)
export const MULTS = [1, 2, 5]

// Why the same timing and pass figures as the generic "a part dies at peak" test (generic.js CHAOS_DEFAULTS.partDies, CHAOS_AT): a what-if failure should be
// judged exactly as the hidden chaos test would judge it, so the reader learns what Submit will ask
const KILL_AT = 20
const KILL_FOR = 20
const KILL_PASS = { maxErrorRate: 0.01, recoverWithinS: 10 }

// the id of the added test; why fixed: the console and the goals rail find the what-if's own row by it
export const WHAT_IF_TEST = 'what-if-fail'

// is anything set? Why: with 1 x and no part failed, the controls ask for a normal Run, which must stay a normal Run (no label)
export const isWhatIf = (w) => !!w && ((w.mult && w.mult !== 1) || !!w.fail)

// "What-if: 2x peak, orders_db failed": the label every what-if result carries, so it is never mistaken for a normal Run
export const whatIfLabel = (w, failName) => {
  const bits = [`${w && w.mult ? w.mult : 1}x peak`]
  if (w && w.fail) bits.push(`${failName || w.fail} failed`)
  return `What-if: ${bits.join(', ')}`
}

// The judge file a what-if Run sends: a copy (the page's own file is never changed) with the peak scaled and, for a failed part, the kill test added to the
// visible tests. `failName` is the reader's name for that part, used in the test's title.
export const whatIfJudge = (judge, w, failName) => {
  if (!judge || !isWhatIf(w)) return judge
  const copy = { ...judge }
  if (judge.traffic && typeof judge.traffic.peakRps === 'number') copy.traffic = { ...judge.traffic, peakRps: judge.traffic.peakRps * (w.mult || 1) }
  if (w.fail && judge.tests && Array.isArray(judge.tests.visible)) {
    const kill = { id: WHAT_IF_TEST, title: `${whatIfLabel(w, failName)}: ${failName || w.fail} dies at the peak`, kind: 'chaos', group: 'problem', events: [{ at: KILL_AT, until: KILL_AT + KILL_FOR, kind: 'kill', target: w.fail }], pass: { ...KILL_PASS } }
    copy.tests = { ...judge.tests, visible: [...judge.tests.visible, kill] }
  }
  return copy
}

// The parts a reader can fail: every part on the canvas but the callers and outside services (they are the problem's, and the core never removes them).
// `roleOf(node)` gives a part's catalog role; `names` id -> the reader's name. Returns [{ id, name }] in canvas order.
const NOT_FAILABLE = new Set(['client', 'external', 'source', 'sink'])
export const failableParts = (doc, roleOf, names) =>
  ((doc && doc.nodes) || []).filter((n) => !NOT_FAILABLE.has(roleOf(n))).map((n) => ({ id: n.id, name: (names && names.get(n.id)) || n.id }))

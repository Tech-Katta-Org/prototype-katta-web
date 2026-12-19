// How a judge result is shown (FRONTEND.md 7.2, 5.5): the verdict colours, the stage row, the differing fields, the links, the scale figures, the canvas overlay and
// that nothing of a hidden test gets through. The results are the real ones the judge gave for the order-status calibration designs (test/fixtures).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { GOALS, goalOf, clipLog, failedRow, fieldLines, isUnexpectedUserError, lastPlace, drawnOverlay, overlayOf, placeOf, scaleBlocks, stagesOf, toneOf, visibleRows } from '../../src/problem/result.js'

const fixture = JSON.parse(readFileSync(new URL('../fixtures/judge-order-status.json', import.meta.url), 'utf8'))
const caseOf = (id) => fixture.cases.find((c) => c.id === id)
const docOf = (c) => ({ nodes: c.canvas.nodes, groups: c.canvas.groups, edges: c.canvas.edges })

// Intent: FRONTEND.md 7.2 fixes the colour of each verdict; this pins the whole table so a verdict cannot drift to another colour
test('every verdict has the colour the spec gives it', () => {
  for (const v of ['Accepted']) assert.equal(toneOf(v), 'ok')
  for (const v of ['Wrong Answer', 'Runtime Error', 'Time Limit Exceeded', 'Memory Limit Exceeded', 'Compile Error', 'Wiring Error']) assert.equal(toneOf(v), 'bad', v)
  for (const v of ["Doesn't Scale", 'Not Fault Tolerant']) assert.equal(toneOf(v), 'warn', v)
  for (const v of ['Judge Timeout', 'Judge Error']) assert.equal(toneOf(v), 'muted', v)
  assert.equal(toneOf('Design Checked'), 'info')
  assert.equal(toneOf('Something New'), 'muted', 'an unknown verdict must never look like success')
})

// Intent: the stage row says how far the design got, from the verdict and stage of the real results
test('the stage row follows how far the design got', () => {
  assert.deepEqual(stagesOf(caseOf('reference').expected), ['pass', 'pass', 'pass', 'pass'])
  assert.deepEqual(stagesOf(caseOf('state-on-an-imported-class').expected), ['fail', 'none', 'none', 'none'])
  assert.deepEqual(stagesOf(caseOf('missing-arrow').expected), ['pass', 'fail', 'none', 'none'])
  assert.deepEqual(stagesOf(caseOf('orders-in-a-python-dict').expected), ['pass', 'pass', 'fail', 'none'])
  assert.deepEqual(stagesOf(caseOf('one-database-no-replica').expected), ['pass', 'pass', 'pass', 'fail'])
  assert.deepEqual(stagesOf(caseOf('starting').expected), ['none', 'none', 'none', 'pass'], 'an HLD result reached no code stage, and its scale tests passed')
  assert.deepEqual(stagesOf({ verdict: 'Design Checked', stage: 'canvas' }), ['none', 'none', 'none', 'none'], 'an older stored Design Checked judged no stage')
})

// Intent: JUDGE.md 7.2, a hidden test shows its title and status only, whatever else the result carried
test('a hidden test keeps its title and status and nothing else', () => {
  const rows = visibleRows({
    results: [
      { id: 'h', title: 'Secret', hidden: true, status: 'failed', message: 'got 42', failure: { got: 42 }, log: 'x' },
      { id: 'v', title: 'Open', status: 'passed' },
    ],
  })
  assert.deepEqual(rows[0], { id: 'h', title: 'Secret', status: 'failed', hidden: true })
  assert.equal(failedRow({ results: [{ id: 'h', title: 'Secret', hidden: true, status: 'failed' }] }), null, 'a hidden failure is never the failed visible test')
})

// Intent: output against expected marks exactly the fields that differ, and a matcher ($str) is not called different on its own
test('the differing fields are highlighted on both sides', () => {
  const f = failedRow(caseOf('orders-in-a-python-dict').expected).failure
  const expected = fieldLines({ order_id: 'a', status: 'placed', seq: 1 }, { order_id: 'a', status: 'delivered', seq: 5 })
  assert.deepEqual(expected.map((l) => [l.key, l.differs]), [['order_id', false], ['status', true], ['seq', true]])
  assert.equal(fieldLines({ order_id: '$str' }, { order_id: 'abc' })[0].differs, false)
  assert.equal(fieldLines({ order_id: '$str' }, {})[0].differs, true, 'a missing field differs even against a matcher')
  assert.ok(fieldLines(f.got, f.expected).some((l) => l.differs))
})

// Intent: FRONTEND.md 7.2, an unexpected UserError is told in the judge's words, not as a diff of {"error": ...}
test('an unexpected UserError is recognised, an expected one is not', () => {
  assert.equal(isUnexpectedUserError(failedRow(caseOf('orders-in-a-python-dict').expected).failure), true)
  assert.equal(isUnexpectedUserError({ got: { error: 'x' }, expected: { error: 'y' } }), false)
  assert.equal(isUnexpectedUserError({ got: { status: 'x' }, expected: { status: 'y' } }), false)
})

// Intent: links to the reader's lines come from the traceback's last frame and from `at`, in either of the judge's shapes
test('places come from a traceback and from an at', () => {
  const f = failedRow(caseOf('state-through-an-alias').expected).failure
  assert.deepEqual(lastPlace(f.error.traceback), { file: 'customer_service.py', line: 21 })
  assert.deepEqual(placeOf(['a.py', 3]), { file: 'a.py', line: 3 })
  assert.deepEqual(placeOf({ file: 'a.py', line: 3 }), { file: 'a.py', line: 3 })
  assert.equal(placeOf(null), null)
})

// Intent: the log is cut at 64 KB like the server's, and the cut is said
test('a log over 64 KB is cut and says so', () => {
  assert.equal(clipLog('short'), 'short')
  const out = clipLog('x'.repeat(70000))
  assert.ok(out.length < 70000 && out.endsWith('(cut at 64 KB)'))
})

// Intent: Run shows the scale figures exactly and says they are an estimate; the blocks are found by kind
test('the scale tests are split by kind and carry exact figures on Run', () => {
  const r = caseOf('reference').expected
  assert.equal(r.scale.estimate, true)
  const b = scaleBlocks(r)
  assert.equal(b.load.length, 1)
  assert.equal(b.stress[0].headroom, 4.94)
  assert.equal(b.failure.length, 1)
  assert.ok(b.load[0].parts.every((p) => typeof p.busy === 'number'))
})

// Intent: FRONTEND.md 5.5, after a Run a healthy design is green with the load as the label, and a failed design's part glows coral
test('the overlay marks the failed part coral and the others by their load', () => {
  const ok = overlayOf(caseOf('reference').expected, docOf(caseOf('reference')))
  assert.equal(ok.nodes.api1.status, 'ok')
  assert.ok(Math.abs(ok.nodes.api1.utilisation - 0.192) < 1e-9)
  const bad = overlayOf(caseOf('state-through-an-alias').expected, docOf(caseOf('state-through-an-alias')))
  assert.equal(bad.nodes.api1.status, 'overloaded', 'the parts running the file where the code stopped')
  assert.equal(bad.nodes.api2.status, 'overloaded')
  assert.equal(bad.nodes.db, undefined)
})

// Intent: FRONTEND.md 7.2, a Wiring Error highlights the two parts and the missing arrow
test('a wiring error flags its two parts and the missing arrow', () => {
  const c = caseOf('missing-arrow')
  const o = overlayOf(c.expected, docOf(c))
  assert.equal(o.nodes.api1.status, 'overloaded')
  assert.equal(o.nodes.db.status, 'overloaded')
  assert.deepEqual(o.missing, [['api1', 'db']])
})

// Intent: a design that was only checked (parts not coded) draws no failure, and a result that names a part the canvas no longer has draws nothing for it
test('a design judged without code draws its measured load and no failure, and unknown parts are ignored', () => {
  const c = caseOf('starting')
  // the HLD judge ran the scale tests on the canvas (API JUDGE.md 5.7), so every part shows its load, and none is marked failed
  const nodes = overlayOf(c.expected, docOf(c)).nodes
  assert.ok(Object.keys(nodes).length > 0)
  for (const n of Object.values(nodes)) assert.equal(n.status, 'ok')
  const o = overlayOf({ verdict: "Doesn't Scale", stage: 'scale', parts: ['gone'], errors: [] }, { nodes: [{ id: 'a' }] })
  assert.deepEqual(o.nodes, {})
})

// Intent: a compile error shows on the parts that run the file it is in
test('a compile error flags the parts that run its file', () => {
  const c = caseOf('state-on-an-imported-class')
  const o = overlayOf(c.expected, docOf(c))
  assert.equal(o.nodes.api1.status, 'overloaded')
  assert.equal(o.nodes.cs1, undefined)
})

// Intent: FRONTEND.md 5.5, the Traffic view needs the peak load of every part from a Run that reached the scale step, and nothing earlier may offer it (the button stays disabled)
test('traffic figures exist only for a Run that has scale results', () => {
  const ok = caseOf('reference')
  const o = overlayOf(ok.expected, docOf(ok))
  assert.ok(Math.abs(o.traffic.nodes.db.utilisation - 0.202) < 1e-9)
  assert.equal(o.traffic.nodes.db.status, 'ok')
  for (const id of ['missing-arrow', 'state-on-an-imported-class']) {
    const c = caseOf(id)
    assert.equal(overlayOf(c.expected, docOf(c)).traffic, null, id)
  }
  assert.equal(overlayOf(null, { nodes: [] }).traffic, null)
  // a design judged without code is a Run with scale results too (API JUDGE.md 5.7), so it has traffic figures
  assert.notEqual(overlayOf(caseOf('starting').expected, docOf(caseOf('starting'))).traffic, null)
})

// Intent: the three load colours of the Traffic view (under 70 % green, 70-100 % amber, over coral), and a failed verdict must not hide a part's real load
test('traffic colours follow the load bands and ignore the verdict flags', () => {
  const result = { verdict: "Doesn't Scale", stage: 'scale', parts: ['b'], errors: [], scale: { tests: [{ kind: 'load', parts: [{ part: 'a', busy: 0.5 }, { part: 'b', busy: 0.85 }, { part: 'c', busy: 1.4 }] }] } }
  const o = overlayOf(result, { nodes: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] })
  assert.deepEqual(['a', 'b', 'c'].map((id) => o.traffic.nodes[id].status), ['ok', 'hot', 'overloaded'])
  assert.equal(o.nodes.b.status, 'overloaded', 'the verdict still flags the part it names')
  assert.equal(drawnOverlay(o, true).nodes.b.status, 'hot', 'Traffic swaps in the measured load')
  assert.equal(drawnOverlay(o, false), o)
  assert.equal(drawnOverlay(null, true), null)
  assert.equal(drawnOverlay({ nodes: {}, traffic: null }, true).traffic, null)
})

// Intent (K4): a failed design verdict says which requirement it breaks, chosen by where it failed; a pass or a code-judged result says nothing extra
test('goalOf names the requirement a failed design breaks', () => {
  assert.equal(goalOf({ hld: true, verdict: 'Design Error', stage: 'design' }), GOALS.wiring)
  assert.equal(goalOf({ hld: true, verdict: "Doesn't Scale", stage: 'scale' }), GOALS.scale)
  assert.equal(goalOf({ hld: true, verdict: 'Not Fault Tolerant', stage: 'scale' }), GOALS.fault)
  assert.equal(goalOf({ hld: true, verdict: 'Design Accepted', stage: 'scale' }), null)
  assert.equal(goalOf({ verdict: "Doesn't Scale", stage: 'scale' }), null, 'only the design judge')
  assert.equal(goalOf({ hld: true, verdict: 'Judge Error', stage: 'judge' }), null)
  assert.equal(goalOf(null), null)
})

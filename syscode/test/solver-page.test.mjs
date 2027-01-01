// Why this file: the page faults that independent solvers met on nearly every problem, each held by a test
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { canUse, importsOf, sqlRefusals } from '../dev/can-use.mjs'
import { findApi } from '../dev/data.mjs'
import { holdsOf } from '../dev/statements.mjs'
import './alias.mjs'
import './jsx.mjs'

const { createEditor, partRef } = await import('../src/canvas/editor.js')
const { catalog } = await import('../src/canvas/catalog.js')
const { CanUse } = await import('../src/code/CanUse.jsx')
const { countText, skipReason, skipShort, stampText } = await import('../src/code/results/words.js')
const { GateLine } = await import('../src/code/GateLine.jsx')
const { holdLines } = await import('../src/problem/statement.js')
const { numberLines } = await import('../src/problem/sheet.js')
const { headroomWords, titleOf } = await import('../src/problem/results.js')
const { addAt } = await import('../src/canvas/actions.js')
const { capLines } = await import('../src/problem/sheet.js')
const { WORKER_MAX } = await import('../src/problem/statement.js')
const { sizeFields } = await import('../src/canvas/Card.jsx')
const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')

// Why: a part left selected drew arrows from itself when the reader meant to pick both ends
test('Connect from the toolbar takes its source from the first click, not from the selection', () => {
  const doc = { v: 1, nodes: ['server', 'load-balancer', 'sql-database'].map((component, i) => ({ id: `n${i + 1}`, component, pos: [i * 4, 0, 0], props: {} })), edges: [], groups: [] }
  const editor = createEditor({ workspace: { doc, version: 1 }, catalog, callers: [], save: async () => ({ version: 2 }), timers: { setTimeout: () => 0, clearTimeout: () => {} } })
  editor.select(partRef('n3'))
  editor.startConnect()
  editor.connectPress('n1')
  editor.connectPress('n2')
  assert.deepEqual(editor.getState().doc.edges.map((e) => [e.from, e.to]), [['n1', 'n2']])
  // the button itself passes no part
  assert.match(read('canvas/editor.js'), /toggleConnect = .*startConnect\(null, true\)/)
})

// Why: the check behind the line reads only the status and the shape, so the line may claim no more
test('a sent request claims the form of its answer only', () => {
  const text = read('code/results/Send.jsx')
  assert.match(text, /The form of the answer is right\. Rules are checked by Run\./)
  assert.doesNotMatch(text, /Matches the description/)
})

// Why: a count that leaves skipped tests out changes between Runs, and a skip without a reason looks broken
test('skipped tests are counted apart and say why', () => {
  const result = (statuses) => ({ results: statuses.map((status) => ({ status })) })
  assert.equal(countText(result(['pass', 'pass', 'skip'])), '2 passed, 1 skipped')
  assert.equal(countText(result(['pass', 'fail'])), '1 passed, 1 failed')
  assert.equal(countText(result(['skip'])), '1 skipped')
  const reason = skipReason({ title: 'Caches are emptied', summary: 'Caches are emptied: your design has no cache' })
  assert.equal(reason, 'your design has no cache')
  assert.equal(skipShort(reason), 'no cache')
  assert.equal(skipReason({ title: 'Hidden', summary: 'Hidden' }), '')
  assert.equal(stampText('Run', null), '')
  assert.match(stampText('Run', { n: 2, at: 0 }), /^Run 2 at \d\d:\d\d:\d\d$/)
})

// Why: each of these cost solvers a Run to find out, and the lists must be the judge's own
test('the lists of what can be used are read from the judge', () => {
  const { imports, sql, kv } = canUse(findApi())
  for (const name of ['json', 'uuid', 'datetime', 'urllib.parse']) assert.ok(imports.includes(name), name)
  for (const name of ['os', 'logging', 'katta', '__future__']) assert.ok(!imports.includes(name), name)
  const all = sql.join('\n')
  for (const words of [/FOR SHARE/, /COLLATE/, /arrays/, /recursive queries/, /READ COMMITTED/, /strftime\(\)/]) assert.match(all, words)
  assert.doesNotMatch(all, /[{}]/)
  assert.deepEqual([kv.itemKb, kv.transactions, kv.calls.length], [400, false, 5])
  // a source that changed its shape stops the build
  assert.throws(() => importsOf(''), /can-use/)
  assert.throws(() => sqlRefusals({ lex: '', schema: '', statement: '' }), /can-use/)
})

// Why: a part added after server.py was edited must bring its calls without "Reset file", which loses the code
test('the panel shows the calls of the drawing and only the lists of its parts, closed', () => {
  const limits = canUse(findApi())
  const draw = (blocks, lines) => renderToStaticMarkup(createElement(CanUse, { limits, blocks, calls: [{ path: 'a', name: 'server.py', lines }] }))
  const sql = draw(['server', 'sql-database'], ['from katta import sql'])
  assert.match(sql, /<details class="canuse"><summary>What you can use<\/summary>/)
  assert.match(sql, /from katta import sql/)
  assert.match(sql, /SQL that is not available/)
  assert.doesNotMatch(sql, /Key-value store/)
  const kv = draw(['server', 'key-value-store'], [])
  assert.match(kv, /at most (<!-- -->)?400(<!-- -->)? KB/)
  assert.match(kv, /No arrow leaves this part yet/)
  assert.doesNotMatch(kv, /SQL that is not available/)
})

// Why: the page said nothing of 2 times the peak before a failed Run, and its numbers must be the judge's with the problem's own settings
test('the constraints say what the design must hold, from the judge', () => {
  const generic = { tests: [{ id: 'H-G08', params: { multiplier: 3 } }, { id: 'H-G09', params: { min_multiplier: 2 } }, { id: 'H-G12', params: {} }, { id: 'H-G13', params: {} }] }
  assert.deepEqual(holdsOf(generic, {}), { headroom: 2, rush: 3, part: true, zone: true })
  assert.deepEqual(holdsOf(generic, { generic: { 'H-G08': { settings: { multiplier: 2.5 } }, 'H-G13': { skip: true } } }), { headroom: 2, rush: 2.5, part: true, zone: false })
  assert.throws(() => holdsOf({ tests: [] }, {}), /H-G09/)
  const lines = holdLines(holdsOf(generic, {}))
  assert.match(lines.join('\n'), /Room to grow: nothing may fill up below 2 × the peak\.\nRush hour, a separate check: at 3 × the peak/)
  assert.match(lines[2], /one copy of any part .* any one zone/)
  const description = { endpoints: [], traffic: { peakRps: 1 }, data: { entities: [] }, holds: holdsOf(generic, {}) }
  assert.ok(numberLines(description).includes(lines[0]))
})

// Why: a check named like its stage read as two rows of one name
test('the headroom check has a name of its own', () => {
  assert.equal(titleOf({ id: 'H-G09', title: 'Headroom' }), 'Room to grow')
  assert.equal(titleOf({ id: 'H-G11', title: 'Data growth' }), 'Data growth')
})

// Why: a result panel that grew by itself moved the parts under the pointer and cut off the selected part's settings
test('a verdict changes no panel height', () => {
  const page = read('pages/Problem.jsx')
  assert.match(page, /'--y': layout\.y/)
  assert.doesNotMatch(page, /GROWN_Y/)
})

// Why: the reason of a failure was closed and two equal results looked the same; "Accepted" now stands for every test, hidden ones too
test('the HLD result opens its first failed check, stamps the Run and says an Accepted passed all tests', async () => {
  const { Verdict } = await import('../src/problem/Verdict.jsx')
  const problem = { slug: 'url-shortener', number: 1, description: { callers: [] } }
  const draw = (kind, verdict, tests) => {
    const result = { verdict, verdictTitle: 'Design Error', mode: kind, tests, designErrors: [], parts: [], endpoints: [], warnings: [] }
    return renderToStaticMarkup(createElement(Verdict, { problem, judging: { outcome: { kind, result, sent: '{"parts":[],"arrows":[]}', stamp: { n: 3, at: 0 } }, verdicts: 1, stale: false }, onShow() {} }))
  }
  const row = (id, status) => ({ id, title: id, stage: 'load', status })
  const failed = draw('run', 'design_error', [row('a', 'pass'), row('b', 'fail'), row('c', 'fail')])
  assert.equal(failed.match(/<details open="">/g).length, 1)
  assert.ok(failed.indexOf('<details open="">') < failed.indexOf('<b>b</b>'))
  assert.match(failed, /Run (<!-- -->)?3(<!-- -->)? at/)
  assert.doesNotMatch(failed, /Hidden tests did not run/)
  const accepted = draw('submit', 'design_accepted', [])
  assert.doesNotMatch(accepted, /Hidden tests did not run/)
  assert.match(accepted, /Passed all tests\./)
})

// Why: joining some pairs by itself and not others left drawings half wired, and which half depended on what was selected
test('adding a part draws no arrow and says so, and a new part is saved at once', () => {
  const waits = []
  const editor = createEditor({ workspace: { doc: { v: 1, nodes: [], edges: [], groups: [] }, version: 1 }, catalog, callers: [], save: async () => ({ version: 2 }), timers: { setTimeout: (_, ms) => waits.push(ms), clearTimeout: () => {} } })
  addAt(editor, 'server')
  editor.select(partRef('n1'))
  addAt(editor, 'sql-database')
  assert.deepEqual(editor.getState().doc.edges, [])
  assert.match(editor.getState().drew, /^Added SQL database\. Nothing is connected to it: press Connect/)
  assert.equal(waits.at(-1), 0)
})

// Why: "Not saved" over a save that was only waiting read as lost work
test('a waiting save is not called failed, and a failed one is', async () => {
  let run
  const editor = createEditor({ workspace: { doc: { v: 1, nodes: [], edges: [], groups: [] }, version: 1 }, catalog, callers: [], save: async () => { throw new Error('full') }, timers: { setTimeout: (fn) => (run = fn), clearTimeout: () => {} } })
  addAt(editor, 'server')
  assert.deepEqual([editor.getState().status, editor.getState().failed], ['unsaved', false])
  await run()
  assert.deepEqual([editor.getState().status, editor.getState().failed], ['unsaved', true])
  assert.match(read('canvas/Canvas.jsx'), /status === 'unsaved' && failed/)
})

// Why: one press of Connect drew one line, and wiring a design took a press for each
test('Connect stays on for several lines until it is stopped', () => {
  const doc = { v: 1, nodes: ['load-balancer', 'server', 'sql-database'].map((component, i) => ({ id: `n${i + 1}`, component, pos: [i * 4, 0, 0], props: {} })), edges: [], groups: [] }
  const editor = createEditor({ workspace: { doc, version: 1 }, catalog, callers: [], save: async () => ({ version: 2 }), timers: { setTimeout: () => 0, clearTimeout: () => {} } })
  editor.startConnect(null, true)
  for (const id of ['n1', 'n2', 'n2', 'n3']) editor.connectPress(id)
  assert.equal(editor.getState().doc.edges.length, 2)
  assert.deepEqual([editor.getState().connecting.from, editor.getState().selected], [null, null])
  editor.stopConnect()
  assert.equal(editor.getState().connecting, null)
  // the list of keys closes by itself
  assert.match(read('canvas/Canvas.jsx'), /addEventListener\('pointerdown', away, true\)[\s\S]*setHelp\(false\), \[parts\]/)
})

// Why: solvers pressed + two hundred times, took "Nodes: 42" for another limit than the panel's, and built workers no code judge takes
test('a size says it can be typed, and the limits use the panel words and both judges numbers', () => {
  assert.match(read('canvas/Card.jsx'), /title=\{`Type a number from/)
  const lines = capLines({ copies: 5468, replicas: 5, nodes: 102, shards: 2200, parts: 30 })
  assert.ok(lines.includes('Copies of a background worker: 1,000'))
  assert.ok(lines.includes('Shards (SQL, document), Partitions (key-value, event stream), Nodes (wide-column, search index): 2,200'))
  assert.equal(sizeFields({ component: 'worker', props: {} }, { copies: 5468 }).find((f) => f.def.key === 'instances').max, WORKER_MAX)
})

// Why: "holds about 1.3 x" named no part, so the solver grew the wrong one
test('a failed Room to grow names the part that fills first and how busy it is', () => {
  const result = (test) => ({ tests: [{ id: 'H-G09', ...test }] })
  assert.equal(headroomWords(result({ status: 'fail', details: { data: { part: 'n3', breakingMultiplier: 1.3, required: 2 } } }), 'Holds 1.3 ×.'), 'Holds 1.3 ×. n3 fills first: about 154 % busy at 2 × the peak.')
  assert.equal(headroomWords(result({ status: 'fail', details: null, summary: 'Headroom: failed. The first part to break is n3' }), ''), 'n3 fills first: over 100 % busy at 2 × the peak.')
  assert.equal(headroomWords(result({ status: 'pass', details: { data: { part: 'n3', breakingMultiplier: 3 } } }), 'ok'), 'ok')
})

// Why: nothing said how a counter gets its new value back, or how much a SQL shard can hold
test('the key-value list says how update_item returns values', () => {
  const { kv } = canUse(findApi())
  assert.ok(kv.returns.includes('ALL_NEW'))
  assert.match(renderToStaticMarkup(createElement(CanUse, { limits: canUse(findApi()), blocks: ['key-value-store'], calls: [] })), /ReturnValues=&quot;UPDATED_NEW&quot;/)
})

// Why: a changed size locked the code with no warning, and coming back took a trip to the drawing
test('a changed drawing is warned of, and the gate offers one press that checks it and comes back', () => {
  assert.match(read('canvas/Card.jsx'), /locks && <p[^>]*>After a change here, LLD needs the drawing to pass HLD again/)
  const screen = read('code/CodeScreen.jsx')
  assert.match(screen, /Submit HLD and come back/)
  assert.match(screen, /if \(passed\) setPasses\(\(n\) => n \+ 1\)\n {4}else onHld\(\)/)
  assert.match(read('pages/Problem.jsx'), /resubmit=\{judging\.submit\}/)
  const line = renderToStaticMarkup(createElement(GateLine, { gate: { message: 'Your design changed', unpassed: true }, onHld() {}, onResubmit() {} }))
  assert.match(line, /Submit HLD and come back/)
})

// Why: ten solvers sized their first design by guessing what one copy can do, which only a part already on the canvas said
test('Limits per part says what one of each part can do, from the judge numbers', async () => {
  const { rateLines } = await import('../src/problem/sheet.js')
  const { default: description } = await import('../src/data/statements/url-shortener.js')
  const lines = rateLines(description.unitRates, (block) => catalog.byId.get(block)?.title ?? block)
  const each = description.unitRates.server[0].value.toLocaleString('en-US')
  // Why its start alone: the judge may give a server more limits after this one
  assert.ok(lines.some((line) => line.startsWith(`${catalog.byId.get('server').title}. One instance: about ${each} requests a second (estimate)`)), lines.join('\n'))
  // Why: a limit without words would show the judge's own name for it, such as "network gbps"
  assert.doesNotMatch(lines.join('\n'), /gbps|mb s /)
  assert.equal(lines.length, Object.keys(description.unitRates).length)
  assert.match(read('problem/Sheet.jsx'), /rateLines\(description\.unitRates/)
})

// Why: the card covered the parts on the right, so a click meant to end an arrow did nothing and said nothing
test('the settings card is away while an arrow is drawn, and back after', async () => {
  const { Card } = await import('../src/canvas/Card.jsx')
  const nodes = ['server', 'sql-database'].map((component, i) => ({ id: `n${i + 1}`, component, pos: [i * 4, 0, 0], props: {} }))
  const doc = { v: 1, nodes, edges: [{ from: 'n1', to: 'n2' }], groups: [] }
  // an arrow's card: a part's card loads a service's words, which a server render cannot
  const draw = (connecting) => renderToStaticMarkup(createElement(Card, { editor: {}, state: { doc, selected: { kind: 'arrow', id: 'n1>n2' }, connecting }, words: { catalog, callers: [], endpoints: [] }, problem: { caps: {} } }))
  assert.match(draw(null), /Reverse/)
  assert.equal(draw({ from: null, keep: true }), '')
  assert.equal(draw({ from: 'n1' }), '')
})

// Why: an old verdict left on screen after a change read as the verdict of the drawing now there
test('a result of a changed drawing says so', () => {
  assert.match(read('problem/Verdict.jsx'), /judging\.stale && <p className="stale">Your design changed after this result\./)
  assert.match(read('judge/useJudging.js'), /design !== state\.outcome\.sent/)
})

// Why: a solver sized the origin for a CDN that LLD then did not have, as nothing said its rules are the reader's to write
test('the settings of a CDN say that LLD caches nothing until cdn.yaml has rules', () => {
  assert.match(read('canvas/Card.jsx'), /block === 'cdn' && problem\.sheet && <p[^>]*>In LLD it caches nothing until you write its rules in cdn\.yaml\./)
})

// Why: whether input past a limit must be answered was guessed, problem by problem
test('the constraints say that requests stay inside the limits', async () => {
  const { INSIDE_LIMITS, constraints } = await import('../src/problem/statement.js')
  const { default: description } = await import('../src/data/statements/url-shortener.js')
  assert.equal(constraints(description).filter((line) => line === INSIDE_LIMITS).length, 1)
  assert.match(read('problem/Sheet.jsx'), /<li>\{INSIDE_LIMITS\}<\/li>/)
})

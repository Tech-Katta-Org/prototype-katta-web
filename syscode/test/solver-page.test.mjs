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
const { holdLines } = await import('../src/problem/statement.js')
const { numberLines } = await import('../src/problem/sheet.js')
const { titleOf } = await import('../src/problem/results.js')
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
  assert.match(read('canvas/Canvas.jsx'), /editor\.startConnect\(\)/)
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

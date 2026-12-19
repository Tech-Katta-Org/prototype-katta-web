// lldLayout: the code screen's layout rules (FRONTEND.md 6.4): the stored layout, the strip's buttons, resize limits, the "can call" line, the Errors list
// and the file tree's rows and keys. Pure, so no browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LLD_LAYOUT, LLD_LAYOUT_KEY, PANEL, SIDE, canCall, flattenTree, lldErrors, matchFiles, allFiles, nudgeSize, parseLldLayout, serializeLldLayout, setPanelHeight, setPanelOpen, setWidth, tabParts, toggleView, treeKey, treeNodes } from '../../src/problem/lldLayout.js'
import { LAYOUT_KEY } from '../../src/problem/layout.js'
import { buildLayout } from '../../src/problem/wiring.js'

// the canvas of the url-shortener drawing: callers -> load balancer -> two servers; the first reaches a cache and a database, the second the database
const node = (id, component, file) => ({ id, component, pos: [0, 0, 0], ...(file ? { file } : {}) })
const doc = {
  nodes: [node('c1', 'client'), node('lb', 'load-balancer'), node('s1', 'server', 'link_server.py'), node('s2', 'server', 'write_server.py'), node('ca', 'cache', 'link_cache.py'), node('db', 'sql-database', 'link_db.py')],
  edges: [['c1', 'lb'], ['lb', 's1'], ['lb', 's2'], ['s1', 'ca'], ['s1', 'db'], ['s2', 'db']].map(([from, to]) => ({ from, to })),
}
const KINDS = { server: 'service', cache: 'cache', 'sql-database': 'schema' }
const catalog = { fileKind: (c) => KINDS[c] || null, roleOf: (c) => (c === 'load-balancer' ? 'proxy' : 'compute'), blockOf: (c) => c, byId: new Map() }

// ---------- the stored layout ----------

// why: the first visit shows the Files view, 15 rem wide, and the panel folded to its tab row
test('the defaults: Files open at 15 rem, the Problem view wider, the panel closed', () => {
  assert.equal(DEFAULT_LLD_LAYOUT.view, 'files')
  assert.equal(DEFAULT_LLD_LAYOUT.open, true)
  assert.equal(DEFAULT_LLD_LAYOUT.widths.files, 15)
  assert.ok(DEFAULT_LLD_LAYOUT.widths.problem > 20)
  assert.equal(DEFAULT_LLD_LAYOUT.panel.open, false)
})

// why: the HLD screen's saved layout must stay exactly as it was, so the code screen has a key of its own
test('the code screen keeps its layout under its own key, not the design screen\'s', () => {
  assert.equal(LLD_LAYOUT_KEY, 'tk-lld-layout')
  assert.equal(LAYOUT_KEY, 'tk-layout')
})

test('a layout survives a save and a read', () => {
  const l = { view: 'problem', open: false, widths: { files: 18, problem: 30 }, panel: { open: true, h: 14 } }
  assert.deepEqual(parseLldLayout(serializeLldLayout(l)), l)
})

// why: a hand edit or an older shape must never crash the page or leave a view with no size
test('garbage reads as the defaults, field by field, and sizes stay in their limits', () => {
  for (const raw of [null, '', 'x', '[]', '5', '{"view":"nope","open":3,"widths":{"files":"a"},"panel":7}']) assert.deepEqual(parseLldLayout(raw), DEFAULT_LLD_LAYOUT)
  const l = parseLldLayout('{"widths":{"files":999,"problem":-3},"panel":{"h":0}}')
  assert.equal(l.widths.files, SIDE.files.max)
  assert.equal(l.widths.problem, SIDE.problem.min)
  assert.equal(l.panel.h, PANEL.min)
})

// ---------- the strip, the sizes ----------

test('the open view\'s button closes the sidebar; the other one shows its view', () => {
  const a = toggleView(DEFAULT_LLD_LAYOUT, 'files')
  assert.equal(a.open, false)
  const b = toggleView(a, 'files')
  assert.deepEqual([b.open, b.view], [true, 'files'])
  const c = toggleView(b, 'problem')
  assert.deepEqual([c.open, c.view], [true, 'problem'])
  assert.equal(toggleView(toggleView(c, 'files'), 'problem').open, true)
})

// why: each view remembers its own width
test('a width belongs to its view and stays inside the limits', () => {
  const a = setWidth(DEFAULT_LLD_LAYOUT, 'problem', 30)
  assert.equal(a.widths.problem, 30)
  assert.equal(a.widths.files, 15)
  assert.equal(setWidth(a, 'files', 1).widths.files, SIDE.files.min)
  assert.equal(setWidth(a, 'files', 99).widths.files, SIDE.files.max)
  assert.equal(setWidth(a, 'problem', 30), a)
})

test('the panel opens, closes and keeps its height inside the limits', () => {
  const a = setPanelOpen(DEFAULT_LLD_LAYOUT, true)
  assert.equal(a.panel.open, true)
  assert.equal(setPanelOpen(a, true), a)
  assert.equal(setPanelHeight(a, 100).panel.h, PANEL.max)
  assert.equal(setPanelHeight(a, 0).panel.h, PANEL.min)
})

test('arrows nudge a size by a rem, Home and End go to the limits, other keys do nothing', () => {
  const lim = SIDE.files
  assert.equal(nudgeSize(15, 'ArrowRight', lim, 'ArrowRight', 'ArrowLeft'), 16)
  assert.equal(nudgeSize(15, 'ArrowLeft', lim, 'ArrowRight', 'ArrowLeft'), 14)
  assert.equal(nudgeSize(lim.max, 'ArrowRight', lim, 'ArrowRight', 'ArrowLeft'), lim.max)
  assert.equal(nudgeSize(15, 'Home', lim, 'ArrowRight', 'ArrowLeft'), lim.min)
  assert.equal(nudgeSize(15, 'End', lim, 'ArrowRight', 'ArrowLeft'), lim.max)
  assert.equal(nudgeSize(15, 'a', lim, 'ArrowRight', 'ArrowLeft'), null)
})

// ---------- can call ----------

// why: the line must say what the arrows say, so it reads them through wiring.js and passes the load balancer
test('"can call" lists the files the arrows reach, not the file itself or parts with no file', () => {
  const layout = buildLayout(doc, catalog)
  assert.deepEqual(canCall(layout, 'link_server.py'), ['link_cache', 'link_db'])
  assert.deepEqual(canCall(layout, 'write_server.py'), ['link_db'])
  assert.deepEqual(canCall(layout, 'link_db.py'), [])
  assert.deepEqual(canCall(layout, 'unknown.py'), [])
})

// ---------- errors ----------

test('the Errors list holds every problem of every file with file and line, errors and warnings in order', () => {
  const files = { files: { 'link_server.py': 'from katta import cache\ndef a(:\n    cache("write_server")\n', 'write_server.py': 'x = 1\n', 'link_db.py': 'def broken(\n' } }
  const list = lldErrors({ files, doc, catalog, judge: null })
  assert.ok(list.length >= 3)
  assert.ok(list.every((e) => typeof e.path === 'string' && e.line >= 1 && typeof e.message === 'string'))
  assert.ok(list.some((e) => e.path === 'link_db.py' && e.severity === 'error'))
  const mine = list.filter((e) => e.path === 'link_server.py')
  assert.deepEqual(mine.map((e) => e.line), [...mine.map((e) => e.line)].sort((a, b) => a - b))
  assert.ok(mine.some((e) => e.severity === 'warning' && /write_server/.test(e.message)))
  assert.deepEqual(lldErrors({ files: { files: { 'write_server.py': 'x = 1\n' } }, doc, catalog, judge: null }), [])
})

// ---------- tabs ----------

test('a tab shows the folder beside the file name when there is one', () => {
  assert.deepEqual(tabParts('link_server.py'), { folder: '', name: 'link_server.py' })
  assert.deepEqual(tabParts('link_server/routes.py'), { folder: 'link_server', name: 'routes.py' })
})

// ---------- the tree ----------

const ep = (name) => ({ name, method: 'GET', path: `/${name}` })
const view = {
  files: [
    { path: 'link_server.py', kind: 'service', parts: [doc.nodes[2]], endpoints: [{ ep: ep('open'), path: 'link_server.py', line: 3, written: true, present: true }] },
    { path: 'link_cache.py', kind: 'cache', parts: [doc.nodes[4]], endpoints: [] },
  ],
  noCode: [doc.nodes[1]],
  endpoints: [{ ep: ep('stray'), unreached: true }],
  unused: ['old.py'],
}
const names = new Map(doc.nodes.map((n) => [n.id, n.id]))

test('the tree has a row per file with its endpoints, no part without code, and the two groups', () => {
  const rows = flattenTree(treeNodes(view, names), new Set())
  assert.deepEqual(rows.map((r) => r.id), ['part:s1', 'file:link_server.py', 'ep:link_server.py:open', 'part:ca', 'file:link_cache.py', 'group:lost', 'lost:stray', 'group:unused', 'file:old.py'])
  assert.deepEqual(rows.map((r) => r.level), [1, 2, 3, 1, 2, 1, 2, 1, 2])
  assert.deepEqual([rows[0].count, rows[0].fileKind, rows[0].label], [1, 'service', 's1'])
  assert.ok(!rows.some((r) => /lb/.test(r.id)))
  assert.deepEqual([rows[0].setSize, rows[0].posInSet, rows[3].posInSet], [4, 1, 2])
})

// why: a row can be a folder holding files, so a later job with real folders only changes the paths
test('a path with a folder makes a folder row holding its files, open by default; a closed one hides them', () => {
  const v = { ...view, files: [{ path: 'link_server/routes.py', kind: 'service', parts: [doc.nodes[2]], endpoints: [] }, { path: 'link_server/helpers.py', kind: 'service', parts: [doc.nodes[2]], endpoints: [] }], endpoints: [], unused: [] }
  const nodes = treeNodes(v, names)
  const open = flattenTree(nodes, new Set())
  assert.deepEqual(open.map((r) => [r.id, r.level, r.expanded]), [['part:s1', 1, true], ['dir:s1:link_server', 2, true], ['file:link_server/routes.py', 3, undefined], ['file:link_server/helpers.py', 3, undefined]])
  assert.deepEqual(flattenTree(nodes, new Set(['dir:s1:link_server'])).map((r) => r.id), ['part:s1', 'dir:s1:link_server'])
  assert.equal(open[2].label, 'routes.py')
  assert.equal(open[0].count, 2)
})

test('the arrow keys, Home, End and Enter move through the tree', () => {
  const rows = flattenTree(treeNodes(view, names), new Set())
  assert.equal(treeKey(rows, 0, 'ArrowDown').index, 1)
  assert.equal(treeKey(rows, 0, 'ArrowUp').index, 0)
  assert.equal(treeKey(rows, 3, 'End').index, rows.length - 1)
  assert.equal(treeKey(rows, rows.length - 1, 'ArrowDown').index, rows.length - 1)
  assert.equal(treeKey(rows, 4, 'Home').index, 0)
  assert.equal(treeKey(rows, 2, 'Enter').activate, true)
  assert.equal(treeKey(rows, 2, 'x').index, 2)
})

test('Right opens a closed folder or enters an open one; Left closes it or goes to its parent', () => {
  const closed = flattenTree(treeNodes(view, names), new Set(['part:s1']))
  assert.equal(treeKey(closed, 0, 'ArrowRight').toggle, 'open')
  const rows = flattenTree(treeNodes(view, names), new Set())
  assert.equal(treeKey(rows, 0, 'ArrowRight').index, 1)
  assert.equal(treeKey(rows, 0, 'ArrowLeft').toggle, 'close')
  assert.equal(treeKey(rows, 1, 'ArrowLeft').toggle, 'close')
  assert.equal(treeKey(rows, 2, 'ArrowLeft').index, 1)
  assert.equal(treeKey(rows, 2, 'ArrowRight').toggle, null)
  assert.equal(treeKey(rows, 8, 'ArrowLeft').index, 7)
  assert.equal(treeKey([], 0, 'ArrowDown').index, 0)
})

// why: the "Go to file" box is for long lists, and it finds a file by any part of its path
test('Go to file matches any part of a path, ignoring case, and nothing for an empty box', () => {
  assert.equal(allFiles(view).length, 3)
  assert.deepEqual(matchFiles(view, 'CACHE').map((f) => f.path), ['link_cache.py'])
  assert.deepEqual(matchFiles(view, '.py').length, 3)
  assert.deepEqual(matchFiles(view, '  '), [])
})

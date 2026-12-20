// What a first-time reader meets in the editor (first-user test, pain 3): code is kept as written, the reset icon asks and says what it did, and the code
// screen never opens on "No file open". Pure rules, no browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { KEEP_TEXT_AS_WRITTEN, blockInsertOptions, isInsertedBlock } from '../../src/problem/monacoBits.js'
import { RESET_ASK, RESET_DONE, resetTemplate } from '../../src/problem/files.js'
import { firstFileToOpen } from '../../src/problem/lld.js'

// why: Monaco's default indents each new line again on top of the code's own, so inserted code slid right
test('the editor keeps text as written: no re-indent, no format on paste or on typing', () => {
  assert.deepEqual({ ...KEEP_TEXT_AS_WRITTEN }, { autoIndent: 'keep', autoIndentOnPaste: false, formatOnPaste: false, formatOnType: false })
  // the options reach the editor (a test cannot start Monaco, so the source is read)
  assert.match(readFileSync(new URL('../../src/problem/MonacoEditor.jsx', import.meta.url), 'utf8'), /\.\.\.KEEP_TEXT_AS_WRITTEN/)
})

// why: one slip on the icon must not cost a reader their work without a word
test('the reset icon asks with the agreed words and says what it did', () => {
  assert.equal(RESET_ASK, 'Replace this file with its starting code? Your text is kept in Undo.')
  assert.match(RESET_DONE, /^Replaced with the starting code\./)
})

// why: a helper file has no template, so it resets to empty and not to a service template
test('reset puts back the kind\'s template, and nothing for a helper file', () => {
  const judge = { templates: { service: 'from katta import call\n' } }
  const doc = { nodes: [{ id: 's', file: 'api/routes.py' }] }
  assert.equal(resetTemplate(doc, 'api/routes.py', 'service', judge), 'from katta import call\n')
  // api/codes.py is in a used folder and no part runs it: a helper
  assert.equal(resetTemplate(doc, 'api/codes.py', 'service', judge), '')
  assert.equal(resetTemplate(doc, 'api/routes.py', 'service', null), '')
})

// why: the first thing on the code screen must be code
test('the first file to open: a server with an endpoint, else a server, else any file', () => {
  const f = (path, kind, n = 0) => ({ path, kind, endpoints: new Array(n).fill({}) })
  assert.equal(firstFileToOpen({ files: [f('db/tables.py', 'schema'), f('a/routes.py', 'service'), f('b/routes.py', 'service', 2)] }), 'b/routes.py')
  assert.equal(firstFileToOpen({ files: [f('db/tables.py', 'schema'), f('a/routes.py', 'service')] }), 'a/routes.py')
  assert.equal(firstFileToOpen({ files: [f('db/tables.py', 'schema')] }), 'db/tables.py')
  assert.equal(firstFileToOpen({ files: [] }), null)
  assert.equal(firstFileToOpen(null), null)
})

// why: one Enter key must still keep the line above's indentation (a person typing), but several lines arriving at once carry their own
test('a block of lines typed in at once is told from one key', () => {
  assert.equal(isInsertedBlock('def f():\n    return 1\n'), true)
  assert.equal(isInsertedBlock('\n'), false)
  assert.equal(isInsertedBlock('a'), false)
  assert.equal(isInsertedBlock('one line, no break'), false)
  assert.equal(isInsertedBlock(undefined), false)
  assert.match(readFileSync(new URL('../../src/problem/MonacoEditor.jsx', import.meta.url), 'utf8'), /onWillType[\s\S]*isInsertedBlock/)
})

// why: the options put back must be exactly the ones the editor starts with, or typing would change after the first block
test('the block switch turns indentation off and puts back exactly the options the editor starts with', () => {
  assert.deepEqual(blockInsertOptions(true), { autoIndent: 'none', emptySelectionClipboard: false })
  assert.deepEqual(blockInsertOptions(false), { autoIndent: KEEP_TEXT_AS_WRITTEN.autoIndent, emptySelectionClipboard: true })
})

// why: an autosave, a server load or a rename replaces the text from outside too, and must not pull the cursor away; only Reset and Format ask for the focus
test('the editors take the focus back only when the page raises focusSignal', () => {
  const read = (f) => readFileSync(new URL(`../../src/problem/${f}`, import.meta.url), 'utf8')
  for (const f of ['MonacoEditor.jsx', 'Editor.jsx']) assert.match(read(f), /focusSignal === seenFocus\.current\) return/, f)
  const pane = read('FilePane.jsx')
  assert.equal((pane.match(/setFocusSignal\(/g) || []).length, 2, 'Reset and Format only')
})

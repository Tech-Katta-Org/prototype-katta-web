// What a first-time reader meets in the editor (first-user test, pain 3): code is kept as written. Pure rules, no browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { KEEP_TEXT_AS_WRITTEN, blockInsertOptions, isInsertedBlock } from '../../src/problem/monacoBits.js'

// why: Monaco's default indents each new line again on top of the code's own, so inserted code slid right
test('the editor keeps text as written: no re-indent, no format on paste or on typing', () => {
  assert.deepEqual({ ...KEEP_TEXT_AS_WRITTEN }, { autoIndent: 'keep', autoIndentOnPaste: false, formatOnPaste: false, formatOnType: false })
  // the options reach the editor (a test cannot start Monaco, so the source is read)
  assert.match(readFileSync(new URL('../../src/problem/MonacoEditor.jsx', import.meta.url), 'utf8'), /\.\.\.KEEP_TEXT_AS_WRITTEN/)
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

// why: an autosave, a server load or a rename replaces the text from outside too, and must not pull the cursor away; only the page's focusSignal asks for the focus
test('the editors take the focus back only when the page raises focusSignal', () => {
  const read = (f) => readFileSync(new URL(`../../src/problem/${f}`, import.meta.url), 'utf8')
  for (const f of ['MonacoEditor.jsx', 'Editor.jsx']) assert.match(read(f), /focusSignal === seenFocus\.current\) return/, f)
})

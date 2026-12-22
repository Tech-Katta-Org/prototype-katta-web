import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { completionInfo, completionSource } from '../../src/problem/completions.js'
import { contextBefore, pickEditor, replaceText, themeFromVars, toHex, toMarkers, toSuggestions } from '../../src/problem/monacoBits.js'

test('which editor: Monaco only on the LLD screen, on a laptop, without Vim', () => {
  assert.equal(pickEditor({ wantsMonaco: true, phone: false, vim: false }), 'monaco')
  assert.equal(pickEditor({ wantsMonaco: true, phone: true, vim: false }), 'codemirror')
  assert.equal(pickEditor({ wantsMonaco: true, phone: false, vim: true }), 'codemirror')
  // the Solution tab and "Code each part" files never ask for it
  assert.equal(pickEditor({ wantsMonaco: false, phone: false, vim: false }), 'codemirror')
})

test('the screens that ask for Monaco are the LLD screen only, and Monaco is reached through one lazy import', () => {
  const read = (f) => readFileSync(new URL(`../../src/problem/${f}`, import.meta.url), 'utf8')
  assert.match(read('../judge2/lld/LldScreen.jsx'), /<CodeEditor [^>]*\bmonaco\b/)
  assert.doesNotMatch(read('ProblemPage.jsx'), /<(FilePane|CodeEditor) [^>]*\bmonaco\b/)
  const importers = ['FilePane.jsx', '../judge2/lld/LldScreen.jsx', 'ProblemPage.jsx', 'Editor.jsx'].filter((f) => /monaco-editor|monacoCore/.test(read(f)))
  assert.deepEqual(importers, [])
  assert.match(read('FilePane.jsx'), /lazy\(\(\) => import\('\.\/MonacoEditor\.jsx'\)/)
})

test('a diagnostic becomes a one-based marker, clamped to the text', () => {
  const [m] = toMarkers('def f():\n    x = (', [{ line: 2, col: 8, end: 9, message: 'open (', severity: 'error' }])
  assert.deepEqual(m, { startLineNumber: 2, endLineNumber: 2, startColumn: 9, endColumn: 10, message: 'open (', severity: 8 })
  const [w] = toMarkers('abc', [{ line: 1, col: 0, end: 99, message: 'w', severity: 'warning' }])
  assert.equal(w.severity, 4)
  assert.deepEqual([w.startColumn, w.endColumn], [1, 4])
  // an empty range is one character wide, and a stale line is dropped
  const [z] = toMarkers('abcd', [{ line: 1, col: 2, end: 2, message: 'z', severity: 'error' }])
  assert.deepEqual([z.startColumn, z.endColumn], [3, 4])
  assert.deepEqual(toMarkers('abc', [{ line: 5, col: 0, end: 1, message: 'gone', severity: 'error' }, { line: 0, col: 0, end: 1, message: 'zero', severity: 'error' }]), [])
})

const info = completionInfo({ judge: { types: { Status: {} }, functions: [{ name: 'get_status' }], externals: [{ name: 'push', doc: 'send(id)' }] }, parts: [{ kind: 'schema', path: 'orders_db.py' }], defined: ['helper'] })

test('the one completion source answers a Monaco-style line context', () => {
  const r = completionSource(info, contextBefore('    raise HTTPE', false))
  assert.equal(r.from, '    raise '.length)
  assert.ok(r.options.some((o) => o.label === 'HTTPException'))
  assert.equal(completionSource(info, contextBefore('    ', false)), null)
  const s = completionSource(info, contextBefore('x = db("or', false))
  assert.deepEqual(s.options.map((o) => o.label), ['orders_db'])
})

test('source results become Monaco suggestions over the typed word, in the source order', () => {
  const r = completionSource(info, contextBefore('    raise HTTPE', false))
  const items = toSuggestions(r, 7, '    raise HTTPE'.length + 1)
  const http = items.find((i) => i.insertText === 'HTTPException')
  assert.deepEqual(http.range, { startLineNumber: 7, endLineNumber: 7, startColumn: 11, endColumn: 16 })
  assert.equal(http.kind, 5)
  assert.equal(http.label.label, 'HTTPException')
  assert.ok(items[0].sortText < items[1].sortText)
  assert.deepEqual(toSuggestions(null, 1, 1), [])
  // names with a detail show it beside the label; names without keep a plain label
  const kw = toSuggestions({ from: 0, options: [{ label: 'def', type: 'keyword' }] }, 1, 1)[0]
  assert.equal(kw.label, 'def')
  assert.equal(kw.kind, 17)
})

test('colours: hex, rgb and rgba become Monaco hex, alpha replaceable, junk is null', () => {
  assert.equal(toHex('#FFF'), '#ffffff')
  assert.equal(toHex(' #1B1A22 '), '#1b1a22')
  assert.equal(toHex('rgba(27, 26, 34, .1)'), '#1b1a221a')
  assert.equal(toHex('#3DB5FF', 0.35), '#3db5ff59')
  assert.equal(toHex('#3DB5FF', 1), '#3db5ff')
  assert.equal(toHex('var(--x)'), null)
})

test('the theme takes the site colours, follows dark, and leaves unreadable slots to Monaco', () => {
  const vars = { '--ide-bg': '#FFFFFF', '--ide-ink': '#1B1A22', '--ide-mute': '#5C5869', '--ide-gutter': '#F6F5F8', '--ide-line': 'rgba(27, 26, 34, .1)', '--sky': '#3DB5FF', '--ide-kw': '#7E3FC2' }
  const light = themeFromVars(vars, false)
  assert.equal(light.base, 'vs')
  assert.equal(light.colors['editor.background'], '#ffffff')
  assert.equal(light.colors['editorWidget.border'], '#1b1a221a')
  assert.ok(!('editorError.foreground' in light.colors))
  assert.equal(themeFromVars(vars, true).base, 'vs-dark')
  assert.ok(light.rules.some((r) => r.token === 'comment' && r.fontStyle === 'italic'))
})

// Why (first-user test): main.py is read only, Monaco drops an edit on a read-only editor, and the screen stayed on "Making main.py..." after the text came
test('text from the page reaches a read-only editor as well as a writable one', () => {
  for (const readOnly of [false, true]) {
    let text = '# Making main.py...'
    const model = { getFullModelRange: () => null, setValue: (v) => { text = v } }
    // as Monaco's editor: executeEdits is refused, with false, while the editor is read only
    const ed = { pushUndoStop: () => {}, executeEdits: (_, [edit]) => !readOnly && ((text = edit.text), true) }
    replaceText(ed, model, 'the file')
    assert.equal(text, 'the file', `read only: ${readOnly}`)
  }
})

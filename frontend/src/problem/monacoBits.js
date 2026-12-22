// monacoBits: the pure parts of the Monaco editor, so they are tests without a browser (FRONTEND.md 6.3): which editor a screen gets, the page's diagnostics as
// Monaco markers, a CodeMirror-shaped completion context for the one completion source, and that source's result as Monaco suggestions.

// Which editor the LLD screen draws. Monaco only where the screen asks for it and the device is not a phone (Monaco does not support mobile browsers);
// Vim keys exist only in CodeMirror, so asking for Vim picks CodeMirror on a laptop too.
export const pickEditor = ({ wantsMonaco, phone, vim }) => (wantsMonaco && !phone && !vim ? 'monaco' : 'codemirror')

// The editor options that decide what happens to code that is typed in, inserted or pasted (first-user test, pain 3). Why: Monaco's default re-indents each new
// line on top of the code's own indentation, so inserted code slid to the right ("unexpected indent"). 'keep' copies the line above and nothing more; nothing
// is formatted on paste or on typing, so the text in the editor is exactly the text that was put there.
export const KEEP_TEXT_AS_WRITTEN = Object.freeze({ autoIndent: 'keep', autoIndentOnPaste: false, formatOnPaste: false, formatOnType: false })

// Whether a piece of typed-in text is a block of code arriving in one go (a script or an input method inserting several lines) and not one key. Why: 'keep' copies
// the indentation of the line above after each line break, which is what a person typing wants, but a block that carries its own indentation then gets it twice
// and slides right line by line. While such a block goes in, the editor adds none of its own (MonacoEditor.jsx switches 'keep' off for that one insert).
// The options that switch the editor's own indentation off for one block, and back. Why `emptySelectionClipboard` rides along: Monaco rebuilds the cursor's settings
// only when certain options change, and `autoIndent` is not one of them, so by itself the switch would be read by nobody. The copy-line-when-nothing-is-selected
// option is, and it is set to its own default again straight after, so nothing the reader can see or use changes.
export const blockInsertOptions = (during) => ({ autoIndent: during ? 'none' : KEEP_TEXT_AS_WRITTEN.autoIndent, emptySelectionClipboard: !during })
export const isInsertedBlock = (text) => typeof text === 'string' && text.length > 1 && text.includes('\n')

// The page's new text put into the editor as one edit, so Undo brings the old one back. Why the second way: Monaco does nothing and answers false on a
// read-only editor, which left main.py on "Making main.py..." after its text had arrived, until the file was opened again. A read-only file has no undo to keep
export const replaceText = (ed, model, value) => {
  // an undo stop on each side, so one Undo undoes exactly this replacement and not the typing before it
  ed.pushUndoStop()
  const done = ed.executeEdits('page', [{ range: model.getFullModelRange(), text: value }])
  ed.pushUndoStop()
  if (!done) model.setValue(value)
}

// Where a diagnostic of the page ({ line, col, end, message, severity }) sits, in Monaco's 1-based lines and columns. `lines` are the text lines; a stale
// diagnostic (the text changed since it was computed) is clamped or dropped so setModelMarkers is never given a range outside the text.
export const toMarker = (lines, d) => {
  if (d.line < 1 || d.line > lines.length) return null
  const len = lines[d.line - 1].length
  const from = Math.min(d.col, len)
  const to = Math.max(from, Math.min(d.end, len))
  return {
    startLineNumber: d.line,
    endLineNumber: d.line,
    startColumn: from + 1,
    // at least one character wide, or the squiggle cannot be seen
    endColumn: (to === from ? Math.min(from + 1, len) : to) + 1,
    message: d.message,
    // Monaco's MarkerSeverity: Warning 4, Error 8
    severity: d.severity === 'error' ? 8 : 4,
  }
}
export const toMarkers = (text, diagnostics) => {
  const lines = text.split('\n')
  return diagnostics.map((d) => toMarker(lines, d)).filter(Boolean)
}

// What completions.js's source reads of CodeMirror's CompletionContext (matchBefore and explicit), over the text of the cursor's line before the cursor.
export const contextBefore = (before, explicit) => ({
  explicit,
  matchBefore: (re) => {
    const m = new RegExp(`(?:${re.source})$`).exec(before)
    return m ? { from: m.index, to: before.length, text: m[0] } : null
  },
})

// CodeMirror's completion types as Monaco's CompletionItemKind numbers (Function 1, Variable 4, Class 5, Keyword 17)
const KIND = { function: 1, variable: 4, class: 5, keyword: 17 }

// The source's result ({ from, options }) as Monaco suggestions on one line; `from` is a 0-based column of that line, `column` the cursor's 1-based one.
export const toSuggestions = (result, lineNumber, column) => {
  if (!result) return []
  const range = { startLineNumber: lineNumber, endLineNumber: lineNumber, startColumn: result.from + 1, endColumn: column }
  return result.options.map((o, i) => ({
    label: o.detail ? { label: o.label, description: o.detail } : o.label,
    kind: KIND[o.type] ?? KIND.variable,
    insertText: o.label,
    range,
    // the source lists its own names first (SDK, then contract, then words); Monaco sorts by this text, so the order the source chose stays
    sortText: String(i).padStart(4, '0'),
    filterText: o.label,
  }))
}

// A CSS colour (#rgb, #rrggbb or rgb()/rgba()) as Monaco wants it, #rrggbb or #rrggbbaa; `alpha` (0 to 1) replaces the colour's own when given. Null when it
// is not a colour this can read, so the caller keeps Monaco's own default for that slot.
export const toHex = (css, alpha) => {
  const s = String(css || '').trim()
  let r, g, b, a = 1
  let m = /^#([0-9a-f]{3})$/i.exec(s)
  if (m) [r, g, b] = [...m[1]].map((c) => parseInt(c + c, 16))
  else if ((m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(s))) {
    r = parseInt(m[1].slice(0, 2), 16)
    g = parseInt(m[1].slice(2, 4), 16)
    b = parseInt(m[1].slice(4, 6), 16)
    if (m[2]) a = parseInt(m[2], 16) / 255
  } else if ((m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/i.exec(s))) {
    ;[r, g, b] = [m[1], m[2], m[3]].map(Number)
    if (m[4] !== undefined) a = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : Number(m[4])
  } else return null
  const h = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
  const out = alpha === undefined ? a : alpha
  return `#${h(r)}${h(g)}${h(b)}${out >= 1 ? '' : h(out * 255)}`
}

// Monaco's theme from the site's own colours. `v` is the CSS values by name (the --ide-* set, --sky, --alert, --warn-fill); `dark` picks Monaco's base theme, which
// fills every slot not named here. Same colours as the CodeMirror editor, so the two cannot look like different products.
export const themeFromVars = (v, dark) => {
  const c = (name, alpha) => toHex(v[name], alpha)
  const colors = {
    'editor.background': c('--ide-bg'),
    'editor.foreground': c('--ide-ink'),
    'editorLineNumber.foreground': c('--ide-mute'),
    'editorLineNumber.activeForeground': c('--ide-ink'),
    'editorGutter.background': c('--ide-gutter'),
    'editor.lineHighlightBackground': c('--ide-ink', 0.06),
    'editor.lineHighlightBorder': '#00000000',
    'editor.selectionBackground': c('--sky', 0.35),
    'editor.inactiveSelectionBackground': c('--sky', 0.2),
    'editorCursor.foreground': c('--ide-ink'),
    'editorIndentGuide.background1': c('--ide-line'),
    'editorBracketMatch.background': c('--sky', 0.25),
    'editorBracketMatch.border': c('--sky', 0.6),
    'editorError.foreground': c('--alert'),
    'editorWarning.foreground': c('--warn-fill'),
    'editorWidget.background': c('--ide-gutter'),
    'editorWidget.foreground': c('--ide-ink'),
    'editorWidget.border': c('--ide-line'),
    'editorSuggestWidget.background': c('--ide-gutter'),
    'editorSuggestWidget.foreground': c('--ide-ink'),
    'editorSuggestWidget.border': c('--ide-line'),
    'editorSuggestWidget.selectedBackground': c('--sky', 0.22),
    'editorHoverWidget.background': c('--ide-gutter'),
    'editorHoverWidget.foreground': c('--ide-ink'),
    'editorHoverWidget.border': c('--ide-line'),
    'editorGutter.foldingControlForeground': c('--ide-mute'),
    'input.background': c('--ide-bg'),
    'input.foreground': c('--ide-ink'),
    'input.border': c('--ide-line'),
    // the page draws its own focus ring around the editor
    focusBorder: '#00000000',
  }
  for (const k of Object.keys(colors)) if (!colors[k]) delete colors[k]
  const tok = (token, name, fontStyle) => {
    const hex = c(name)
    return hex ? { token, foreground: hex.slice(1, 7), ...(fontStyle ? { fontStyle } : {}) } : null
  }
  const rules = [
    tok('keyword', '--ide-kw', 'bold'),
    tok('string', '--ide-str'),
    tok('number', '--ide-num'),
    tok('comment', '--ide-mute', 'italic'),
    tok('tag', '--ide-def'),
    tok('identifier', '--ide-ink'),
    tok('delimiter', '--ide-ink'),
  ].filter(Boolean)
  return { base: dark ? 'vs-dark' : 'vs', inherit: true, rules, colors }
}

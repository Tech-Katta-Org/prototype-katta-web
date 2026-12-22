// Editor: the CodeMirror 6 editor of one part file (FRONTEND.md 6.3). It is its own lazy chunk (loaded the first time a file opens),
// so the canvas page never pays for it. It knows nothing about parts or the judge: the page hands it the text, the diagnostics and
// a completion source, and takes back the text and the cursor. The text is the page's (React) state; the editor shows it.
import { rem } from '../scale.js'
import { useEffect, useRef } from 'react'
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { python } from '@codemirror/lang-python'
import { bracketMatching, indentUnit, syntaxHighlighting } from '@codemirror/language'
import { lintGutter, lintKeymap, setDiagnostics } from '@codemirror/lint'
import { highlightSelectionMatches, searchKeymap } from '@codemirror/search'
import { Compartment, EditorState, Prec, StateEffect, StateField } from '@codemirror/state'
import { Decoration, EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from '@codemirror/view'
import { classHighlighter } from '@lezer/highlight'

// the line a click in the console or a "jump to" lands on is lit for a moment so the eye finds it
const flash = StateEffect.define()
const flashField = StateField.define({
  create: () => Decoration.none,
  update(deco, tr) {
    deco = deco.map(tr.changes)
    for (const e of tr.effects) {
      if (e.is(flash)) deco = e.value === null ? Decoration.none : Decoration.set([Decoration.line({ class: 'cm-flash' }).range(e.value)])
    }
    return deco
  },
  provide: (f) => EditorView.decorations.from(f),
})

// The colours come from CSS (the .tok-* classes and the --code-* tokens), so the light and dark themes need no second editor theme.
// why rem for sizes: the editor's own padding and corner radius scale with the page like the rest of the CSS; the 1-2px lines stay px, they are hairlines.
// why --code-*: inside .cm-editor problem.css points them at the --ide-* set, which follows the theme switch (owner, 2026-12-19): a white sheet in the
// light theme, production's dark code surface in the dark one.
const theme = EditorView.theme({
  // the size is the reader's setting (Settings, F6), passed to the host as a CSS variable, so a change needs no editor rebuild and no reconfigure
  '&': { height: '100%', fontSize: 'var(--code-size, 0.8125rem)', backgroundColor: 'var(--code-bg)', color: 'var(--code-ink)' },
  '.cm-scroller': { fontFamily: 'var(--mono)', lineHeight: '1.55', overflow: 'auto' },
  '.cm-content': { caretColor: 'var(--code-ink)', padding: '0.5rem 0' },
  '.cm-gutters': { backgroundColor: 'var(--code-gutter)', color: 'var(--code-mute)', border: 'none', borderRight: '1px solid var(--code-line)' },
  '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--code-ink) 6%, transparent)' },
  '.cm-activeLineGutter': { backgroundColor: 'color-mix(in srgb, var(--code-ink) 10%, transparent)', color: 'var(--code-ink)' },
  '&.cm-focused': { outline: '2px solid var(--accent)', outlineOffset: '-2px' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': { backgroundColor: 'color-mix(in srgb, var(--sky) 35%, transparent)' },
  '.cm-tooltip': { backgroundColor: 'var(--code-gutter)', color: 'var(--code-ink)', border: '1px solid var(--code-line)', borderRadius: '0.5rem' },
  '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: 'color-mix(in srgb, var(--sky) 22%, var(--code-gutter))', color: 'var(--code-ink)' },
  '.cm-panels': { backgroundColor: 'var(--code-gutter)', color: 'var(--code-ink)' },
  '.cm-flash': { backgroundColor: 'color-mix(in srgb, var(--warn-fill) 35%, transparent)' },
})

// Where a diagnostic of the page ({ line, col, end, message, severity }) sits in the document; clamped so a stale one (the text
// changed since it was computed) can never throw out of setDiagnostics.
const toLint = (doc, d) => {
  if (d.line < 1 || d.line > doc.lines) return null
  const line = doc.line(d.line)
  const from = Math.min(line.from + d.col, line.to)
  const to = Math.max(from, Math.min(line.from + d.end, line.to))
  return { from, to: to === from ? Math.min(from + 1, doc.length) : to, severity: d.severity, message: d.message }
}

// props:
//   value, onChange(text)       the text and its edits
//   onCursor({ line, col })     1-based, for the "Ln 1, Col 1" status line
//   diagnostics                 [{ line, col, end, message, severity }]
//   completionRef               { current: (context) => CompletionResult | null }, read on each keystroke so the lists stay current
//   jump                        { line, n }: moves the cursor to a line when `n` changes
//   fontSize                    the reader's editor font size in design px (Settings); drawn as rem, so it grows with the page on a wide screen
//   vim                         true for Vim keys (Settings); its code is a separate chunk, fetched only when this is first true
//   syntax                      'python' (the default), 'yaml' or 'sql'; read once at mount, so the page keys the editor by file
//   readOnly                    true shows the text with its syntax colours and lets it be selected and copied but never changed (the Solution tab); read once at mount, so the page keys the editor by file
export default function Editor({ value, onChange, onCursor, diagnostics, completionRef, jump, label, focusSignal = 0, fontSize = 13, vim = false, readOnly = false, syntax = 'python' }) {
  const host = useRef(null)
  const viewRef = useRef(null)
  const callbacks = useRef({ onChange, onCursor })
  callbacks.current = { onChange, onCursor }
  // the last text this editor itself produced: a `value` equal to it is our own echo and must not be written back
  const own = useRef(value)
  // the page raises `focusSignal` when it replaces the text on purpose (Reset, Format); only then does the focus come back, so Ctrl+Z reaches the editor. Why not on every
  // outside change: an autosave, a server load, a rename or "Add it here" must not pull the cursor away from wherever the reader is
  const seenFocus = useRef(focusSignal)
  // Why a compartment: the Vim keys can be switched on and off in Settings while the file is open, without losing the text, the cursor or the undo history
  const vimSlot = useRef(new Compartment())

  useEffect(() => {
    const language = new Compartment()
    const state = EditorState.create({
      doc: value,
      extensions: [
        // highest precedence, as the Vim package asks: its keys must see a key before the default keymap does
        Prec.high(vimSlot.current.of([])),
        lineNumbers(),
        highlightActiveLineGutter(),
        history(),
        drawSelection(),
        // four spaces, as PEP 8 and the template files use
        indentUnit.of('    '),
        EditorState.tabSize.of(4),
        bracketMatching(),
        closeBrackets(),
        highlightActiveLine(),
        highlightSelectionMatches(),
        // plain text for the .yaml and .sql files of the code screen: only Python's grammar is installed
        language.of(syntax === 'python' ? python() : []),
        syntaxHighlighting(classHighlighter),
        lintGutter(),
        autocompletion({ override: [(ctx) => (completionRef.current ? completionRef.current(ctx) : null)], activateOnTyping: true }),
        keymap.of([...closeBracketsKeymap, ...searchKeymap, ...historyKeymap, ...completionKeymap, ...lintKeymap, indentWithTab, ...defaultKeymap]),
        // Why EditorState.readOnly and not EditorView.editable(false): the text stays focusable, selectable and searchable by keyboard, which is what reading code needs
        EditorState.readOnly.of(readOnly),
        EditorView.contentAttributes.of({ 'aria-label': readOnly ? `${label || 'Code'}, read only` : label || 'Code editor' }),
        flashField,
        theme,
        EditorView.updateListener.of((u) => {
          if (u.docChanged) {
            const text = u.state.doc.toString()
            own.current = text
            callbacks.current.onChange(text)
          }
          if (u.docChanged || u.selectionSet) {
            const head = u.state.selection.main.head
            const line = u.state.doc.lineAt(head)
            callbacks.current.onCursor({ line: line.number, col: head - line.from + 1 })
          }
        }),
      ],
    })
    const view = new EditorView({ state, parent: host.current })
    viewRef.current = view
    callbacks.current.onCursor({ line: 1, col: 1 })
    return () => {
      view.destroy()
      viewRef.current = null
    }
    // one view per mount: the page keys this component by file, so a different file is a new editor with its own undo history
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Vim keys on or off. The package is imported only when asked for, so a reader who never turns Vim on never downloads it.
  useEffect(() => {
    const view = viewRef.current
    if (!view) return undefined
    let live = true
    if (!vim) {
      view.dispatch({ effects: vimSlot.current.reconfigure([]) })
      return undefined
    }
    import('@replit/codemirror-vim').then((m) => {
      if (live && viewRef.current) viewRef.current.dispatch({ effects: vimSlot.current.reconfigure(m.vim()) })
    }, () => {})
    return () => {
      live = false
    }
  }, [vim])

  // text changed from outside (Format, Reset to template, a pasted control character removed): replace the document
  useEffect(() => {
    const view = viewRef.current
    if (!view || value === own.current || value === view.state.doc.toString()) return
    own.current = value
    const refocus = () => {
      if (focusSignal === seenFocus.current) return
      seenFocus.current = focusSignal
      view.focus()
    }
    const head = Math.min(view.state.selection.main.head, value.length)
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value }, selection: { anchor: head } })
    refocus()
  }, [value])

  // diagnostics are the page's (parse errors, wiring warnings); the editor only draws them
  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    const list = diagnostics.map((d) => toLint(view.state.doc, d)).filter(Boolean)
    view.dispatch(setDiagnostics(view.state, list))
  }, [diagnostics, value])

  useEffect(() => {
    const view = viewRef.current
    if (!view || !jump || !jump.line) return undefined
    const line = view.state.doc.line(Math.min(Math.max(1, jump.line), view.state.doc.lines))
    view.dispatch({ selection: { anchor: line.from }, effects: [EditorView.scrollIntoView(line.from, { y: 'center' }), flash.of(line.from)] })
    view.focus()
    const t = setTimeout(() => viewRef.current && viewRef.current.dispatch({ effects: flash.of(null) }), 1600)
    return () => clearTimeout(t)
  }, [jump])

  return <div className="code-host" ref={host} data-testid="code-editor" style={{ '--code-size': rem(fontSize) }} />
}

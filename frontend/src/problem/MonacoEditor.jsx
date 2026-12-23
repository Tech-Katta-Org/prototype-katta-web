// MonacoEditor: the laptop editor of the LLD screen (FRONTEND.md 6.3): Monaco, the MIT-licensed editor inside VS Code, with the props and the behaviour of
// Editor.jsx (the CodeMirror one) so FilePane can hand either the same props. It is a lazy chunk fetched only when the LLD screen opens on a laptop.
// The page owns the text (React state); this shows it. Everything Monaco creates (model, editor, provider, key rule, observers) is disposed on unmount.
import { useEffect, useRef } from 'react'
import monaco from './monacoCore.js'
import { KEEP_TEXT_AS_WRITTEN, blockInsertOptions, contextBefore, isInsertedBlock, replaceText, themeFromVars, toMarkers, toSuggestions } from './monacoBits.js'
import { rem } from '../scale.js'

// one model address per mount, so two files (or a file opened twice) never share a model and an undo history
let mounts = 0

// the CSS values the theme reads, from the page's own tokens
const THEME_VARS = ['--ide-bg', '--ide-ink', '--ide-mute', '--ide-gutter', '--ide-line', '--sky', '--alert', '--warn-fill']

// Paints Monaco's one global theme from the page's colours now; called again whenever <html data-theme> changes, so the theme follows the switch live.
const applyTheme = (host) => {
  const css = getComputedStyle(host)
  const vars = {}
  for (const n of THEME_VARS) vars[n] = css.getPropertyValue(n)
  monaco.editor.defineTheme('katta', themeFromVars(vars, document.documentElement.dataset.theme === 'dark'))
  monaco.editor.setTheme('katta')
}

// props: the same as Editor.jsx, and foldTo: the lines 1 to foldTo open folded (a file's notes), one click from open. `vim` is not used here (FilePane picks CodeMirror when Vim is on, because the Vim package exists only there).
export default function MonacoEditor({ value, onChange, onCursor, diagnostics, completionRef, jump, label, focusSignal = 0, fontSize = 13, readOnly = false, syntax = 'python', foldTo = 0 }) {
  const host = useRef(null)
  const edRef = useRef(null)
  const callbacks = useRef({ onChange, onCursor })
  callbacks.current = { onChange, onCursor }
  // the last text this editor itself produced: a `value` equal to it is our own echo and must not be written back
  const own = useRef(value)
  // the page raises `focusSignal` when it replaces the text on purpose (Reset, Format); only then does the focus come back, so Ctrl+Z reaches the editor. Why not on every
  // outside change: an autosave, a server load, a rename or "Add it here" must not pull the cursor away from wherever the reader is
  const seenFocus = useRef(focusSignal)

  useEffect(() => {
    const el = host.current
    const css = getComputedStyle(el)
    applyTheme(el)
    // Why the language also in the address: the code screen opens .yaml and .sql files too
    const model = monaco.editor.createModel(value, syntax, monaco.Uri.parse(`inmemory://katta/${(mounts += 1)}.${syntax === 'python' ? 'py' : syntax}`))
    // The font size is the reader's setting drawn as rem (so it grows with the page); Monaco wants pixels, so it is read back from the host's computed size.
    const px = () => parseFloat(getComputedStyle(el).fontSize) || 13
    const ed = monaco.editor.create(el, {
      model,
      theme: 'katta',
      language: syntax,
      fontFamily: css.getPropertyValue('--mono') || 'monospace',
      fontSize: px(),
      lineHeight: Math.round(px() * 1.55),
      tabSize: 4,
      insertSpaces: true,
      // always four spaces, as PEP 8 and the template files use; never guessed from the text
      detectIndentation: false,
      ...KEEP_TEXT_AS_WRITTEN,
      minimap: { enabled: false },
      automaticLayout: true,
      // menus (suggestions, hover) are drawn at the page level so the editor's box never cuts them off
      fixedOverflowWidgets: true,
      scrollBeyondLastLine: false,
      padding: { top: 8, bottom: 8 },
      glyphMargin: false,
      folding: true,
      contextmenu: false,
      readOnly,
      // a file that is only read sits in a page that scrolls: at the file's end the wheel goes on to the page instead of stopping there
      ...(readOnly ? { scrollbar: { alwaysConsumeMouseWheel: false } } : {}),
      // the list is the page's (completionRef) alone: Monaco's own "words in this file" would add noise next to it
      wordBasedSuggestions: 'off',
      // strings too, because db("...") and call("...") complete the other parts' file names inside quotes
      quickSuggestions: { other: true, comments: false, strings: true },
      suggestOnTriggerCharacters: true,
      occurrencesHighlight: 'off',
      renderWhitespace: 'none',
      ariaLabel: readOnly ? `${label || 'Code'}, read only` : label || 'Code editor',
    })
    edRef.current = ed

    // Completion: the page's one source (completionRef), asked through a CodeMirror-shaped context. Registered for every language and answering only for this model (the check
    // below): Python's definition loads as a chunk of its own, and until it has, the model is plain text and a provider registered for 'python' alone is never asked,
    // which showed as "No suggestions" in the first moments after the editor opened.
    const provider = monaco.languages.registerCompletionItemProvider('*', {
      // the quote opens a part name; the dot opens a part's calls (judge2/lld/notes.js)
      triggerCharacters: ['"', "'", '.'],
      provideCompletionItems: (m, pos, ctx) => {
        if (m !== model || !completionRef.current) return { suggestions: [] }
        const before = m.getValueInRange({ startLineNumber: pos.lineNumber, startColumn: 1, endLineNumber: pos.lineNumber, endColumn: pos.column })
        // explicit: the reader pressed Ctrl+Space (Monaco's TriggerKind Invoke is 0)
        const result = completionRef.current(contextBefore(before, ctx.triggerKind === 0))
        return { suggestions: toSuggestions(result, pos.lineNumber, pos.column) }
      },
    })

    // Page shortcuts: Run (Ctrl/Cmd + '), Submit (Ctrl/Cmd + Enter) and Save (Ctrl/Cmd + S) are handled by the page on the window. Monaco claims Ctrl/Cmd + Enter
    // ("insert line below") and would swallow the key, so that binding is removed here (a command starting with "-" removes Monaco's own binding of it); the other two
    // it leaves alone. A rule with no command would not do: it still counts as handled and stops the key. Result: each key acts once, in or out of the editor.
    const unbind = monaco.editor.addKeybindingRule({ keybinding: monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, command: '-editor.action.insertLineAfter' })

    // A block of lines typed in at once keeps exactly its own indentation: 'keep' is off while it goes in and back on right after (see isInsertedBlock). Single keys,
    // Enter included, are untouched, so a person typing still gets the indentation of the line above.
    // `onWillType` is the editor's own event, fired just before the text is applied; it is not in Monaco's typings, hence the check.
    const keepOff = typeof ed.onWillType === 'function' ? ed.onWillType((text) => isInsertedBlock(text) && ed.updateOptions(blockInsertOptions(true))) : null
    const keepOn = ed.onDidType((text) => isInsertedBlock(text) && ed.updateOptions(blockInsertOptions(false)))

    const sub = model.onDidChangeContent(() => {
      const text = model.getValue()
      own.current = text
      callbacks.current.onChange(text)
    })
    const cur = ed.onDidChangeCursorPosition((e) => callbacks.current.onCursor({ line: e.position.lineNumber, col: e.position.column }))
    callbacks.current.onCursor({ line: 1, col: 1 })
    // false once unmounted: what finishes later must not touch a disposed editor
    let live = true
    // Why by a selection and not the language's own `#region` marker: Python folds on it, but the SQL and CQL files have notes too and their languages do not
    // Why not when the file opens at a line (a click on an error): the jump owns the cursor and the scroll, and its line may be in the notes
    if (!(jump && jump.line) && foldTo > 1 && foldTo < model.getLineCount()) {
      ed.setSelection(new monaco.Selection(1, 1, foldTo, model.getLineMaxColumn(foldTo)))
      Promise.resolve(ed.getAction('editor.createFoldingRangeFromSelection')?.run()).then(() => {
        if (!live) return
        ed.setPosition({ lineNumber: Math.min(foldTo + 2, model.getLineCount()), column: 1 })
        ed.setScrollTop(0)
      })
    }

    // The page's root font size follows the window width, so the size is read again when the box resizes (the host's computed font size is in rem)
    let last = px()
    const watch = new ResizeObserver(() => {
      const now = px()
      if (now !== last) {
        last = now
        ed.updateOptions({ fontSize: now, lineHeight: Math.round(now * 1.55) })
      }
    })
    watch.observe(el)
    // the colours follow the theme switch
    const themeWatch = new MutationObserver(() => applyTheme(el))
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    // Monaco measures the letters once, so it measures again when the page's own mono font has arrived
    document.fonts?.ready.then(() => live && monaco.editor.remeasureFonts())

    return () => {
      live = false
      themeWatch.disconnect()
      watch.disconnect()
      unbind.dispose()
      provider.dispose()
      cur.dispose()
      if (keepOff) keepOff.dispose()
      keepOn.dispose()
      sub.dispose()
      ed.dispose()
      model.dispose()
      edRef.current = null
    }
    // one editor and one model per mount: the page keys this component by file, so a different file is a new editor with its own undo history
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // the reader's font size (Settings) is a CSS variable on the host, so the pixel size follows from the computed style
  useEffect(() => {
    const ed = edRef.current
    if (!ed) return
    const now = parseFloat(getComputedStyle(host.current).fontSize) || 13
    ed.updateOptions({ fontSize: now, lineHeight: Math.round(now * 1.55) })
  }, [fontSize])

  // text changed from outside (Format, Reset to template, a pasted control character removed): replace the text as one edit (so Undo brings it back), cursor kept in range
  useEffect(() => {
    const ed = edRef.current
    const model = ed && ed.getModel()
    if (!model || value === own.current || value === model.getValue()) return
    own.current = value
    const refocus = () => {
      if (focusSignal === seenFocus.current) return
      seenFocus.current = focusSignal
      ed.focus()
    }
    const at = Math.min(model.getOffsetAt(ed.getPosition()), value.length)
    replaceText(ed, model, value)
    ed.setPosition(model.getPositionAt(at))
    refocus()
  }, [value])

  // diagnostics are the page's (parse errors, wiring warnings); the editor only draws them
  useEffect(() => {
    const model = edRef.current && edRef.current.getModel()
    if (model) monaco.editor.setModelMarkers(model, 'katta', toMarkers(model.getValue(), diagnostics))
  }, [diagnostics, value])

  // go to a line: cursor there, line in the middle, and lit for a moment so the eye finds it
  useEffect(() => {
    const ed = edRef.current
    if (!ed || !jump || !jump.line) return undefined
    const model = ed.getModel()
    const line = Math.min(Math.max(1, jump.line), model.getLineCount())
    ed.setPosition({ lineNumber: line, column: 1 })
    ed.revealLineInCenter(line)
    ed.focus()
    const mark = ed.createDecorationsCollection([{ range: new monaco.Range(line, 1, line, 1), options: { isWholeLine: true, className: 'monaco-flash' } }])
    const t = setTimeout(() => mark.clear(), 1600)
    return () => {
      clearTimeout(t)
      mark.clear()
    }
  }, [jump])

  return <div className="code-host monaco-host" ref={host} data-testid="code-editor" data-editor="monaco" style={{ '--code-size': rem(fontSize), fontSize: 'var(--code-size)' }} />
}

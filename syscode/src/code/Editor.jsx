// Why CodeMirror and a chunk of its own: an editor is large, and only a reader whose LLD gate is open needs it.
// It knows nothing about parts or the judge: it is handed the text, the marks and the completions, and hands back the text
import { useEffect, useRef } from 'react'
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { python } from '@codemirror/lang-python'
import { sql } from '@codemirror/lang-sql'
import { yaml } from '@codemirror/lang-yaml'
import { bracketMatching, codeFolding, foldEffect, foldGutter, foldKeymap, foldService, indentUnit, syntaxHighlighting } from '@codemirror/language'
import { lintGutter, lintKeymap, setDiagnostics } from '@codemirror/lint'
import { highlightSelectionMatches, search, searchKeymap } from '@codemirror/search'
import { EditorState, Transaction } from '@codemirror/state'
import { EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from '@codemirror/view'
import { tagHighlighter, tags as t } from '@lezer/highlight'
import { notesEnd } from '@renovate/judge2/lld/notes.js'

const LANGUAGES = { python, sql, yaml }
// for a language whose grammar is not part of this chunk (editors.js)
export const addLanguage = (name, make) => {
  LANGUAGES[name] = make
}
// Why replaced: CodeMirror's words for its search box are lower case, ours are in sentence case
const PHRASES = { next: 'Next', previous: 'Previous', all: 'All', 'match case': 'Match case', regexp: 'Regular expression', 'by word': 'Whole word', replace: 'Replace', 'replace all': 'Replace all', close: 'Close' }

// Why class names and not colours: the colours are tokens in theme.css, so light and dark need no second editor theme
const colours = tagHighlighter([
  { tag: [t.keyword, t.bool, t.null, t.self], class: 'syn-keyword' },
  { tag: [t.string, t.special(t.string)], class: 'syn-string' },
  { tag: [t.number], class: 'syn-number' },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.function(t.definition(t.variableName)), t.definition(t.propertyName)], class: 'syn-function' },
  { tag: [t.typeName, t.className, t.definition(t.className)], class: 'syn-type' },
  { tag: [t.comment], class: 'syn-comment' },
])

// Why the notes fold: they are reference text, and the reader should first see what there is to write
const notesFold = foldService.of((state, from) => {
  const first = state.doc.lineAt(from)
  if (first.number !== 1) return null
  const end = notesEnd(state.doc.toString())
  return end > 1 ? { from: first.to, to: state.doc.line(end).to } : null
})

// Why the label and the description travel with the state: each file is its own state, and a screen reader must hear which one has the keyboard
function makeState({ value, syntax, readOnly, label, describedBy }, onText, complete) {
  const state = EditorState.create({
    doc: value,
    extensions: [
      lineNumbers(),
      highlightActiveLineGutter(),
      foldGutter(),
      notesFold,
      codeFolding(),
      lintGutter(),
      history(),
      drawSelection(),
      // four spaces, as PEP 8 and the starting files use; two is the habit of YAML and of our C++ files
      indentUnit.of(syntax === 'yaml' || syntax === 'cpp' ? '  ' : '    '),
      EditorState.tabSize.of(4),
      bracketMatching(),
      closeBrackets(),
      highlightActiveLine(),
      // Why: a line half out of sight hides its own mistake, and moves the start of every other line away
      EditorView.lineWrapping,
      highlightSelectionMatches(),
      search({ top: true }),
      EditorState.phrases.of(PHRASES),
      LANGUAGES[syntax](),
      syntaxHighlighting(colours),
      autocompletion({ override: [(context) => complete.current?.(context) ?? null] }),
      // Why Tab indents: it is what an editor does. CodeMirror lets Escape then Tab move on, so the keyboard is never trapped
      keymap.of([...closeBracketsKeymap, ...searchKeymap, ...historyKeymap, ...completionKeymap, ...foldKeymap, ...lintKeymap, indentWithTab, ...defaultKeymap]),
      // Why readOnly and not uneditable: the text stays focusable, selectable and searchable by keyboard
      EditorState.readOnly.of(readOnly),
      EditorView.contentAttributes.of({ 'aria-label': readOnly ? `${label}, read only` : label, 'aria-describedby': describedBy }),
      EditorView.updateListener.of((update) => {
        // Why only the reader's own changes: text handed in by the page must not come back as typing
        if (update.docChanged && !update.transactions.some((tr) => tr.annotation(Transaction.remote))) onText(update.state.doc.toString())
      }),
    ],
  })
  const end = notesEnd(value)
  return end > 1 ? state.update({ effects: foldEffect.of({ from: state.doc.line(1).to, to: state.doc.line(end).to }) }).state : state
}

// Why clamped: a mark can be for a text that has changed since it was judged, and must not throw
const diagnostic = (doc, { line, message }) => {
  if (!(line >= 1 && line <= doc.lines)) return null
  const { from, to } = doc.line(line)
  return { from, to, severity: 'error', message }
}

// `path` names the open file; `marks` are [{ line, message }] for it; `jump` is { line, n } and moves the cursor when `n` changes
export default function Editor({ path, value, syntax, readOnly, label, describedBy, onChange, complete, marks, jump }) {
  const host = useRef(null)
  const view = useRef(null)
  // Why kept per file: undo, the cursor and the folds of a file are there when the reader comes back to it
  const states = useRef(new Map())
  const open = useRef(null)
  const change = useRef(onChange)
  change.current = onChange

  useEffect(() => {
    view.current = new EditorView({ parent: host.current })
    // Why: a press beside the lines, on their numbers, left the keyboard outside the text, and "select all" then took the whole page
    const beside = (event) => {
      if (!event.target.closest('.cm-gutters')) return
      event.preventDefault()
      view.current.focus()
    }
    host.current.addEventListener('mousedown', beside)
    // Why: the list of words beside the code hands the keyboard back, to the line the reader was on
    const take = () => view.current.focus()
    host.current.addEventListener('takefocus', take)
    return () => {
      host.current?.removeEventListener('mousedown', beside)
      host.current?.removeEventListener('takefocus', take)
      view.current.destroy()
      view.current = null
      open.current = null
    }
  }, [])

  // Why one effect for the file and its text: a state taken out again must be brought up to the text the page holds now
  useEffect(() => {
    const editor = view.current
    if (open.current?.path !== path || open.current.readOnly !== readOnly) {
      if (open.current) states.current.set(open.current.path, { state: editor.state, readOnly: open.current.readOnly })
      const kept = states.current.get(path)
      open.current = { path, readOnly }
      editor.setState(kept?.readOnly === readOnly ? kept.state : makeState({ value, syntax, readOnly, label, describedBy }, (text) => change.current(text), complete))
    }
    const now = editor.state.doc.toString()
    if (now === value) return
    // Why only the part that differs: the cursor stays where the reader was, as when a followed file gains a note above
    let start = 0
    while (start < now.length && now[start] === value[start]) start += 1
    let end = 0
    while (end < now.length - start && end < value.length - start && now[now.length - 1 - end] === value[value.length - 1 - end]) end += 1
    editor.dispatch({ changes: { from: start, to: now.length - end, insert: value.slice(start, value.length - end) }, annotations: Transaction.remote.of(true) })
  }, [path, value, readOnly])

  useEffect(() => {
    const editor = view.current
    editor.dispatch(setDiagnostics(editor.state, marks.map((mark) => diagnostic(editor.state.doc, mark)).filter(Boolean)))
  }, [marks, path, value])

  useEffect(() => {
    if (!jump) return
    const editor = view.current
    const { from } = editor.state.doc.line(Math.min(Math.max(1, jump.line), editor.state.doc.lines))
    editor.dispatch({ selection: { anchor: from }, effects: EditorView.scrollIntoView(from, { y: 'center' }) })
    editor.focus()
  }, [jump?.n])

  return <div ref={host} className="editor" />
}

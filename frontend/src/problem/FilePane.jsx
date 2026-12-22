// FilePane: the body of a file tab (FRONTEND.md 4.4, 6.3): the toolbar (language, Note, Format, Reset to template), the editor and
// the status line. Parse errors and wiring warnings are computed here from the text and the canvas, so they update as the person
// types and as arrows are drawn, with no run. The editor itself is a lazy chunk.
import { Suspense, lazy, useMemo, useRef, useState } from 'react'
import { STATUS_TEXT } from '../autosave.js'
import { Icon } from '../shell/icons.jsx'
import { CallGuide } from './CallGuide.jsx'
import { tablesByStore } from './callGuide.js'
import { completionInfo, completionSource } from './completions.js'
import { DescriptionBox } from './DescriptionBox.jsx'
import { FILE_LIMITS, RESET_ASK, RESET_DONE, byteSize, kindOfPath, partsOfPath, partsWithFiles, resetTemplate, stripControl } from './files.js'
import { formatWhitespace, scan, definedFunctions } from './python-check.js'
import { pickEditor } from './monacoBits.js'
import { usePhone } from './usePhone.js'
import { useSettings } from './useSettings.js'
import { buildLayout, wiringProblems } from './wiring.js'

const Editor = lazy(() => import('./Editor.jsx'))
// Monaco is a chunk of its own (about 1 MB) fetched only when a laptop opens the LLD screen. If it cannot load (offline, a blocked file), the CodeMirror editor
// takes its place with the same props: the text is the page's, so nothing typed is lost.
const MonacoEditor = lazy(() => import('./MonacoEditor.jsx').catch(() => ({ default: Editor })))

// The editor of one file, whichever fits: Monaco when asked for on a laptop without Vim, else CodeMirror. Why exported: the new judge's code screen
// (judge2/lld/LldScreen.jsx) uses the same two editors through this one lazy boundary. The other props are Editor.jsx's.
export const CodeEditor = ({ monaco = false, ...props }) => {
  // the reader's editor font size and keys (Settings, F6)
  const { settings } = useSettings()
  // a phone gets CodeMirror (Monaco has no mobile support), and so does Vim on a laptop (its keys are a CodeMirror package)
  const phone = usePhone()
  const Pane = pickEditor({ wantsMonaco: monaco, phone, vim: settings.keys === 'vim' }) === 'monaco' ? MonacoEditor : Editor
  return (
    <Suspense fallback={<p className="muted small file-loading" role="status">Loading the editor…</p>}>
      <Pane fontSize={settings.fontSize} vim={settings.keys === 'vim'} {...props} />
    </Suspense>
  )
}

// `monaco`: the LLD screen asks for Monaco; the Solution tab and "Code each part" files keep CodeMirror. `plainLanguage`: the code screen shows the language as a word
export const FilePane = ({ path, files, setFiles, doc, catalog, judge, status, jump, onEdited, monaco = false, plainLanguage = false, calls = null }) => {
  const text = Object.hasOwn(files.files, path) ? files.files[path] : ''
  const [cursor, setCursor] = useState({ line: 1, col: 1 })
  const [notice, setNotice] = useState(null)
  const [showNote, setShowNote] = useState(false)
  // raised by Reset and Format so the editor takes the focus back after replacing the text (and by nothing else)
  const [focusSignal, setFocusSignal] = useState(0)
  const parts = partsOfPath(doc, catalog, path)
  const kind = kindOfPath(doc, catalog, path)

  // the tokenizer runs on the text once per change, shared by the diagnostics and the SDK-call checks
  const scanned = useMemo(() => scan(text), [text])
  const layout = useMemo(() => buildLayout(doc, catalog), [doc, catalog])
  const externals = useMemo(() => new Set(judge && judge.externals ? judge.externals.map((e) => e.name) : []), [judge])
  const diagnostics = useMemo(() => {
    const errors = scanned.errors.map((e) => ({ ...e, severity: 'error' }))
    const wiring = wiringProblems({ path, calls: scanned.calls, layout, externals }).map((w) => ({ ...w, severity: 'warning' }))
    return [...errors, ...wiring]
  }, [scanned, layout, externals, path])

  // read on each keystroke through a ref, so the editor is built once and still sees the newest parts and files
  const completionRef = useRef(null)
  // the table names are read when a suggestion is asked for (the reader's tables file may have changed a second ago), through the same ref
  completionRef.current = (context) => completionSource(completionInfo({ judge, parts: partsWithFiles(doc, catalog), defined: definedFunctions(text), tables: tablesByStore(layout, files.files) }), context)

  const change = (raw) => {
    const { text: clean, removed } = stripControl(raw)
    // the editor reports a change the page itself made (Reset, Format) once it has drawn it; the page already holds that text, and treating it as typing would
    // wipe the message that says what just happened
    if (clean === text && removed === 0) return
    setNotice(removed > 0 ? `Removed ${removed} hidden control character${removed === 1 ? '' : 's'}; the judge does not accept them.` : null)
    onEdited(path)
    setFiles((f) => ({ ...f, files: { ...f.files, [path]: clean } }))
  }
  const format = () => {
    const next = formatWhitespace(text)
    if (next === text) return setNotice('Nothing to tidy.')
    setNotice(null)
    onEdited(path)
    setFocusSignal((n) => n + 1)
    setFiles((f) => ({ ...f, files: { ...f.files, [path]: next } }))
  }
  // Asks first, then replaces the text as one edit the editor's Undo can bring back, and says so (first-user test, pain 3: the old icon changed nothing visible).
  // Why it asks even when Undo exists: the icon sits beside Format, and one slip should not cost a reader their work without a word.
  const reset = () => {
    const template = resetTemplate(doc, path, kind, judge)
    if (text === template) return setNotice('This file already has its starting code.')
    if (!window.confirm(RESET_ASK)) return
    setNotice(RESET_DONE)
    onEdited(path)
    setFocusSignal((n) => n + 1)
    setFiles((f) => ({ ...f, files: { ...f.files, [path]: template } }))
  }

  const bytes = byteSize(text)
  const over = bytes > FILE_LIMITS.fileBytes
  const errors = diagnostics.filter((d) => d.severity === 'error').length
  const warnings = diagnostics.length - errors
  return (
    <div className="file-pane">
      <div className="file-toolbar">
        {/* one language for now (the judge reads Python only, JUDGE.md 12); a select so the second language is a new option, not a new control. The code screen shows it as a word instead (a menu with one choice is noise there) */}
        {plainLanguage ? (
          // the code screen: one row holds the path and what this file may call; the language is a word in the status line below
          <span className="file-where small" data-testid="lld-info">
            <span className="file-name">{path.includes('/') ? path.split('/').join(' / ') : path}</span>
          </span>
        ) : (
          <>
            <select className="lang" aria-label="Language" value="python" onChange={() => {}} disabled title="Python is the only language for now">
              <option value="python">Python</option>
            </select>
            <span className="muted small file-name">{path}</span>
          </>
        )}
        <span className="grow" />
        <button type="button" className={`icon-btn sm ${showNote ? 'on' : ''}`} onClick={() => setShowNote(!showNote)} aria-pressed={showNote} aria-label="Note" title="Note: describe this part">
          <Icon name="note" size={16} />
        </button>
        <button type="button" className="icon-btn sm" onClick={format} aria-label="Format" title="Format: tidy the spaces (never moves your code)">
          <Icon name="braces" size={16} />
        </button>
        <button type="button" className="icon-btn sm" onClick={reset} aria-label="Reset to template" title="Reset: replace this file with its starting code">
          <Icon name="reset" size={16} />
        </button>
      </div>
      {/* the code screen only: what this file may call and the exact call to write for each, from the arrows of the canvas */}
      {plainLanguage && calls && <CallGuide calls={calls} layout={layout} path={path} files={files.files} externals={judge && Array.isArray(judge.externals) ? judge.externals : []} />}
      {showNote && (
        <div className="file-note">
          {parts.length === 0 && <p className="muted small">No part on the canvas runs this file, so there is nothing to describe.</p>}
          {parts.map((p) => (
            <DescriptionBox key={p.node.id} nodeId={p.node.id} files={files} setFiles={(u) => { onEdited(path); setFiles(u) }} label={`Description of ${p.node.label || p.node.id}`} />
          ))}
        </div>
      )}
      <div className="file-editor">
        <CodeEditor monaco={monaco} value={text} onChange={change} onCursor={setCursor} diagnostics={diagnostics} completionRef={completionRef} focusSignal={focusSignal} jump={jump && jump.path === path ? jump : null} label={`Code of ${path}`} />
      </div>
      <div className="file-status small" data-testid="file-status">
        <span>Ln {cursor.line}, Col {cursor.col}</span>
        <span>·</span>
        <span className={`save save-${status.state}`}>{STATUS_TEXT[status.state]}</span>
        {errors > 0 && <span className="error">{errors} {errors === 1 ? 'error' : 'errors'}</span>}
        {warnings > 0 && <span className="warn">{warnings} {warnings === 1 ? 'warning' : 'warnings'}</span>}
        {over && <span className="error">Over {FILE_LIMITS.fileBytes / 1024} KB: this file will not save</span>}
        {notice && <span className="muted" role="status">{notice}</span>}
        {plainLanguage && <span className="file-lang">Python</span>}
      </div>
    </div>
  )
}

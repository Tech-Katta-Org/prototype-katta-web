// FilePane: the code editor of one file, behind one lazy boundary: CodeMirror, or Monaco on a laptop. The LLD screen (judge2/lld/LldScreen.jsx) uses it.
import { Suspense, lazy } from 'react'
import { pickEditor } from './monacoBits.js'
import { usePhone } from './usePhone.js'
import { useSettings } from './useSettings.js'

const Editor = lazy(() => import('./Editor.jsx'))
// Monaco is a chunk of its own (about 1 MB) fetched only when a laptop opens the LLD screen. If it cannot load (offline, a blocked file), the CodeMirror editor
// takes its place with the same props: the text is the page's, so nothing typed is lost.
const MonacoEditor = lazy(() => import('./MonacoEditor.jsx').catch(() => import('./Editor.jsx')))

// The editor of one file, whichever fits: Monaco when asked for on a laptop without Vim, else CodeMirror. The other props are Editor.jsx's.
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

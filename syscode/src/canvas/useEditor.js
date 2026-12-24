// Why this hook: React reads the editor store, and the last edit is saved when the reader leaves
import { useEffect, useState, useSyncExternalStore } from 'react'
import { createEditor } from './editor.js'

// `options` are used once, so the caller keys its component by problem
export function useEditor(options) {
  const [editor] = useState(() => createEditor(options))
  const state = useSyncExternalStore(editor.subscribe, editor.getState)
  useEffect(() => {
    // both events, because phones often skip pagehide
    const leave = () => editor.flush()
    const hidden = () => document.hidden && editor.flush()
    addEventListener('pagehide', leave)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      removeEventListener('pagehide', leave)
      document.removeEventListener('visibilitychange', hidden)
      editor.flush()
    }
  }, [editor])
  return [editor, state]
}

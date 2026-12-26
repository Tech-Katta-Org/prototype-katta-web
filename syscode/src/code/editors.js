// Why this file: one editor with two ways to load it. The C++ grammar is a chunk of its own, and only a reader of C++ fetches it
import { lazy } from 'react'

export const Editor = lazy(() => import('./Editor.jsx'))
export const CppEditor = lazy(async () => {
  const [editor, { cpp }] = await Promise.all([import('./Editor.jsx'), import('@codemirror/lang-cpp')])
  editor.addLanguage('cpp', cpp)
  return editor
})

// monacoCore: the one place the Monaco editor (the MIT-licensed editor inside VS Code, https://github.com/microsoft/monaco-editor) is imported, so the build
// holds only the parts the LLD screen uses. Monaco's own "editor.main" would pull in every language, plus the TypeScript, JSON, CSS and HTML language services
// and their workers; here it is the editor API, the Python colours and the features a code file needs. Licence: MIT, (c) Microsoft Corporation; the
// licence comment stays in the built chunk.
import * as monaco from 'monaco-editor/editor/editor.api.js'
// Python colours, from Monaco's own tokenizer (its code is loaded on first use as a small chunk of its own)
import 'monaco-editor/languages/definitions/python/register.js'
// the new judge's code screen has one settings or schema file per part too (21-JUDGE-REWRITE.md section 4)
import 'monaco-editor/languages/definitions/yaml/register.js'
import 'monaco-editor/languages/definitions/sql/register.js'
// the editor itself and its core keys
import 'monaco-editor/editor/browser/coreCommands.js'
import 'monaco-editor/editor/browser/widget/codeEditor/codeEditorWidget.js'
// features: find, suggest, bracket matching, hover (the text of a marker), multi-cursor, comment toggle, indentation, folding
import 'monaco-editor/editor/contrib/find/browser/findController.js'
import 'monaco-editor/editor/contrib/suggest/browser/suggestController.js'
import 'monaco-editor/editor/contrib/bracketMatching/browser/bracketMatching.js'
import 'monaco-editor/editor/contrib/hover/browser/hoverContribution.js'
import 'monaco-editor/editor/contrib/multicursor/browser/multicursor.js'
import 'monaco-editor/editor/contrib/comment/browser/comment.js'
import 'monaco-editor/editor/contrib/indentation/browser/indentation.js'
import 'monaco-editor/editor/contrib/folding/browser/folding.js'
// small extras a reader expects: copy and paste, move and copy lines, word jumps, next problem (F8), and Ctrl+M (the way out of Tab)
import 'monaco-editor/editor/contrib/clipboard/browser/clipboard.js'
import 'monaco-editor/editor/contrib/linesOperations/browser/linesOperations.js'
import 'monaco-editor/editor/contrib/wordOperations/browser/wordOperations.js'
import 'monaco-editor/editor/contrib/gotoError/browser/gotoError.js'
import 'monaco-editor/editor/contrib/toggleTabFocusMode/browser/toggleTabFocusMode.js'
// the icons of the suggest list and the fold arrows (a font file served from our own site)
// (a relative path, because the package's exports map has no entry for .css files)
import '../../node_modules/monaco-editor/esm/vs/base/browser/ui/codicons/codicon/codicon.css'
// the worker, built by Vite as a file of our own site under the base path (never a CDN)
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker'

// one worker kind is all this editor needs (word and diff work); Monaco asks for it by label
globalThis.MonacoEnvironment = { getWorker: () => new EditorWorker() }

export default monaco

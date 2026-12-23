// The small part of the LLD judge the page itself needs (the worker has lld-judge.js): what the comments at the top of a code file say, and what every design
// must also do. dev/judge-bundle.mjs bundles this file into ./vendor/lld-page.js, so both come from the API's one source, held there by its tests.
import { drawingNotes as write } from '@katta/lld-judge/notes.js'
import { CLOUDS } from '@katta/lld-judge/cloud/starter.js'
export const drawingNotes = (graph) => write(graph)
// Why from the same table as the words: the page must know which import shows that a file uses a part's cloud. Own keys only: a component id is the reader's text
drawingNotes.libraryOf = (component) => (Object.hasOwn(CLOUDS, component) ? CLOUDS[component].module : null)
// Why: several services rename what a part's settings file declares; null when the part's own name is kept
drawingNotes.nameIn = (component, stem) => (Object.hasOwn(CLOUDS, component) ? (CLOUDS[component].name?.(stem) ?? null) : null)
// The names and methods of the cloud libraries, for autocomplete: a few KB written from the operation lists, which themselves stay on the server
export { default as sdkCalls } from '@katta/lld-judge/cloud/complete.js'

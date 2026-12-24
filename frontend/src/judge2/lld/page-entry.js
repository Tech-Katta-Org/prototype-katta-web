// The small part of the LLD judge the page itself needs (the worker has lld-judge.js): what the comments at the top of a code file say, and what every design
// must also do. dev/judge-bundle.mjs bundles this file into ./vendor/lld-page.js, so both come from the API's one source, held there by its tests.
import { drawingNotes as write, pageKinds } from '@katta/lld-judge/notes.js'
export const drawingNotes = (graph) => write(graph)
// The simulated kinds, so a new one needs no change in the web app (kinds.js)
export const codeKinds = pageKinds()
// The names and methods of the cloud libraries, for autocomplete: a few KB written from the operation lists, which themselves stay on the server
export { default as sdkCalls } from '@katta/lld-judge/cloud/complete.js'

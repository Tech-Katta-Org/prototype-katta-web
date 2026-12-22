// The small part of the LLD judge the page itself needs (the worker has lld-judge.js): what the comments at the top of a code file say, and what every design
// must also do. dev/judge-bundle.mjs bundles this file into ./vendor/lld-page.js, so both come from the API's one source, held there by its tests.
export { drawingNotes } from '@katta/lld-judge/notes.js'

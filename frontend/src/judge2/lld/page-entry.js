// The small part of the LLD judge the page itself needs (the worker has lld-judge.js): what the comments at the top of a code file say, and what every design
// must also do. dev/judge-bundle.mjs bundles this file into ./vendor/lld-page.js, so both come from the API's one source, held there by its tests.
import { drawingNotes as write, pageKinds } from '@katta/lld-judge/notes.js'
// Why one note is added to here: a key-value table's note said update_item "adds in one step" and not how to get the new number back
const RETURNS = [/(\.update_item\(.*# adds in one step)$/, '$1; with ReturnValues="UPDATED_NEW" the new values are in ["Attributes"]']
const withReturns = (lines) => lines.map((line) => line.replace(...RETURNS))
export const drawingNotes = (graph) => {
  const made = write(graph)
  const of = (stem) => {
    const note = made.of(stem)
    return { lines: withReturns(note.lines), parts: Object.fromEntries(Object.entries(note.parts).map(([part, lines]) => [part, withReturns(lines)])) }
  }
  return { ...made, of }
}
// The simulated kinds, so a new one needs no change in the web app (kinds.js)
export const codeKinds = pageKinds()
// The names and methods of the cloud libraries, for autocomplete: a few KB written from the operation lists, which themselves stay on the server
export { default as sdkCalls } from '@katta/lld-judge/cloud/complete.js'

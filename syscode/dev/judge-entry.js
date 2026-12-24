// Why this file: the one list of what the worker takes from the judge, bundled by dev/judge.mjs. The judge is renovate's entry.js with the API's code, and the
// banding and the list row are the API's own files, so a local Submit shows exactly what the server would.
export { runHld } from '@renovate/judge2/hld/entry.js'
import band from '@katta-api/submit/band.js'
import brief from '@katta-api/submit/brief.js'

// Why named again: both are CommonJS, which only has a default export here
export const bandResult = band.bandResult
export const briefOf = brief.briefOf

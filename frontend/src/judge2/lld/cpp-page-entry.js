// What the page needs once a reader has chosen C++: the starting files, how to call each part, and what a file may include. dev/judge-bundle.mjs bundles
// this into ./vendor/lld-cpp-page.js from the API's own files, so the page never says something the compiler refuses.
export { startOf, callsOf } from '@katta/lld-judge/cpp/starter.js'
export { HEADERS, REFUSED } from '@katta/lld-judge/cpp/check.js'

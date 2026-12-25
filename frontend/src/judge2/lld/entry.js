// The one door into the LLD judge for the browser: what the worker needs from backend/judge2/lld, named once. dev/judge-bundle.mjs bundles this file (with
// '@katta/lld-judge' pointing at the API checkout) into ./vendor/lld-judge.js, so the worker never reaches into the API repo itself.
// Why it names only the LLD judge: the judges share no code (21 section 8).
// first, so the judge finds Buffer
import './shims/buffer.js'

export { sendBrowser, mainPyText, createBrowserRuntime, PYODIDE_ENV } from '@katta/lld-judge/browser.js'
// Why from progress.js: Run also says which test it is at, and Submit in the browser needs the hidden tests
export { runBrowser, submitBrowser } from './progress.js'

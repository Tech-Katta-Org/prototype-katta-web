// The one door into the judge core for the browser: what the worker needs from backend/judge/core, named once. dev/judge-bundle.mjs bundles this file
// (with '@katta/judge-core' pointing at the API checkout) into src/judge/vendor/judge-core.js, so the worker never reaches into the API repo itself.
export { judgeDesign } from '@katta/judge-core/judge.js'
export { createInProcessHost, PYODIDE_OPTIONS } from '@katta/judge-core/pyinit.js'

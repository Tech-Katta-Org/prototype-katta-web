// The one door into the judge core for the browser: what the worker needs from backend/judge/core, named once. dev/judge-bundle.mjs bundles this file
// (with '@katta/judge-core' pointing at the API checkout) into src/judge/vendor/judge-core.js, so the worker never reaches into the API repo itself.
export { judgeDesign } from '@katta/judge-core/judge.js'
export { createInProcessHost, PYODIDE_OPTIONS } from '@katta/judge-core/pyinit.js'
// Why the runner too: the browser's Run records the correctness tests' traces for the Trace tab (src/judge/traces.js). The core does not return them (and Submit must not), so the worker watches the runner.
export { ScenarioRunner } from '@katta/judge-core/scenario.js'
// Why too: the page's "Try an endpoint" tab replays a list of requests through the written endpoints (API JUDGE.md 5.9); it is a tool, never a verdict, and the server never runs it
export { tryEndpoints } from '@katta/judge-core/try.js'

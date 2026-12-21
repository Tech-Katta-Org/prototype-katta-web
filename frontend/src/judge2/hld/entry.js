// The one door into the HLD judge for the browser: what the web app needs from backend/judge2/hld, named once. dev/judge-bundle.mjs bundles this file (with
// '@katta/hld-judge' pointing at the API checkout) into src/judge2/hld/vendor/hld-judge.js, so the page never reaches into the API repo itself.
// Why it names only the HLD judge: the two judges share no code (21 section 8), so this file may never import from backend/judge/ or backend/judge2/lld
// (test/unit/hld-bundle.test.mjs checks the whole import graph).
// Why runHld: Run for HLD (H8 part 2) judges a drawing in the browser with the public files only; the same code answers Submit on the server.
export { runHld } from '@katta/hld-judge/browser.js'
// Why parseYaml too: the problem page reads problem.yaml with the judge's own parser (duplicate keys fail, as in the judge), so page and judge never read a text two ways
export { parseYaml } from '@katta/hld-judge/load/store.js'

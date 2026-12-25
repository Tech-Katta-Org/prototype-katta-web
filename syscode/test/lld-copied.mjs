// Why this file: what "Copy LLD Solution" leaves on an empty problem must be accepted by Submit, its hidden tests too, for every problem.
// Only the built data is used. Shared by several test files, because Node runs files side by side.
// Why: copy.js reads renovate's canvas by its short name, which only the site's bundler knows otherwise
import './alias.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'

const judge = await import('../../frontend/src/judge2/lld/vendor/lld-judge.js')
const { default: runtimeFiles } = await import('../../frontend/src/judge2/lld/vendor/lld-runtime.js')
const { codeKinds, drawingNotes } = await import('../../frontend/src/judge2/lld/vendor/lld-page.js')
const { addKinds } = await import('../../frontend/src/judge2/lld/kinds.js')
const { ensureFiles, followDrawing, judgeInput, planFiles } = await import('../../frontend/src/judge2/lld/model.js')
const { toDesign } = await import('../../frontend/src/judge2/hld/design.js')
const { emptyFiles } = await import('../../frontend/src/problem/files.js')
const { copyOf } = await import('../src/canvas/copy.js')
const { changeFor, solutionFiles } = await import('../src/code/copySolution.js')
const { withSubmitted } = await import('../src/code/files.js')
const { catalog } = await import('../src/canvas/catalog.js')
const { PROBLEMS } = await import('../src/data/problems.js')
const { LLD } = await import('../src/data/lld.js')
const { LLD_HIDDEN } = await import('../src/data/lld-hidden.js')
const { SOLUTIONS } = await import('../src/data/solutions.js')
const { SOLUTION_CODE } = await import('../src/data/solution-code.js')
const { STATEMENTS } = await import('../src/data/statements.js')
// Why by path: syscode's own installed package, the one the site serves
const { loadPyodide } = await import('../node_modules/pyodide/pyodide.mjs')

// as useLld.js does when it loads
addKinds(codeKinds)

// The judge's input of a reader who pressed "Copy LLD Solution" on an empty problem and then opened the code screen
function copied(data, endpoints, drawing, shown) {
  const doc = copyOf(drawing)
  const design = toDesign(doc, catalog, { endpoints })
  const outside = data.lld.outside_service?.file
  const wanted = solutionFiles(drawing, shown, data, endpoints)
  const written = withSubmitted(emptyFiles(), changeFor(emptyFiles(), wanted))
  // what the screen does on opening: files for parts that have none, then files nobody edited follow the drawing
  const files = followDrawing(ensureFiles(written, doc, catalog.blockOf, design, data.problem, drawingNotes, outside), doc, catalog.blockOf, design, data.problem, drawingNotes, outside)
  // Why: the code on screen after the pass must be the copied code, never the templates
  for (const [path, text] of Object.entries(wanted.files)) assert.equal(files.files[path], text, path)
  const plan = planFiles(doc, catalog.blockOf, files, outside)
  // every shown file landed, and nothing is left over as unused
  assert.deepEqual([...plan.parts.map((p) => p.name), ...plan.own.map((path) => path.split('/').at(-1))].sort(), shown.map((f) => f.name).sort())
  assert.deepEqual([...plan.unused, ...plan.old], [])
  return judgeInput(plan, design, files)
}

// `share` of `shares`: every problem falls in exactly one, taken in turn so that no file gets all the slow ones
export function copiedShare(share, shares) {
  // Why once per file: starting Python takes seconds, and each Run builds a fresh world of its own
  let started
  const python = () => (started ??= loadPyodide({ env: { ...judge.PYODIDE_ENV }, stdout: () => {}, stderr: () => {} }).then((py) => judge.createBrowserRuntime(py, runtimeFiles)))
  for (const slug of PROBLEMS.map((p) => p.slug).filter((_, i) => i % shares === share)) {
    test(`${slug}: the copied solution code is Accepted`, async () => {
      const [{ default: data }, { default: hidden }, { default: solution }, { default: code }, { default: statement }] = await Promise.all([LLD[slug](), LLD_HIDDEN[slug](), SOLUTIONS[slug](), SOLUTION_CODE[slug](), STATEMENTS[slug]()])
      const { canvas, files } = copied(data, statement.endpoints, solution.doc, code.files)
      // Why Submit and not Run: google-analytics-visitors passed Run while its copied drawing failed the hidden rush hour on the site
      const result = await judge.submitBrowser({ data, hidden, canvas, files, runtime: await python() })
      const failed = result.results?.filter((t) => t.status === 'fail').map((t) => t.title)
      assert.equal(result.verdict, 'Accepted', JSON.stringify({ failed, result }).slice(0, 2000))
    })
  }
}

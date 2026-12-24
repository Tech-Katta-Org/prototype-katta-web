// Why this file: what a reader does after "Copy to canvas" in LLD: the drawing makes its files, the shown code is pasted into them, and Run must accept it.
// Only the built data is used. Shared by several test files, because Node runs files side by side.
// Why: copy.js reads renovate's canvas by its short name, which only the site's bundler knows otherwise
import './alias.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'

const judge = await import('../../frontend/src/judge2/lld/vendor/lld-judge.js')
const { default: runtimeFiles } = await import('../../frontend/src/judge2/lld/vendor/lld-runtime.js')
const { codeKinds, drawingNotes } = await import('../../frontend/src/judge2/lld/vendor/lld-page.js')
const { addKinds } = await import('../../frontend/src/judge2/lld/kinds.js')
const { ensureFiles, judgeInput, planFiles, addOwnFile, ownNameProblem, ownStem } = await import('../../frontend/src/judge2/lld/model.js')
const { ownPath } = await import('../../frontend/src/judge2/lld/paths.js')
const { toDesign } = await import('../../frontend/src/judge2/hld/design.js')
const { emptyFiles } = await import('../../frontend/src/problem/files.js')
const { copyOf } = await import('../src/canvas/copy.js')
const { catalog } = await import('../src/canvas/catalog.js')
const { PROBLEMS } = await import('../src/data/problems.js')
const { LLD } = await import('../src/data/lld.js')
const { SOLUTIONS } = await import('../src/data/solutions.js')
const { SOLUTION_CODE } = await import('../src/data/solution-code.js')
const { STATEMENTS } = await import('../src/data/statements.js')
// Why by path: syscode's own installed package, the one the site serves
const { loadPyodide } = await import('../node_modules/pyodide/pyodide.mjs')

// as useLld.js does when it loads
addKinds(codeKinds)

// The judge's input of a reader who copied the drawing and pasted every shown file
function pasted(data, endpoints, drawing, shown) {
  const doc = copyOf(drawing)
  const design = toDesign(doc, catalog, { endpoints })
  const outside = data.lld.outside_service?.file
  let files = ensureFiles(emptyFiles(), doc, catalog.blockOf, design, data.problem, drawingNotes, outside)
  const made = planFiles(doc, catalog.blockOf, files, outside)
  const left = new Map(shown.map((file) => [file.name, file.code]))
  for (const part of made.parts) {
    assert.ok(left.has(part.name), `the drawing asks for ${part.name}, which is not shown`)
    files = { ...files, files: { ...files.files, [part.path]: left.get(part.name) } }
    left.delete(part.name)
  }
  // the rest are helpers, added under "Your files"
  for (const [name, code] of left) {
    assert.match(name, /\.py$/, `${name} has no part`)
    const stem = ownStem(name)
    assert.equal(ownNameProblem(stem, made, files), null)
    files = addOwnFile(files, stem)
    files.files[ownPath(stem)] = code
  }
  return judgeInput(planFiles(doc, catalog.blockOf, files, outside), design, files)
}

// `share` of `shares`: every problem falls in exactly one, taken in turn so that no file gets all the slow ones
export function copiedShare(share, shares) {
  // Why once per file: starting Python takes seconds, and each Run builds a fresh world of its own
  let started
  const python = () => (started ??= loadPyodide({ env: { ...judge.PYODIDE_ENV }, stdout: () => {}, stderr: () => {} }).then((py) => judge.createBrowserRuntime(py, runtimeFiles)))
  for (const slug of PROBLEMS.map((p) => p.slug).filter((_, i) => i % shares === share)) {
    test(`${slug}: the copied drawing with the shown code is Accepted`, async () => {
      const [{ default: data }, { default: solution }, { default: code }, { default: statement }] = await Promise.all([LLD[slug](), SOLUTIONS[slug](), SOLUTION_CODE[slug](), STATEMENTS[slug]()])
      const { canvas, files } = pasted(data, statement.endpoints, solution.doc, code.files)
      const result = await judge.runBrowser({ data, canvas, files, runtime: await python() })
      assert.equal(result.verdict, 'Accepted', JSON.stringify(result).slice(0, 2000))
    })
  }
}

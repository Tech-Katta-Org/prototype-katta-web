// Why this file: LLD mode judges Python in the browser, so renovate's engine, each problem's public data and Python itself are made here at build time
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { canUse } from './can-use.mjs'
import { put, renovateBundle } from './renovate.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
// all git-ignored: rebuilt from the API and the installed package, never edited
export const LLD = join(root, 'src/data/lld')
// Why under public/: the worker loads Pyodide by address from the site itself, so it is copied as it is and never bundled
export const PYODIDE = join(root, 'public/pyodide')

// Each problem's hidden tests and behaviour model, for Submit while sign-in is off. Why the `catches` notes go: they name the wrong designs a test is
// made to fail. Why the API's parser: the judge reads these files with it
export function lldHidden(apiDir, slug) {
  const YAML = createRequire(join(apiDir, 'backend/package.json'))('yaml')
  const at = join(apiDir, 'content/problems2', slug, 'lld')
  const hidden = join(at, 'tests.hidden.yaml')
  const model = join(at, 'model.py')
  return {
    hidden: ((existsSync(hidden) && YAML.parse(readFileSync(hidden, 'utf8'))) || []).map(({ catches, ...row }) => row),
    model: existsSync(model) ? readFileSync(model, 'utf8') : null,
  }
}

// The folder of the solution's design in C++, or null. Why this design: a problem is offered in C++ once the very solution we show has passed in it
export function cppSolution(apiDir, slug) {
  const YAML = createRequire(join(apiDir, 'backend/package.json'))('yaml')
  const at = join(apiDir, 'content/problems2', slug, 'lld')
  if (!existsSync(join(at, 'solution.yaml'))) return null
  const { design } = YAML.parse(readFileSync(join(at, 'solution.yaml'), 'utf8'))
  return existsSync(join(at, 'languages/cpp/correct', design)) ? `correct/${design}@cpp` : null
}

// Why all or nothing: a listed problem without its data could not be run, so it must stop the build
export async function buildLld({ apiDir, slugs, out = LLD, index = `${out}.js`, pyodide = PYODIDE, hidden = `${out}-hidden` }) {
  const { bundleLldEngine, copyPyodide, lldProblemsData } = await renovateBundle()
  // Why renovate's reader: it opens only the public files and drops the notes that name wrong designs, so the hidden tests are never read
  const data = lldProblemsData(apiDir)
  // Why before the engine: a gap in the content should fail at once, not after the slow bundling
  const missing = slugs.filter((slug) => !Object.hasOwn(data, slug))
  if (missing.length) throw new Error(`No LLD data for: ${missing.join(', ')}`)
  await bundleLldEngine(apiDir)
  mkdirSync(out, { recursive: true })
  // Why one file per problem: a reader downloads only the problem they opened
  for (const slug of slugs) put(join(out, `${slug}.js`), `export default ${JSON.stringify({ ...data[slug], ...(cppSolution(apiDir, slug) && { cpp: true }) })}\n`)
  // a removed problem must not linger
  const wanted = new Set(slugs.map((slug) => `${slug}.js`))
  for (const file of readdirSync(out)) if (file.endsWith('.js') && !wanted.has(file)) rmSync(join(out, file))
  // Why one loader per problem: the bundler then gives each its own chunk
  const loaders = slugs.map((slug) => `  ${JSON.stringify(slug)}: () => import('./lld/${slug}.js'),`)
  mkdirSync(dirname(index), { recursive: true })
  put(index, `// Made by dev/lld.mjs. Do not edit.\nexport const LLD = {\n${loaders.join('\n')}\n}\n`)
  // Why a folder and chunks of their own: nothing of them is downloaded until Submit is pressed
  mkdirSync(hidden, { recursive: true })
  for (const slug of slugs) put(join(hidden, `${slug}.js`), `export default ${JSON.stringify(lldHidden(apiDir, slug))}\n`)
  for (const file of readdirSync(hidden)) if (file.endsWith('.js') && !wanted.has(file)) rmSync(join(hidden, file))
  const secretLoaders = slugs.map((slug) => `  ${JSON.stringify(slug)}: () => import('./${basename(hidden)}/${slug}.js'),`)
  put(`${hidden}.js`, `// Made by dev/lld.mjs. Do not edit.\nexport const LLD_HIDDEN = {\n${secretLoaders.join('\n')}\n}\n`)
  // Why wrapped as text: the API's file is CommonJS with no imports, so a function around it makes a module of a few hundred bytes,
  // with no judge loaded for a list row and no rule copied into this repo
  const brief = readFileSync(join(apiDir, 'backend/judge2/lld/submit/brief.js'), 'utf8')
  put(`${out}-brief.js`, `// Made by dev/lld.mjs. Do not edit.\nconst module = { exports: {} }\n;((module) => {\n${brief}\n})(module)\nexport const { briefOf } = module.exports\n`)
  // Why a file of its own: the code screen shows these before any Run, so they cannot wait for Python
  put(`${out}-can-use.js`, `// Made by dev/lld.mjs. Do not edit.\nexport const CAN_USE = ${JSON.stringify(canUse(apiDir))}\n`)
  copyPyodide({ from: join(root, 'node_modules/pyodide'), to: pyodide })
}

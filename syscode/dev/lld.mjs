// Why this file: LLD mode judges Python in the browser, so renovate's engine, each problem's public data and Python itself are made here at build time
import { mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { canUse } from './can-use.mjs'
import { put, renovateBundle } from './renovate.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
// all git-ignored: rebuilt from the API and the installed package, never edited
export const LLD = join(root, 'src/data/lld')
// Why under public/: the worker loads Pyodide by address from the site itself, so it is copied as it is and never bundled
export const PYODIDE = join(root, 'public/pyodide')

// Why all or nothing: a listed problem without its data could not be run, so it must stop the build
export async function buildLld({ apiDir, slugs, out = LLD, index = `${out}.js`, pyodide = PYODIDE }) {
  const { bundleLldEngine, copyPyodide, lldProblemsData } = await renovateBundle()
  // Why renovate's reader: it opens only the public files and drops the notes that name wrong designs, so the hidden tests are never read
  const data = lldProblemsData(apiDir)
  // Why before the engine: a gap in the content should fail at once, not after the slow bundling
  const missing = slugs.filter((slug) => !Object.hasOwn(data, slug))
  if (missing.length) throw new Error(`No LLD data for: ${missing.join(', ')}`)
  await bundleLldEngine(apiDir)
  mkdirSync(out, { recursive: true })
  // Why one file per problem: a reader downloads only the problem they opened
  for (const slug of slugs) put(join(out, `${slug}.js`), `export default ${JSON.stringify(data[slug])}\n`)
  // a removed problem must not linger
  const wanted = new Set(slugs.map((slug) => `${slug}.js`))
  for (const file of readdirSync(out)) if (file.endsWith('.js') && !wanted.has(file)) rmSync(join(out, file))
  // Why one loader per problem: the bundler then gives each its own chunk
  const loaders = slugs.map((slug) => `  ${JSON.stringify(slug)}: () => import('./lld/${slug}.js'),`)
  mkdirSync(dirname(index), { recursive: true })
  put(index, `// Made by dev/lld.mjs. Do not edit.\nexport const LLD = {\n${loaders.join('\n')}\n}\n`)
  // Why wrapped as text: the API's file is CommonJS with no imports, so a function around it makes a module of a few hundred bytes,
  // with no judge loaded for a list row and no rule copied into this repo
  const brief = readFileSync(join(apiDir, 'backend/judge2/lld/submit/brief.js'), 'utf8')
  put(`${out}-brief.js`, `// Made by dev/lld.mjs. Do not edit.\nconst module = { exports: {} }\n;((module) => {\n${brief}\n})(module)\nexport const { briefOf } = module.exports\n`)
  // Why a file of its own: the code screen shows these before any Run, so they cannot wait for Python
  put(`${out}-can-use.js`, `// Made by dev/lld.mjs. Do not edit.\nexport const CAN_USE = ${JSON.stringify(canUse(apiDir))}\n`)
  copyPyodide({ from: join(root, 'node_modules/pyodide'), to: pyodide })
}

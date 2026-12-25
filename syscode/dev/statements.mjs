// Why this file: the problem page shows a statement without the 550 KB judge, so each problem's description is made here, in Node, at build time
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { PATTERNS } from '../src/problem/statement.js'
import { briefOf } from './briefs.mjs'
import { PUBLIC_FILES } from './judge.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
// renovate's own reader of problem.yaml, so both sites describe a problem the same way
const RENOVATE = join(root, '../frontend/src/judge2/hld')
// git-ignored: rebuilt from the API, never edited
export const STATEMENTS = join(root, 'src/data/statements')
// the alias renovate's entry.js uses for the API's judge
const JUDGE = '@katta/hld-judge/'
// Why a fixed list: hidden tests sit in the same folder and must never be opened, so no file is found by listing
const PUBLIC = PUBLIC_FILES

// Why temporary then rename: the tests run side by side, and none may read a half-written file
export function put(file, text) {
  const tmp = `${file}.${process.pid}.tmp`
  writeFileSync(tmp, text)
  renameSync(tmp, file)
}

// Why a hook and not a bundle: renovate's entry.js then runs as it is, so `judged` and `unitRates` cannot drift from renovate's
let hooked
async function judgeOf(apiDir) {
  if (!hooked) {
    hooked = apiDir
    registerHooks({
      resolve: (specifier, context, next) => next(specifier.startsWith(JUDGE) ? pathToFileURL(join(hooked, 'backend/judge2/hld', specifier.slice(JUDGE.length))).href : specifier, context),
    })
  }
  hooked = apiDir
  const load = (name) => import(pathToFileURL(join(RENOVATE, name)))
  const [{ judgedTargets, parseYaml, runHld, unitRates }, { describeProblem }] = await Promise.all([load('entry.js'), load('describe.js')])
  return { judgedTargets, parseYaml, runHld, unitRates, describeProblem }
}

// Why a run of the untouched drawing: it lists every visible test with the judge's own title and stage, so "Checks" needs no judge in the page
async function checksOf(runHld, files, callers) {
  const parts = callers.map((caller, i) => ({ id: `n${i + 1}`, kind: 'client', caller: caller.id }))
  const { tests } = await runHld({ ...files, design: { parts, arrows: [] } })
  return tests.map(({ id, title, stage }) => ({ id, title, stage }))
}

// Why a build error: a new pattern would reach readers as a regular expression
export function checkPatterns(slug, { endpoints }) {
  for (const limit of endpoints.flatMap((e) => [...e.request, ...e.response.rows]).flatMap((row) => row.limits)) {
    if (limit.startsWith('pattern ') && !PATTERNS[limit.slice('pattern '.length)]) throw new Error(`${slug}: no words for the ${limit}; add them in src/problem/statement.js`)
  }
}

// What a design must hold beyond its peak, from the judge's generic tests with this problem's own settings and skips.
// Why read and not typed: a problem may retune a number in its hld.yaml, and the page must say what its judge asks
export function holdsOf(generic, hld) {
  const own = hld?.generic ?? {}
  const of = (id) => {
    const row = generic.tests.find((t) => t.id === id)
    // Why a build error: a renamed test would otherwise drop its line from every page without a word
    if (!row) throw new Error(`hld/tests/generic.yaml has no ${id}`)
    return own[id]?.skip ? null : { ...row.params, ...own[id]?.settings }
  }
  return { headroom: of('H-G09')?.min_multiplier ?? null, rush: of('H-G08')?.multiplier ?? null, part: Boolean(of('H-G12')), zone: Boolean(of('H-G13')) }
}

// Why all or nothing: a problem without a statement must stop the build, not ship as an empty page
export async function buildStatements({ apiDir, slugs, out = STATEMENTS, index = `${out}.js` }) {
  const { judgedTargets, parseYaml, runHld, unitRates, describeProblem } = await judgeOf(apiDir)
  const rates = unitRates()
  const folder = (slug) => join(apiDir, 'content/problems2', slug)
  const missing = slugs.filter((slug) => Object.values(PUBLIC).some((file) => !existsSync(join(folder(slug), file))))
  if (missing.length) throw new Error(`No description for: ${missing.join(', ')}`)
  mkdirSync(out, { recursive: true })
  const generic = parseYaml(readFileSync(join(apiDir, 'backend/judge2/hld/tests/generic.yaml'), 'utf8'), 'generic.yaml')
  for (const slug of slugs) {
    const files = Object.fromEntries(Object.entries(PUBLIC).map(([key, file]) => [key, readFileSync(join(folder(slug), file), 'utf8')]))
    const description = { ...describeProblem(parseYaml(files.problemYaml, `${slug}/problem.yaml`)), judged: await judgedTargets(files), unitRates: rates }
    // Why added here: renovate's describer leaves the drain limit out, though the judge tests it
    const drain = parseYaml(files.problemYaml, `${slug}/problem.yaml`).targets?.queue_drain_within_s
    if (drain) description.targets.queueDrainWithinS = drain
    description.holds = holdsOf(generic, parseYaml(files.hldYaml, `${slug}/hld.yaml`))
    checkPatterns(slug, description)
    // Why here: a wrong example stops the build, and the page gets its words with the statement it already loads
    description.sheet = briefOf({ apiDir, slug, problemYaml: files.problemYaml, parseYaml })
    // Why a module and not .json: Node wants an import attribute for JSON that the Vite dev server then refuses
    description.checks = await checksOf(runHld, files, description.callers)
    put(join(out, `${slug}.js`), `export default ${JSON.stringify(description)}\n`)
  }
  // a removed problem must not linger
  const wanted = new Set(slugs.map((slug) => `${slug}.js`))
  for (const file of readdirSync(out)) if (file.endsWith('.js') && !wanted.has(file)) rmSync(join(out, file))
  // Why one loader per problem: the bundler gives each its own file, so opening a problem downloads only its own
  const loaders = slugs.map((slug) => `  ${JSON.stringify(slug)}: () => import('./statements/${slug}.js'),`)
  mkdirSync(dirname(index), { recursive: true })
  put(index, `// Made by dev/statements.mjs. Do not edit.\nexport const STATEMENTS = {\n${loaders.join('\n')}\n}\n`)
}

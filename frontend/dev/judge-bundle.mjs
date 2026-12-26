// judge-bundle: builds what the browser's Run needs from the API checkout at the commit in .api-ref (FRONTEND.md 2):
//   public/pyodide/                   Pyodide, copied from the pinned npm package so it is served from our own origin (FRONTEND.md 12.2)
//   src/judge2/hld/vendor/hld-judge.js  the HLD judge (backend/judge2/hld/browser.js with what it imports), its own module (21 section 8)
//   src/judge2/hld/vendor/problems.js   the public texts of every problem in content/problems2/ (problem.yaml, hld/hld.yaml, hld/tests.visible.yaml) and nothing else
//   src/judge2/lld/vendor/lld-judge.js     the LLD judge (backend/judge2/lld/browser.js with what it imports), loaded only by the code screen's worker
//   src/judge2/lld/vendor/lld-runtime.js   its Python runtime, the files runtime/files.js lists
//   src/judge2/lld/vendor/lld-cpp-page.js, lld-cpp-run.js, lld-cpp-runtime.js  what C++ needs in the page, in the worker and in Python, loaded only then
//   src/judge2/lld/vendor/lld-problems.js  the public data of every problem that has an lld/ folder, and nothing else
//   src/solution/vendor/<slug>.js, index.js  the one reference solution of each problem with lld/solution.yaml, and the map that loads each on demand
// Every step throws when its input is missing, so a build against the wrong or missing API checkout fails loudly instead of shipping a Run that cannot judge.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const pyodideOut = path.join(root, 'public/pyodide')
// Why its own folder: the HLD judge is decoupled from the LLD judge (21 section 8)
const hldVendorDir = path.join(root, 'src/judge2/hld/vendor')
// Why apart from the HLD's: the two new judges share no code either
const lldDir = path.join(root, 'src/judge2/lld')
const lldVendorDir = path.join(lldDir, 'vendor')
// Why outside judge2/: the reference solutions are what the Solution tab shows, not part of any judge
const solutionVendorDir = path.join(root, 'src/solution/vendor')

// Why these five: pyodide.mjs loads pyodide.asm.mjs and then the wasm, the standard library and the lock file from the same folder; nothing else is read
const PYODIDE_FILES = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']

// Where the API checkout is: API_DIR (CI sets it), else the sibling checkout the harness and the tests use too.
export const apiDir = () => path.resolve(process.env.API_DIR || path.join(root, '../../prototype-katta-api'))

// Why checked first: a missing checkout is the one likely mistake, and "cannot find module" from deep inside a bundler says nothing about it.
const requireApi = (dir) => {
  for (const rel of ['backend/judge2/hld/browser.js', 'backend/judge2/lld/browser.js', 'content/problems2']) {
    if (!existsSync(path.join(dir, rel))) throw new Error(`judge-bundle: ${rel} not found in ${dir}. Check out prototype-katta-api at the commit in .api-ref and set API_DIR to it.`)
  }
}

// One lib build of `entry` into `outDir` as `file`; throws when the file did not appear, so a broken alias never ships silently.
// Why one alias per call: a bundle may only reach the folder named for it, so one judge's build can never resolve a path into the other's (21 section 8).
const bundleOne = async (entry, file, { alias, outDir, define }) => {
  await build({
    root,
    configFile: false,
    logLevel: 'warn',
    // Why off: the lib build would otherwise copy public/ (posters, Pyodide) into the vendor folder
    publicDir: false,
    resolve: { alias },
    ...(define ? { define } : {}),
    build: {
      lib: { entry, formats: ['es'], fileName: () => file },
      outDir,
      emptyOutDir: false,
      minify: false,
      target: 'es2022',
    },
  })
  if (!existsSync(path.join(outDir, file))) throw new Error(`judge-bundle: ${file} did not bundle`)
}

// The HLD judge's browser entry (frontend/src/judge2/hld/entry.js) bundled with its imports into one ES module of its own.
// Why '@katta/hld-judge' names backend/judge2/hld only: the judge's CommonJS files reach `yaml` through the API checkout's node_modules (CI installs them), and
// nothing else of the API is reachable by name.
// Why built in a private folder and renamed into place: three test files call bundleJudge side by side, and a build writes its file in place, so another
// file could import a half-written module; a rename is atomic, so a reader sees the old file or the whole new one.
const bundleHld = async (dir) => {
  const tmp = path.join(hldVendorDir, `.build-${process.pid}`)
  try {
    await bundleOne(path.join(root, 'src/judge2/hld/entry.js'), 'hld-judge.js', {
      alias: { '@katta/hld-judge': path.join(dir, 'backend/judge2/hld') },
      outDir: tmp,
    })
    renameSync(path.join(tmp, 'hld-judge.js'), path.join(hldVendorDir, 'hld-judge.js'))
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}

// The only three files of a problem the browser may receive (21 section 3.3, 22 section 8 Environment). A whitelist, not a blacklist: a file added to a
// problem folder later (a hidden test file, a calibration design, a behaviour model) stays out until someone adds its name here on purpose.
const PUBLIC_FILES = Object.freeze([
  ['problemYaml', 'problem.yaml', true],
  ['hldYaml', 'hld/hld.yaml', true],
  ['visibleTestsYaml', 'hld/tests.visible.yaml', false],
])

// Every problem folder of content/problems2/ as { slug: { problemYaml, hldYaml, visibleTestsYaml } }, read once, in slug order so the output never depends on
// the file system's order. A folder with no problem.yaml is not a problem (the schema file sits beside the folders).
export const problemsData = (dir) => {
  const base = path.join(dir, 'content/problems2')
  const data = {}
  for (const entry of readdirSync(base, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    if (!entry.isDirectory() || !existsSync(path.join(base, entry.name, 'problem.yaml'))) continue
    const files = {}
    for (const [key, rel, required] of PUBLIC_FILES) {
      const file = path.join(base, entry.name, rel)
      if (existsSync(file)) files[key] = readFileSync(file, 'utf8')
      else if (required) throw new Error(`judge-bundle: ${entry.name}/${rel} is missing in ${base}`)
      else files[key] = null
    }
    data[entry.name] = files
  }
  if (!Object.keys(data).length) throw new Error(`judge-bundle: no problem found in ${base}`)
  return data
}

// The data as an ES module the page loads on demand. Why a module and not a JSON file: the page imports it lazily with the bundler's own code splitting, so
// the texts reach the browser only for a problem page that uses the new HLD judge.
const writeProblems = (dir) => {
  mkdirSync(hldVendorDir, { recursive: true })
  const data = problemsData(dir)
  // Why a temporary file and a rename: see bundleHld (parallel test files must never read a half-written module)
  const tmp = path.join(hldVendorDir, `.problems-${process.pid}.js`)
  writeFileSync(tmp, `// GENERATED by dev/judge-bundle.mjs from content/problems2/*: the public texts only. Do not edit, do not commit.\nexport default ${JSON.stringify(data)}\n`)
  renameSync(tmp, path.join(hldVendorDir, 'problems.js'))
  return Object.keys(data)
}

// The LLD judge's browser entry bundled into one ES module of its own.
// Why the three stand-ins: the judge is the server's own CommonJS, which asks for `fs`, `path` and (in Node only) `pyodide`; the browser has none of them, so
// each name is pointed at a small module in src/judge2/lld/shims/. `__dirname` only forms the names those stand-ins answer to.
// Built in a private folder and renamed into place for the same reason as the HLD judge (bundleHld).
const bundleLld = async (dir) => {
  const tmp = path.join(lldVendorDir, `.build-${process.pid}`)
  const shim = (name) => path.join(lldDir, 'shims', `${name}.js`)
  try {
    await bundleOne(path.join(lldDir, 'entry.js'), 'lld-judge.js', {
      alias: [
        { find: '@katta/lld-judge', replacement: path.join(dir, 'backend/judge2/lld') },
        { find: /^(node:)?fs$/, replacement: shim('fs') },
        { find: /^(node:)?path$/, replacement: shim('path') },
        { find: /^pyodide$/, replacement: shim('pyodide') },
      ],
      define: { __dirname: JSON.stringify('/judge2/lld/load') },
      outDir: tmp,
    })
    renameSync(path.join(tmp, 'lld-judge.js'), path.join(lldVendorDir, 'lld-judge.js'))
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}

// The page's own small bundle (src/judge2/lld/page-entry.js): a second one, so the problem page never loads the judge to word a note or a rule
const bundleLldPage = async (dir) => {
  const tmp = path.join(lldVendorDir, `.build-page-${process.pid}`)
  try {
    await bundleOne(path.join(lldDir, 'page-entry.js'), 'lld-page.js', { alias: { '@katta/lld-judge': path.join(dir, 'backend/judge2/lld') }, outDir: tmp })
    renameSync(path.join(tmp, 'lld-page.js'), path.join(lldVendorDir, 'lld-page.js'))
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}

// What a reader who chose C++ gets besides. Why two bundles: one is for the page and one for its worker, and neither may stand in what a Python reader loads
const bundleCpp = async (dir) => {
  const tmp = path.join(lldVendorDir, `.build-cpp-${process.pid}`)
  try {
    for (const name of ['page', 'run']) {
      await bundleOne(path.join(lldDir, `cpp-${name}-entry.js`), `lld-cpp-${name}.js`, { alias: { '@katta/lld-judge': path.join(dir, 'backend/judge2/lld') }, outDir: tmp })
      renameSync(path.join(tmp, `lld-cpp-${name}.js`), path.join(lldVendorDir, `lld-cpp-${name}.js`))
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}

// Why a temporary file and a rename: parallel test files must never read a half-written module
const writeModule = (file, note, value) => {
  const tmp = path.join(lldVendorDir, `.${file}-${process.pid}`)
  writeFileSync(tmp, `// GENERATED by dev/judge-bundle.mjs: ${note}. Do not edit, do not commit.\nexport default ${JSON.stringify(value)}\n`)
  renameSync(tmp, path.join(lldVendorDir, file))
}

// The judge's Python files, from the one list the server installs from (runtime/files.js), so the browser never runs a file the server does not
// `list`: FOREIGN_FILES are the ones only a design in C++ needs
export const lldRuntime = (dir, list = 'RUNTIME_FILES') => {
  const { [list]: names, runtimeFilePath } = createRequire(import.meta.url)(path.join(dir, 'backend/judge2/lld/runtime/files.js'))
  return Object.fromEntries(names.map((rel) => [rel, readFileSync(runtimeFilePath(rel), 'utf8')]))
}

// The public data of every problem with an lld/ folder: { slug: { problem, lld, visible, demands } }. A whitelist of three files, as for the HLD: the hidden
// tests, the behaviour model, the reference solutions and the calibration drawings are never read. `demands` is what the generic tests ask of every design, in
// words (api judge2/lld/demands.js).
// Why parsed here and not shipped as text: two keys name the wrong designs each test is calibrated against (`generic.catches` in lld.yaml, `catches` on a
// test), and comments explain answers; parsing drops both.
export const lldProblemsData = (dir) => {
  const base = path.join(dir, 'content/problems2')
  // Why the API's own parser: the judge reads these files with it, and the frontend has no YAML parser of its own
  const apiRequire = createRequire(path.join(dir, 'backend/package.json'))
  const YAML = apiRequire('yaml')
  const { demandsFor } = apiRequire('./judge2/lld/demands.js')
  const read = (file) => YAML.parse(readFileSync(file, 'utf8'))
  const data = {}
  for (const entry of readdirSync(base, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const at = path.join(base, entry.name)
    if (!entry.isDirectory() || !existsSync(path.join(at, 'lld/lld.yaml'))) continue
    const lld = read(path.join(at, 'lld/lld.yaml'))
    if (lld.generic) delete lld.generic.catches
    const visible = (read(path.join(at, 'lld/tests.visible.yaml')) || []).map(({ catches, ...row }) => row)
    const problem = read(path.join(at, 'problem.yaml'))
    data[entry.name] = { problem, lld, visible, demands: demandsFor(lld, problem) }
  }
  return data
}

// The engine alone: judge, page words and Python runtime, with no problem's data. Why exported: syscode makes the same engine but ships one data file per
// problem of its own, and building it through this one function keeps the two sites from judging differently
export const bundleLldEngine = async (dir) => {
  mkdirSync(lldVendorDir, { recursive: true })
  writeModule('lld-runtime.js', 'the Python files of judge2/lld/runtime', lldRuntime(dir))
  await bundleLld(dir)
  await bundleLldPage(dir)
  writeModule('lld-cpp-runtime.js', 'the Python files that run compiled programs', lldRuntime(dir, 'FOREIGN_FILES'))
  await bundleCpp(dir)
}

const writeLld = async (dir) => {
  mkdirSync(lldVendorDir, { recursive: true })
  const problems = lldProblemsData(dir)
  writeModule('lld-problems.js', 'the public data of the problems with an lld/ folder', problems)
  await bundleLldEngine(dir)
  return Object.keys(problems)
}

// Why temporary file then rename: see bundleHld
const writeAtomic = (outDir, file, text) => {
  const tmp = path.join(outDir, `.${file}-${process.pid}`)
  writeFileSync(tmp, text)
  renameSync(tmp, path.join(outDir, file))
}

// The only fields of a part of the drawing that ship. Why a whitelist: a field added to the loader later stays out until someone names it here
const PART_FIELDS = ['id', 'kind', 'caller', 'sizes', 'settings', 'zone', 'component']

// What one problem's Solution tab gets: the five public texts, the drawing and the files of the ONE design solution.yaml names. Never its README, its
// drawing.yaml, its folder name, the calibration's expected verdicts or another design.
const solutionOf = (dir, base, slug) => {
  const apiRequire = createRequire(path.join(dir, 'backend/package.json'))
  const YAML = apiRequire('yaml')
  // Why the API's own loader: the calibration judges a design through it, so the reader sees the code that passes
  const { loadDesigns } = apiRequire('./judge2/lld/calibrate/designs.js')
  const lld = path.join(base, slug, 'lld')
  const { design: name, title, summary, how, why, tradeoffs } = YAML.parse(readFileSync(path.join(lld, 'solution.yaml'), 'utf8'))
  const designs = loadDesigns(slug, { root: base })
  // Why checked against the list: a typo, or a path such as ../wrong/x, must fail the build and never ship another folder
  if (!designs.listed('correct').includes(name)) throw new Error(`judge-bundle: ${slug}/lld/solution.yaml names "${name}", which is not in designs/correct`)
  if (![title, summary].every((t) => typeof t === 'string') || ![how, why, tradeoffs].every(Array.isArray)) throw new Error(`judge-bundle: ${slug}/lld/solution.yaml needs title, summary, how, why and tradeoffs`)
  const { canvas, files } = designs.design(`correct/${name}`)
  // Why by the part and not by the text: a design holds only a placeholder comment for an outside service, in any wording; the real text is the problem's
  // own, as the code screen shows it
  for (const part of canvas.parts) {
    const file = `${part.id}.yaml`
    if (part.kind !== 'external-service' || !(file in files)) continue
    files[file] = YAML.parse(readFileSync(path.join(lld, 'lld.yaml'), 'utf8')).outside_service?.file
    if (typeof files[file] !== 'string') throw new Error(`judge-bundle: ${slug}/lld/lld.yaml has no outside_service.file for ${file}`)
  }
  const parts = canvas.parts.map((p) => Object.fromEntries(PART_FIELDS.filter((k) => p[k] !== undefined).map((k) => [k, p[k]])))
  const arrows = canvas.arrows.map(({ from, to }) => ({ from, to }))
  return { title, summary, how, why, tradeoffs, canvas: { parts, arrows }, files }
}

// One module per problem with lld/solution.yaml, so a page downloads only its own, and an index.js that maps slug -> loader. A problem without the file is
// left out (an API commit from before the solutions has none, and the page then has no Solution tab). `base` and `outDir` are parameters for the tests.
export const writeSolutions = (dir, { base = path.join(dir, 'content/problems2'), outDir = solutionVendorDir } = {}) => {
  mkdirSync(outDir, { recursive: true })
  const slugs = readdirSync(base, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(path.join(base, e.name, 'lld/solution.yaml')))
    .map((e) => e.name)
    .sort()
  const note = '// GENERATED by dev/judge-bundle.mjs from content/problems2/*/lld: the reference solutions. Do not edit, do not commit.\n'
  for (const slug of slugs) writeAtomic(outDir, `${slug}.js`, `${note}export default ${JSON.stringify(solutionOf(dir, base, slug))}\n`)
  const rows = slugs.map((s) => `  ${JSON.stringify(s)}: () => import(${JSON.stringify(`./${s}.js`)}),\n`).join('')
  writeAtomic(outDir, 'index.js', `${note}export default {\n${rows}}\n`)
  // Why removed: a solution withdrawn upstream must not stay in the next build. Dot files are a parallel run's half-written ones
  const wanted = new Set(['index.js', ...slugs.map((s) => `${s}.js`)])
  for (const f of readdirSync(outDir)) if (!f.startsWith('.') && !wanted.has(f)) rmSync(path.join(outDir, f), { force: true })
  return slugs
}

// Pyodide from the npm package pinned in package.json (the version the API pins, JUDGE.md 6). A manifest of the decoded byte sizes lets the worker show an exact progress line
// (the host may compress the files, so the response's Content-Length is not their real size).
// Why a "current?" check before copying: three test files each call bundleJudge in parallel (node --test runs files side by side), and the copy below deletes the
// folder first, so one file could be mid-copy while another's build read public/pyodide (ENOENT on python_stdlib.zip). When every file is already there at its
// package size, nothing is deleted or rewritten, so a parallel reader never sees a half-copied folder; only the very first run (or a Pyodide upgrade) copies.
const pyodideIsCurrent = (from, to) => {
  try {
    const wanted = PYODIDE_FILES.map((name) => ({ name, bytes: statSync(path.join(from, name)).size }))
    const made = JSON.parse(readFileSync(path.join(to, 'manifest.json'), 'utf8'))
    return wanted.every((w) => statSync(path.join(to, w.name)).size === w.bytes) && JSON.stringify(made.files) === JSON.stringify(wanted)
  } catch {
    return false
  }
}

// Why the two folders are parameters: syscode copies its own installed package into its own public/; the defaults are renovate's
export const copyPyodide = ({ from = path.join(root, 'node_modules/pyodide'), to = pyodideOut } = {}) => {
  if (pyodideIsCurrent(from, to)) return
  rmSync(to, { recursive: true, force: true })
  mkdirSync(to, { recursive: true })
  const files = PYODIDE_FILES.map((name) => {
    const src = path.join(from, name)
    if (!existsSync(src)) throw new Error(`judge-bundle: ${name} not found in node_modules/pyodide (run npm ci)`)
    cpSync(src, path.join(to, name))
    return { name, bytes: statSync(src).size }
  })
  writeFileSync(path.join(to, 'manifest.json'), JSON.stringify({ files }))
}

// Runs all of it; the result says which API checkout it used and which problems' public texts went in.
export const bundleJudge = async ({ dir = apiDir() } = {}) => {
  requireApi(dir)
  mkdirSync(hldVendorDir, { recursive: true })
  await bundleHld(dir)
  const problems = writeProblems(dir)
  const lldProblems = await writeLld(dir)
  const solutions = writeSolutions(dir)
  copyPyodide()
  return { dir, problems, lldProblems, solutions }
}

// Run directly (npm run judge:bundle, predev, prebuild): print one line, and fail the process on any error.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  bundleJudge().then(
    ({ dir, problems, lldProblems, solutions }) => console.log(`judge-bundle: HLD judge (${problems.join(', ')}), LLD judge (${lldProblems.join(', ')}), ${solutions.length} reference solutions and Pyodide ready (API at ${dir})`),
    (err) => {
      console.error(err.message)
      process.exit(1)
    },
  )
}

// judge-bundle: builds what the browser's Run needs from the API checkout at the commit in .api-ref (FRONTEND.md 2):
//   src/judge/vendor/judge-core.js    the judge core (backend/judge/core) bundled to one ES module, so Run and Submit use one copy of the judge
//   src/judge/vendor/components.json  the components lookup data (role, model, defaults, props), which GET /v1/components does not carry
//   public/pyodide/                   Pyodide, copied from the pinned npm package so it is served from our own origin (FRONTEND.md 12.2)
// Every step throws when its input is missing, so a build against the wrong or missing API checkout fails loudly instead of shipping a Run that cannot judge.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const vendorDir = path.join(root, 'src/judge/vendor')
const pyodideOut = path.join(root, 'public/pyodide')

// Why these five: pyodide.mjs loads pyodide.asm.mjs and then the wasm, the standard library and the lock file from the same folder; nothing else is read
const PYODIDE_FILES = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']

// Where the API checkout is: API_DIR (CI sets it), else the sibling checkout the harness and the tests use too.
export const apiDir = () => path.resolve(process.env.API_DIR || path.join(root, '../../prototype-katta-api'))

// Why checked first: a missing checkout is the one likely mistake, and "cannot find module" from deep inside a bundler says nothing about it.
const requireApi = (dir) => {
  for (const rel of ['backend/judge/core/index.js', 'content/components.json']) {
    if (!existsSync(path.join(dir, rel))) throw new Error(`judge-bundle: ${rel} not found in ${dir}. Check out prototype-katta-api at the commit in .api-ref and set API_DIR to it.`)
  }
}

// The same lookup the API builds in services/componentStore.js, as data: each block with its capacity model and settings, and each cloud service as a
// reference to its block. The worker expands it (src/judge/lookup.js), so a service does not repeat its block's settings in the file.
// Why not import the API's own builder: it needs the API's node_modules (mongoose) and the frontend build must not.
export const componentsData = (dir) => {
  const { components } = JSON.parse(readFileSync(path.join(dir, 'content/components.json'), 'utf8'))
  if (!Array.isArray(components) || !components.length) throw new Error('judge-bundle: content/components.json has no components')
  const blocks = components
    .filter((c) => c.provider === null)
    .map((c) => ({ id: c.id, title: c.title, block: c.id, role: c.role, props: c.props, defaults: Object.fromEntries(c.props.map((p) => [p.key, p.default])), model: c.model }))
  const services = components.filter((c) => c.provider !== null).map((c) => [c.id, c.title, c.block])
  return { blocks, services }
}

// The judge core is CommonJS (the server loads it with require), so it is bundled once here into an ES module the worker can import in dev and in the build.
// Why the alias: the entry file names the core by a stable path, whatever the checkout's location.
// Why two outputs: judge-core.js is the whole judge for the worker; judge-static.js is only the design-only wiring rules (the HLD judge's layout and
// profiles), which the page itself loads for the live path checks (K5) without pulling Pyodide's host or the runner onto the page's thread.
const CORE_OUTPUTS = Object.freeze([
  ['src/judge/core-entry.js', 'judge-core.js'],
  ['src/judge/static-entry.js', 'judge-static.js'],
])

const bundleCore = async (dir) => {
  for (const [entry, file] of CORE_OUTPUTS) await bundleOne(dir, path.join(root, entry), file)
}

// One lib build of `entry` into the vendor folder as `file`; throws when the file did not appear, so a broken alias never ships silently
const bundleOne = async (dir, entry, file) => {
  await build({
    root,
    configFile: false,
    logLevel: 'warn',
    // Why off: the lib build would otherwise copy public/ (posters, Pyodide) into the vendor folder
    publicDir: false,
    resolve: { alias: { '@katta/judge-core': path.join(dir, 'backend/judge/core') } },
    build: {
      lib: { entry, formats: ['es'], fileName: () => file },
      outDir: vendorDir,
      emptyOutDir: false,
      minify: false,
      target: 'es2022',
    },
  })
  if (!existsSync(path.join(vendorDir, file))) throw new Error(`judge-bundle: ${file} did not bundle`)
}

// Pyodide from the npm package pinned in package.json (the version the API pins, JUDGE.md 6). A manifest of the decoded byte sizes lets the worker show an exact progress line
// (the host may compress the files, so the response's Content-Length is not their real size).
// Why a "current?" check before copying: three test files each call bundleJudge in parallel (node --test runs files side by side), and the copy below deletes the
// folder first, so one file could be mid-copy while another's build read public/pyodide (ENOENT on python_stdlib.zip). When every file is already there at its
// package size, nothing is deleted or rewritten, so a parallel reader never sees a half-copied folder; only the very first run (or a Pyodide upgrade) copies.
const pyodideIsCurrent = (from) => {
  try {
    const wanted = PYODIDE_FILES.map((name) => ({ name, bytes: statSync(path.join(from, name)).size }))
    const made = JSON.parse(readFileSync(path.join(pyodideOut, 'manifest.json'), 'utf8'))
    return wanted.every((w) => statSync(path.join(pyodideOut, w.name)).size === w.bytes) && JSON.stringify(made.files) === JSON.stringify(wanted)
  } catch {
    return false
  }
}

const copyPyodide = () => {
  const from = path.join(root, 'node_modules/pyodide')
  if (pyodideIsCurrent(from)) return
  rmSync(pyodideOut, { recursive: true, force: true })
  mkdirSync(pyodideOut, { recursive: true })
  const files = PYODIDE_FILES.map((name) => {
    const src = path.join(from, name)
    if (!existsSync(src)) throw new Error(`judge-bundle: ${name} not found in node_modules/pyodide (run npm ci)`)
    cpSync(src, path.join(pyodideOut, name))
    return { name, bytes: statSync(src).size }
  })
  writeFileSync(path.join(pyodideOut, 'manifest.json'), JSON.stringify({ files }))
}

// Runs all three; the result says which API checkout it used.
export const bundleJudge = async ({ dir = apiDir() } = {}) => {
  requireApi(dir)
  mkdirSync(vendorDir, { recursive: true })
  writeFileSync(path.join(vendorDir, 'components.json'), JSON.stringify(componentsData(dir)))
  await bundleCore(dir)
  copyPyodide()
  return { dir }
}

// Run directly (npm run judge:bundle, predev, prebuild): print one line, and fail the process on any error.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  bundleJudge().then(
    ({ dir }) => console.log(`judge-bundle: core, components and Pyodide ready (API at ${dir})`),
    (err) => {
      console.error(err.message)
      process.exit(1)
    },
  )
}

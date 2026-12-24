// Why this file: Run judges in the browser, so the judge and each problem's public texts are made here from the pinned API, never copied into the repo
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
// both git-ignored: rebuilt from the API, never edited
export const BUNDLE = join(root, 'src/data/judge.js')
export const TEXTS = join(root, 'src/data/judge')
// Why a fixed list by name: hidden tests sit in the same folder and must never be opened, so no file is found by listing
export const PUBLIC_FILES = Object.freeze({ problemYaml: 'problem.yaml', hldYaml: 'hld/hld.yaml', visibleTestsYaml: 'hld/tests.visible.yaml' })

// Why temporary then rename: tests run side by side, and none may import a half-written module
function put(file, text) {
  const tmp = `${file}.${process.pid}.tmp`
  writeFileSync(tmp, text)
  renameSync(tmp, file)
}

// Why its own lib build: the judge is CommonJS with its own `yaml`, and one ES module of it can be tested in Node and imported by the worker
async function bundle(apiDir, out) {
  const tmp = `${out}.build-${process.pid}`
  try {
    await build({
      root,
      configFile: false,
      logLevel: 'warn',
      // Why off: the lib build would otherwise copy public/ next to the bundle
      publicDir: false,
      resolve: {
        alias: {
          '@renovate': join(root, '../frontend/src'),
          '@katta/hld-judge': join(apiDir, 'backend/judge2/hld'),
          '@katta-api': join(apiDir, 'backend/judge2/hld'),
        },
      },
      build: { lib: { entry: join(root, 'dev/judge-entry.js'), formats: ['es'], fileName: () => 'judge.js' }, outDir: tmp, emptyOutDir: true, minify: true, target: 'es2022' },
    })
    renameSync(join(tmp, 'judge.js'), out)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}

// Why all or nothing: a problem without its texts could not be run, so it must stop the build
export async function buildJudge({ apiDir, slugs, out = BUNDLE, texts = TEXTS }) {
  const folder = (slug) => join(apiDir, 'content/problems2', slug)
  const missing = slugs.flatMap((slug) => Object.values(PUBLIC_FILES).filter((file) => !existsSync(join(folder(slug), file))).map((file) => `${slug}/${file}`))
  if (missing.length) throw new Error(`The judge build needs these files: ${missing.join(', ')}`)
  mkdirSync(texts, { recursive: true })
  for (const slug of slugs) {
    const files = Object.fromEntries(Object.entries(PUBLIC_FILES).map(([key, file]) => [key, readFileSync(join(folder(slug), file), 'utf8')]))
    put(join(texts, `${slug}.js`), `export default ${JSON.stringify(files)}\n`)
  }
  // a removed problem must not linger
  const wanted = new Set(slugs.map((slug) => `${slug}.js`))
  for (const file of readdirSync(texts)) if (file.endsWith('.js') && !wanted.has(file)) rmSync(join(texts, file))
  await bundle(apiDir, out)
}

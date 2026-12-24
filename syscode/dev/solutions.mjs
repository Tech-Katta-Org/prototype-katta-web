// Why this file: the Solutions tab shows our solution with no server and no layout code, so each drawing is finished here, at build time, with renovate's own functions
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { put, renovateBundle } from './renovate.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const RENOVATE = join(root, '../frontend')
// git-ignored: rebuilt from the API, never edited
export const SOLUTIONS = join(root, 'src/data/solutions')
// Why a folder apart: the code is for LLD mode only, and the HLD modules stay free of it
export const CODE = join(root, 'src/data/solution-code')

// Why renovate's writer first, into a throwaway folder: it checks that the named design is a correct one and reads it as the judge does.
// Its output holds code and texts of both modes, so it is split here and never lands under src/ whole.
async function read(apiDir, base) {
  const { writeSolutions } = await renovateBundle()
  const tmp = mkdtempSync(join(tmpdir(), 'syscode-solutions-'))
  try {
    writeFileSync(join(tmp, 'package.json'), '{"type":"module"}')
    const found = writeSolutions(apiDir, { base, outDir: tmp })
    const out = new Map()
    for (const slug of found) out.set(slug, (await import(pathToFileURL(join(tmp, `${slug}.js`)))).default)
    return out
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}

// a file named in a text, such as `link_server.py`
const FILE = /`([\w-]+)\.(?:py|sql|cql|yaml)`/g

// Why: the texts are shared with renovate, which shows the code; here a reader sees only parts. So a part's file is called by the part's name,
// and a sentence about a helper file that is no part (it only says where the code lies) is left out.
export function withoutFiles(texts, partIds) {
  return texts.filter((text) => [...text.matchAll(FILE)].every(([, name]) => partIds.has(name))).map((text) => text.replace(FILE, '`$1`'))
}

// Why all or nothing: a listed problem without a solution, or one the canvas cannot hold, must stop the build and not ship an empty tab
export async function buildSolutions({ apiDir, slugs, base = join(apiDir, 'content/problems2'), out = SOLUTIONS, index = `${out}.js`, code = out === SOLUTIONS ? CODE : `${out}-code` }) {
  const missing = slugs.filter((slug) => !existsSync(join(base, slug, 'lld/solution.yaml')))
  if (missing.length) throw new Error(`No solution for: ${missing.join(', ')}`)
  const load = (path) => import(pathToFileURL(join(RENOVATE, 'src', path)))
  // Why imported late: syscode's catalog reads data/catalog.js, which this same build has just written
  const [{ fromSolution }, { sizeRows }, { catalog }] = await Promise.all([load('solution/use.js'), load('solution/words.js'), import('../src/canvas/catalog.js')])
  const solutions = await read(apiDir, base)
  mkdirSync(out, { recursive: true })
  mkdirSync(code, { recursive: true })
  for (const slug of slugs) {
    const { title, canvas, files, ...texts } = solutions.get(slug)
    // Why in the drawing's order: the files are read part by part, as the parts are listed in Sizes; a file of no part goes last
    const place = (name) => (canvas.parts.findIndex((part) => part.id === name.replace(/\.\w+$/, '')) + 1 || Infinity)
    const ordered = Object.keys(files).sort((a, b) => place(a) - place(b) || a.localeCompare(b)).map((name) => ({ name, code: files[name] }))
    if (!ordered.length) throw new Error(`${slug}: the solution has no code files`)
    // Why the texts unfiltered here: LLD shows the files they name
    put(join(code, `${slug}.js`), `export default ${JSON.stringify({ summary: texts.summary, how: texts.how, why: texts.why, tradeoffs: texts.tradeoffs, files: ordered })}\n`)
    const ids = new Set(canvas.parts.map((part) => part.id))
    const [how, why, tradeoffs] = [texts.how, texts.why, texts.tradeoffs].map((list) => withoutFiles(list, ids))
    const [summary] = withoutFiles([texts.summary], ids)
    if (!summary || !how.length || !why.length || !tradeoffs.length) throw new Error(`${slug}: a text of the solution speaks only of code files`)
    let doc
    try {
      // Why no files here: the canvas holds only the drawing
      doc = fromSolution({ canvas, files: {} }, catalog).canvas
    } catch (error) {
      throw new Error(`${slug}: ${error.message}`)
    }
    // Why field by field: a key added to the loader later stays out until someone names it here
    put(join(out, `${slug}.js`), `export default ${JSON.stringify({ title, summary, how, why, tradeoffs, doc, sizes: sizeRows(canvas.parts, catalog) })}\n`)
  }
  // a removed problem must not linger
  const wanted = new Set(slugs.map((slug) => `${slug}.js`))
  for (const dir of [out, code]) for (const file of readdirSync(dir)) if (file.endsWith('.js') && !wanted.has(file)) rmSync(join(dir, file))
  // Why one loader per problem: the bundler gives each its own file, so only the solution asked for is downloaded
  const loaders = slugs.map((slug) => `  ${JSON.stringify(slug)}: () => import('./solutions/${slug}.js'),`)
  mkdirSync(dirname(index), { recursive: true })
  put(index, `// Made by dev/solutions.mjs. Do not edit.\nexport const SOLUTIONS = {\n${loaders.join('\n')}\n}\n`)
  const codeLoaders = slugs.map((slug) => `  ${JSON.stringify(slug)}: () => import('./${basename(code)}/${slug}.js'),`)
  put(`${code}.js`, `// Made by dev/solutions.mjs. Do not edit.\nexport const SOLUTION_CODE = {\n${codeLoaders.join('\n')}\n}\n`)
}

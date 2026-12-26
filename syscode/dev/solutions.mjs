// Why this file: the Solutions tab shows our solution with no server and no layout code, so each drawing is finished here, at build time, with renovate's own functions
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { cppSolution } from './lld.mjs'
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
// the same in a text about the C++ files: a part's code file is a .cpp and a helper a header
const cppTexts = (texts, names) => texts.map((text) => text.replace(/`([\w-]+)\.py`/g, (_, name) => `\`${name}.${names.includes(`${name}.cpp`) ? 'cpp' : 'h'}\``))

// Why: the texts are shared with renovate, which shows the code; here a reader sees only parts. So a part's file is called by the part's name,
// and a sentence about a helper file that is no part (it only says where the code lies) is left out.
export function withoutFiles(texts, partIds) {
  return texts.filter((text) => [...text.matchAll(FILE)].every(([, name]) => partIds.has(name))).map((text) => text.replace(FILE, '`$1`'))
}

// Why: an id is how code calls a part (`lb`, `bookings_db`); a reader is shown words. Only what the rules below would get wrong is listed
const WHOLE = { lb: 'Load balancer', cdn: 'CDN', push: 'Push service', changes: 'Change queue' }
const WORDS = { api: 'API', apikey: 'API key', cpu: 'CPU', db: 'database', docs: 'documents', earning: 'earnings', groupcart: 'group cart', like: 'likes', notify: 'notification', renew: 'renewal', saved: 'saved homes' }

export function plainName(id) {
  if (WHOLE[id]) return WHOLE[id]
  // the second of two alike is a letter: api_a, score_server_b
  const name = id.split('_').map((word, i, all) => (i && i === all.length - 1 && /^[ab]$/.test(word) ? word.toUpperCase() : (WORDS[word] ?? word))).join(' ')
  return name[0].toUpperCase() + name.slice(1)
}

// Why rewritten first: a method in brackets reads as a part only with a word before it. And "The worker in Payout worker" says it twice
const REWRITES = [
  [/ \(`(OrderService\.status)`\)/g, ' at `$1`'],
  [/ \(`(RideStore\.month_of)`\)/g, ' by `$1`'],
  [/The worker in (`\w+_worker`)/g, '$1'],
]
// a class of the code, with or without a method
const CLASS = /`([A-Z][a-z]\w*)(?:\.\w+)?`/g

// Why the parts' files: a class lies in a part's file or in a module that file imports, and the reader knows only the part
function ownerOf(name, ids, files) {
  const uses = new RegExp(`^(?:class ${name}\\b|from \\w+ import [^\\n]*\\b${name}\\b)`, 'm')
  const owners = [...ids].filter((id) => uses.test(files[`${id}.py`] ?? ''))
  if (owners.length !== 1) throw new Error(`no one part for the class ${name} (found ${owners.join(', ') || 'none'})`)
  return owners[0]
}

// Why with "the": in a sentence the plain name is an ordinary noun, "goes to the booking server". `before` is the text in front of it
function said(id, before) {
  const start = /(?:^|[.!?:] )$/.test(before)
  // only an ordinary first letter is lowered, never that of "API" or "CDN"
  const noun = plainName(id).replace(/^[A-Z](?=[a-z])/, (first) => first.toLowerCase())
  // "API A" and "score server B" are names of their own
  if (/ [AB]$/.test(noun)) return start ? plainName(id) : noun
  if (/\b(?:the|a|an|one|each|every|its|this|that|no)\s$/i.test(before)) return noun
  return `${start ? 'The' : 'the'} ${noun}`
}

// A text with part ids and class names as plain names; field names such as `seat_id` stay as code. `ids` are the parts the reader sizes, without the callers
export function plainly(text, ids, files) {
  return REWRITES.reduce((out, [from, to]) => out.replace(from, to), text)
    .replace(CLASS, (_, name, at, all) => said(ownerOf(name, ids, files), all.slice(0, at)))
    .replace(/`([^`]+)`/g, (code, word, at, all) => (ids.has(word) ? said(word, all.slice(0, at)) : code))
}

// Why: Copy HLD Solution gives a part the plain name as its label, and LLD names its file, and what code calls, from the label (model.js ensureFiles).
// `ids` are the parts' own names in the solution, in the order of `nodes`; the result maps each to that file
function stemsOf(ids, nodes, { stemFor, BLOCKS }, blockOf) {
  const taken = new Set()
  const stems = new Map()
  nodes.forEach((node, i) => {
    const block = blockOf(node.component)
    // a client has no file
    if (!BLOCKS[block]) return
    const stem = stemFor(node.label, block, taken)
    taken.add(stem)
    stems.set(ids[i], { stem, ext: BLOCKS[block] })
  })
  return stems
}

// Why not every whole word: an id can be an ordinary word too ("push", "changes"). Code and texts name a part only in quotes or as a file; in YAML
// also as a bare key or value, so there everything before a comment counts
export function renameParts(text, stems, yaml = false) {
  const changed = [...stems].filter(([id, { stem }]) => id !== stem).map(([id]) => id)
  if (!changed.length) return text
  const word = new RegExp(`(?<![A-Za-z0-9_])(?:${changed.join('|')})(?![A-Za-z0-9_])`, 'g')
  return text.split('\n').map((line) => line.replace(word, (id, at) => {
    const before = line.slice(0, at)
    const after = line.slice(at + id.length)
    const quoted = /["'`]$/.test(before) && after.startsWith(before.at(-1))
    const named = quoted || /^\.(?:py|cpp|sql|cql|yaml)\b/.test(after) || (yaml && !before.includes('#'))
    return named ? stems.get(id).stem : id
  })).join('\n')
}

// Why the build stops: a shown file that the copied drawing does not ask for, or one it asks for that is not shown, is code that fails when pasted.
// A file of no part is a helper, which the reader adds by name: it may only be Python, or a header in C++, and may not take a Python part's name
function checkNames(slug, names, stems, language) {
  const cpp = language === 'cpp'
  const parts = new Set([...stems.values()].map(({ stem, ext }) => `${stem}.${cpp && ext === 'py' ? 'cpp' : ext}`))
  const taken = new Set([...stems.values()].map(({ stem }) => stem))
  const missing = [...parts].filter((name) => !names.includes(name))
  const wrong = names.filter((name) => !parts.has(name) && !(cpp ? name.endsWith('.h') : name.endsWith('.py') && !taken.has(name.slice(0, -3)) && name !== 'main.py'))
  if (missing.length || wrong.length) throw new Error(`${slug}: the shown files do not match the copied drawing (missing ${missing.join(', ') || 'none'}; extra ${wrong.join(', ') || 'none'})`)
}

// Why all or nothing: a listed problem without a solution, or one the canvas cannot hold, must stop the build and not ship an empty tab
export async function buildSolutions({ apiDir, slugs, base = join(apiDir, 'content/problems2'), out = SOLUTIONS, index = `${out}.js`, code = out === SOLUTIONS ? CODE : `${out}-code`, codeCpp = `${code}-cpp` }) {
  const missing = slugs.filter((slug) => !existsSync(join(base, slug, 'lld/solution.yaml')))
  if (missing.length) throw new Error(`No solution for: ${missing.join(', ')}`)
  const load = (path) => import(pathToFileURL(join(RENOVATE, 'src', path)))
  // Why imported late: syscode's catalog reads data/catalog.js, which this same build has just written
  const [{ fromSolution }, { sizeRows }, model, kinds, { codeKinds }, { catalog }] = await Promise.all([
    ...['solution/use.js', 'solution/words.js', 'judge2/lld/model.js', 'judge2/lld/kinds.js', 'judge2/lld/vendor/lld-page.js'].map(load),
    import('../src/canvas/catalog.js'),
  ])
  // Why: without the cloud kinds a cloud part would get no file, as on a page that had not added them (useLld.js)
  kinds.addKinds(codeKinds)
  const lldRules = { stemFor: model.stemFor, BLOCKS: kinds.BLOCKS }
  const solutions = await read(apiDir, base)
  mkdirSync(out, { recursive: true })
  mkdirSync(code, { recursive: true })
  mkdirSync(codeCpp, { recursive: true })
  const { loadDesigns } = createRequire(import.meta.url)(join(apiDir, 'backend/judge2/lld/calibrate/designs.js'))
  const inCpp = []
  for (const slug of slugs) {
    const { title, canvas, files, ...texts } = solutions.get(slug)
    // Why in the drawing's order: the files are read part by part, as the parts are listed in Sizes; a file of no part goes last
    const place = (name) => (canvas.parts.findIndex((part) => part.id === name.replace(/\.\w+$/, '')) + 1 || Infinity)
    const orderedOf = (all) => Object.keys(all).sort((a, b) => place(a) - place(b) || a.localeCompare(b)).map((name) => ({ name, code: all[name] }))
    const ordered = orderedOf(files)
    if (!ordered.length) throw new Error(`${slug}: the solution has no code files`)
    const ids = new Set(canvas.parts.map((part) => part.id))
    const [how, why, tradeoffs] = [texts.how, texts.why, texts.tradeoffs].map((list) => withoutFiles(list, ids))
    const [summary] = withoutFiles([texts.summary], ids)
    if (!summary || !how.length || !why.length || !tradeoffs.length) throw new Error(`${slug}: a text of the solution speaks only of code files`)
    const sized = canvas.parts.filter((part) => part.kind !== 'client')
    const names = sized.map((part) => plainName(part.id))
    // two parts that read the same could not be told apart
    if (new Set(names).size < names.length) throw new Error(`${slug}: two parts have one name: ${names.join(', ')}`)
    const parts = new Set(sized.map((part) => part.id))
    let doc, plain
    try {
      // Why no files here: the canvas holds only the drawing
      doc = fromSolution({ canvas, files: {} }, catalog).canvas
      plain = [title, summary, ...how, ...why, ...tradeoffs].map((text) => plainly(text, parts, files))
    } catch (error) {
      throw new Error(`${slug}: ${error.message}`)
    }
    // as made from the solution, a node's label is its part's id
    const own = doc.nodes.map((node) => node.label)
    // Why no label for a caller: it then goes by its own name, as on the reader's canvas
    doc = { ...doc, nodes: doc.nodes.map(({ label, ...node }) => (node.component === 'client' ? node : { ...node, label: plainName(label) })) }
    // Why renamed: the code must name what the copied drawing's files are called
    const stems = stemsOf(own, doc.nodes, lldRules, catalog.blockOf)
    const shownOf = (list, language) => {
      const shown = list.map(({ name, code: source }) => {
        const [, id, ext] = /^(.*)\.(\w+)$/.exec(name)
        return { name: `${stems.get(id)?.stem ?? id}.${ext}`, code: renameParts(source, stems, ext === 'yaml') }
      })
      checkNames(slug, shown.map((file) => file.name), stems, language)
      return shown
    }
    const shown = shownOf(ordered)
    const renamed = (text) => renameParts(text, stems)
    // Why the texts unfiltered here: LLD shows the files they name
    const codeModule = (list, of) => `export default ${JSON.stringify({ summary: of([texts.summary])[0], how: of(texts.how), why: of(texts.why), tradeoffs: of(texts.tradeoffs), files: list })}\n`
    put(join(code, `${slug}.js`), codeModule(shown, (list) => list.map(renamed)))
    // the same design in C++. Why the outside services from the Python files: only there they have the problem's own text
    const cpp = cppSolution(apiDir, slug)
    if (cpp) {
      const made = loadDesigns(slug, { root: base }).design(cpp).files
      const outside = Object.fromEntries(canvas.parts.filter((part) => part.kind === 'external-service').map((part) => [`${part.id}.yaml`, files[`${part.id}.yaml`]]))
      const list = shownOf(orderedOf({ ...made, ...outside }), 'cpp')
      put(join(codeCpp, `${slug}.js`), codeModule(list, (some) => cppTexts(some.map(renamed), list.map((file) => file.name))))
      inCpp.push(slug)
    }
    const sizes = sizeRows(canvas.parts, catalog).map((row) => ({ ...row, id: plainName(row.id) }))
    const [name, lead] = plain
    const rest = plain.slice(2)
    const lists = { how: rest.splice(0, how.length), why: rest.splice(0, why.length), tradeoffs: rest }
    // Why field by field: a key added to the loader later stays out until someone names it here
    put(join(out, `${slug}.js`), `export default ${JSON.stringify({ title: name, summary: lead, ...lists, doc, sizes })}\n`)
  }
  // a removed problem must not linger
  const wanted = new Set(slugs.map((slug) => `${slug}.js`))
  for (const dir of [out, code]) for (const file of readdirSync(dir)) if (file.endsWith('.js') && !wanted.has(file)) rmSync(join(dir, file))
  for (const file of readdirSync(codeCpp)) if (file.endsWith('.js') && !inCpp.includes(file.slice(0, -3))) rmSync(join(codeCpp, file))
  // Why one loader per problem: the bundler gives each its own file, so only the solution asked for is downloaded
  const loaders = slugs.map((slug) => `  ${JSON.stringify(slug)}: () => import('./solutions/${slug}.js'),`)
  mkdirSync(dirname(index), { recursive: true })
  put(index, `// Made by dev/solutions.mjs. Do not edit.\nexport const SOLUTIONS = {\n${loaders.join('\n')}\n}\n`)
  for (const [dir, list] of [[code, slugs], [codeCpp, inCpp]]) {
    const codeLoaders = list.map((slug) => `  ${JSON.stringify(slug)}: () => import('./${basename(dir)}/${slug}.js'),`)
    put(`${dir}.js`, `// Made by dev/solutions.mjs. Do not edit.\nexport const SOLUTION_CODE = {\n${codeLoaders.join('\n')}\n}\n`)
  }
}

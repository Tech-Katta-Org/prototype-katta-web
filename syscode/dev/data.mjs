// Why this file: the problem list is made from the pinned API's content at build time, so the site needs no server for it
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildJudge } from './judge.mjs'
import { buildLld } from './lld.mjs'
import { buildSolutions } from './solutions.mjs'
import { buildStatements } from './statements.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
// git-ignored: it is rebuilt from the API, never edited
const OUT = join(root, 'src/data/problems.js')
// a level outside these would have no label or colour on screen
const LEVELS = ['easy', 'medium', 'hard']
// the same shape the router accepts, so every row leads to a page
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

// Why the order: API_DIR is what CI passes; else the pinned checkout beside the repo, else one inside it
export function findApi(env = process.env.API_DIR) {
  const tried = env ? [resolve(env)] : [resolve(root, '../../api-pinned'), resolve(root, '../_api')]
  const found = tried.find((dir) => existsSync(join(dir, 'content/problems')))
  if (!found) throw new Error(`No problem content found. Set API_DIR to a checkout of the API at .api-ref. Looked in: ${tried.join(', ')}`)
  return found
}

// Why field by field: keys starting with _ are internal notes and must never reach the site
function pick(file, raw) {
  const { number, slug, title, difficulty, topics, related } = raw
  const bad = (what) => new Error(`${file}: bad ${what}`)
  if (!Number.isInteger(number) || number < 1) throw bad('number')
  if (typeof slug !== 'string' || !SLUG.test(slug)) throw bad('slug')
  if (typeof title !== 'string' || !title) throw bad('title')
  if (!LEVELS.includes(difficulty)) throw bad(`difficulty "${difficulty}"`)
  if (!Array.isArray(topics) || !topics.every((t) => typeof t === 'string')) throw bad('topics')
  const names = (list) => (Array.isArray(list) ? list.filter((s) => typeof s === 'string') : [])
  return { number, slug, title, difficulty, topics, related: { articles: names(related?.articles), problems: names(related?.problems) } }
}

// Why parameters: tests build from their own folder into their own file
export function buildData({ apiDir = findApi(), out = OUT } = {}) {
  const dir = join(apiDir, 'content/problems')
  const list = readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => pick(f, JSON.parse(readFileSync(join(dir, f), 'utf8'))))
  // two problems with one number or slug would share progress or a page
  for (const key of ['number', 'slug']) {
    const seen = new Set()
    for (const p of list) {
      if (seen.has(p[key])) throw new Error(`Two problems have the ${key} ${p[key]}`)
      seen.add(p[key])
    }
  }
  list.sort((a, b) => a.number - b.number)
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, `// Made by dev/data.mjs from the API content. Do not edit.\nexport const PROBLEMS = ${JSON.stringify(list)}\n`)
  return list
}

// Why only plain parts and these fields: cloud-vendor parts come later, and notes (keys starting with _) must not ship
export function buildCatalogData({ apiDir = findApi(), out = join(root, 'src/data/catalog.js') } = {}) {
  const { components } = JSON.parse(readFileSync(join(apiDir, 'content/components.json'), 'utf8'))
  const prop = ({ key, kind, min, max, default: value }) => ({ key, kind, min, max, default: value })
  const parts = components
    .filter((c) => c.provider === null)
    .map(({ id, title, category, role, aliases, summary, props }) => ({ id, title, category, role, provider: null, aliases: aliases ?? [], summary: summary ?? '', props: (props ?? []).map(prop) }))
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, `// Made by dev/data.mjs from the API content. Do not edit.\nexport const CATALOG = ${JSON.stringify(parts)}\n`)
  return parts
}

// Why one call for both: the list and the statements must come from the same checkout
export async function buildAll() {
  const apiDir = findApi()
  const list = buildData({ apiDir })
  buildCatalogData({ apiDir })
  const slugs = list.map((p) => p.slug)
  await buildStatements({ apiDir, slugs })
  await buildJudge({ apiDir, slugs })
  await buildSolutions({ apiDir, slugs })
  await buildLld({ apiDir, slugs })
}

// Why the check: importing this file from a test must not write anything
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await buildAll()

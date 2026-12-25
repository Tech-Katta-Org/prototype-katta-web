// Why this file: the data test and the budget test must search for the same hidden LLD texts, so the list is made once
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// Why eight: shorter texts are ordinary words that any file may hold
const MIN = 8
// the files of a problem a reader may see somewhere on the site
const PUBLIC = ['problem.yaml', 'hld/hld.yaml', 'hld/tests.visible.yaml', 'lld/lld.yaml', 'lld/tests.visible.yaml', 'lld/solution.yaml']
// Why these too: they are the statements the site shows, and a hidden test may quote a rule every reader has already read
const BRIEFS = new URL('../content/briefs/', import.meta.url)

// Every id, title and reason of every hidden LLD test, as a list of { text, forms }: `forms` are the ways a file could hold it
export function lldSecrets(apiDir) {
  // Why the API's parser: titles and reasons come quoted, folded or plain, which a pattern over the lines would miss
  const YAML = createRequire(join(apiDir, 'backend/package.json'))('yaml')
  const problems = join(apiDir, 'content/problems2')
  const slugs = readdirSync(problems)
  const read = (slug, file) => (existsSync(join(problems, slug, file)) ? readFileSync(join(problems, slug, file), 'utf8') : '')
  const rows = slugs.flatMap((slug) => YAML.parse(read(slug, 'lld/tests.hidden.yaml')) ?? [])
  // Why titles and reasons already public are left out: a hidden test may be titled like a visible HLD test, and finding that text proves no leak
  const briefs = readdirSync(BRIEFS).map((file) => readFileSync(new URL(file, BRIEFS), 'utf8'))
  const published = [...briefs, ...slugs.flatMap((slug) => PUBLIC.map((file) => read(slug, file)))].join('\n')
  const clean = (list) => list.filter((text) => typeof text === 'string' && text.trim().length >= MIN).map((text) => text.trim())
  const texts = new Set([...clean(rows.map((row) => row.id)), ...clean(rows.flatMap((row) => [row.title, row.why])).filter((text) => !published.includes(text))])
  // Why both forms: the data modules write strings as JSON, which escapes quotes and line breaks
  return [...texts].map((text) => ({ text, forms: [text, JSON.stringify(text).slice(1, -1)] }))
}

// Which of the secrets `shipped` holds
export const leaked = (secrets, shipped) => secrets.filter(({ forms }) => forms.some((form) => shipped.includes(form))).map(({ text }) => text)

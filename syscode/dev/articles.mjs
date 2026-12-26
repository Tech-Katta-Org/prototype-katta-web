// Why this file: the Concepts and Components articles live in the API as published, so their pages are made from those files at build time and no second copy is kept here
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
// renovate's own pure files, so order, groups, numbers, heading ids and "used in" cannot drift between the two sites
import { buildLearnIndex, headingIds, problemForArticle } from '../../frontend/src/learn/order.js'
import { SECTIONS } from '../../frontend/src/learn/sections.js'
import { usedIn } from '../../frontend/src/learn/usedIn.js'
import { put } from './statements.mjs'
import { ARTICLE_PROBLEMS } from './articleProblems.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
// git-ignored: rebuilt from the API, never edited
const OUT = join(root, 'src/data')
// the two sections syscode shows; the guides and real systems of the same index are not part of this track
const SHOWN = ['concepts', 'components']
// Why a folder of its own in the API: renovate reads content/articles, and these must never show there. `aws` is the track and the articles' section
const AWS = 'aws'
const AWS_DIR = 'content/learn-aws'
// Why one section: the syllabus has groups and no larger parts, and the track page and the rail head each section
const AWS_SECTION = 'Services'
// Why closed: a new kind must be given a renderer before it can ship, or its words would be missing from the page
export const KINDS = ['h2', 'h3', 'p', 'list', 'table', 'code', 'fig', 'more', 'lab', 'example', 'type', 'analogy']
// renovate's drawings for these sections; src/learn/ArticleFigure.jsx loads them under the same two names
export const FIGURE_FILES = { networking: 'figs/concepts/networking-essentials.jsx', redis: 'figs/components/redis.jsx', caching: 'figs/concepts/caching.jsx', sharding: 'figs/concepts/sharding.jsx', 'numbers-to-know': 'figs/concepts/numbers-to-know.jsx', 'database-indexing': 'figs/concepts/database-indexing.jsx', 'scaling-reads': 'figs/concepts/scaling-reads.jsx', 'scaling-writes': 'figs/concepts/scaling-writes.jsx', 'contention': 'figs/concepts/contention.jsx', 'long-jobs': 'figs/concepts/long-jobs.jsx', 'workflows': 'figs/concepts/workflows.jsx', 'real-time-updates': 'figs/concepts/real-time-updates.jsx', 'cap-theorem': 'figs/concepts/cap-theorem.jsx', 'consistent-hashing': 'figs/concepts/consistent-hashing.jsx', 'big-files': 'figs/concepts/big-files.jsx', 'kafka-in-practice': 'figs/components/kafka-in-practice.jsx', 'postgresql': 'figs/components/postgresql.jsx', 'dynamodb': 'figs/components/dynamodb.jsx', 'cassandra': 'figs/components/cassandra.jsx', 'api-design': 'figs/concepts/api-design.jsx', 'data-modelling': 'figs/concepts/data-modelling.jsx', 'nearby-search': 'figs/concepts/nearby-search.jsx', 'change-capture': 'figs/concepts/change-capture.jsx', 'sketches': 'figs/concepts/sketches.jsx', 'time-series': 'figs/concepts/time-series.jsx', 'vector-search': 'figs/concepts/vector-search.jsx', 'api-gateways': 'figs/components/api-gateways.jsx', 'elasticsearch': 'figs/components/elasticsearch.jsx', 'temporal': 'figs/components/temporal.jsx', 'flink': 'figs/components/flink.jsx', 'zookeeper': 'figs/components/zookeeper.jsx', 'aws-how-to-choose': 'figs/aws/aws-how-to-choose.jsx', 'aws-compute': 'figs/aws/aws-compute.jsx', 'aws-containers': 'figs/aws/aws-containers.jsx', 'aws-messaging': 'figs/aws/aws-messaging.jsx', 'aws-storage': 'figs/aws/aws-storage.jsx', 'aws-relational': 'figs/aws/aws-relational.jsx', 'aws-dynamodb': 'figs/aws/aws-dynamodb.jsx', 'aws-cache': 'figs/aws/aws-cache.jsx', 'aws-edge': 'figs/aws/aws-edge.jsx', 'aws-load-balancers': 'figs/aws/aws-load-balancers.jsx', 'aws-api-entry': 'figs/aws/aws-api-entry.jsx', 'aws-streams': 'figs/aws/aws-streams.jsx', 'aws-workflows': 'figs/aws/aws-workflows.jsx', 'aws-identity': 'figs/aws/aws-identity.jsx', 'aws-secrets-keys': 'figs/aws/aws-secrets-keys.jsx', 'aws-protection': 'figs/aws/aws-protection.jsx', 'aws-monitoring': 'figs/aws/aws-monitoring.jsx', 'aws-special-databases': 'figs/aws/aws-special-databases.jsx', 'aws-search-vectors': 'figs/aws/aws-search-vectors.jsx', 'aws-notify-people': 'figs/aws/aws-notify-people.jsx', 'aws-analytics': 'figs/aws/aws-analytics.jsx', 'aws-ai': 'figs/aws/aws-ai.jsx' }
// the panel beside the text stays a short list, as renovate's does
const MOST_PROBLEMS = 8
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const MADE = '// Made by dev/articles.mjs from the API content. Do not edit.\n'

// Why read from the source: which ids a module draws is then known without loading React, and a new drawing needs no list here
function drawnIds() {
  const drawn = new Map()
  for (const [name, file] of Object.entries(FIGURE_FILES)) {
    const ids = [...readFileSync(join(root, '../frontend/src', file), 'utf8').matchAll(/"([a-z0-9-]+)":\{C:/g)]
    if (!ids.length) throw new Error(`${file}: no figures found`)
    for (const [, id] of ids) drawn.set(id, name)
  }
  return drawn
}

// Why into folds too: a block inside a "go deeper" is shown like any other
const flat = (body) => body.flatMap((block) => [block, ...(block.t === 'more' ? flat(block.body) : [])])

function read(dir, name) {
  const file = join(dir, name)
  if (!existsSync(file)) throw new Error(`Articles: ${name} is missing`)
  return JSON.parse(readFileSync(file, 'utf8'))
}

// Why all or nothing: a broken or lost article must stop the build, not ship as a page with a hole
function check(article, name) {
  const bad = (what) => new Error(`${name}: ${what}`)
  const [section, slug] = name.split('/')
  if (article.section !== section) throw bad(`unknown section "${article.section}"`)
  if (article.slug !== slug.replace('.json', '') || !SLUG.test(article.slug)) throw bad('bad slug')
  const unknown = flat(article.body).find((block) => !KINDS.includes(block.t))
  if (unknown) throw bad(`unknown block kind "${unknown.t}"`)
  // the page shows each as a link, so nothing but a web address over TLS may get there
  for (const { url } of article.sources ?? []) if (!url?.startsWith('https://') || !URL.canParse(url)) throw bad(`source is not https: ${url}`)
}

// Why one shape for both tracks: the rail, the bar and the track page read any track the same way. `short` because they have no room for the half after the colon
const listed = (article, no) => ({ slug: article.slug, title: article.title, short: article.title.split(': ')[0], no })

// Why its own reader: this folder has a flat index and a flat list of groups. A group with no article yet is left out, so no heading stands empty
function readAws(apiDir) {
  const dir = join(apiDir, AWS_DIR)
  const names = read(dir, 'index.json').articles
  const unlisted = readdirSync(dir).find((file) => file.endsWith('.json') && !['index.json', 'groups.json'].includes(file) && !names.includes(file.slice(0, -5)))
  if (unlisted) throw new Error(`${AWS}/${unlisted} is not in index.json`)
  const groups = read(dir, 'groups.json')
  const articles = names.map((slug) => {
    const article = read(dir, `${slug}.json`)
    check(article, `${AWS}/${slug}.json`)
    // an article of an unknown group would be on no list and have no way to it
    if (!groups.some(([id]) => id === article.group)) throw new Error(`${AWS}/${slug}.json: unknown group "${article.group}"`)
    return article
  })
  const used = groups.map(([key, title, about]) => ({ key, title, about, items: articles.filter((a) => a.group === key) })).filter((group) => group.items.length)
  // "13", not "AWS // 13": as wide as the other track's numbers, so the rows line up on a phone and in the rail
  const number = (a) => a.no.replace(/^\D+/, '')
  return {
    articles,
    sections: [{ id: AWS, name: AWS_SECTION, groups: used.map(({ key, title, items }) => ({ key, title, items: items.map((a) => listed(a, number(a))) })) }],
    aboutGroup: Object.fromEntries(used.map(({ key, about }) => [key, about])),
  }
}

// `slugs` are the problems syscode has, so "Used in" never leads to a missing page
// `linked` is a parameter only so that a test can hand in a table of its own
export async function buildArticles({ apiDir, slugs, out = OUT, linked = ARTICLE_PROBLEMS }) {
  const dir = join(apiDir, 'content/articles')
  const { articles: index } = read(dir, 'index.json')
  const names = index.filter((name) => SHOWN.includes(name.split('/')[0]))
  // a file the index does not list would be lost without a word
  for (const section of SHOWN) {
    const unlisted = readdirSync(join(dir, section)).find((file) => file.endsWith('.json') && !names.includes(`${section}/${file.slice(0, -5)}`))
    if (unlisted) throw new Error(`${section}/${unlisted} is not in index.json`)
  }
  const articles = names.map((name) => {
    const article = read(dir, `${name}.json`)
    check(article, `${name}.json`)
    return article
  })
  const aws = readAws(apiDir)
  const every = [...articles, ...aws.articles]
  // Why across both tracks: their pages share one folder and one table of loaders
  const seen = new Set()
  for (const { slug } of every) {
    if (seen.has(slug)) throw new Error(`Two articles have the slug ${slug}`)
    seen.add(slug)
  }

  // the API's own rule for "N min read", so both sites say the same number
  const { countMinutes } = (await import(pathToFileURL(join(apiDir, 'backend/services/articleStore.js')).href)).default
  const links = read(dir, 'problem-links.json')
  const known = new Set(slugs)
  // Why the whole table and not only the articles read: a mistyped slug must not wait for its article to be published
  for (const [article, problems] of Object.entries(linked)) {
    const unknown = problems.find((slug) => !known.has(slug))
    if (unknown) throw new Error(`articleProblems.mjs: ${article} names an unknown problem "${unknown}"`)
  }
  // the problem each guide is the answer to; a guide that is not written yet leads nowhere and is skipped, as renovate does
  const problemsOf = (slug) => {
    const found = usedIn(slug).map((guide) => {
      const file = join(dir, 'interview-questions', `${guide}.json`)
      return existsSync(file) ? problemForArticle(JSON.parse(readFileSync(file, 'utf8')), links, known) : null
    })
    // Why the hand-picked ones first: they were chosen for this article, so the limit must never cut them for a found one
    return [...new Set([...(linked[slug] ?? []), ...found.filter(Boolean)])].slice(0, MOST_PROBLEMS)
  }
  const drawn = drawnIds()

  const folder = join(out, 'articles')
  mkdirSync(folder, { recursive: true })
  for (const article of every) {
    const h2s = article.body.flatMap((block, at) => (block.t === 'h2' ? [{ at, x: block.x }] : []))
    // Why the "h-": a heading such as "Video" must never take the id of a part of the page
    const ids = headingIds(h2s.map((h) => h.x)).map((id) => `h-${id}`)
    const drawings = Object.fromEntries(flat(article.body).flatMap((block) => (block.t === 'fig' && drawn.has(block.id) ? [[block.id, drawn.get(block.id)]] : [])))
    const page = { ...article, headings: h2s.map(({ at, x }, i) => ({ at, id: ids[i], x })), minutes: countMinutes(article), usedIn: problemsOf(article.slug), drawings }
    put(join(folder, `${article.slug}.js`), `${MADE}export default ${JSON.stringify(page)}\n`)
  }
  // a removed article must not linger
  for (const file of readdirSync(folder)) if (file.endsWith('.js') && !seen.has(file.slice(0, -3))) rmSync(join(folder, file))
  const loaders = every.map(({ slug }) => `  ${JSON.stringify(slug)}: () => import('./articles/${slug}.js'),`)
  put(join(out, 'articles.js'), `${MADE}export const ARTICLE_FILES = {\n${loaders.join('\n')}\n}\n`)
  put(join(out, 'article-example.js'), `${MADE}export default ${JSON.stringify(read(dir, 'example.json'))}\n`)

  const groups = read(dir, 'groups.json')
  const about = (section, key) => groups[section].find(([id]) => id === key)?.[2]
  const { sections } = buildLearnIndex(articles)
  const list = SHOWN.map((id) => ({
    id,
    name: SECTIONS.find((section) => section.id === id).name,
    groups: sections.get(id).map((group) => ({
      key: group.key,
      title: group.label,
      items: group.items.map(({ article, no }) => listed(article, no)),
    })),
  }))
  // Why the words about them apart: this list is in the first view of every page, the track page alone reads the rest
  const deks = Object.fromEntries(articles.map(({ slug, dek }) => [slug, dek]))
  // concepts are described group by group; the components' one group in groups.json describes the whole section
  const aboutGroup = Object.fromEntries(list[0].groups.map(({ key }) => [key, about('concepts', key)]))
  const aboutSection = { components: about('components', 'tools') }
  // Why added below the system design lines and not mixed into them: that track's data then stays exactly as it was
  put(join(out, 'article-list.js'), `${MADE}export const SECTIONS = ${JSON.stringify(list)}\nexport const TRACK_SECTIONS = { 'system-design': SECTIONS, ${AWS}: ${JSON.stringify(aws.sections)} }\n`)
  const awsWords = { deks: Object.fromEntries(aws.articles.map(({ slug, dek }) => [slug, dek])), aboutGroup: aws.aboutGroup, aboutSection: {} }
  put(join(out, 'article-deks.js'), `${MADE}export const DEKS = ${JSON.stringify(deks)}\nexport const ABOUT_GROUP = ${JSON.stringify(aboutGroup)}\nexport const ABOUT_SECTION = ${JSON.stringify(aboutSection)}\nexport const TRACK_WORDS = { 'system-design': { deks: DEKS, aboutGroup: ABOUT_GROUP, aboutSection: ABOUT_SECTION }, ${AWS}: ${JSON.stringify(awsWords)} }\n`)
  return { list, articles: every }
}

// Why: the words of these pages are published and final, so this holds every page against its file in the API
import test from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import './alias.mjs'
import './jsx.mjs'
import { buildArticles, FIGURE_FILES, KINDS } from '../dev/articles.mjs'
import { findApi } from '../dev/data.mjs'

const { createElement } = await import('react')
const { renderToStaticMarkup } = await import('react-dom/server')
const { articleOf, articlesOf, hasArticles, isArticle, neighbours, sectionsOf } = await import('../src/learn/articleIndex.js')
const { ARTICLE_FILES } = await import('../src/data/articles.js')
const { default: example } = await import('../src/data/article-example.js')
const { ABOUT_GROUP, ABOUT_SECTION, TRACK_WORDS } = await import('../src/data/article-deks.js')
const { PROBLEMS } = await import('../src/data/problems.js')
const { LESSONS } = await import('../src/learn/system-design/lessons.js')
const { ArticleBlocks, RENDERERS } = await import('../src/learn/ArticleBlocks.jsx')
const { ArticleView } = await import('../src/learn/ArticleView.jsx')
const { ArticleVideo } = await import('../src/learn/ArticleVideo.jsx')
const { VIDEOS, videoUrl } = await import('../src/learn/videos.js')
const { parseRoute } = await import('../src/router.js')
const { TRACKS, showsLessons, trackOf } = await import('../src/learn/tracks.js')
const { Learn } = await import('../src/pages/Learn.jsx')
const { Track } = await import('../src/pages/Track.jsx')
const { TrackRail } = await import('../src/learn/TrackRail.jsx')

const API = findApi()
const content = join(API, 'content/articles')
const awsContent = join(API, 'content/learn-aws')
const json = (name) => JSON.parse(readFileSync(join(content, name), 'utf8'))
// the two sections of this track, in the order the content gives
const NAMES = json('index.json').articles.filter((name) => /^(concepts|components)\//.test(name))
const ARTICLES = articlesOf('system-design')
const SECTIONS = sectionsOf('system-design')
const AWS = articlesOf('aws')
// Why both tracks: one renderer and one build serve them, so what holds a page to its file holds for every page
const PAGES = await Promise.all([...ARTICLES, ...AWS].map(async ({ slug }) => (await ARTICLE_FILES[slug]()).default))
const trackFor = (article) => (article.section === 'aws' ? 'aws' : 'system-design')
const source = (page) => (page.section === 'aws' ? JSON.parse(readFileSync(join(awsContent, `${page.slug}.json`), 'utf8')) : json(`${page.section}/${page.slug}.json`))
const blocks = (body) => body.flatMap((block) => [block, ...(block.t === 'more' ? blocks(block.body) : [])])
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

const html = (component, props) => renderToStaticMarkup(createElement(component, props))
const page = (article) => html(ArticleView, { track: trackFor(article), article, example, finished: false, unsaved: null, isDone: () => false, onDone() {}, onFinish() {} })
// Why tags leave no space behind: `code` sits inside a sentence, and the sentence must read as it was written
const words = (markup) => markup.replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot|#x27);/g, (_, name) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#x27': "'" })[name])
// backticks mark `code` in running text and are not shown; in a code block they are the code itself
const shown = (text) => text.replace(/`([^`]+)`/g, '$1')
// every string a reader must see, in the file's order: block kinds and figure ids are names, and a lab is not shown
const strings = (value) => {
  if (typeof value === 'string') return [shown(value)]
  if (Array.isArray(value)) return value.flatMap(strings)
  if (value.t === 'lab') return []
  return Object.entries(value).flatMap(([key, inner]) => (key === 't' || key === 'id' ? [] : value.t === 'code' && key === 'x' ? [inner] : strings(inner)))
}
const inOrder = (text, list, at) => {
  let from = 0
  for (const want of list) {
    const found = text.indexOf(want, from)
    assert.ok(found >= 0, `${at}: lost or out of order: ${want.slice(0, 80)}`)
    from = found + want.length
  }
}

test('every article of both sections has a page and an address, in the order of the content', () => {
  assert.equal(NAMES.length, 31)
  assert.deepEqual(ARTICLES.map((a) => a.slug).sort(), NAMES.map((name) => name.split('/')[1]).sort())
  assert.deepEqual(Object.keys(ARTICLE_FILES).sort(), [...ARTICLES, ...AWS].map((a) => a.slug).sort())
  for (const { slug } of ARTICLES) assert.deepEqual(parseRoute(`/p/syscode/learn/system-design/${slug}`), { page: 'learn', slug: 'system-design', lesson: slug })
  assert.deepEqual(SECTIONS.map((s) => [s.name, s.groups.map((g) => g.title)]), [
    ['Concepts', ['Core', 'Patterns', 'Specialised data']],
    ['Components', ['Data stores and search', 'Streams and workflows', 'Gateways and coordination']],
  ])
  for (const section of SECTIONS) {
    for (const group of section.groups) {
      const places = group.items.map(({ slug }) => NAMES.indexOf(`${section.id}/${slug}`))
      assert.deepEqual(places, [...places].sort((a, b) => a - b), group.title)
    }
  }
  assert.equal(neighbours('system-design', ARTICLES[0].slug).previous, null)
  assert.equal(neighbours('system-design', ARTICLES.at(-1).slug).next, null)
  // Why named: "Next" must cross from the last concept into the first component
  assert.equal(neighbours('system-design', 'change-capture').next.slug, 'redis')
})

test('the AWS track lists its articles, under their syllabus groups', () => {
  assert.deepEqual(AWS.map((a) => a.slug), JSON.parse(readFileSync(join(awsContent, 'index.json'), 'utf8')).articles)
  // Why all eight: every syllabus group has its articles now, and each must stand under its own heading
  assert.deepEqual(sectionsOf('aws').map((s) => s.groups.map((g) => g.title)), [['Start here', 'Run your code', 'Let users in', 'Store data', 'Connect the parts', 'Keep it safe', 'See what happens', 'Analyse and predict']])
  // the numbers are the syllabus's own: all 22 are written, so none may be missing or out of order
  assert.deepEqual(AWS.map((a) => articleOf('aws', a.slug).no), ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22'])
  assert.deepEqual(parseRoute('/p/syscode/learn/aws/aws-messaging'), { page: 'learn', slug: 'aws', lesson: 'aws-messaging' })
  // a track with nothing written has no pages, whatever the address says
  for (const { slug } of TRACKS) assert.equal(hasArticles(slug), ['system-design', 'aws'].includes(slug), slug)
})

// Why: "Next" at the end of one course must not drop the reader into another
test('previous, next, the rail and the count stay inside one track', () => {
  for (const track of ['system-design', 'aws']) {
    for (const { slug } of articlesOf(track)) {
      for (const near of Object.values(neighbours(track, slug))) assert.ok(!near || isArticle(track, near.slug), `${track}/${slug}`)
    }
  }
  const rail = html(TrackRail, { track: 'aws', current: 'aws-messaging', isDone: () => false, folded: false, onFold() {} })
  assert.match(rail, /0 of 22 done/)
  assert.doesNotMatch(rail, /\/learn\/system-design/)
})

test('an article is found only under its own track', () => {
  for (const path of ['/learn/system-design/aws-messaging', '/learn/aws/caching', '/learn/azure/aws-messaging', '/learn/constructor/aws-messaging']) {
    assert.deepEqual(parseRoute(`/p/syscode${path}`), { page: 'notFound' }, path)
  }
})

// Why: AWS is open to everybody (owner, 2026-12-26), so a reader without the draft address must get the articles, with no preview line and no switch in any link
test('the open AWS track shows its articles to everybody', () => {
  const track = html(Track, { track: 'aws', isDone: () => false, isStarted: () => false })
  assert.match(track, /22 articles</)
  for (const markup of [track, page(PAGES.find((made) => made.slug === 'aws-messaging'))]) {
    assert.match(markup, /href="[^"]*\/learn\/aws/)
    assert.doesNotMatch(markup, /draft=1|Preview\. This page is not open|Coming soon/)
  }
})

// Why closed by hand: the next track is written behind the same gate, so only whoever holds the draft address may see it, and every link there must keep the switch
test('a closed track is hidden without ?draft=1 and keeps the switch in its links', (t) => {
  t.after(() => (trackOf('aws').open = true))
  trackOf('aws').open = false
  assert.equal(showsLessons(trackOf('aws'), false), false)
  for (const lesson of [undefined, 'aws-messaging']) assert.match(html(Learn, { slug: 'aws', lesson, draft: false }), /Coming soon/)
  const track = html(Track, { track: 'aws', isDone: () => false, isStarted: () => false })
  assert.match(track, /22 articles</)
  const article = page(PAGES.find((made) => made.slug === 'aws-messaging'))
  for (const markup of [track, article]) {
    const links = [...markup.matchAll(/href="([^"]*\/learn\/[^"]*)"/g)].map((m) => m[1])
    assert.ok(links.length > 0 && links.every((link) => link.endsWith('?draft=1')), links.join())
    assert.match(markup, /Preview\. This page is not open/)
  }
})

// Why: a box that only says something is missing must not stand on a track that has no videos and no linked problems
test('an AWS article has no video box, no Video button and no empty problem card', () => {
  const markup = page(PAGES.find((made) => made.slug === 'aws-messaging'))
  assert.doesNotMatch(markup, /id="video"|lbvideo|class="lused"|on its way/)
})

test('the lessons that left have no address', () => {
  for (const { slug } of LESSONS) assert.deepEqual(parseRoute(`/p/syscode/learn/system-design/${slug}`), { page: 'notFound' }, slug)
})

test('each page file holds its article as the content has it, and each summary is the article\'s own', () => {
  for (const made of PAGES) {
    const file = source(made)
    for (const [key, value] of Object.entries(file)) assert.deepEqual(made[key], value, `${made.slug} ${key}`)
    assert.equal(TRACK_WORDS[trackFor(made)].deks[made.slug], file.dek)
    assert.ok(made.minutes >= 3)
  }
  const groups = json('groups.json')
  assert.deepEqual(Object.values(ABOUT_GROUP), groups.concepts.map((g) => g[2]))
  assert.equal(ABOUT_SECTION.components, groups.components[0][2])
  const aws = JSON.parse(readFileSync(join(awsContent, 'groups.json'), 'utf8'))
  assert.equal(TRACK_WORDS.aws.aboutGroup.connect, aws.find(([id]) => id === 'connect')[2])
  assert.equal(TRACK_WORDS.aws.deks['aws-messaging'], source(PAGES.find((made) => made.slug === 'aws-messaging')).dek)
})

test('every kind of block in use has a renderer', () => {
  assert.deepEqual(Object.keys(RENDERERS).sort(), [...KINDS].sort())
  for (const made of PAGES) for (const { t } of blocks(made.body)) assert.ok(Object.hasOwn(RENDERERS, t), `${made.slug}: ${t}`)
  // Why: a kind from a newer content file must cost its drawing only
  const unknown = { ...PAGES[0], headings: [], body: [{ t: 'new-kind', x: 'still read' }, { t: 'another' }] }
  assert.equal(html(ArticleBlocks, { article: unknown, example }), '<p>still read</p>')
})

test('no lab is shown or announced', () => {
  const labs = PAGES.flatMap((made) => blocks(made.body).filter((b) => b.t === 'lab').map((lab) => [made, lab]))
  assert.ok(labs.length > 0, 'the content has labs to hide')
  for (const [made, lab] of labs) {
    const text = words(page(made))
    for (const string of [lab.x, lab.go]) assert.ok(!text.includes(string), `${made.slug}: ${string}`)
  }
})

test('no words are lost', () => {
  for (const made of PAGES) {
    const file = source(made)
    inOrder(words(html(ArticleBlocks, { article: made, example })), strings(file.body), made.slug)
    const whole = words(page(made))
    inOrder(whole, strings([file.title, file.dek]), made.slug)
    inOrder(whole, strings((file.sources ?? []).map((s) => s.label)), made.slug)
    for (const { url } of file.sources ?? []) assert.ok(page(made).includes(`href="${url.replaceAll('&', '&amp;')}" target="_blank" rel="noopener noreferrer"`), url)
  }
})

test('"On this page" lists the article\'s own headings, each with one id on the page', () => {
  for (const made of PAGES) {
    assert.deepEqual(made.headings.map((h) => h.x), source(made).body.filter((b) => b.t === 'h2').map((b) => b.x))
    const markup = page(made)
    const ids = [...markup.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
    assert.equal(new Set(ids).size, ids.length, `${made.slug}: an id twice`)
    for (const { id, x } of made.headings) {
      assert.ok(markup.includes(`<h2 id="${id}">`), `${made.slug}: ${x}`)
      assert.ok(markup.includes(`href="#${id}"`), `${made.slug}: ${x} is not listed`)
    }
  }
})

test('the video has its place with and without a video', () => {
  const props = { slug: 'redis', title: 'Redis: a title', no: '01.01' }
  assert.deepEqual(VIDEOS, {})
  const without = html(ArticleVideo, props)
  assert.match(without, /The video for this article is on its way\./)
  assert.doesNotMatch(without, /<iframe/)
  const withOne = html(ArticleVideo, { ...props, videos: { redis: true } })
  assert.match(withOne, /<iframe src="https:\/\/video\.katta\.cc\/watch\/redis" title="Video: Redis: a title"/)
  assert.doesNotMatch(withOne, /on its way/)
  assert.equal(videoUrl('constructor', {}), null)
  for (const made of PAGES.filter((p) => trackFor(p) === 'system-design')) assert.match(page(made), /id="video"/, made.slug)
})

test('"Used in" names only problems that exist, and no card stands empty', () => {
  const known = new Set(PROBLEMS.map((p) => p.slug))
  for (const made of PAGES) {
    assert.ok(made.usedIn.length <= 8 && new Set(made.usedIn).size === made.usedIn.length)
    for (const slug of made.usedIn) assert.ok(known.has(slug), `${made.slug}: ${slug}`)
    assert.equal(page(made).includes('class="lused"'), made.usedIn.length > 0, made.slug)
  }
  assert.ok(PAGES.some((made) => made.usedIn.length > 0))
})

test('every figure that a module draws is told where it is drawn', () => {
  const ids = new Set(PAGES.flatMap((made) => blocks(made.body).filter((b) => b.t === 'fig').map((b) => b.id)))
  for (const [name, file] of Object.entries(FIGURE_FILES)) {
    const code = read(`../../frontend/src/${file}`)
    for (const made of PAGES) for (const [id, from] of Object.entries(made.drawings)) if (from === name) assert.ok(code.includes(`"${id}":{C:`), `${name}: ${id}`)
    // and none is missed: an id written in a module and used by an article is in that article's list
    for (const id of ids) if (code.includes(`"${id}":{`)) assert.ok(PAGES.some((made) => made.drawings[id] === name), id)
  }
  assert.ok(read('../src/learn/ArticleFigure.jsx').includes(FIGURE_FILES.redis) && read('../src/learn/ArticleFigure.jsx').includes(FIGURE_FILES.networking))
})

const figureStyle = read('../src/learn/article.css').match(/\.afig \{([^}]*)\}/)[1]
const theme = read('../src/theme.css')
const tokens = (look) => Object.fromEntries([...theme.match(new RegExp(`html\\[data-look=${look}\\] \\{([^}]*)\\}`))[1].matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]))

test('every colour the drawings ask for is defined, in both looks', () => {
  const asked = ['palette.js', 'parts.jsx', 'concepts/networking-essentials.jsx', 'components/redis.jsx', 'quiet.jsx', 'concepts/caching.jsx', 'concepts/sharding.jsx', 'concepts/numbers-to-know.jsx', 'concepts/database-indexing.jsx', 'concepts/scaling-reads.jsx', 'concepts/scaling-writes.jsx', 'concepts/contention.jsx', 'concepts/long-jobs.jsx', 'concepts/workflows.jsx', 'concepts/real-time-updates.jsx', 'concepts/cap-theorem.jsx', 'concepts/consistent-hashing.jsx', 'concepts/big-files.jsx', 'components/kafka-in-practice.jsx', 'components/postgresql.jsx', 'components/dynamodb.jsx', 'components/cassandra.jsx', 'concepts/api-design.jsx', 'concepts/data-modelling.jsx', 'concepts/nearby-search.jsx', 'concepts/change-capture.jsx', 'concepts/sketches.jsx', 'concepts/time-series.jsx', 'concepts/vector-search.jsx', 'components/api-gateways.jsx', 'components/elasticsearch.jsx', 'components/temporal.jsx', 'components/flink.jsx', 'components/zookeeper.jsx', 'aws/aws-how-to-choose.jsx', 'aws/aws-compute.jsx', 'aws/aws-containers.jsx', 'aws/aws-messaging.jsx', 'aws/aws-storage.jsx', 'aws/aws-relational.jsx', 'aws/aws-dynamodb.jsx', 'aws/aws-cache.jsx', 'aws/aws-edge.jsx', 'aws/aws-load-balancers.jsx', 'aws/aws-api-entry.jsx', 'aws/aws-streams.jsx', 'aws/aws-workflows.jsx', 'aws/aws-identity.jsx', 'aws/aws-secrets-keys.jsx', 'aws/aws-protection.jsx', 'aws/aws-monitoring.jsx', 'aws/aws-special-databases.jsx', 'aws/aws-search-vectors.jsx', 'aws/aws-notify-people.jsx', 'aws/aws-analytics.jsx', 'aws/aws-ai.jsx']
    .map((file) => read(`../../frontend/src/figs/${file}`))
    .flatMap((code) => [...code.matchAll(/\bV\("([a-z0-9-]+)"\)|var\(--([a-z0-9-]+)\)/g)].map((m) => m[1] ?? m[2]))
  assert.ok(asked.length > 30)
  const own = new Set([...figureStyle.matchAll(/--([a-z0-9-]+):/g)].map((m) => m[1]))
  for (const look of ['light', 'dark']) assert.deepEqual([...new Set(asked)].filter((name) => !own.has(name) && !tokens(look)[name]), [], look)
})

// Why computed here: the fills of the drawings are mixes, which the contrast test of the theme does not see
test('words in a drawing keep 4.5:1 on their fills, in both looks', () => {
  const own = Object.fromEntries([...figureStyle.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]))
  for (const look of ['light', 'dark']) {
    const all = { ...tokens(look), ...own }
    const rgb = (value) => {
      if (value.startsWith('#')) return [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16))
      const name = value.match(/^var\(--([a-z0-9-]+)\)$/)
      if (name) return rgb(all[name[1]])
      const [, a, part, b] = value.match(/^color-mix\(in srgb, (var\(--[a-z0-9-]+\)) (\d+)%, (var\(--[a-z0-9-]+\))\)$/)
      const top = rgb(a)
      return rgb(b).map((c, i) => (top[i] * part + c * (100 - part)) / 100)
    }
    const light = (value) => rgb(value).map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0)
    // the text colours of the drawings on the box fills: plain, chip, blue and red
    for (const text of ['ink', 'muted', 'fig-accent', 'alert']) {
      for (const fill of ['card', 'sunken', 'fig-accent-soft', 'alert-soft']) {
        const [low, high] = [light(`var(--${text})`), light(`var(--${fill})`)].sort((x, y) => x - y)
        assert.ok((high + 0.05) / (low + 0.05) >= 4.5, `${look}: ${text} on ${fill}`)
      }
    }
  }
})

test('the build stops on a broken or lost article', async (t) => {
  const made = mkdtempSync(join(tmpdir(), 'syscode-articles-'))
  t.after(() => rmSync(made, { recursive: true, force: true }))
  symlinkSync(join(API, 'backend'), join(made, 'backend'))
  const slugs = PROBLEMS.map((p) => p.slug)
  const redis = json('components/redis.json')
  const run = async (change) => {
    // Why emptied first: a file added by one case must not fail the next
    rmSync(join(made, 'content'), { recursive: true, force: true })
    cpSync(content, join(made, 'content/articles'), { recursive: true })
    cpSync(awsContent, join(made, 'content/learn-aws'), { recursive: true })
    change?.((name, value) => writeFileSync(join(made, 'content/articles', name), JSON.stringify(value)))
    return buildArticles({ apiDir: made, slugs, out: join(made, 'out') })
  }
  await run()
  const cases = [
    [/unknown block kind/, (put) => put('components/redis.json', { ...redis, body: [{ t: 'more', label: 'x', body: [{ t: 'video' }] }] })],
    [/unknown section/, (put) => put('components/redis.json', { ...redis, section: 'tools' })],
    [/source is not https/, (put) => put('components/redis.json', { ...redis, sources: [{ label: 'x', url: 'http://example.com/' }] })],
    [/components\/gone.json is missing/, (put) => put('index.json', { articles: [...NAMES, 'components/gone'] })],
    // every real article is removed, or the unlisted-file check would stop the build before this one
    [/Two articles have the slug redis/, (put) => put('index.json', { articles: [...NAMES, 'components/redis'] })],
    [/is not in index.json/, (put) => put('index.json', { articles: NAMES.slice(1) })],
  ]
  // the same checks on the AWS folder; `put` writes beside content/articles
  const messaging = JSON.parse(readFileSync(join(awsContent, 'aws-messaging.json'), 'utf8'))
  cases.push(
    [/unknown group "nope"/, (put) => put('../learn-aws/aws-messaging.json', { ...messaging, group: 'nope' })],
    [/unknown block kind/, (put) => put('../learn-aws/aws-messaging.json', { ...messaging, body: [{ t: 'video' }] })],
    [/aws\/other\.json is not in index\.json/, (put) => put('../learn-aws/other.json', messaging)],
    // every real article is removed, or the unlisted-file check would stop the build before this one
    [/Two articles have the slug redis/, (put) => (put('../learn-aws/index.json', { articles: ['redis'] }), put('../learn-aws/redis.json', { ...messaging, slug: 'redis' }), AWS.forEach(({ slug }) => rmSync(join(made, `content/learn-aws/${slug}.json`))))],
  )
  for (const [error, change] of cases) await assert.rejects(run(change), error)
})

// Why: the hand-picked problems are what a reader is sent to practise, so their place, and a mistyped one, are held here
test('problems named for an article are listed first, once, and an unknown one stops the build', async (t) => {
  const out = mkdtempSync(join(tmpdir(), 'syscode-linked-'))
  t.after(() => rmSync(out, { recursive: true, force: true }))
  const slugs = PROBLEMS.map((p) => p.slug)
  const usedIn = async (linked) => {
    const { articles } = await buildArticles({ apiDir: API, slugs, out, linked })
    const text = readFileSync(join(out, 'articles', `${articles[0].slug}.js`), 'utf8')
    return JSON.parse(text.slice(text.indexOf('export default ') + 15)).usedIn
  }
  const first = NAMES.find((name) => name.startsWith('concepts/') || name.startsWith('components/')).split('/')[1]
  const found = await usedIn({})
  // a found one named last, so that both the order and the single listing show
  const named = [slugs.at(-1), slugs.at(-2), ...found.slice(-1)]
  const listed = await usedIn({ [first]: named })
  assert.deepEqual(listed, [...new Set([...named, ...found])].slice(0, 8))
  await assert.rejects(usedIn({ [first]: ['no-such-problem'] }), /unknown problem "no-such-problem"/)
})

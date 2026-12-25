// Every article of tech.katta.cc, as the API serves it, drawn by the web's renderer (FRONTEND.md 3.6, 3.8). It reads the API checkout's
// content/articles (the same JSON the API serves), so a block type or figure the renderer does not know fails here, not on a reader's screen.
// Skipped when there is no API checkout, like the contract test.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import figManifestPlugin, { figManifest } from '../../figs-manifest.js'
import { API_DIR, skipNoApi } from '../helpers.mjs'

const FIGS_DIR = path.resolve('src/figs')
const ARTICLES = path.join(API_DIR, 'content/articles')
const SECTIONS = ['concepts', 'components', 'interview-questions', 'real-systems']

// the article files, read once for every test below
const load = () => SECTIONS.flatMap((s) => readdirSync(path.join(ARTICLES, s)).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(path.join(ARTICLES, s, f), 'utf8'))))
// every block, folds included
const blocks = (body, out = []) => { for (const b of body) { out.push(b); if (b.t === 'more') blocks(b.body || [], out) } return out }

let server
let mod
before(async () => {
  if (skipNoApi) return
  // why the figure-manifest plugin here: src/figs/index.js imports the virtual module it provides
  server = await createServer({ configFile: false, plugins: [react(), figManifestPlugin(FIGS_DIR)], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  mod = await server.ssrLoadModule('/src/learn/ArticleBlocks.jsx')
})
after(async () => server && server.close())

const t = (name, fn) => test(name, { skip: skipNoApi }, fn)

// why: a block type with no renderer would be dropped from the page without a sign, so the list of kinds the content uses must all be drawn
t('every block of every article has a renderer', () => {
  const articles = load()
  assert.equal(articles.length, 69)
  const kinds = new Set()
  for (const a of articles) for (const b of blocks(a.body)) kinds.add(b.t)
  for (const k of kinds) assert.ok(Object.hasOwn(mod.RENDERERS, k), `no renderer for block type "${k}"`)
})

// why: a figure with no id or caption is a hole; the caption is also what a figure with no drawing shows
t('every figure block has an id and a caption, and the ids a module draws are real figure ids', () => {
  const drawn = figManifest(FIGS_DIR)
  let figs = 0
  const ids = new Set()
  for (const a of load()) for (const b of blocks(a.body)) if (b.t === 'fig') { figs += 1; ids.add(b.id); assert.ok(b.id && b.cap, `${a.slug}: a figure with no id or caption`) }
  // why so low: the Learn articles are being cut to three figures at most, so this only catches a loader that finds none or a few
  assert.ok(figs >= 100)
  for (const id of Object.keys(drawn)) assert.ok(ids.has(id), `the module draws "${id}", which no article uses`)
})

// why: tech.katta.cc draws the figures of four articles and shows the others' as captions; this site does the same, and the four must be whole
t('every figure id of the four drawn articles has a drawing', () => {
  const drawn = figManifest(FIGS_DIR)
  for (const slug of ['networking-essentials', 'redis', 'discord-messages', 'how-to-answer']) {
    const a = load().find((x) => x.slug === slug)
    const missing = blocks(a.body).filter((b) => b.t === 'fig' && !drawn[b.id]).map((b) => b.id)
    assert.deepEqual(missing, [], `${slug}: figures with no drawing`)
  }
})

// why: the page renders a paid article's whole body for a signed-in reader, so a block that throws would blank the page; this draws all 69
t('every article renders to HTML with every caption and heading in it', () => {
  for (const a of load()) {
    const ids = new Map()
    a.body.forEach((b, i) => { if (b.t === 'h2') ids.set(i, `h-${i}`) })
    const html = renderToStaticMarkup(createElement('div', null, createElement(mod.ArticleBlocks, { body: a.body, ids, ctx: { example: null, links: {}, problems: new Set(), article: a } })))
    assert.ok(html.length > 200, `${a.slug}: nothing drawn`)
    for (const b of blocks(a.body)) {
      if (b.t === 'fig') assert.ok(html.includes(`data-fig="${b.id}"`), `${a.slug}: figure ${b.id} missing`)
      if (b.t === 'h2') assert.ok(html.includes('data-h2'), `${a.slug}: no heading marked`)
    }
  }
})

// why: the figures paint in the page's own colour variables, so both themes follow; a hard-coded colour would stay light on the dark theme
t('the drawn figures paint only with the site\'s variables', async () => {
  const PAINT = 'fill|stroke|stop-color|flood-color|lighting-color|color'
  const ATTR = new RegExp(`(?<![\\w-])(${PAINT})="([^"]*)"`, 'g')
  const known = (v) => !v.replace(/var\(--[\w-]+\)|url\(#[\w-]+\)|\bcolor-mix\b|\bin srgb\b|\d+(?:\.\d+)?%|\b(?:none|transparent|currentColor|freeze|remove|inherit)\b|[\s(),;]/g, '')
  const phone = (await server.ssrLoadModule('/src/figs/phone.jsx')).PHONE_FIGS
  for (const m of ['concepts/networking-essentials', 'components/redis', 'real-systems/discord-messages', 'interview-questions/how-to-answer']) {
    const FIGS = (await server.ssrLoadModule(`/src/figs/${m}.jsx`)).FIGS
    for (const [id, f] of Object.entries(FIGS)) {
      for (const [kind, C] of [['wide', f.C], ['phone', phone[id] && phone[id].C]]) {
        if (!C) continue
        const svg = renderToStaticMarkup(createElement(C, { still: false, uid: `-${id}` }))
        for (const tag of svg.matchAll(/<[a-zA-Z][^>]*>/g)) for (const [, name, v] of tag[0].matchAll(ATTR)) assert.ok(known(v), `${m} ${id} (${kind}): ${name}="${v}"`)
      }
    }
  }
})

// why: a "try it" card must lead somewhere: every target it names is mapped (to a problem here, or to null for a challenge this site lacks)
t('every lab card\'s target is in problem-links.json, and each mapped problem exists', () => {
  const links = JSON.parse(readFileSync(path.join(ARTICLES, 'problem-links.json'), 'utf8'))
  const problems = new Set(readdirSync(path.join(API_DIR, 'content/problems')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)))
  for (const a of load()) for (const b of blocks(a.body)) if (b.t === 'lab') assert.ok(Object.hasOwn(links, String(b.to).replace(/^problems\//, '')), `${a.slug}: lab target ${b.to} is not mapped`)
  for (const [k, v] of Object.entries(links)) if (v) assert.ok(problems.has(v), `${k} maps to a problem that does not exist: ${v}`)
})

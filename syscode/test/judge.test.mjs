// Why: the page judges a drawing in our document format with a bundled judge; both steps must give the verdict the API's judge gives the design itself
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createRequire, register } from 'node:module'
import { join } from 'node:path'
import { findApi } from '../dev/data.mjs'
import { toDoc } from './design-doc.mjs'

register(`data:text/javascript,export const resolve=(s,c,n)=>n(s.startsWith('@renovate/')?new URL(s.slice(10),'${new URL('../../frontend/src/', import.meta.url)}').href:s,c)`)
const { catalog } = await import('../src/canvas/catalog.js')
const { toDesign } = await import('../../frontend/src/judge2/hld/design.js')
const judge = await import('../src/data/judge.js')
const { makeHandler } = await import('../src/judge/handle.js')
const { STATEMENTS } = await import('../src/data/statements.js')

const api = findApi()
const require = createRequire(join(api, 'backend/x.js'))
const direct = require('./judge2/hld/browser.js')
const { parseYaml } = require('./judge2/hld/load')
const handle = makeHandler({ judge, texts: async (slug) => (await import(`../src/data/judge/${slug}.js`)).default })

// five that differ in kind; SYSCODE_SLUGS=all judges every problem, which takes too long for each test run
const FIVE = ['paste-bin', 'ticket-booking', 'url-shortener', 'order-status-updates', 'restaurant-search']
const asked = process.env.SYSCODE_SLUGS
const slugs = asked === 'all' ? Object.keys(STATEMENTS) : (asked?.split(',') ?? FIVE)

for (const slug of slugs) {
  test(`${slug}: every calibration design gets the verdict of the API's judge`, async () => {
    const files = (await import(`../src/data/judge/${slug}.js`)).default
    const { default: description } = await STATEMENTS[slug]()
    const folder = join(api, 'content/problems2', slug, 'hld/designs')
    for (const set of ['correct', 'wrong']) {
      for (const file of readdirSync(join(folder, set))) {
        const design = parseYaml(readFileSync(join(folder, set, file), 'utf8'), file)
        const expected = await direct.runHld({ ...files, design })
        const sent = toDesign(toDoc(design, catalog), catalog, { endpoints: description.endpoints })
        const { result } = await handle({ slug, design: sent, mode: 'run' })
        assert.equal(result.verdict, expected.verdict, `${set}/${file}`)
        if (set === 'correct') assert.equal(result.verdict, 'design_accepted', `${set}/${file}`)
        // Why the checks list too: "Checks" must name the tests a Run then shows
        assert.deepEqual(description.checks.map((c) => c.id), result.tests.map((t) => t.id))
      }
    }
  })
}

// Why: a Submit shows bands only, with the API's own words for the list row
test('a Submit is banded by the API’s own function', async () => {
  const { result, brief } = await handle({ slug: 'paste-bin', design: { parts: [], arrows: [] }, mode: 'submit' })
  assert.equal(brief.title, result.verdictTitle)
  assert.ok(result.tests.every((t) => t.details === null || t.stage === 'shape'))
  assert.equal('baseCost' in result, false)
})

// Why: a lesson's system is no problem of the bundle, so its texts travel with the request and no file is asked for
test('files sent with a request are judged instead of a slug’s own', async () => {
  const { lessonSystem, designOf } = await import('../src/learn/lessonSystem.js')
  const lesson = (await import('../src/learn/system-design/one-request.json', { with: { type: 'json' } })).default
  const own = makeHandler({ judge, texts: () => assert.fail('no file is needed') })
  const files = lessonSystem(lesson.try)
  const { result } = await own({ slug: 'lesson:one-request', design: designOf(lesson.try.answer), mode: 'run', files })
  assert.equal(result.verdict, 'design_accepted')
})

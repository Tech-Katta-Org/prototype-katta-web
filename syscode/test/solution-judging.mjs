// Why this file: the real judge must pass every solution we show. Shared by several test files, because Node runs files side by side and one is slow.
import test from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register(`data:text/javascript,export const resolve=(s,c,n)=>n(s.startsWith('@renovate/')?new URL(s.slice(10),'${new URL('../../frontend/src/', import.meta.url)}').href:s,c)`)
const { catalog } = await import('../src/canvas/catalog.js')
const { toDesign } = await import('../../frontend/src/judge2/hld/design.js')
const judge = await import('../src/data/judge.js')
const { makeHandler } = await import('../src/judge/handle.js')
const { PROBLEMS } = await import('../src/data/problems.js')
const { SOLUTIONS } = await import('../src/data/solutions.js')
const { STATEMENTS } = await import('../src/data/statements.js')

const handle = makeHandler({ judge, texts: async (slug) => (await import(`../src/data/judge/${slug}.js`)).default })

// `share` of `shares`: every problem falls in exactly one, taken in turn so that no file gets all the slow ones
export function judgeShare(share, shares) {
  const mine = PROBLEMS.map((p) => p.slug).filter((_, i) => i % shares === share)
  for (const slug of mine) {
    // Why the shipped document and nothing else: it is what the reader is shown, so it is what has to pass
    test(`${slug}: the judge passes the drawing we show`, async () => {
      const [{ default: solution }, { default: description }] = await Promise.all([SOLUTIONS[slug](), STATEMENTS[slug]()])
      const design = toDesign(solution.doc, catalog, { endpoints: description.endpoints })
      const { result } = await handle({ slug, design, mode: 'run' })
      assert.equal(result.verdict, 'design_accepted', result.tests.filter((t) => t.status === 'fail').map((t) => t.id).join(', '))
    })
  }
}

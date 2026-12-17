import test from 'node:test'
import assert from 'node:assert/strict'
import { FLAT_SYSTEM, GLIMPSE_SYSTEM, LEGEND, PART_INFO, STEPS, SYSTEM, askOf, flatten, learnTarget, nowOf, shownState, spotlight, toneOf } from '../../src/landing/system.js'
import { articleLines, insideCards, problemLines } from '../../src/landing/inside.js'
import { KIND_PASTEL } from '../../src/three/palette.js'

const ids = Object.keys(SYSTEM.parts)

// why: a typo in an id would silently show nothing in the 3D (the engine ignores unknown ids), so the data is checked once here
test('every path, step state, label and card names a real part', () => {
  for (const [id, [a, b]] of Object.entries(SYSTEM.paths)) assert.ok(SYSTEM.parts[a] && SYSTEM.parts[b], `path ${id}`)
  for (const [k, step] of STEPS.entries()) {
    for (const st of [step.state, step.after].filter(Boolean)) {
      for (const id of [...Object.keys(st.parts || {}), ...Object.keys(st.labels || {})]) assert.ok(SYSTEM.parts[id], `step ${k}: ${id}`)
      for (const id of Object.keys(st.paths || {})) assert.ok(SYSTEM.paths[id], `step ${k} path ${id}`)
    }
  }
  assert.deepEqual(Object.keys(PART_INFO).sort(), ids.slice().sort(), 'a card for every part and no more')
  for (const id of ids) assert.equal(PART_INFO[id].kind, SYSTEM.parts[id].kind, `${id} kind`)
  for (const p of Object.values({ ...SYSTEM.parts, ...GLIMPSE_SYSTEM.parts })) assert.ok(KIND_PASTEL[p.kind], `kind ${p.kind} has a colour`)
})

// why: the story is four steps (FRONTEND.md 3.3): the opening and three chapters; the strip says 00 / 03
test('there are four steps and the cache is not there until the Learn chapter brings it', () => {
  assert.deepEqual(STEPS.map((s) => s.name), ['Start', 'Learn', 'Design', 'Solve'])
  assert.equal(STEPS[0].state.parts.cache, 'hidden')
  assert.equal(STEPS[1].state.parts.cache, 'hidden')
  assert.equal(STEPS[1].after.parts.cache, 'ok')
  assert.equal(STEPS[1].state.parts.db, 'warn') // reads pile up first
  assert.equal(STEPS[3].after.parts.db, 'alert') // the stress test breaks one part, and only one
  assert.equal(Object.values(STEPS[3].after.parts).filter((t) => t === 'alert').length, 1)
})

// why: the legend is the keyboard's way to every part card, so each part must be reachable through exactly one chip
test('legend chips name every part once', () => {
  const all = LEGEND.flatMap((c) => c.ids)
  assert.deepEqual(all.slice().sort(), ids.slice().sort())
  for (const chip of LEGEND) for (const id of chip.ids) assert.equal(SYSTEM.parts[id].kind, chip.kind)
})

// why: a chip spotlights its parts, but must never bring back a part the story has not shown yet
test('spotlight dims the others, keeps hidden parts hidden and leaves no selection alone', () => {
  const base = { parts: { cache: 'hidden', db: 'warn' }, labels: { db: [''] } }
  const s = spotlight(base, ['db'])
  assert.equal(s.parts.cache, 'hidden')
  assert.equal(s.parts.db, 'warn')
  assert.equal(s.parts.phones, 'dim')
  assert.deepEqual(s.labels, base.labels)
  assert.equal(spotlight(base, null), base)
  assert.equal(spotlight(base, []), base)
  assert.equal(base.parts.phones, undefined) // the step's own data is not changed
})

// why: the card's "Now" line comes from what the step shows, so it must follow the step and the chapter's end
test('nowOf, askOf and toneOf read the state the step shows', () => {
  const learn = shownState(STEPS[1], false)
  const learnEnd = shownState(STEPS[1], true)
  assert.equal(nowOf(learn, 'db', 1), 'reads pile up')
  assert.equal(nowOf(learnEnd, 'db', 1), 'reads drop')
  assert.equal(nowOf(learnEnd, 'os0', 1), '') // nothing to say about a part the step does not mention
  assert.equal(nowOf(shownState(STEPS[2], false), 'topic', 2), 'healthy') // no pinned value: the state in a word
  assert.equal(nowOf(shownState(STEPS[0], false), 'topic', 0), '') // the opening only names parts
  assert.equal(toneOf(learn, 'db'), 'warn')
  assert.equal(askOf(shownState(STEPS[2], false), 'notifier'), 'What if the notifier is down?')
  assert.equal(askOf(learn, 'lb'), PART_INFO.lb.ask) // no pinned question: the part's own
  assert.ok(ids.every((id) => /\?$/.test(PART_INFO[id].ask)), 'every card has a question')
})

// why: a card must never link to a lesson that does not exist (the content only has what the API holds)
test('learnTarget links only to articles the list holds', () => {
  const bySlug = new Map([['caching', { article: { slug: 'caching', title: 'Caching: how it works', type: 'concept' } }]])
  const pathOf = (a) => `/learn/concepts/${a.slug}`
  assert.deepEqual(learnTarget('cache', bySlug, pathOf), { title: 'Caching: how it works', to: '/learn/concepts/caching' })
  assert.equal(learnTarget('lb', bySlug, pathOf), null) // its article is not in the list
  assert.equal(learnTarget('phones', bySlug, pathOf), null) // it has none
  assert.equal(learnTarget('cache', null, pathOf), null) // the list has not loaded
})

// ---------- what's inside ----------

const COUNTS = { articles: { total: 5, byType: { concept: 2, component: 0, design: 3, 'real-system': 0 } }, problems: { total: 3, byDifficulty: { easy: 1, medium: 2, hard: 0 } } }
// why: the cards state real numbers, and a bucket with nothing in it must not show as "0 components"
test('articleLines and problemLines follow the site order and skip empty buckets', () => {
  assert.deepEqual(articleLines(COUNTS.articles.byType).map((l) => [l.label, l.n]), [['Concepts', 2], ['Interview guides', 3]])
  assert.deepEqual(problemLines(COUNTS.problems.byDifficulty).map((l) => [l.label, l.n]), [['Easy', 1], ['Medium', 2]])
  assert.deepEqual(articleLines(undefined), [])
})

test('insideCards uses the real totals, singular and plural, and still works without counts', () => {
  const [learn, solve, run] = insideCards(COUNTS)
  assert.equal(learn.title, '5 articles')
  assert.equal(solve.title, '3 problems')
  assert.equal(run.title, 'Run in your browser')
  assert.match(run.text, /Submit on the server/)
  assert.equal(insideCards({ articles: { total: 1, byType: {} }, problems: { total: 1, byDifficulty: {} } })[0].title, '1 article')
  const none = insideCards(null) // the API is unreachable: words only, no invented numbers
  assert.deepEqual(none.map((c) => c.lines), [[], [], []])
  assert.ok(none.every((c) => !/\d/.test(c.title)))
})

// why: the flat figure shortens the columns only; moving a row or dropping a part would make it a different system from the 3D one
test('flatten pulls the columns together and changes nothing else', () => {
  const flat = flatten(SYSTEM, 0.5)
  assert.deepEqual(Object.keys(flat.parts), Object.keys(SYSTEM.parts))
  for (const [id, p] of Object.entries(SYSTEM.parts)) assert.deepEqual(flat.parts[id], { ...p, x: p.x * 0.5 })
  assert.equal(flat.paths, SYSTEM.paths)
  assert.ok(Math.max(...Object.values(FLAT_SYSTEM.parts).map((p) => p.x)) < Math.max(...Object.values(SYSTEM.parts).map((p) => p.x)))
})

// Why: the lesson words make claims about drawings and numbers; this holds each of them against the files and the real judge
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import './alias.mjs'
import { fakeStorage, useStorage } from './fake-storage.mjs'

const { LESSONS, TRACK, loadLesson, neighbours, outline } = await import('../src/learn/system-design/lessons.js')
const { ENDPOINTS, aliasOf, brokenRule, designOf, lessonSystem, reading, turned } = await import('../src/learn/lessonSystem.js')
const { TRACKS, cardWords, showsLessons, trackOf, trackQuery } = await import('../src/learn/tracks.js')
const { normalise, toSaveable } = await import('../../frontend/src/canvas/doc.js')
const { toDesign } = await import('../../frontend/src/judge2/hld/design.js')
const { catalog } = await import('../src/canvas/catalog.js')
const { PROBLEMS } = await import('../src/data/problems.js')
const judge = await import('../src/data/judge.js')
const { parseRoute } = await import('../src/router.js')
const local = await import('../src/backend/local.js')
const { createGaps } = await import('../src/backend/gaps.js')

const lessons = await Promise.all(LESSONS.map(({ slug }) => loadLesson(slug)))
const drawingsOf = (lesson) => [...Object.entries(lesson.drawings), ['start', lesson.try.start], ['answer', lesson.try.answer]]

test('every lesson of the outline has its file, with the same title', () => {
  assert.equal(new Set(LESSONS.map((l) => l.slug)).size, LESSONS.length)
  lessons.forEach((lesson, i) => assert.deepEqual([lesson.slug, lesson.title], [LESSONS[i].slug, LESSONS[i].title]))
  assert.equal(neighbours(LESSONS[0].slug).previous, null)
  assert.equal(neighbours(LESSONS.at(-1).slug).next, null)
})

for (const lesson of lessons) {
  test(`${lesson.slug}: every name in it exists`, () => {
    for (const step of lesson.steps) {
      const drawing = lesson.drawings[step.draw]
      assert.ok(drawing, step.draw)
      const ids = new Set(drawing.nodes.map((n) => n.id))
      for (const id of [...Object.keys(step.notes ?? {}), ...(step.bad ?? [])]) assert.ok(ids.has(id), `${step.draw} ${id}`)
    }
    assert.equal(lesson.check.options.filter((o) => o.right).length, 1)
    assert.ok(lesson.check.options.every((o) => o.why && o.text))
    for (const part of lesson.try.parts) assert.ok(catalog.byId.has(part), part)
    assert.ok(PROBLEMS.some((p) => p.slug === lesson.practise.slug), lesson.practise.slug)
    for (const { url } of [lesson.more, ...lesson.sources]) assert.match(url, /^https:\/\//)
    assert.ok(!JSON.stringify([lesson, outline]).includes('\u2014'), 'an em dash')
  })

  test(`${lesson.slug}: every drawing opens as written and can be judged`, async () => {
    for (const [name, drawing] of drawingsOf(lesson)) {
      const opened = toSaveable(normalise(drawing), catalog)
      // Why defaults are taken out first: a saved drawing leaves out a size at its default (almost-full's answer writes "instances": 2)
      const written = drawing.nodes.map(({ props = {}, ...node }) => {
        const set = Object.entries(props).filter(([key, value]) => catalog.propsOf(node.component).find((def) => def.key === key)?.default !== value)
        return set.length ? { ...node, props: Object.fromEntries(set) } : node
      })
      assert.deepEqual([opened.nodes, opened.edges], [written, drawing.edges], name)
      const result = await judge.runHld({ ...lessonSystem({}), design: toDesign(drawing, catalog, { endpoints: ENDPOINTS }) })
      assert.ok(result.tests.length > 0, name)
      assert.ok(!result.designErrors.some((e) => e.rule === 'H-G00'), `${name}: ${result.designErrors.map((e) => e.message)}`)
    }
  })

  test(`${lesson.slug}: the numbers in the words are the judge's`, async () => {
    const proofs = lesson.steps.filter((s) => s.proof).map((s) => [s.draw, s.proof, lesson.drawings[s.draw]])
    proofs.push(['answer', { ...lesson.try.proof, peak: lesson.try.peak }, lesson.try.answer])
    for (const [name, proof, drawing] of proofs) {
      for (const want of [proof, ...(proof.also ?? [])]) {
        if (!('peak' in want)) continue
        const result = await judge.runHld({ ...lessonSystem({ peak: want.peak, target: lesson.try.target, tests: ['H-G06', 'H-G07'] }), design: designOf(drawing) })
        const at = `${name} at ${want.peak}: ${JSON.stringify(result.parts)}`
        for (const [id, busy] of Object.entries(want.busy ?? {})) assert.ok(Math.abs(result.parts.find((p) => p.id === aliasOf(drawing, id)).busy * 100 - busy) <= 0.5, `${at} busy ${id} ${busy}`)
        const endpoint = result.tests.map((t) => t.details?.data?.endpoints?.[0]).find(Boolean)
        if ('p99' in want) assert.equal(Math.round(endpoint.p99Ms), want.p99, `${at} p99`)
        if ('dropped' in want) assert.ok(Math.abs(endpoint.errorRate * 100 - want.dropped) <= 0.1, `${at} dropped ${endpoint.errorRate}`)
      }
    }
  })

  test(`${lesson.slug}: the start does not pass and the answer does`, async () => {
    const check = async (doc) => reading(lesson.try, doc, await judge.runHld({ ...lessonSystem(lesson.try), design: designOf(doc) }))
    const start = await check(lesson.try.start)
    assert.equal(start.passed, false)
    assert.ok(start.sentences.length > 0, 'the start is told why')
    assert.deepEqual(await check(lesson.try.answer), { passed: true, sentences: [], parts: [] })
  })
}

test('how-busy: two copies fail the judge, four pass it and break the rule', async () => {
  const lesson = lessons.find((l) => l.slug === 'how-busy')
  const withCopies = async (instances) => {
    const doc = structuredClone(lesson.try.answer)
    doc.nodes.find((n) => n.id === 'server').props.instances = instances
    const result = await judge.runHld({ ...lessonSystem(lesson.try), design: designOf(doc) })
    return { verdict: result.verdict, told: reading(lesson.try, doc, result), rule: brokenRule(lesson.try.rules, doc) }
  }
  const two = await withCopies(2)
  assert.notEqual(two.verdict, 'design_accepted')
  assert.equal(two.told.passed, false)
  const four = await withCopies(4)
  assert.equal(four.verdict, 'design_accepted')
  assert.deepEqual(four.told, { passed: false, sentences: [lesson.try.rules[0].say], parts: [] })
})

test('a result names parts as the drawing does, and points at their own ids', async () => {
  const lesson = lessons.find((l) => l.slug === 'one-address')
  const told = reading(lesson.try, lesson.try.start, await judge.runHld({ ...lessonSystem(lesson.try), design: designOf(lesson.try.start) }))
  assert.match(told.sentences[0], /^Server A is 240 % busy/)
  assert.deepEqual(told.parts, ['a'])
  // Why: the phone's board turns a drawing, which must not change what is judged
  assert.deepEqual(designOf(turned(lesson.try.answer)), designOf(lesson.try.answer))
})

test('one-address: the old arrow left beside the new ones is told', () => {
  const lesson = lessons.find((l) => l.slug === 'one-address')
  const doc = structuredClone(lesson.try.answer)
  doc.edges.push({ from: 'phone', to: 'a' })
  assert.equal(brokenRule(lesson.try.rules, doc), lesson.try.rules[0])
  assert.equal(brokenRule(lesson.try.rules, lesson.try.answer), undefined)
})

test('the router knows only the lessons of the outline, and only for their track', () => {
  for (const { slug } of LESSONS) assert.deepEqual(parseRoute(`/p/syscode/learn/${TRACK}/${slug}`), { page: 'learn', slug: TRACK, lesson: slug })
  for (const path of [`/learn/aws/${LESSONS[0].slug}`, `/learn/${TRACK}/nope`, `/learn/${TRACK}/constructor`, `/learn/${TRACK}/${LESSONS[0].slug}/x`]) {
    assert.deepEqual(parseRoute(`/p/syscode${path}`), { page: 'notFound' }, path)
  }
})

// Why both values: opening a track must be this one flag
test('the gate follows the track’s open flag', (t) => {
  assert.ok(TRACKS.every((track) => track.open === false), 'no track is open yet')
  const track = trackOf(TRACK)
  t.after(() => (track.open = false))
  assert.deepEqual([showsLessons(track, false), showsLessons(track, true), trackQuery(track), cardWords(track)], [false, true, '?draft=1', 'Coming soon'])
  track.open = true
  assert.deepEqual([showsLessons(track, false), showsLessons(track, true), trackQuery(track), cardWords(track)], [true, true, '', 'Start learning'])
})

const DOC = lessons[0].try.answer
const fresh = (initial) => {
  const storage = fakeStorage(initial)
  useStorage(() => storage)
  return storage
}

test('progress: a step is kept, "done" is never taken back, and the drawing comes back', async () => {
  fresh()
  assert.deepEqual(await local.getLessons(), {})
  assert.equal(await local.getLessonDrawing(TRACK, 'one-request'), null)
  await local.saveLesson(TRACK, 'one-request', { done: '2026-01-01T00:00:00.000Z' })
  await local.saveLesson(TRACK, 'one-request', { step: 3 })
  await local.saveLessonDrawing(TRACK, 'one-request', DOC)
  assert.deepEqual(await local.getLessons(), { [`${TRACK}/one-request`]: { step: 3, done: '2026-01-01T00:00:00.000Z' } })
  assert.deepEqual(await local.getLessonDrawing(TRACK, 'one-request'), DOC)
})

test('progress: damaged storage reads as nothing, and refused storage is said', async () => {
  const storage = fresh({ 'syscode.v1.lessons': '{"a/b":{"step":-1,"done":null},"a/c":{"step":1,"done":null}}', 'syscode.v1.lessonDrawing.a/b': '{"v":1,"nodes":[{}],"groups":[],"edges":[]}' })
  assert.deepEqual(Object.keys(await local.getLessons()), ['a/c'])
  assert.equal(await local.getLessonDrawing('a', 'b'), null)
  storage.setItem = () => {
    throw new Error('full')
  }
  await assert.rejects(local.saveLesson(TRACK, 'one-request', { step: 1 }), { status: 507 })
  await assert.rejects(local.saveLessonDrawing(TRACK, 'one-request', DOC), { status: 507 })
})

test('progress: a signed-in reader’s lessons are kept under their own id', async () => {
  const storage = fresh()
  await createGaps('u1').lessons.saveLesson(TRACK, 'one-request', { step: 2 })
  assert.ok(storage.data.has('syscode.v1.u.u1.lessons'))
  assert.deepEqual(await local.getLessons(), {})
  assert.deepEqual(await createGaps('u2').lessons.getLessons(), {})
})

test('progress: the downloaded file carries the lessons, and an older file leaves them alone', async () => {
  fresh()
  await local.saveLesson(TRACK, 'one-request', { step: 2 })
  await local.saveLessonDrawing(TRACK, 'one-request', DOC)
  const file = await local.exportProgress()
  fresh()
  await local.importProgress(file)
  assert.equal((await local.getLessons())[`${TRACK}/one-request`].step, 2)
  assert.deepEqual(await local.getLessonDrawing(TRACK, 'one-request'), DOC)
  const { lessons: _a, lessonDrawings: _b, ...older } = JSON.parse(file)
  await local.importProgress(JSON.stringify(older))
  assert.equal((await local.getLessons())[`${TRACK}/one-request`].step, 2)
  for (const bad of [{ lessons: { x: { step: 1, done: null } } }, { lessonDrawings: { 'a/b': { v: 2 } } }]) {
    await assert.rejects(local.importProgress(JSON.stringify({ ...older, ...bad })), { status: 400 })
  }
})

// Why: the card can swap a part for a cloud's own one, and a rule that looked at its name would then be dodged or wrongly broken
test('the rules see a cloud service as the part it fills', async () => {
  const { SERVICES } = await import('../src/data/catalog.js')
  const serviceFor = (block) => SERVICES.find((service) => service.block === block).id
  const node = (id, component, props) => ({ id, component, pos: [0, 0, 0], ...(props && { props }) })
  const most = [{ rule: 'at-most', component: 'server', prop: 'instances', value: 3, say: 'fewer' }]
  assert.ok(brokenRule(most, { nodes: [node('s', serviceFor('server'), { instances: 4 })], edges: [] }))
  const only = [{ rule: 'calls-only', part: 'phone', component: 'load-balancer', say: 'one address' }]
  assert.equal(brokenRule(only, { nodes: [node('phone', 'client'), node('l', serviceFor('load-balancer'))], edges: [{ from: 'phone', to: 'l' }] }), undefined)
})

// Why: the list beside the text jumps to these headings by id, and a renamed one would leave a link that does nothing
test('every part listed beside the text is a heading of the lesson page', () => {
  const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')
  const ids = [...read('learn/LessonAside.jsx').matchAll(/\['([a-z]+-h)', '/g)].map(([, id]) => id)
  const pages = ['pages/Lesson.jsx', 'learn/LessonText.jsx', 'learn/LessonCheck.jsx', 'learn/LessonBoard.jsx'].map(read).join('')
  assert.equal(ids.length, 4)
  for (const id of ids) assert.match(pages, new RegExp(`<h2 id="${id}"`))
})

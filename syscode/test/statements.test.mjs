import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildData, findApi } from '../dev/data.mjs'
import { buildStatements } from '../dev/statements.mjs'
import { RUSH, constraints, drainLine, quickCheck } from '../src/problem/statement.js'
import './alias.mjs'

// Why imported late: sheet.js takes the judge's words through the alias, which must be registered first
const { noteLines, numberLines } = await import('../src/problem/sheet.js')

// one build of all statements into a temporary folder, shared by the checks below
const apiDir = findApi()
const dir = mkdtempSync(join(tmpdir(), 'syscode-statements-'))
const out = join(dir, 'statements')
let slugs
before(async () => {
  slugs = buildData({ apiDir, out: join(dir, 'problems.js') }).map((p) => p.slug)
  await buildStatements({ apiDir, slugs, out })
})
process.on('exit', () => rmSync(dir, { recursive: true, force: true }))
const text = (slug) => readFileSync(join(out, `${slug}.js`), 'utf8').replace(/^export default /, '')

// Why: every row of the list must lead to a statement
test('69 statements, each with what the judge adds; a missing one stops the build', async () => {
  assert.equal(readdirSync(out).length, 69)
  for (const slug of slugs) {
    const description = JSON.parse(text(slug))
    assert.ok(description.story.length && description.endpoints.length && description.judged && description.unitRates, slug)
  }
  await assert.rejects(buildStatements({ apiDir, slugs: ['no-such-problem'], out: join(dir, 'other') }), /No description for: no-such-problem/)
})

// Why: the hidden tests must stay hidden; an id that the public files also name tells nothing
test('no statement holds an id found only in the hidden tests', () => {
  const YAML = createRequire(join(apiDir, 'backend/package.json'))('yaml')
  const ids = (node, found = new Set()) => {
    if (node && typeof node === 'object') {
      if (typeof node.id === 'string') found.add(node.id)
      for (const child of Object.values(node)) ids(child, found)
    }
    return found
  }
  let checked = 0
  for (const slug of slugs) {
    const read = (file) => readFileSync(join(apiDir, 'content/problems2', slug, file), 'utf8')
    const open = ['problem.yaml', 'hld/hld.yaml', 'hld/tests.visible.yaml'].map(read).join('\n')
    // some problems have no hidden tests
    if (!existsSync(join(apiDir, 'content/problems2', slug, 'hld/tests.hidden.yaml'))) continue
    for (const id of ids(YAML.parse(read('hld/tests.hidden.yaml')))) {
      if (open.includes(id)) continue
      checked++
      assert.ok(!text(slug).includes(id), `${slug}: ${id}`)
    }
  }
  assert.ok(checked > 0)
})

// Why: the former name is banned; it is joined here so this file does not hold it either
test('no statement holds the former product name', () => {
  const banned = new RegExp(['zo', 'tato'].join(''), 'i')
  for (const slug of slugs) assert.doesNotMatch(text(slug), banned, slug)
})

// Why: a missing number would show as "undefined" in a sentence on some problem
test('constraints read as sentences for all 69 and the quick check has a clear answer', () => {
  for (const slug of slugs) {
    const description = JSON.parse(text(slug))
    const notes = noteLines(description)
    assert.equal(new Set(notes.map((line) => line.slice(line.indexOf(': ') + 2))).size, notes.length, slug)
    for (const line of notes) assert.match(line, /^(At the peak|Popular data|One [a-z ]+): ./, slug)
    for (const line of [...numberLines(description), ...notes]) assert.doesNotMatch(line, /\bK B\b|daies/, slug)
    const lines = constraints(description)
    assert.ok(lines.length > 3, slug)
    for (const line of lines) assert.doesNotMatch(line, /undefined|NaN|null|\[object/, slug)
    const check = quickCheck(description.endpoints)
    if (check) assert.ok(description.endpoints[check.answer] && check.options.every(Boolean), slug)
  }
})

// Why both pages: a problem without its short words still shows the long list, and both must tell of a limit the judge tests
test('a problem with a drain limit says it in its constraints, and no other does', () => {
  const YAML = createRequire(join(apiDir, 'backend/package.json'))('yaml')
  // Why read from the judge: the rush in the line is the judge's test, and it must not change without the line
  const generic = YAML.parse(readFileSync(join(apiDir, 'backend/judge2/hld/tests/generic.yaml'), 'utf8'))
  const rush = JSON.stringify(generic).match(/"multiplier":(\d+),"start_s":\d+,"duration_s":(\d+)/)
  assert.deepEqual([Number(rush[1]), Number(rush[2])], [RUSH.times, RUSH.seconds])
  let limited = 0
  for (const slug of slugs) {
    const description = JSON.parse(text(slug))
    const limit = YAML.parse(readFileSync(join(apiDir, 'content/problems2', slug, 'problem.yaml'), 'utf8')).targets?.queue_drain_within_s
    const said = [numberLines(description), constraints(description)].map((lines) => lines.filter((line) => line.includes('waiting work')))
    if (!limit) assert.deepEqual(said, [[], []], slug)
    else {
      limited++
      assert.deepEqual(said, [[drainLine(limit)], [`${drainLine(limit)}.`]], slug)
    }
  }
  assert.ok(limited > 0)
})

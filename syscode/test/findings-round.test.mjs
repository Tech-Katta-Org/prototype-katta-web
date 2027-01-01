// Why this file: what test users, two of them beginners, could not find or read on the page of the new judge, each held by a test
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import './alias.mjs'
import './jsx.mjs'

const { catalog } = await import('../src/canvas/catalog.js')
const { BucketPaths } = await import('../src/engine/EngineCard.jsx')
const { HowToCode } = await import('../src/engine/HowToCode.jsx')
const { isEmptyDesign, toDrawing } = await import('../src/engine/drawing.js')
const { BOX_WORDS } = await import('../src/engine/words.js')
const { InsideBar, LookInside } = await import('../src/inside/InsideBar.jsx')
const { startAt } = await import('../src/inside/look.js')
const { ABOUT_WEB_ADDRESS } = await import('../src/inside/read.js')
const { laterFrom, requestsOf } = await import('../src/problem/engineRequests.js')
const { Requests } = await import('../src/problem/Requests.jsx')
const { Sheet } = await import('../src/problem/Sheet.jsx')
const cart = (await import('../src/data/statements/instacart-family-cart.js')).default
const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')
const html = (component, props) => renderToStaticMarkup(createElement(component, props))

// Why: "30 seconds are allowed to recover" was first read in a failed verdict
test('the numbers of a problem say how long a design has to be well again', () => {
  const page = html(Sheet, { description: cart.description ?? cart, mode: 'engine' })
  assert.match(page, /After something breaks, the design has 30 seconds to be well again\./)
})

const busiest = { second: 20, passed: true }
const failed = { second: null, passed: false }

// Why: every part read "Fine" right beside a failure that the database caused in another test
test('a passed busiest second gives way to the first failed test', () => {
  assert.equal(startAt([busiest, { second: null, passed: true }, failed, failed]), 2)
  assert.equal(startAt([busiest]), 0)
  assert.equal(startAt([{ second: 20, passed: false }, failed]), 0)
  assert.equal(startAt([failed, failed]), 0)
  assert.equal(startAt(null), 0)
})

const part = (name) => ({ name, state: 'fine' })
const shown = { test: 'the database fails over', second: null, passed: false, parts: [part('Api'), part('web address')] }
const inside = { tests: [{ ...busiest, parts: shown.parts }, shown], test: shown, at: 1, stale: false, parts: ['Api', 'web address'], open() {}, choose() {} }

// Why: the reader must see whose states these are, and that another test can be picked
test('the shown test is named, with its choice, under the drawing and in the result', () => {
  for (const component of [InsideBar, LookInside]) {
    const page = html(component, { inside })
    assert.match(page, /Parts show this test \(change it here\):/)
    assert.match(page, /<option value="1" selected="">The database fails over \(failed\)<\/option>/)
  }
})

// Why: users never drew a "web address" and did not know what it was
test('the part nobody drew is explained where it is listed', () => {
  assert.ok(html(LookInside, { inside }).includes(ABOUT_WEB_ADDRESS.slice(0, 40)))
  const without = { ...inside, test: { ...shown, parts: [part('Api')] } }
  assert.ok(!html(LookInside, { inside: without }).includes('You did not draw'))
  assert.match(read('inside/InsidePanel.jsx'), /part\.name === WEB_ADDRESS && .*ABOUT_WEB_ADDRESS/)
})

// Why: Files.save and Files.read stood only in a closed list
test('"How to code" has the commands of files and of the other parts', () => {
  const page = html(HowToCode)
  for (const [word] of BOX_WORDS.s3) assert.ok(page.includes(`Photos.${word}(`), word)
  for (const words of ['Sms.sms(', '.forget_copy(', '@on_file', 'A topic, an event bus and a workflow']) assert.ok(page.includes(words), words)
})

const node = (id, component) => ({ id, component, pos: [0, 0, 0], props: {} })
const drawn = (rules, extra = []) => {
  const doc = { v: 1, nodes: [node('n1', 'cdn'), node('n2', 'object-storage'), ...extra], edges: [{ id: 'e1', from: 'n1', to: 'n2' }], groups: [] }
  return toDrawing({ doc, catalog, bench: { code: { n1: rules }, settings: {} } }).drawing
}

// Why: nothing said which file a path maps to, nor that a missing file does not get the API's error
test('the card of a CDN with a rule to a files box says which file, and what a missing one gets', () => {
  const page = html(BucketPaths, { drawing: drawn('- {path: "/pictures/*", to: Files}'), name: 'Cdn' })
  assert.match(page, /<code>\/pictures\/cat\.png<\/code> is the file <code>pictures\/cat\.png<\/code>/)
  assert.match(page, /404 with the cloud&#x27;s own error page \(XML\), not the error your API names/)
  assert.match(page, /to <code>web<\/code>/)
  // an arrow alone makes a rule too, and with a balancer the way to the code has its name
  const balanced = html(BucketPaths, { drawing: drawn('[]', [node('n3', 'load-balancer')]), name: 'Cdn' })
  assert.match(balanced, /<code>\/files\/\*<\/code> goes to Files/)
  assert.match(balanced, /to <code>Balancer<\/code>/)
  assert.equal(html(BucketPaths, { drawing: { arrows: {}, boxes: {} }, name: 'Cdn' }), '')
})

// Why: after "Clear drawing" the Result still showed the verdict and the part names of the design that was gone
test('a drawing with nothing to judge shows no verdict', () => {
  assert.equal(isEmptyDesign({ nodes: [] }, catalog), true)
  assert.equal(isEmptyDesign({ nodes: [node('n1', 'client')] }, catalog), true)
  assert.equal(isEmptyDesign({ nodes: [node('n1', 'client'), node('n2', 'function')] }, catalog), false)
  const page = read('pages/EngineProblem.jsx')
  // Why these: the panel, the states on the drawing and the stale words must all show nothing, and the kept result stays for Undo
  assert.match(page, /empty = Boolean\(editor\) && isEmptyDesign\(doc, catalog\)/)
  assert.match(page, /empty \? \{ \.\.\.run, last: null \} : run/)
  assert.match(page, /inside = empty \? null : looked/)
  // Why stale and not without a result: only so is an open panel forgotten, and Undo doesn't open it again by itself
  assert.match(page, /result: run\.last\?\.result,\s+stale: empty \|\| stale/)
  assert.match(page, /<EngineResults problem=\{problem\} run=\{seen\}/)
})

const sent = (count, wrong) => requestsOf({ reason: 'x', requests: Array.from({ length: count }, (_, i) => ({ number: i + 1, path: `/r/${i + 1}`, status: 200, wrong: i + 1 === wrong })) })

// Why: dozens of unrelated later requests stood after the one that mattered
test('requests are shown up to the failing one and a few after it; the rest is folded with its number', () => {
  const asked = sent(40, 5)
  assert.equal(laterFrom(asked.blocks), 8)
  const page = html(Requests, { asked: { ...asked, test: 'T' } })
  const [before, after] = page.split('<details class="later">')
  assert.ok(before.includes('/r/8<') && !before.includes('/r/9<'))
  assert.match(after, /32 later requests/)
  assert.ok(after.includes('/r/40<'))
  // nothing is folded where nothing is marked, or where little follows
  assert.equal(laterFrom(sent(10).blocks), 10)
  assert.ok(!html(Requests, { asked: { ...sent(7, 5), test: 'T' } }).includes('class="later"'))
})

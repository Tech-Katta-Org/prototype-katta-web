import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { TRACKS, trackOf } from '../src/learn/tracks.js'

// Why: the addresses are public, so a slug must not change or repeat by accident
test('system design and AWS have a track, each with its own address and title', () => {
  assert.deepEqual(TRACKS.map((t) => t.slug), ['system-design', 'aws'])
  assert.equal(new Set(TRACKS.map((t) => t.title)).size, 2)
  for (const track of TRACKS) assert.equal(trackOf(track.slug), track)
  for (const slug of ['azure', 'gcp']) assert.equal(trackOf(slug), undefined)
})

// Why: the page shows the sentence and the picture is drawn from the parts, so neither may be missing
test('each track says what it will hold and has parts to draw', () => {
  for (const { slug, about, drawing } of TRACKS) assert.ok(about && drawing.nodes.length > 1, slug)
})

// Why: arrows are what tells system design apart from the clouds without colour
test('only system design has arrows', () => {
  assert.deepEqual(TRACKS.filter((t) => t.drawing.edges.length).map((t) => t.slug), ['system-design'])
})

// Why: a title typed a second time would drift from the cards
test('the bar, its menu and the cards take the tracks from one list', () => {
  for (const file of ['shell/TopBar.jsx', 'shell/LearnMenu.jsx', 'learn/LearnRow.jsx']) {
    const code = readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8')
    assert.match(code, /import \{ TRACKS \} from '[./a-z]*tracks\.js'/, file)
    for (const { slug, title } of TRACKS) assert.ok(!code.includes(title) && !code.includes(`/learn/${slug}`), `${file}: ${slug}`)
  }
})

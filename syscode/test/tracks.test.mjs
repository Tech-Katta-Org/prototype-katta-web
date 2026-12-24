import test from 'node:test'
import assert from 'node:assert/strict'
import { TRACKS, trackOf } from '../src/learn/tracks.js'

// Why: the addresses are public, so a slug must not change or repeat by accident
test('there are four tracks, each with its own address and title', () => {
  assert.deepEqual(TRACKS.map((t) => t.slug), ['system-design', 'aws', 'azure', 'gcp'])
  assert.equal(new Set(TRACKS.map((t) => t.title)).size, 4)
  for (const track of TRACKS) assert.equal(trackOf(track.slug), track)
})

// Why: a longer line would not fit its card
test('each card line is at most 45 characters', () => {
  for (const { slug, line, about } of TRACKS) assert.ok(line.length > 0 && line.length <= 45 && about, slug)
})

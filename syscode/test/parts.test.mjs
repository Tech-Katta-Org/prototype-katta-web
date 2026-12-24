// Why: the parts are built from hand-placed pieces and hand-picked colours; these hold the limits that a new shape or a tuned token could break
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { CATALOG } from '../src/data/catalog.js'
import { SAME_AS, kindOf } from '../src/scene/kinds.js'
import { makeKit } from '../src/scene/kit.js'
import { model } from '../src/scene/models.js'
import { placePills } from '../src/scene/pills.js'

const css = readFileSync(new URL('../src/theme.css', import.meta.url), 'utf8')
// Why read from the file: a changed colour is then judged without being copied here
const token = (name, from = css) => from.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})\\b`))?.[1]
const block = (selector) => css.slice(css.indexOf(selector), css.indexOf('}', css.indexOf(selector)))

test('every catalog part has a behaviour whose colour token exists', () => {
  for (const { id, category } of CATALOG) assert.ok(token(`k-${kindOf(id, category).colour}`), id)
})

// Why: a part must stay cheap, inside the ring the arrow heads stop at, and two draw calls
test('every part stays within its triangles, footprint and height', () => {
  const kit = makeKit()
  // Why the extra one: the stand-in for an unknown id must keep the same limits
  for (const { id, category } of [...CATALOG, { id: 'not-a-part', category: 'compute' }]) {
    for (const fine of [true, false]) {
      const look = { ...kindOf(id, category), ...(id === 'event-stream' && { partitions: 3 }) }
      const part = model(() => '#808080', kit, look, { fine })
      assert.equal(part.hits.length, 2, id)
      const size = new THREE.Box3()
      let triangles = 0
      for (const mesh of part.hits) {
        triangles += mesh.geometry.getAttribute('position').count / 3
        mesh.geometry.computeBoundingBox()
        size.union(mesh.geometry.boundingBox)
      }
      assert.ok(triangles <= 6500, `${id} ${triangles} triangles`)
      assert.ok(Math.max(-size.min.x, size.max.x, -size.min.z, size.max.z) <= 0.9, `${id} is too wide`)
      assert.ok(size.max.y >= 0.4 && size.max.y <= 1.5, `${id} is ${size.max.y} high`)
      part.dispose()
    }
  }
  kit.dispose()
})

// Why by the built pieces and not the shape's name: two names for one builder would still look the same
test('every catalog part has a shape of its own, large and small', () => {
  const kit = makeKit()
  for (const fine of [true, false]) {
    const seen = new Map()
    for (const { id, category } of CATALOG) {
      // one colour for all, so only the form can tell two apart
      const part = model(() => '#808080', kit, kindOf(id, category), { fine })
      const form = part.hits.map((m) => Array.from(m.geometry.getAttribute('position').array, (n) => n.toFixed(3)).join()).join('|')
      assert.ok(!seen.has(form), `${id} looks like ${seen.get(form)}`)
      seen.set(form, id)
      part.dispose()
    }
  }
  kit.dispose()
})

test('an unknown id takes its category colour on the neutral shape', () => {
  assert.deepEqual(kindOf('not-a-part', 'data'), { shape: 'housing', colour: 'durable' })
  assert.deepEqual(kindOf('not-a-part'), { shape: 'housing', colour: 'compute' })
  assert.ok(CATALOG.every(({ id, category }) => kindOf(id, category).shape !== 'housing'))
})

// Why a made-up entry: the table is empty until the cloud services are in the content, and the lookup must work then
test('a service listed as a plain part takes its shape and colour', () => {
  SAME_AS['made-up-queue'] = 'queue'
  try {
    assert.deepEqual(kindOf('made-up-queue', 'messaging'), kindOf('queue', 'messaging'))
  } finally {
    delete SAME_AS['made-up-queue']
  }
})

// Why these floors: 3:1 on the white page's body. The dark looks use a lighter black, and there the rim light also draws the form, so 2.5:1
test('each colour stands out on the black body, and the body and the chip on their sheets', () => {
  const light = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const ratio = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05)
  const looks = { light: block('html[data-look=light] {'), dark: block('html[data-look=dark] {'), stage: block('html[data-look] :is(.today') }
  for (const name of new Set(CATALOG.map(({ id, category }) => kindOf(id, category).colour))) {
    const colour = token(`k-${name}`)
    for (const [look, rules] of Object.entries(looks)) assert.ok(ratio(colour, token('m-body', rules)) >= (look === 'light' ? 3 : 2.5), `${name} on ${look}`)
    assert.ok(ratio(colour, token('chip-body')) >= 3, `${name} on the chip`)
  }
  assert.ok(ratio(token('chip-body'), token('panel', looks.light)) >= 3)
  assert.ok(ratio(token('m-body', looks.light), token('s-floor', looks.light)) >= 3)
})

// Why: the old bright part colours and their outlines are gone, and nothing may bring them back
test('no old part token is left', () => {
  assert.doesNotMatch(css, /--(e-|k-(server|lb|cache|db|queue|kafka|consumer|globe|laptop)\b|led\b|tick\b)/)
})

// Why on plain rectangles: the rule is where a name may go, not how it is drawn
test('a name in the solution drawing clears its part, its neighbours and the arrow heads', () => {
  const stage = { width: 400, height: 300 }
  const size = { w: 60, h: 16 }
  const meets = ([x, y], [l, t, r, b]) => x - 30 < r && x + 30 > l && y - 8 < b && y + 8 > t
  const front = [180, 140, 220, 180]
  // free: above
  assert.ok(placePills([{ box: front, ...size }], stage)[0][1] < 140)
  // an arrow head above: below
  assert.ok(placePills([{ box: front, ...size }], { ...stage, heads: [[180, 115, 220, 138]] })[0][1] > 180)
  // two parts one behind the other: neither name lies on a part or on the other name
  const tags = [{ box: front, ...size }, { box: [180, 100, 220, 136], ...size }]
  const [a, b] = placePills(tags, stage)
  for (const at of [a, b]) for (const { box } of tags) assert.ok(!meets(at, box))
  assert.ok(Math.abs(a[0] - b[0]) >= 60 || Math.abs(a[1] - b[1]) >= 16)
  // at the stage's edge the name stays whole
  assert.ok(placePills([{ box: [0, 0, 30, 30], ...size }], stage)[0].every((n, i) => n >= [30, 8][i]))
})

// Why: the parts are built from hand-placed pieces and hand-picked colours; these hold the limits that a new shape or a tuned token could break
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { CATALOG } from '../src/data/catalog.js'
import { kindOf } from '../src/scene/kinds.js'
import { makeKit } from '../src/scene/kit.js'
import { model } from '../src/scene/models.js'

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
  for (const { id, category } of CATALOG) {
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

// Why these floors: 3:1 on the white page's body. The dark looks use a lighter black, and there the rim light also draws the form, so 2.5:1
test('each colour stands out on the black body, and the body and the chip on their sheets', () => {
  const light = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const ratio = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05)
  const looks = { light: block('html[data-look=light] {'), dark: block('html[data-look=dark] {'), stage: block('html[data-look] :is(.today') }
  for (const name of new Set(CATALOG.map(({ id, category }) => kindOf(id, category).colour))) {
    // a look may brighten a colour; without its own value the common one holds
    for (const [look, rules] of Object.entries(looks)) {
      const colour = rules.includes(`--k-${name}:`) ? token(`k-${name}`, rules) : token(`k-${name}`)
      assert.ok(ratio(colour, token('m-body', rules)) >= (look === 'light' ? 3 : 2.5), `${name} on ${look}`)
      assert.ok(ratio(colour, token('chip-body')) >= 3, `${name} on the chip, ${look}`)
    }
  }
  assert.ok(ratio(token('chip-body'), token('panel', looks.light)) >= 3)
  assert.ok(ratio(token('m-body', looks.light), token('s-floor', looks.light)) >= 3)
  // Why: the owner could not make out near-black parts on the near-black floor (1.3:1); the rim light adds to this
  for (const look of ['dark', 'stage']) assert.ok(ratio(token('m-body', looks[look]), token('s-floor', looks[look])) >= 1.9, `the body on the floor, ${look}`)
})

// Why: the old bright part colours and their outlines are gone, and nothing may bring them back
test('no old part token is left', () => {
  assert.doesNotMatch(css, /--(e-|k-(server|lb|cache|db|queue|kafka|consumer|globe|laptop)\b|led\b|tick\b)/)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const src = join(root, 'src')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

// the only renovate files syscode may use (31-SYSCODE-PLAN.md section 6): none has interface code, so renovate's pages stay free to change
const ALLOWED = [
  'canvas/doc.js', 'canvas/connect.js', 'canvas/assist.js', 'canvas/geometry.js', 'canvas/history.js', 'canvas/scene3d.js', 'problem/caps.js',
  'judge2/hld/design.js', 'judge2/hld/load.js', 'judge2/hld/describe.js', 'judge2/hld/view.js', 'judge2/hld/unitText.js',
].map((file) => `@renovate/${file}`)

// Why: every way a source file can pull in another one
const SPECIFIERS = /(?:\bfrom\s*|\bimport\s*\(?\s*|@import\s+(?:url\()?|\bnew URL\(\s*)['"`]([^'"`]+)['"`]/g

// Why a function of its own: the guard is tested on bad examples too, so it cannot pass by seeing nothing
function problemWith(specifier, file) {
  if (specifier.startsWith('@renovate')) return ALLOWED.includes(specifier) ? null : 'not on the allow list'
  if (specifier.startsWith('.')) return relative(src, resolve(dirname(file), specifier)).startsWith('..') ? 'leaves src' : null
  const name = specifier.split('/').slice(0, specifier.startsWith('@') ? 2 : 1).join('/')
  return name in pkg.dependencies ? null : 'not a dependency of syscode'
}

// Why: a guard that accepts everything would look just as green
test('the guard rejects what it must', () => {
  const file = join(src, 'pages', 'x.js')
  for (const bad of ['../../../frontend/src/canvas/doc.js', '../../test/x.js', '/abs.js', '@renovate/App.jsx', '@renovate/world/world.js', 'lodash']) assert.ok(problemWith(bad, file), bad)
  for (const good of ['../router.js', './a.css', 'react', 'react-dom/client', '@renovate/canvas/doc.js']) assert.equal(problemWith(good, file), null, good)
  const sample = "import a from './a'\nimport 'b'\nimport('c')\nexport * from \"d\"\n@import url('e')\nnew URL('f', import.meta.url)"
  assert.deepEqual([...sample.matchAll(SPECIFIERS)].map((m) => m[1]), ['./a', 'b', 'c', 'd', 'e', 'f'])
})

// Why: keeps the two sites apart except for the judged core
test('src imports only its own files, its dependencies and the allow list', () => {
  // the generated list is data, and its titles can look like imports
  const files = readdirSync(src, { recursive: true }).filter((file) => /\.(js|jsx|css)$/.test(file) && !file.startsWith('data')).map((file) => join(src, file))
  const failures = files.flatMap((file) =>
    [...readFileSync(file, 'utf8').matchAll(SPECIFIERS)]
      .map((match) => [match[1], problemWith(match[1], file)])
      .filter(([, problem]) => problem)
      .map(([specifier, problem]) => `${relative(root, file)}: ${specifier} (${problem})`),
  )
  assert.ok(files.length > 5)
  assert.deepEqual(failures, [])
})

// Why one door (31-SYSCODE-PLAN.md section 6.1): connecting to the API must mean changing src/backend only
test('only src/backend touches storage or the network', () => {
  const files = readdirSync(src, { recursive: true }).filter((file) => /\.(js|jsx)$/.test(file) && !file.startsWith('data'))
  // comments may name what the code must not call
  const code = (file) => readFileSync(join(src, file), 'utf8').replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, '$1')
  const uses = files.filter((file) => !file.startsWith('backend') && /\blocalStorage\b|\bfetch\s*\(/.test(code(file)))
  assert.deepEqual(uses, [])
  const importers = files.filter((file) => /from '[./]*(backend\/)?store\.js'/.test(code(file))).sort()
  // auth.js keeps the one "signed in before" flag
  assert.deepEqual(importers, [join('backend', 'auth.js'), join('backend', 'gaps.js'), join('backend', 'local.js'), 'layout.js', 'look.js'])
})

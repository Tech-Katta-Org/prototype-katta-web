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
  // the side bar's search compares words the way renovate's does
  'canvas/search.js',
  // two parts with one name are numbered, and a judge text's ids become names
  'problem/names.js',
  'judge2/hld/design.js', 'judge2/hld/load.js', 'judge2/hld/describe.js', 'judge2/hld/view.js', 'judge2/hld/unitText.js',
  // the LLD mode's state and rules (31-SYSCODE-PLAN.md section 12.2); renovate's screens and its API calls stay out
  ...['model', 'templates', 'header', 'notes', 'paths', 'kinds', 'mainpy', 'gate', 'runner', 'send', 'sent', 'view', 'submit', 'useLld', 'useLldSend', 'stopText', 'compiled'].map((name) => `judge2/lld/${name}.js`),
  'problem/files.js',
  // the calls of the cloud libraries, for autocomplete: the API's own list, made into a module by dev/lld.mjs
  'judge2/lld/vendor/lld-page.js',
  // what the page says about C++, loaded once a reader has chosen it
  'judge2/lld/vendor/lld-cpp-page.js',
  // the article drawings: pictures only, with no screen or API behind them, loaded with the article that shows one
  'figs/concepts/networking-essentials.jsx', 'figs/components/redis.jsx',
  ...['caching', 'sharding', 'numbers-to-know', 'database-indexing', 'scaling-reads'].map((slug) => `figs/concepts/${slug}.jsx`),
  ...['scaling-writes', 'contention', 'long-jobs', 'workflows', 'real-time-updates', 'cap-theorem', 'consistent-hashing', 'big-files'].map((slug) => `figs/concepts/${slug}.jsx`),
  ...['kafka-in-practice', 'postgresql', 'dynamodb', 'cassandra'].map((slug) => `figs/components/${slug}.jsx`),
  // the last batch of article drawings, on the same terms
  ...['api-design', 'data-modelling', 'nearby-search', 'change-capture', 'sketches', 'time-series', 'vector-search'].map((slug) => `figs/concepts/${slug}.jsx`),
  ...['api-gateways', 'elasticsearch', 'temporal', 'flink', 'zookeeper'].map((slug) => `figs/components/${slug}.jsx`),
  // the drawings of the AWS track, on the same terms
  ...['how-to-choose', 'compute', 'containers', 'messaging', 'storage', 'relational', 'dynamodb', 'cache', 'edge', 'load-balancers', 'api-entry', 'streams', 'workflows', 'identity', 'secrets-keys', 'protection', 'monitoring', 'special-databases', 'search-vectors', 'notify-people', 'analytics', 'ai'].map((slug) => `figs/aws/aws-${slug}.jsx`),
].map((file) => `@renovate/${file}`)

// Why: every way a source file can pull in another one
const SPECIFIERS = /(?:\bfrom\s*|\bimport\s*\(?\s*|@import\s+(?:url\()?|\bnew URL\(\s*)['"`]([^'"`]+)['"`]/g

// Why stricter than SPECIFIERS: renovate's files hold Python text with `from x import y`, and fetch files by `new URL(name, address)` at run time.
// Only statements, dynamic imports and `new URL(.., import.meta.url)`, which the build follows, pull code in
const STATEMENTS = /^(?:import|export)\b(?:[^'"`;=()]*?\bfrom)?\s*'([^']+)'|\bimport\(\s*'([^']+)'|\bnew URL\(\s*'([^']+)',\s*import\.meta\.url/gm

// Why its own: renovate's drawings are minified, with several imports on a line and double quotes, and hold sentences such as "from ..." in their pictures
const MINIFIED = /(?:^|;)\s*(?:import|export)\b(?:[^'"`;=()]*?\bfrom)?\s*["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']/gm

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

// Why followed to the end: an allowed file that itself imports a screen or renovate's API client would bring it into syscode unseen.
// vendor/ is skipped: it is generated from the API, and a worker's `new URL` is followed like any import
test('nothing on the allow list pulls in interface code or renovate\'s API client', () => {
  const renovate = join(root, '../frontend/src')
  const seen = new Set()
  const todo = ALLOWED.map((name) => join(renovate, name.slice('@renovate/'.length)))
  while (todo.length) {
    const file = todo.pop()
    if (seen.has(file)) continue
    seen.add(file)
    const code = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, '$1')
    for (const match of code.matchAll(relative(renovate, file).startsWith('figs') ? MINIFIED : STATEMENTS)) {
      const specifier = match[1] ?? match[2] ?? match[3]
      if (specifier.startsWith('.') && !specifier.includes('/vendor/')) todo.push(resolve(dirname(file), specifier))
      else if (!specifier.startsWith('.')) assert.ok(specifier in pkg.dependencies, `${relative(renovate, file)} imports ${specifier}`)
    }
  }
  // .jsx only among the drawings, which are not screens
  const bad = [...seen].map((file) => relative(renovate, file)).filter((file) => (file.endsWith('.jsx') && !file.startsWith('figs')) || file === 'api.js' || file.startsWith('pages'))
  assert.deepEqual(bad, [])
  // proves the walk goes past the list: the worker is reached only through useLld
  assert.ok(seen.has(join(renovate, 'pyodideLoad.js')))
  // and that the drawings' own imports are followed
  assert.ok(seen.has(join(renovate, 'figs/palette.js')))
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
  // fresh.js asks for the site's own index.html to see a new release: no reader's data goes through it
  const uses = files.filter((file) => !file.startsWith('backend') && file !== 'fresh.js' && /\blocalStorage\b|\bfetch\s*\(/.test(code(file)))
  assert.deepEqual(uses, [])
  const importers = files.filter((file) => /from '[./]*(backend\/)?store\.js'/.test(code(file))).sort()
  // auth.js keeps the one "signed in before" flag
  assert.deepEqual(importers, [join('backend', 'auth.js'), join('backend', 'benches.js'), join('backend', 'designs.js'), join('backend', 'gaps.js'), join('backend', 'languages.js'), join('backend', 'local.js'), 'layout.js', 'look.js'])
})

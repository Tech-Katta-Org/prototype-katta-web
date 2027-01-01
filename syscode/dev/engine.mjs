// Why this file: the judge engine owns the good designs and the problems' versions; this copies them here.
// Run it after a change there: node dev/engine.mjs <judge-engine folder>
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'

const from = process.argv[2]
const here = (name) => new URL(`../src/engine/${name}`, import.meta.url)
const versions = {}
// Why emptied first: a design the judge no longer keeps as a good one must not stay on the page
for (const name of readdirSync(here('solutions/'))) rmSync(here(`solutions/${name}`))
for (const slug of readdirSync(join(from, 'problems')).sort()) {
  const folder = join(from, 'problems', slug)
  if (!existsSync(join(folder, 'described'))) continue
  versions[slug] = parse(readFileSync(join(folder, 'settings.yaml'), 'utf8')).version
  // good.yaml is the first way, good-sql.yaml and its like are further ones: <slug>.yaml and <slug>--sql.yaml
  for (const name of readdirSync(join(folder, 'drawings')).filter((one) => /^good(-[a-z-]+)?\.yaml$/.test(one)))
    writeFileSync(here(`solutions/${slug}${name.replace(/^good(-)?/, '$1$1')}`), readFileSync(join(folder, 'drawings', name)))
}
const rows = Object.entries(versions).map(([slug, version]) => `  ${slug} ${version}`)
writeFileSync(here('versions.js'), `// Made by dev/engine.mjs. The judge refuses another version, so an old page can't be judged by new tests\nexport const VERSIONS = Object.fromEntries(\`\n${rows.join('\n')}\n\`.trim().split(/\\n\\s*/).map((row) => row.split(' ')).map(([slug, version]) => [slug, Number(version)]))\n`)
console.log(`${rows.length} problems`)

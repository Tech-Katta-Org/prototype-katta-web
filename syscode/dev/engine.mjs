// Why this file: the judge engine owns the good designs and the problems' versions; this copies them here.
// Run it after a change there: node dev/engine.mjs <judge-engine folder>
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'

const from = process.argv[2]
const here = (name) => new URL(`../src/engine/${name}`, import.meta.url)
const versions = {}
for (const slug of readdirSync(join(from, 'problems')).sort()) {
  const folder = join(from, 'problems', slug)
  if (!existsSync(join(folder, 'described'))) continue
  versions[slug] = parse(readFileSync(join(folder, 'settings.yaml'), 'utf8')).version
  writeFileSync(here(`solutions/${slug}.yaml`), readFileSync(join(folder, 'drawings/good.yaml')))
}
const rows = Object.entries(versions).map(([slug, version]) => `  ${slug} ${version}`)
writeFileSync(here('versions.js'), `// Made by dev/engine.mjs. The judge refuses another version, so an old page can't be judged by new tests\nexport const VERSIONS = Object.fromEntries(\`\n${rows.join('\n')}\n\`.trim().split(/\\n\\s*/).map((row) => row.split(' ')).map(([slug, version]) => [slug, Number(version)]))\n`)
console.log(`${rows.length} problems`)

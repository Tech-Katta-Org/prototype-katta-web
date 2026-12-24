// Why this file: the Worker serves dist/ itself, which needs two files around Vite's output. A script, so CI, a laptop and the budget test build the same way.
import { cpSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { BASE } from '../src/base.js'
import { buildAll } from './data.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))

// Why these headers: the site must stay out of search engines until it is launched, and hashed files are cached for an hour, not a year:
// a hashed file that is missing after a rollback is answered with index.html, and that wrong answer must not stay in a browser for long.
// Pyodide's files keep their names across versions, so the same hour also bounds how long an old Python can be used
const HEADERS = `/*
  X-Robots-Tag: noindex

${BASE}assets/*
  Cache-Control: public, max-age=3600

${BASE}pyodide/*
  Cache-Control: public, max-age=3600
`

// Why a parameter: the tests build into a temporary folder, so they never judge a stale dist/
export async function buildSite(dist = join(root, 'dist')) {
  // the app imports the generated data, so it must exist and be current before Vite reads it
  await buildAll()
  const out = join(dist, BASE)
  // a file removed from the app must not linger in what gets uploaded
  rmSync(dist, { recursive: true, force: true })
  await build({ root, configFile: join(root, 'vite.config.js'), logLevel: 'warn', build: { outDir: out, emptyOutDir: true } })
  // the Worker answers unknown paths with dist/index.html (single-page-application fallback), so deep links need it at the root
  cpSync(join(out, 'index.html'), join(dist, 'index.html'))
  writeFileSync(join(dist, '_headers'), HEADERS)
  return out
}

// Why the check: importing this file from a test must not start a build
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await buildSite()

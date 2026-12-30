// build-renovate: what https://prototype.katta.cc/p/renovate/ shows. The owner had renovate taken down (2026-12-30), so the
// Worker holds one "closed" page, and its API is off too. The full build is in this file's git history.
// Why the site's own build and not a deleted Worker: a later push here would put the old site back.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../dist', import.meta.url))

// start clean, so no file of the old site is uploaded
rmSync(dist, { recursive: true, force: true })
mkdirSync(dist)
// Why 404.html: with it the Worker answers every address with status 404, so search engines drop the old pages
writeFileSync(`${dist}/404.html`, `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>This site is closed</title>
<style>body{font:18px/1.5 system-ui,sans-serif;max-width:32rem;margin:20vh auto;padding:0 1rem}</style>
<h1>This site is closed</h1>
<p>The problems are now on <a href="/p/syscode/">syscode</a>.</p>
</html>
`)
console.log('Built the closed page')

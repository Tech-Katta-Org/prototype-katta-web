// Why this file: a new index.html can be served before its new scripts are, so a release goes up in two steps (deploy-syscode.yml):
// 1. `prepare` puts the new files, the previous release's assets and the PREVIOUS index.html in dist/, which is uploaded;
// 2. `wait` returns only when the live address serves the new script and style;
// 3. `finish` puts the new index.html back, and dist/ is uploaded again, still with the previous assets.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { BASE } from '../src/base.js'

// the file in which a build names its own assets, so the next release knows what to keep
export const LIST = 'assets.json'
// Why limits: the names come from the live site, and a wrong list must not fill the runner or the upload. A build has a few hundred files
export const MAX_FILES = 1500
export const MAX_BYTES = 10 * 1024 * 1024
export const MAX_TOTAL = 60 * 1024 * 1024

// Why so strict: a listed name becomes a path on disk, so only a plain file directly in assets/ passes
export const safeName = (name) => typeof name === 'string' && name.length <= 200 && /^assets\/[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(name) && !name.includes('..')

// the assets a page asks for itself. Why needed: without them the previous page would be blank
export const refsOf = (html) => [...String(html).matchAll(/\b(?:src|href)="([^"]+)"/g)].filter((m) => m[1].startsWith(`${BASE}assets/`)).map((m) => m[1].slice(BASE.length))

const pause = (ms) => new Promise((done) => setTimeout(done, ms))
// Why: the Worker answers a missing file with index.html and status 200, so the status alone says nothing
const isHtml = (response) => /text\/html/i.test(response.headers.get('content-type') ?? '')

// Why retries and then an error: a passing network fault must not be read as "there is nothing to keep"
async function ask(get, url, sleep) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await get(url, { cache: 'no-store', signal: AbortSignal.timeout(20_000) })
      if (response.status < 500) return { response, body: Buffer.from(await response.arrayBuffer()) }
      throw new Error(`status ${response.status}`)
    } catch (error) {
      if (attempt === 3) throw new Error(`${url}: ${error.message}`)
      await sleep(2000 * attempt)
    }
  }
}

// Why the stash: the new page and list are moved aside while the previous ones are uploaded in their place
const SWAPPED = ['index.html', join(BASE, 'index.html'), join(BASE, LIST)]

export async function prepare({ dist, stash, site, get = fetch, warn = console.warn, sleep = pause }) {
  const out = join(dist, BASE)
  rmSync(stash, { recursive: true, force: true })
  const page = await ask(get, `${site}${BASE}`, sleep)
  const html = page.body.toString()
  const needed = refsOf(html)
  if (!page.response.ok || !needed.length) return warn('No previous page was found: this release goes up in one step.')

  let listed = []
  const list = await ask(get, `${site}${BASE}${LIST}`, sleep)
  try {
    if (!list.response.ok || isHtml(list.response)) throw new Error('missing')
    listed = JSON.parse(list.body.toString()).assets
    if (!Array.isArray(listed)) throw new Error('not a list')
  } catch {
    // Why one step then: the previous page also loads files it does not name, and without the list they would be missing behind it
    return warn(`The live site has no usable ${LIST}: this release goes up in one step.`)
  }

  // the page's own files first, so the limits can never push them out
  const names = [...new Set([...needed, ...listed])]
  const kept = []
  let total = 0
  for (const name of names.slice(0, MAX_FILES)) {
    if (!safeName(name)) {
      warn(`Skipped an unsafe name: ${JSON.stringify(name).slice(0, 80)}`)
      continue
    }
    // the new build has this very file already (the hash is in the name)
    if (existsSync(join(out, name))) {
      kept.push(name)
      continue
    }
    const { response, body } = await ask(get, `${site}${BASE}${name}`, sleep)
    if (!response.ok || isHtml(response)) warn(`Skipped ${name}: the live site does not have it.`)
    else if (body.length > MAX_BYTES || total + body.length > MAX_TOTAL) warn(`Skipped ${name}: too large to keep.`)
    else {
      total += body.length
      mkdirSync(join(out, 'assets'), { recursive: true })
      writeFileSync(join(out, name), body)
      kept.push(name)
    }
  }
  if (names.length > MAX_FILES) warn(`Only ${MAX_FILES} of ${names.length} previous files were looked at.`)

  // Why checked: the previous page without its own script would be the blank page this is meant to prevent
  if (!needed.every((name) => kept.includes(name))) return warn('The previous page cannot be kept whole: this release goes up in one step.')
  for (const file of SWAPPED) cpSync(join(dist, file), join(stash, file))
  writeFileSync(join(dist, 'index.html'), page.body)
  writeFileSync(join(out, 'index.html'), page.body)
  // Why the previous list too: if the release stops here, the next one must still know what the served page needs
  writeFileSync(join(out, LIST), JSON.stringify({ assets: kept }))
  console.log(`Kept ${kept.length} files of the previous release.`)
}

// Why several in a row: the upload does not reach every server at the same moment, so one good answer proves little
export async function wait({ dist, stash, site, get = fetch, sleep = pause, inARow = 5, tries = 100, every = 3000 }) {
  const next = existsSync(join(stash, 'index.html')) ? join(stash, 'index.html') : join(dist, 'index.html')
  // the script and also the style: a release may change only one of them
  const names = refsOf(readFileSync(next, 'utf8')).filter((name) => /\.(js|css)$/.test(name))
  if (!names.some((name) => name.endsWith('.js'))) throw new Error('the new page names no script')
  let good = 0
  for (let attempt = 1; attempt <= tries; attempt++) {
    let ok = true
    for (const name of names) {
      try {
        // Why the query: nothing on the way may answer from an earlier probe
        const response = await get(`${site}${BASE}${name}?probe=${attempt}`, { cache: 'no-store', signal: AbortSignal.timeout(20_000) })
        ok &&= response.ok && (name.endsWith('.js') ? /javascript/i : /text\/css/i).test(response.headers.get('content-type') ?? '')
        await response.arrayBuffer()
      } catch {
        ok = false
      }
    }
    good = ok ? good + 1 : 0
    if (good >= inARow) return console.log(`The new files are served (asked ${attempt} times).`)
    await sleep(every)
  }
  throw new Error('The new files are still not served; the previous page stays live. Run the workflow again.')
}

export function finish({ dist, stash }) {
  // nothing was stashed when the release went up in one step
  if (existsSync(stash)) cpSync(stash, dist, { recursive: true })
}

// Why the check: importing this file from a test must not run a step
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const step = { prepare, wait, finish }[process.argv[2]]
  if (!step) throw new Error('use: node dev/release.mjs prepare|wait|finish')
  await step({ dist: join(root, 'dist'), stash: join(root, '.release-next'), site: 'https://prototype.katta.cc' })
}

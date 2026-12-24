// Why this file: a release removes the old scripts, so a page opened before it gets index.html where a script should be. It then reloads once by itself
import { BASE } from './base.js'

// Why remembered: one release is tried once, so a half-published site can never send the page round in circles
export const TRIED = 'syscode:release'
// Why a limit: the error page is held back during the check, and a silent network must not hold it for ever
const WAIT_MS = 5000

// Why read from the text: the fetched page is never run, only asked which script it starts
export function entryOf(html) {
  const tag = String(html).match(/<script\b[^>]*>/g)?.find((t) => /\btype="module"/.test(t) && /\bsrc="/.test(t))
  return tag?.match(/\bsrc="([^"]+)"/)[1] ?? null
}

// Answers whether the page was told to reload. Why all in one try: with no storage, no network or an odd answer, the page stays as it is
export async function checkRelease({ get, running, storage, reload }) {
  try {
    const mine = running()
    const response = await get(BASE, { cache: 'no-store', signal: AbortSignal.timeout(WAIT_MS) })
    if (!mine || !response.ok) return false
    const target = entryOf(await response.text())
    if (!target || target === mine) return false
    const store = storage()
    if (store.getItem(TRIED) === target) return false
    // Why written first: if it cannot be kept, nothing would stop a second reload
    store.setItem(TRIED, target)
    reload()
    return true
  } catch {
    return false
  }
}

let checking = null
// Why told to the error boundary: "Something went wrong" must not flash before the reload
export const releaseCheck = () => checking

// Why one check at a time: one missing release fails several files at once. A check that reloads is never cleared, so the old page stays quiet until it is gone
export function watchReleases(target, env) {
  target.addEventListener('vite:preloadError', () => {
    checking ??= checkRelease(env).then((reloading) => {
      if (!reloading) checking = null
      return reloading
    })
  })
}

// what the browser gives the check
export const browser = () => ({
  get: window.fetch.bind(window),
  running: () => document.querySelector('script[type=module][src]')?.getAttribute('src'),
  storage: () => sessionStorage,
  reload: () => location.reload(),
})

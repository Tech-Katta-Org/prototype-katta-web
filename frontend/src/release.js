// release: what to do when a lazy chunk fails to load. A deploy removes the old chunk files and the host answers a missing file with index.html
// (single-page fallback), so a page from the old release cannot import them; only a reload onto the new release mends that.
// No React and no globals in the rules: everything is injected, so every branch is a unit test.

// The waits before each look at the HTML: a new release takes some seconds to reach every edge, so "still the old HTML" is asked again
export const LOOK_AFTER_MS = [0, 1500, 3000, 5000]
// One automatic reload per minute, so a release that is broken or half spread can never loop
export const RELOAD_GAP_MS = 60000
// A save that hangs counts as failed: the reader must not wait on a skeleton for ever
export const FLUSH_LIMIT_MS = 8000
// Where the last automatic reload is remembered: per tab, and it survives the reload itself
export const RELOAD_KEY = 'tk:release-reload'

// The hashed entry script of a page's HTML: it names every chunk, so it differs exactly when the release does. null when the HTML has none.
export const entryOf = (html) => {
  for (const [tag] of String(html).matchAll(/<script\b[^>]*>/g)) {
    const src = /\ssrc="([^"]+)"/.exec(tag)
    if (src && /\stype="module"/.test(tag)) return src[1]
  }
  return null
}

// running(): this page's entry script. fetchHtml(): the host's current HTML, rejects when there is no good answer. reload(): loads the page again.
export const createReleaseGuard = ({ running, fetchHtml, online, storage, reload, wait, now }) => {
  // whoever holds unsaved work registers here; each resolves { unsaved }
  const savers = new Set()
  // error pages waiting to hear that the check is over
  const listeners = new Set()
  let checking = null

  // Saves everything that registered; anything thrown, refused or too slow counts as not saved, because reloading could then lose it
  const flush = async () => {
    const all = Promise.allSettled([...savers].map(async (fn) => fn()))
    const results = await Promise.race([all, wait(FLUSH_LIMIT_MS).then(() => null)])
    return Boolean(results) && results.every((r) => r.status === 'fulfilled' && !r.value?.unsaved)
  }

  // True only when the host really serves another release. A network fault ends the looking at once, so offline behaves as it always did.
  const released = async () => {
    const mine = running()
    for (const ms of LOOK_AFTER_MS) {
      if (ms) await wait(ms)
      if (!mine || !online()) return false
      let theirs
      try {
        theirs = entryOf(await fetchHtml())
      } catch {
        return false
      }
      if (!theirs) return false
      if (theirs !== mine) return true
    }
    return false
  }

  // no storage means no way to remember the reload, so none happens: a loop is worse than the error page
  const reloadedLately = () => {
    try {
      const at = Number(storage().getItem(RELOAD_KEY))
      if (at && now() - at < RELOAD_GAP_MS) return true
      storage().setItem(RELOAD_KEY, String(now()))
      return false
    } catch {
      return true
    }
  }

  const decide = async () => {
    if (!online()) return 'stay'
    // Why saved now as well as before the reload: the error replaces the page that holds the work, and its saver is gone a moment later
    const first = flush()
    if (!(await released())) return 'stay'
    if (!(await first) || !(await flush())) return 'stay'
    if (reloadedLately()) return 'stay'
    reload()
    return 'reload'
  }

  return {
    onBeforeReload(fn) {
      savers.add(fn)
      return () => savers.delete(fn)
    },
    // one check however many chunks fail together
    chunkFailed() {
      checking ||= decide()
        .catch(() => 'stay')
        .then((result) => {
          // Why kept after 'reload': the page is going away, and the error page must not flash first
          if (result !== 'reload') {
            checking = null
            listeners.forEach((fn) => fn())
          }
          return result
        })
      return checking
    },
    checking: () => checking !== null,
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
  }
}

// The page's own guard. Why each browser object is read inside a function: the unit tests import this module without a window.
export const releaseGuard = createReleaseGuard({
  running: () => document.querySelector('script[type="module"][src]')?.getAttribute('src') ?? null,
  // no-store: a cached copy of the old HTML would hide the release; the time limit keeps a dead connection from holding the error page
  fetchHtml: async () => {
    const res = await fetch(import.meta.env.BASE_URL, { cache: 'no-store', signal: AbortSignal.timeout(5000) })
    if (!res.ok) throw new Error(`HTML answered ${res.status}`)
    return res.text()
  },
  online: () => navigator.onLine !== false,
  storage: () => window.sessionStorage,
  reload: () => window.location.reload(),
  wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  now: () => Date.now(),
})

// Vite sends this for every failed dynamic import and its CSS. Why no preventDefault: the import must still fail, so a fallback (Monaco to the
// plain editor) and the error page work as before; the check only runs beside them.
export const watchReleases = (target = window) => target.addEventListener('vite:preloadError', () => void releaseGuard.chunkFailed())

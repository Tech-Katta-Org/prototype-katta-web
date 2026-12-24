// release: what to do when a lazy chunk fails to load. A deploy removes the old chunk files and the host answers a missing file with index.html
// (single-page fallback), so a page from the old release cannot import them; only a reload onto the new release mends that.
// No React and no globals in the rules: everything is injected, so every branch is a unit test.

// The waits before each look at the HTML: a new release takes some seconds to reach every edge, so "still the old HTML" is asked again
export const LOOK_AFTER_MS = [0, 1500, 3000, 5000]
// The further waits, about 20 s in all, used only while the failed chunk itself still answers HTML: our HTML is current but the file has not reached the edge
export const CHUNK_AFTER_MS = [...LOOK_AFTER_MS, 5000, 5500]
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

// The failed module's URL, from Chrome's and Firefox's message. null for Safari (it names none), CSS failures and any other origin, which we never fetch.
export const chunkOf = (error, origin) => {
  const named = /dynamically imported module:\s*(\S+)/i.exec(error?.message || '')
  if (!named) return null
  try {
    const url = new URL(named[1], origin)
    return url.origin === origin ? url.href : null
  } catch {
    return null
  }
}

// running(): this page's entry script. origin(): the page's own. fetchChunk(url): { status, type }, rejects on a network fault. fetchHtml(): the host's current HTML, rejects when there is no good answer. reload(): loads the page again.
export const createReleaseGuard = ({ running, origin, fetchHtml, fetchChunk, online, storage, reload, wait, now }) => {
  // whoever holds unsaved work registers here; each resolves { unsaved }
  const savers = new Set()
  // error pages waiting to hear that the check is over
  const listeners = new Set()
  // the errors that really are failed imports, each with the save started the moment it failed
  const failed = new WeakMap()
  // "is your error page still up?", one per page waiting on the check that is running
  const waiting = new Set()
  let checking = null

  // Saves everything that registered; anything thrown, refused or too slow counts as not saved, because reloading could then lose it
  const flush = async () => {
    const all = Promise.allSettled([...savers].map(async (fn) => fn()))
    const results = await Promise.race([all, wait(FLUSH_LIMIT_MS).then(() => null)])
    return Boolean(results) && results.every((r) => r.status === 'fulfilled' && !r.value?.unsaved)
  }

  // What the host answers for the chunk now. Only HTML (the single-page fallback) is worth waiting for; a 5xx, a fault or anything else is not.
  const chunkIs = async (url) => {
    try {
      const { status, type } = await fetchChunk(url)
      if (status >= 500) return 'other'
      if (/javascript/i.test(type)) return 'script'
      return /text\/html/i.test(type) ? 'html' : 'other'
    } catch {
      return 'other'
    }
  }

  // True when a reload would help: the host serves another release, or the failed file is there now (it has arrived, or the browser remembers
  // the failed import). A network fault ends the looking at once, so offline behaves as it always did.
  const worthReloading = async (chunk) => {
    const mine = running()
    for (const [look, ms] of CHUNK_AFTER_MS.entries()) {
      // without a chunk answering HTML there is nothing to wait longer for than the release itself
      if (!chunk && look >= LOOK_AFTER_MS.length) break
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
      if (!chunk) continue
      const answer = await chunkIs(chunk)
      if (answer === 'script') return true
      if (answer !== 'html') return false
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

  // a reader who has moved to a working page meanwhile must not be reloaded under their hands
  const stillBroken = () => [...waiting].some((shown) => shown())

  const decide = async (error) => {
    if (!online()) return 'stay'
    const first = failed.get(error)
    if (!(await worthReloading(chunkOf(error, origin())))) return 'stay'
    if (!(await first) || !(await flush()) || !stillBroken()) return 'stay'
    if (reloadedLately()) return 'stay'
    reload()
    return 'reload'
  }

  return {
    onBeforeReload(fn) {
      savers.add(fn)
      return () => savers.delete(fn)
    },
    // An import failed, handled or not: only remember it and save. Why saved already here: an error page replaces the page that holds the work,
    // and its saver is gone before the boundary hears of the error. Never reloads: most callers handle the failure on a page still in use.
    noted(error) {
      if (error && typeof error === 'object' && online()) failed.set(error, flush())
    },
    // For an error page only: does nothing unless the error is a noted import. `shown` says the page is still up. One check however many fail together.
    chunkFailed(error, shown = () => true) {
      if (!failed.has(error)) return Promise.resolve('stay')
      waiting.add(shown)
      checking ||= decide(error)
        .catch(() => 'stay')
        .then((result) => {
          // Why kept after 'reload': the page is going away, and the error page must not flash first
          if (result !== 'reload') {
            checking = null
            waiting.clear()
            listeners.forEach((fn) => fn())
          }
          return result
        })
      return checking
    },
    checking: () => checking !== null,
    // for a failure shown in place: only asks whether another release is out, and reloads nothing
    newRelease: () => (online() ? worthReloading(null) : Promise.resolve(false)),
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
  origin: () => window.location.origin,
  // no-store for the same reason; only the headers are read, so the body is dropped
  fetchChunk: async (url) => {
    const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(5000) })
    void res.body?.cancel()
    return { status: res.status, type: res.headers.get('content-type') || '' }
  },
  online: () => navigator.onLine !== false,
  storage: () => window.sessionStorage,
  reload: () => window.location.reload(),
  wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  now: () => Date.now(),
})

// Vite sends this for every failed dynamic import and its CSS. Why no preventDefault: the import must still fail, so a fallback (Monaco to the
// plain editor) and the error page work as before. It never reloads; the ErrorBoundary asks for that when the failure reaches it.
export const watchReleases = (target = window, guard = releaseGuard) => target.addEventListener('vite:preloadError', (event) => guard.noted(event.payload))

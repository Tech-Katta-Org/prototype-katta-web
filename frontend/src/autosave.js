// autosave: when and how the halves of a workspace (canvas, answer, files) go to the server, following API-DESIGN 3.3.
// No React and no globals: the clock, timers and the send functions are injected, so the rules (2 s after edits stop,
// at most 10 s of unsaved work, unchanged content never sent, 409 stops and asks, one request while the page closes)
// are unit-tested with a fake clock.

// 2 s of quiet means the person paused, so a save is worth one request; typing in bursts does not send one per burst
export const DEBOUNCE_MS = 2000
// ...but never leave more than 10 s of work unsaved during continuous editing (a drag session can last minutes)
export const MAX_WAIT_MS = 10000
// A failed save (offline, 5xx) is retried on this cadence; edits retry sooner through the normal debounce.
export const RETRY_MS = 10000
// fetch's keepalive shares one 64 KB budget for the whole closing page; 63 KB leaves room for headers and the wrapper
export const KEEPALIVE_BODY_LIMIT = 63 * 1024

const byteLength = (text) => new TextEncoder().encode(text).length

// What to do with one half when the page opens and the server's copy has been read. Pure, so every row of the table is
// a test. Fingerprints (the comparable text of a copy) are passed instead of documents so canvas and answer share this.
//   hasLocal: this device holds a draft of this half
//   localBase: the fingerprint of what the server last confirmed for this device ('' = unknown)
//   localVersion / serverVersion: the half's version when this device last synced, and now
//   serverEmpty: the server has nothing for this half yet
export const reconcileHalf = ({ localFp, hasLocal, localBase, localVersion, serverFp, serverVersion, serverEmpty }) => {
  // nothing on this device: show the server's copy
  if (!hasLocal) return { action: 'use-server', version: serverVersion }
  // the same content on both sides: just adopt the server's version
  if (localFp === serverFp) return { action: 'in-sync', version: serverVersion }
  // This device has no edits the server lacks (its copy is what the server last confirmed), so the server's newer copy
  // wins without asking: nobody's work is lost, and a question here would be noise after every visit from another device.
  if (localBase !== '' && localFp === localBase) return { action: 'use-server', version: serverVersion }
  // the server has nothing to lose: keep this device's work and upload it
  if (serverEmpty) return { action: 'save-local', version: serverVersion }
  // the server has not moved since this device last synced, so these edits are simply unsaved ones
  if (localBase !== '' && localVersion === serverVersion) return { action: 'save-local', version: serverVersion }
  // both sides changed (or this device has a signed-out draft over saved work): the person decides
  return { action: 'conflict', version: serverVersion }
}

// How long to wait before asking the server again after a failed first load: quick at first, then every 30 s. Until a load
// succeeds nothing is sent (the saver does not exist yet), so a failure can never turn into a save with version 0.
export const loadRetryDelay = (attempt) => [2000, 5000, 10000][attempt] ?? 30000

// The page-load decision for EVERY half, each judged on its own: a half this person never edited on this device has no local
// copy at all, however the record was written, so it can never conflict with the server or be uploaded over it.
//   local:  { value: {canvas, answer, files}, edited: {...}, versions: {...}, bases: {...} }
//   server: { canvas: {value, version, empty}, answer: {...}, files: {...} }  (value is the blank when the server has none)
//   serializers: { canvas, answer, files } turn a copy into its comparable text
// Returns, per half: action, init (what to hand the saver), base (what the server is known to hold), and for a conflict the
// server's copy to offer. The page applies it; the saver then sends nothing unless init made the half dirty.
export const planLoad = ({ local, server, serializers }) => {
  const plan = {}
  // every half the page keeps (canvas, answer, files), so adding a half needs no change here
  for (const name of Object.keys(serializers)) {
    const ser = serializers[name]
    const srv = server[name]
    const serverFp = ser(srv.value)
    const hasLocal = Boolean(local.edited[name])
    const mine = local.value[name]
    const { action, version } = reconcileHalf({
      hasLocal,
      localFp: hasLocal ? ser(mine) : '',
      localBase: local.bases[name],
      localVersion: local.versions[name],
      serverFp,
      serverVersion: srv.version,
      serverEmpty: srv.empty,
    })
    const useServer = action === 'use-server'
    plan[name] = {
      action,
      version,
      base: serverFp,
      // the baseline is the server's copy; this device's copy on top of it is what counts as unsaved
      init: useServer ? { value: srv.value, version } : action === 'in-sync' ? { value: mine, version } : { value: mine, version, saved: serverFp },
      edited: action === 'save-local' || action === 'conflict',
      hold: action === 'conflict',
      conflict: action === 'conflict' ? { value: srv.value, version: srv.version } : null,
    }
  }
  return plan
}

// the label shown for a state, in one place so the wording is not scattered through components
export const STATUS_TEXT = {
  saved: 'Saved',
  saving: 'Saving…',
  offline: 'Offline, saved on this device',
  conflict: 'Conflict',
  error: 'Not saved',
  local: 'Saved on this device',
}

// halves: { canvas, answer, files } each being a half is
//   { serialize(value) -> string, send(value, version, { keepalive }) -> Promise<{ value, version }>, body(value, version) -> string }
// callbacks: onStatus({ state, message }), onSaved(name, value, version, replaced, savedSerialized, sentSerialized), onConflict(name, error), onUnauthorized()
export const createSaver = ({
  halves,
  onStatus = () => {},
  onSaved = () => {},
  onConflict = () => {},
  onUnauthorized = () => {},
  now = () => Date.now(),
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (t) => clearTimeout(t),
}) => {
  // per-half bookkeeping; `blocked` is why autosave of that half is paused (a conflict waits for the person, an error for an edit)
  const s = {}
  for (const name of Object.keys(halves)) {
    s[name] = { value: null, serialized: '', saved: '', version: 0, dirtySince: null, timer: null, inFlight: false, promise: null, blocked: null, offline: false, message: '' }
  }
  let disposed = false
  // Bumped by reset() (Start over): a response that belongs to an earlier generation describes a workspace that no longer
  // exists, so it must not set versions or saved markers.
  let generation = 0
  // true while Start over is deleting: nothing may be sent, or a save could recreate the row right after the DELETE
  let paused = false
  // set when a closing-page request went out, so the second event of the same close (visibilitychange then pagehide) sends nothing
  let leaveSent = false
  let lastStatus = ''

  const isDirty = (h) => h.serialized !== h.saved

  // one status for the badge, worst first: a conflict needs the person, an error is not saved, then offline, saving, saved
  const publish = () => {
    const all = Object.values(s)
    let state = 'saved'
    let message = ''
    if (all.some((h) => h.blocked === 'conflict')) state = 'conflict'
    else if (all.some((h) => h.blocked === 'error')) {
      state = 'error'
      message = all.find((h) => h.blocked === 'error').message
    } else if (all.some((h) => h.offline)) state = 'offline'
    else if (all.some((h) => h.inFlight || isDirty(h))) state = 'saving'
    const key = `${state}|${message}`
    if (key !== lastStatus) {
      lastStatus = key
      onStatus({ state, message })
    }
  }

  const stop = (h) => {
    if (h.timer !== null) clearTimer(h.timer)
    h.timer = null
  }

  // Waits the debounce, but never past MAX_WAIT_MS after the first unsaved edit. Each edit restarts the wait, so a pause
  // (not a keystroke) triggers the save.
  const schedule = (name, delayOverride) => {
    const h = s[name]
    stop(h)
    if (disposed || paused || h.blocked || !isDirty(h)) return
    const sinceFirst = h.dirtySince === null ? 0 : now() - h.dirtySince
    const delay = delayOverride !== undefined ? delayOverride : Math.max(0, Math.min(DEBOUNCE_MS, MAX_WAIT_MS - sinceFirst))
    h.timer = setTimer(() => {
      h.timer = null
      void sendNow(name)
    }, delay)
  }

  // sends one half if it changed since the last successful save; resolves when the answer is handled
  const sendNow = (name, opts = {}) => {
    const h = s[name]
    stop(h)
    if (disposed || paused || h.inFlight || h.blocked === 'conflict' || !isDirty(h)) return Promise.resolve()
    // the promise is kept so flush() and Start over can wait for the request that is out
    const p = run(name, opts)
    h.promise = p
    p.finally(() => {
      if (h.promise === p) h.promise = null
    })
    return p
  }

  const run = async (name, { keepalive = false } = {}) => {
    const h = s[name]
    const gen = generation
    const sent = h.serialized
    const sentValue = h.value
    h.inFlight = true
    h.dirtySince = null
    h.offline = false
    publish()
    try {
      const res = await halves[name].send(sentValue, h.version, { keepalive })
      if (disposed || gen !== generation) return
      h.inFlight = false
      h.version = res.version
      h.saved = sent
      h.blocked = null
      h.message = ''
      let replaced = false
      // The server's copy replaces ours only if nothing was typed meanwhile, or those edits would be lost. The server's text
      // can differ from what was sent (it rounds the camera and drops default settings), so the saved marker follows it.
      if (h.serialized === sent) {
        const back = halves[name].serialize(res.value)
        if (back !== sent) {
          h.value = res.value
          h.serialized = back
          h.saved = back
          replaced = true
        }
      }
      onSaved(name, h.value, h.version, replaced, h.saved, sent)
      leaveSent = false
      // edits made while the request was out are the next save
      if (isDirty(h)) {
        h.dirtySince = now()
        schedule(name)
      }
    } catch (err) {
      if (disposed || gen !== generation) return
      h.inFlight = false
      leaveSent = false
      if (h.dirtySince === null) h.dirtySince = now()
      const status = err && err.status
      if (status === 409) {
        h.blocked = 'conflict'
        onConflict(name, err)
      } else if (status === 401) {
        h.blocked = 'unauthorized'
        onUnauthorized()
      } else if (status === 0 || status >= 500) {
        // not the content's fault: keep it on this device and try again later
        h.offline = true
        schedule(name, RETRY_MS)
      } else if (status === 429) {
        h.offline = true
        schedule(name, Math.max(1, err.retryAfter || 1) * 1000)
      } else {
        // 400 / 413: the server refuses this content, so retrying the same text is pointless; the next edit tries again
        h.blocked = 'error'
        h.message = (err && err.error) || 'The server refused this copy'
      }
    }
    publish()
  }

  return {
    // sets the baseline once the server's copy is known: what it holds is "saved", so only later edits are sent
    init(name, { value, version, saved }) {
      const h = s[name]
      stop(h)
      h.value = value
      h.serialized = halves[name].serialize(value)
      h.saved = saved === undefined ? h.serialized : saved
      h.version = version
      h.dirtySince = null
      h.blocked = null
      h.offline = false
      h.message = ''
      if (isDirty(h)) {
        h.dirtySince = now()
        schedule(name)
      }
      publish()
    },

    edit(name, value) {
      const h = s[name]
      h.value = value
      h.serialized = halves[name].serialize(value)
      leaveSent = false
      // an edit is the person's answer to a refusal, so it unblocks (a conflict stays until they choose)
      if (h.blocked === 'error') h.blocked = null
      if (!isDirty(h)) {
        stop(h)
        h.dirtySince = null
      } else {
        if (h.dirtySince === null) h.dirtySince = now()
        schedule(name)
      }
      publish()
    },

    // marks a half as waiting for the person's choice (found on load, where no request failed), so nothing is sent meanwhile
    holdForConflict(name) {
      const h = s[name]
      stop(h)
      h.blocked = 'conflict'
      publish()
    },

    // "keep mine" after a conflict: resend this device's copy on top of the server's current version
    keepMine(name, serverVersion) {
      const h = s[name]
      h.version = serverVersion
      h.blocked = null
      return sendNow(name)
    },

    // "use the saved copy": drop the local edits and take the server's
    useServer(name, { value, version }) {
      this.init(name, { value, version })
    },

    // Saves whatever is waiting, for real: waits for requests that are out, then sends what is still dirty (edits made while
    // a request was out), and repeats until nothing is pending or a send failed. Resolves { unsaved }: true if a half is still
    // not on the server (offline, refused, conflict), so a caller about to discard local copies can ask first.
    async flush() {
      const names = Object.keys(s)
      // a handful of rounds is plenty (each round only follows edits made during the previous one); the bound stops a typist
      // from keeping a sign-out waiting forever
      for (let round = 0; round < 5; round += 1) {
        await Promise.all(names.map((n) => s[n].promise))
        const todo = names.filter((n) => isDirty(s[n]) && !s[n].blocked && !s[n].inFlight)
        if (todo.length === 0) {
          // another flush may have started a send while this one waited: go round and wait for it too, or the caller would
          // hear "unsaved" (and might dispose the saver) while the request is still out
          if (names.some((n) => s[n].inFlight)) continue
          break
        }
        await Promise.all(todo.map((n) => sendNow(n)))
        if (todo.some((n) => s[n].offline || s[n].blocked)) break
      }
      return { unsaved: names.some((n) => isDirty(s[n])) }
    },

    // Start over, step 1: stop sending and wait for the requests that are out, so the DELETE that follows cannot be overtaken
    // by a save that would recreate the row.
    async quiesce() {
      paused = true
      Object.values(s).forEach(stop)
      await Promise.all(Object.values(s).map((h) => h.promise))
    },
    // the DELETE failed: the work is still there, so saving continues
    resume() {
      paused = false
      // The page shows its own message after this call (the failed Start over). Forgetting the cached status, without publishing now,
      // makes the next real change of state get published even if it equals the one cached before; publishing here would cache
      // 'saved' again and then suppress exactly that.
      lastStatus = ''
      Object.keys(s).forEach((n) => schedule(n))
    },
    // Start over, step 2 (the DELETE worked): a fresh workspace. Anything still answering from before it is ignored.
    reset(fresh) {
      generation += 1
      paused = false
      for (const [name, init] of Object.entries(fresh)) this.init(name, init)
    },

    // The page is closing: ONE keepalive request, the canvas if it changed, otherwise the answer, otherwise the files, if one changed and fits.
    // The rest is already in localStorage and the next visit saves it. Returns the name sent, or null.
    leave() {
      if (disposed || paused || leaveSent) return null
      // a half whose request is already out, or that the server already refused (a conflict, a rejected copy, a lost session), is not the one to send: the closing page's single request goes to the other dirty half
      const wanted = (name) => isDirty(s[name]) && !s[name].blocked && !s[name].inFlight
      // order of value to the person: the drawing, then the written answer, then the code; a half that does not fit the
      // 63 KB budget is skipped (the next visit saves it from localStorage) instead of making the whole request fail
      const fits = (n) => wanted(n) && byteLength(halves[n].body(s[n].value, s[n].version)) < KEEPALIVE_BODY_LIMIT
      let name = null
      if (wanted('canvas')) name = 'canvas'
      else if (halves.answer && fits('answer')) name = 'answer'
      else if (halves.files && fits('files')) name = 'files'
      if (!name) return null
      leaveSent = true
      // a pending timer for this half would send a second request while the first is out
      stop(s[name])
      // a request already in flight cannot be replaced (the page may be closing mid-save); the next visit repeats the save
      void sendNow(name, { keepalive: true })
      return name
    },

    isDirty: (name) => isDirty(s[name]),
    version: (name) => s[name].version,
    dispose() {
      disposed = true
      Object.values(s).forEach(stop)
    },
  }
}

// local: the browser copy of a problem's workspace (API-DESIGN 3.3: every edit goes to localStorage first, so nothing
// typed is lost to a closed tab, a dead connection or a keepalive that did not fit). One record holds both halves and the
// server versions they were last known at.
//
// Two keys per problem, so neither kind of draft can overwrite the other:
//   tk:problem:<slug>       an account's copy, stamped with its user id
//   tk:problem:<slug>:anon  a draft made while signed out (the one a sign-in is offered)
// Without the split, a session that expired mid-work would let the first signed-out edit replace the account's unsynced edits.

const PREFIX = 'tk:problem:'
const key = (slug, anon = false) => `${PREFIX}${slug}${anon ? ':anon' : ''}`

// storage can throw (private mode, quota, disabled); the page must keep working with the copy in memory
const store = () => {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

// Reads and checks the record; anything that is not what we wrote is treated as "no draft" instead of crashing the page.
// `storage` is a parameter so a scan of many keys (and the tests) can read the same checked record without a window
export const readLocal = (slug, anon = false, storage = store()) => {
  try {
    const raw = storage?.getItem(key(slug, anon))
    if (!raw) return null
    const r = JSON.parse(raw)
    if (!r || r.v !== 1) return null
    return {
      user: typeof r.user === 'string' ? r.user : null,
      canvas: r.canvas && typeof r.canvas === 'object' ? r.canvas : null,
      answer: typeof r.answer === 'string' ? r.answer : null,
      canvasVersion: Number.isInteger(r.canvasVersion) ? r.canvasVersion : 0,
      answerVersion: Number.isInteger(r.answerVersion) ? r.answerVersion : 0,
      // which halves this device changed and the server has not confirmed: only those count as a local copy on load
      edited: { canvas: Boolean(r.edited && r.edited.canvas), answer: Boolean(r.edited && r.edited.answer) },
      canvasBase: typeof r.canvasBase === 'string' ? r.canvasBase : '',
      answerBase: typeof r.answerBase === 'string' ? r.answerBase : '',
    }
  } catch {
    return null
  }
}

export const writeLocal = (slug, record, anon = false) => {
  try {
    store()?.setItem(key(slug, anon), JSON.stringify({ v: 1, ...record }))
  } catch {
    // a full or blocked storage only loses the offline copy; the server save still works
  }
}

export const clearLocal = (slug, anon = false) => {
  try {
    store()?.removeItem(key(slug, anon))
  } catch {
    // nothing to clear if storage is unavailable
  }
}

// An account record is usable only by the account it is stamped with, so a signed-out page and any other account never see it
// (this device may be shared). Signed-out drafts live under their own key and are read with readLocal(slug, true).
export const usableRecord = (rec, userId) => (rec && userId && rec.user === userId ? rec : null)

// On sign-out, sign-out everywhere and account deletion: remove every record stamped with that account, so the next person at
// this device finds nothing of theirs. Drafts made while signed out (the :anon records) stay. Returns how many were removed.
export const purgeUserRecords = (userId, storage = store()) => {
  if (!storage || !userId) return 0
  let removed = 0
  try {
    // collected first: removing while iterating would skip keys
    const keys = []
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i)
      if (k && k.startsWith(PREFIX)) keys.push(k)
    }
    for (const k of keys) {
      let owner
      try {
        owner = JSON.parse(storage.getItem(k)).user
      } catch {
        continue // not ours to judge: leave a record we cannot read
      }
      if (owner === userId) {
        storage.removeItem(k)
        removed += 1
      }
    }
  } catch {
    // storage became unavailable midway; nothing more can be done
  }
  return removed
}

// The account's record with the signed-out draft laid over it, half by half. A half the account itself edited keeps the account's
// copy (older, unsynced work must not be replaced by a draft made later while signed out); only halves the account did not
// edit take the draft. Signed out, the draft is simply what there is. `account` may be null. Pure, so the rule is a test.
export const mergeDrafts = (account, anon, signedIn) => {
  const out = {
    canvas: account ? account.canvas : null,
    answer: account && account.answer !== null ? account.answer : '',
    edited: account ? { ...account.edited } : { canvas: false, answer: false },
    versions: account ? { canvas: account.canvasVersion, answer: account.answerVersion } : { canvas: 0, answer: 0 },
    bases: account ? { canvas: account.canvasBase, answer: account.answerBase } : { canvas: '', answer: '' },
    // the halves of the signed-out draft that were taken into the result, so the caller keeps the draft if one was left out
    took: { canvas: false, answer: false },
  }
  if (!anon) return out
  for (const name of ['canvas', 'answer']) {
    if (signedIn && !(anon.edited[name] && !out.edited[name])) continue
    out[name] = name === 'answer' ? anon.answer ?? '' : anon.canvas
    out.edited[name] = anon.edited[name]
    // a draft made signed out has no server versions: it is reconciled against the server like any unsynced edit
    out.versions[name] = 0
    out.bases[name] = ''
    out.took[name] = true
  }
  return out
}

// What stays of the signed-out draft after a merge: null when nothing is left to keep (clear the :anon key), else the draft with
// every half that was taken marked not edited. A half left edited would be laid over the account's record again on every later
// load and raise a conflict for work the account already holds; only the halves mergeDrafts skipped (an edited half the account
// also had unsynced edits for) remain edited, to be merged once the account's half is synced. Pure, so the rule is a test.
export const remainingDraft = (anon, took) => {
  if (!anon || !['canvas', 'answer'].some((n) => anon.edited[n] && !took[n])) return null
  return { ...anon, edited: { canvas: anon.edited.canvas && !took.canvas, answer: anon.edited.answer && !took.answer } }
}

// A save that finished after its page was left: record its version and saved marker in the stored record WITHOUT trusting a
// stored content that a remounted page may already have changed. `current` is the half's comparable text as stored; the record is
// updated only when it equals what was SENT (`sent`), because the server may have rewritten the value (its `saved` text differs,
// e.g. a rounded camera) and the stored content is then exactly what we sent. It then takes the server's `value` as content, as the
// live page does, and `saved` as the base. Returns the record to write, or null to leave it alone.
export const markSaved = (rec, userId, name, { version, sent, saved, value }, current) => {
  if (!rec || rec.user !== userId || current !== sent) return null
  return {
    ...rec,
    [name]: value,
    edited: { ...rec.edited, [name]: false },
    [`${name}Version`]: version,
    [`${name}Base`]: saved,
  }
}

// The problems this device holds unsynced work for (a record whose canvas or answer was edited and not yet confirmed by the
// server): the dashboard's "Continue" and the list's "started" mark. One scan of the keys, never one read per problem row.
// An account's record only counts for that account (a shared device), a signed-out draft counts for whoever is here.
export const startedSlugs = (userId, storage = store()) => {
  const out = new Set()
  if (!storage) return out
  try {
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i)
      if (!k || !k.startsWith(PREFIX)) continue
      const anon = k.endsWith(':anon')
      const slug = k.slice(PREFIX.length, anon ? -':anon'.length : undefined)
      const rec = readLocal(slug, anon, storage)
      if (rec && (anon || rec.user === userId) && (rec.edited.canvas || rec.edited.answer)) out.add(slug)
    }
  } catch {
    // blocked storage: nothing is known to be started
  }
  return out
}

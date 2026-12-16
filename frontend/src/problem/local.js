// local: the browser copy of a problem's workspace (API-DESIGN 3.3: every edit goes to localStorage first, so nothing
// typed is lost to a closed tab, a dead connection or a keepalive that did not fit). One key per problem holds both halves
// and the server versions they were last known at.

const PREFIX = 'tk:problem:'
const key = (slug) => `${PREFIX}${slug}`

// storage can throw (private mode, quota, disabled); the page must keep working with the copy in memory
const store = () => {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

// Reads and checks the record; anything that is not what we wrote is treated as "no draft" instead of crashing the page.
export const readLocal = (slug) => {
  try {
    const raw = store()?.getItem(key(slug))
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

export const writeLocal = (slug, record) => {
  try {
    store()?.setItem(key(slug), JSON.stringify({ v: 1, ...record }))
  } catch {
    // a full or blocked storage only loses the offline copy; the server save still works
  }
}

export const clearLocal = (slug) => {
  try {
    store()?.removeItem(key(slug))
  } catch {
    // nothing to clear if storage is unavailable
  }
}

// Whose draft may be used here. A record made while signed out (user null) is a draft the next account to sign in may be
// offered; a record stamped with an account belongs to that account only, so a signed-out page and any other account never
// see it (this device may be shared).
export const usableRecord = (rec, userId) => {
  if (!rec) return null
  if (rec.user === null) return rec
  return userId && rec.user === userId ? rec : null
}

// On sign-out, sign-out everywhere and account deletion: remove every record stamped with that account, so the next person at
// this device finds nothing of theirs. Drafts made while signed out (user null) stay. Returns how many were removed.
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

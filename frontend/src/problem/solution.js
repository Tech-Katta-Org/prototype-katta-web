// solution: the browser records of the Solution tab: the designs that "Use this solution" and "Bring back" replaced, and what the old tab kept (time a problem
// was open, the snapshots of its Copy to Canvas). A kept design is a copy of the reader's work, so sign-out and Start over must remove it.

// Every key of that feature starts here, and every value is JSON with a `user`, so local.js's purge on sign-out removes a reader's time and designs from a shared device
export const KEY_PREFIX = 'tk:solution:'
// Why a limit: every entry is a whole drawing with its code, and browser storage is small; past ten the oldest goes, as the one least likely to be wanted
export const KEPT_LIMIT = 10
// WHY the user is in the key: two accounts on one device must never share (or clear) each other's designs
const userKeys = (userId) => `${KEY_PREFIX}kept:${userId}:`
const keptKey = (slug, userId) => `${userKeys(userId)}${slug}`
// The key of the old Copy to Canvas. Why never read: it says nothing about what is on the canvas now; it is only cleared
const oldSnapKey = (slug, userId) => `${KEY_PREFIX}snap:${userId}:${slug}`

// Browser storage can throw (private mode, quota, disabled); clearing must survive that
const store = () => {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

// Why the user is checked again and `null` is a user: a signed-out design belongs to no account and no account reads it. A damaged entry is left out
const readAt = (key, userId, storage) => {
  try {
    const r = JSON.parse(storage.getItem(key))
    if (!r || r.user !== userId || !Array.isArray(r.list)) return []
    return r.list.filter((k) => k && typeof k.at === 'string' && k.canvas && typeof k.canvas === 'object' && k.files && typeof k.files === 'object')
  } catch {
    return []
  }
}

// The kept designs [{ at, canvas, files }], newest first
export const readKept = (slug, userId, storage = store()) => readAt(keptKey(slug, userId), userId, storage)

// Answers whether it was written. Why one place: the limit and the removal of an empty record hold for every change
const writeKept = (slug, userId, list, storage) => {
  try {
    if (list.length) storage.setItem(keptKey(slug, userId), JSON.stringify({ user: userId, list: list.slice(0, KEPT_LIMIT) }))
    else storage.removeItem(keptKey(slug, userId))
    return true
  } catch {
    // a full or blocked storage
    return false
  }
}

// Answers whether it was written: without the copy nothing of the reader's may be replaced. `instead` is the entry being brought back: it leaves in the same
// write, so it is never gone without the new one being there, and at the limit no other design is dropped to make room for it
export const addKept = (slug, userId, { canvas, files }, { instead, at = new Date().toISOString() } = {}, storage = store()) =>
  writeKept(slug, userId, [{ at, canvas, files }, ...readKept(slug, userId, storage).filter((k) => k.at !== instead)], storage)

// Takes out the design of that time: it is on the canvas again, with nothing new to keep
export const takeKept = (slug, userId, at, storage = store()) => writeKept(slug, userId, readKept(slug, userId, storage).filter((k) => k.at !== at), storage)

// Start over: every kept design of this problem goes, with the old feature's snapshot
export const clearKept = (slug, userId, storage = store()) => {
  try {
    storage.removeItem(keptKey(slug, userId))
    storage.removeItem(oldSnapKey(slug, userId))
  } catch {
    // nothing to clear
  }
}

// When a sign-in takes the signed-out draft into the account, the designs kept signed out go with it, or the account would hold the solution with no way back.
// Why merged by time with the account's own: both are this reader's work. The signed-out list is removed only once the merged one is written
export const adoptKept = (slug, userId, storage = store()) => {
  const anon = readKept(slug, null, storage)
  if (!anon.length) return
  const all = [...readKept(slug, userId, storage), ...anon].sort((a, b) => b.at.localeCompare(a.at))
  // the same design in both lists is one design
  const seen = new Set()
  const merged = all.filter((k) => {
    const same = JSON.stringify([k.canvas, k.files])
    return !seen.has(same) && seen.add(same)
  })
  if (writeKept(slug, userId, merged, storage)) clearKept(slug, null, storage)
}

// How many designs this account has kept, for every problem: what a sign-out is about to delete
export const countKept = (userId, storage = store()) => {
  let count = 0
  try {
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i)
      if (k && k.startsWith(userKeys(userId))) count += readAt(k, userId, storage).length
    }
  } catch {
    // storage is unavailable, so nothing is kept in it
  }
  return count
}

// "the design" or "the 3 designs": the warnings before a sign-out and before an account is deleted name them the same way
export const keptDesigns = (count) => (count === 1 ? 'the 1 design' : `the ${count} designs`)

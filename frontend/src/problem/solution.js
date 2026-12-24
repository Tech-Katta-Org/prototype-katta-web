// solution: the browser records of the Solution tab: the snapshot of the reader's own design that "Use this solution" replaced, and what the old tab kept (time a problem
// was open, the snapshots of its Copy to Canvas, in the same form). A snapshot is a copy of the reader's design, so sign-out and Start over must remove it.

// Every key of that feature starts here, and every value is JSON with a `user`, so local.js's purge on sign-out removes a reader's time and snapshots from a shared device
export const KEY_PREFIX = 'tk:solution:'
// WHY the user is in the key: two accounts on one device must never share (or clear) each other's snapshot
const snapKey = (slug, userId) => `${KEY_PREFIX}own:${userId}:${slug}`
// The key of the old Copy to Canvas, which did not remove its snapshot on a restore. Why never read: it says nothing about what is on the canvas now, and taking it
// for "the solution is in use" would replace the reader's own design without keeping it
const oldSnapKey = (slug, userId) => `${KEY_PREFIX}snap:${userId}:${slug}`

// Browser storage can throw (private mode, quota, disabled); clearing must survive that
const store = () => {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

// The kept design { user, at, canvas, files }, or null. Why the user is checked again and `null` is a user: a signed-out design belongs to no account and no account reads it
export const readSnapshot = (slug, userId, storage = store()) => {
  try {
    const r = JSON.parse(storage.getItem(snapKey(slug, userId)))
    return r && r.user === userId && r.canvas && typeof r.canvas === 'object' && r.files && typeof r.files === 'object' ? r : null
  } catch {
    return null
  }
}

// Answers whether it was written: without the copy nothing of the reader's may be replaced
export const writeSnapshot = (slug, userId, { canvas, files }, storage = store()) => {
  try {
    storage.setItem(snapKey(slug, userId), JSON.stringify({ user: userId, at: new Date().toISOString(), canvas, files }))
    return true
  } catch {
    // a full or blocked storage
    return false
  }
}

// When a sign-in takes the signed-out draft into the account, the design kept signed out goes with it, or the account would hold the solution with no way back.
// Why never over the account's own snapshot: that one is this reader's earlier work
export const adoptSnapshot = (slug, userId, storage = store()) => {
  const kept = readSnapshot(slug, null, storage)
  if (kept && !readSnapshot(slug, userId, storage) && writeSnapshot(slug, userId, kept, storage)) clearSnapshot(slug, null, storage)
}

export const clearSnapshot = (slug, userId, storage = store()) => {
  try {
    storage.removeItem(snapKey(slug, userId))
    storage.removeItem(oldSnapKey(slug, userId))
  } catch {
    // nothing to clear
  }
}

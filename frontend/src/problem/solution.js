// solution: what is left of the old Solution tab: the browser records it kept (time a problem was open, the snapshot of a design that Copy to Canvas replaced).
// Why kept without the tab: readers' browsers still hold these records, and a snapshot is a copy of their own design, so sign-out and Start over must still remove them.

// Every key of that feature starts here, and every value is JSON with a `user`, so local.js's purge on sign-out removes a reader's time and snapshots from a shared device
export const KEY_PREFIX = 'tk:solution:'
// WHY the user is in the key: two accounts on one device must never share (or clear) each other's snapshot
const snapKey = (slug, userId) => `${KEY_PREFIX}snap:${userId}:${slug}`

// Browser storage can throw (private mode, quota, disabled); clearing must survive that
const store = () => {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export const clearSnapshot = (slug, userId, storage = store()) => {
  try {
    storage.removeItem(snapKey(slug, userId))
  } catch {
    // nothing to clear
  }
}

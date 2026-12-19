// solution: the pure rules behind the Solution tab (API-DESIGN 3.1.2): when the solution is offered, how long a problem has been open, whether "Copy to Canvas" needs to
// ask first, how one Ctrl+Z reverts a copy that replaced both the canvas and the files, and the snapshot of the design the copy replaced. No React and no fetch: storage and
// the clock are arguments, so the rules are unit-tested without a browser.

import { normalise } from '../canvas/doc.js'
import { normaliseFiles } from './files.js'
import { isKit } from './kit.js'

// ---- when the solution is offered ----

// Why 20 minutes: the owners' rule (B + C): a reader who has tried for a while gets the solution even without a submission, but not in the first minutes, when the best
// help is still the problem itself.
export const UNLOCK_AFTER_MS = 20 * 60 * 1000

// `?early=1` on the page's address skips the timer. Why a query and not a setting: it is for the owners and for tests, not something a reader should find in a menu.
export const earlyFromSearch = (search) => {
  try {
    return new URLSearchParams(search || '').get('early') === '1'
  } catch {
    return false
  }
}

// What the Solution tab shows. The order of the checks is the point:
//   signin   nobody signed in: the server refuses the solution to them (401) whatever else is true
//   unlocked the reader has submitted this problem at least once (the server's own list of submissions), or has had it open for 20 minutes, or asked to see it anyway
//   locked   everything else; remainingMs is what is left of the timer, so the tab can say how long
// `submitted` is null while the submissions list is still loading: the tab then waits (state 'checking') instead of flashing "locked" at a reader who has submitted.
export const lockOf = ({ signedIn, submitted, openMs, early = false }) => {
  if (!signedIn) return { state: 'signin', remainingMs: UNLOCK_AFTER_MS }
  const remainingMs = Math.max(0, UNLOCK_AFTER_MS - (openMs || 0))
  if (early || submitted === true || remainingMs === 0) return { state: 'unlocked', remainingMs }
  if (submitted === null) return { state: 'checking', remainingMs }
  return { state: 'locked', remainingMs }
}

// "about 14 minutes", "less than a minute": the timer in words (never a countdown that ticks every second, which would be noise next to a problem statement)
export const remainingText = (ms) => {
  const minutes = Math.ceil(ms / 60000)
  if (minutes <= 1) return 'less than a minute'
  return `about ${minutes} minutes`
}

// ---- how long the problem has been open ----

// Browser storage can throw (private mode, quota, disabled); every read and write below survives that and the page then simply counts from zero
const store = () => {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

// Every key of this feature starts here, and every value is JSON with a `user`, so local.js's purge on sign-out removes a reader's time and snapshots from a shared device
export const KEY_PREFIX = 'tk:solution:'
const openKey = (slug) => `${KEY_PREFIX}open:${slug}`
// WHY the user is in the key: two accounts on one device must never share (or clear) each other's snapshot
const snapKey = (slug, userId) => `${KEY_PREFIX}snap:${userId}:${slug}`

// the milliseconds this reader has had this problem open, in total over every visit; 0 for another reader's record, a damaged one or none
export const readOpenMs = (slug, userId, storage = store()) => {
  try {
    const r = JSON.parse(storage.getItem(openKey(slug)))
    return r && r.user === userId && Number.isFinite(r.ms) && r.ms > 0 ? r.ms : 0
  } catch {
    return 0
  }
}

export const writeOpenMs = (slug, userId, ms, storage = store()) => {
  try {
    storage.setItem(openKey(slug), JSON.stringify({ user: userId, ms: Math.round(ms) }))
  } catch {
    // a full or blocked storage only means the time starts again next visit
  }
}

// WHY `add` and not a total: two tabs of the same problem each keep their own count, and overwriting would make the later write erase the other's time; each tick adds its step to what is stored
export const addOpenMs = (slug, userId, add, storage = store()) => {
  try {
    const ms = readOpenMs(slug, userId, storage) + Math.round(add)
    storage.setItem(openKey(slug), JSON.stringify({ user: userId, ms }))
    return ms
  } catch {
    // a full or blocked storage only means the time starts again next visit
    return readOpenMs(slug, userId, storage)
  }
}

// The timer of one open problem page. It adds the time between two ticks only while the tab is on screen (a problem left open in a background tab overnight is not 20 minutes
// of trying), and it adds at most `maxStepMs` per tick, so a laptop that slept does not hand over the solution on waking. It saves on every tick and on stop, and calls
// `onChange(total)` so a tab that shows the time can follow. `now`, `visible` and `storage` are arguments so a test needs no browser.
// WHY also "input in the last 60 s": a visible tab left open over lunch is not time spent trying; `input()` is the time of the last key, pointer or scroll (`touch()` records it)
export const createOpenTimer = ({ slug, userId, storage = store(), now = Date.now, visible = () => document.visibilityState !== 'hidden', maxStepMs = 15000, idleMs = 60000, onChange = () => {} }) => {
  let total = readOpenMs(slug, userId, storage)
  let last = now()
  let lastInput = last
  const touch = () => { lastInput = now() }
  const tick = () => {
    const t = now()
    const gap = Math.max(0, t - last)
    last = t
    if (visible() && gap > 0 && t - lastInput <= idleMs) {
      total = addOpenMs(slug, userId, Math.min(gap, maxStepMs), storage)
      onChange(total)
    }
    return total
  }
  // back on screen: the time the tab was hidden is not time spent, so the clock starts again from now without adding it
  const resume = () => { last = now() }
  return { tick, resume, touch, total: () => total }
}

// ---- Copy to Canvas ----

// Does the reader have a design of their own that a copy would replace? No parts, no groups, no arrows and no code is the starting design (what "Start over" gives), so a copy then needs
// no question and keeps no snapshot. Why the camera is not looked at: panning an empty canvas is not a design. Notes count as work: a reader who only described a part has still written something.
// `kit` (optional): the problem kit (kit.js). Why: since K1 the starting design is the kit's clients, so a canvas that is still the kit has nothing to lose either.
export const designDiffers = (canvas, files, kit = null) => {
  const hasParts = (canvas.nodes.length > 0 || canvas.groups.length > 0 || canvas.edges.length > 0) && !isKit(canvas, kit)
  const hasFiles = Object.keys((files && files.files) || {}).length > 0
  const hasNotes = Object.values((files && files.notes) || {}).some((t) => t !== '')
  return hasParts || hasFiles || hasNotes
}

// What a replacement does, worked out before anything is touched: the design that goes onto the canvas and into the files (as the page holds them, so a solution from the server and a
// snapshot from storage are read the same way), and the snapshot to keep, which is the design being replaced, or null when there is none to lose or none was asked for.
// Why the snapshot only when the design differs from the starting one: a snapshot of nothing would overwrite a real snapshot with nothing, on a second copy right after the first.
export const planReplace = (current, design, { snapshotFirst }) => ({
  canvas: normalise(design.canvas),
  files: normaliseFiles(design.files),
  snapshot: snapshotFirst && designDiffers(current.canvas, current.files) ? { canvas: current.canvas, files: current.files } : null,
})

// The camera is the only part of the canvas a read-only preview lets the reader change: a drag that would move a part is dropped, a pan or an orbit is kept.
// Why compared by identity: doc.js keeps the identity of every array an edit did not touch (history.js relies on the same), so "the parts, groups and arrows are the same
// objects" says nothing was edited.
export const viewOnly = (prev, next) => (next.nodes === prev.nodes && next.groups === prev.groups && next.edges === prev.edges ? next : prev)

// ---- one Ctrl+Z for a copy ----
// The canvas has an undo history (canvas/history.js) and the files do not, so a copy that replaced both would come back with the old canvas and the solution's code. A link ties
// the history entry the copy made to the files on each side of it: undoing that entry puts the old files back, redoing it puts the solution's back. Entries are found by the
// identity of the design's arrays (not of the document, which a camera move replaces), and at most as many are kept as the history keeps steps.

const LINK_LIMIT = 100
const sameDesign = (a, b) => !!a && !!b && a.nodes === b.nodes && a.groups === b.groups && a.edges === b.edges

export const linkCopy = (links, { before, after, filesBefore, filesAfter }) => [...links, { before, after, filesBefore, filesAfter }].slice(-LINK_LIMIT)

// the files an undo must put back: the ones before the copy, when the entry the undo is about to pop is a copy; otherwise null (the files stay as they are)
// WHY { files, expect }: the caller restores only if the files now are still `expect`, the ones the copy set, so edits made after the copy are never overwritten
export const filesToUndo = (links, past) => {
  const top = past[past.length - 1]
  const link = top && links.find((l) => sameDesign(l.before, top))
  return link ? { files: link.filesBefore, expect: link.filesAfter } : null
}

// the files a redo must bring back: the solution's, when the entry the redo is about to push is the copy's result
export const filesToRedo = (links, future) => {
  const top = future[future.length - 1]
  const link = top && links.find((l) => sameDesign(l.after, top))
  return link ? { files: link.filesAfter, expect: link.filesBefore } : null
}

// ---- the snapshot ----
// The design a copy replaced, kept so the reader can have it back. One per problem (a second copy replaces it only when the reader had something of their own to lose, so
// copying twice in a row never overwrites the real snapshot with the solution itself).

export const readSnapshot = (slug, userId, storage = store()) => {
  try {
    const r = JSON.parse(storage.getItem(snapKey(slug, userId)))
    return r && r.user === userId && r.canvas && typeof r.canvas === 'object' && r.files && typeof r.files === 'object' ? r : null
  } catch {
    return null
  }
}

export const writeSnapshot = (slug, userId, { canvas, files, at = new Date().toISOString() }, storage = store()) => {
  try {
    storage.setItem(snapKey(slug, userId), JSON.stringify({ user: userId, at, canvas, files }))
    return true
  } catch {
    // a full storage means no snapshot; the caller still has the undo history for this visit
    return false
  }
}

export const clearSnapshot = (slug, userId, storage = store()) => {
  try {
    storage.removeItem(snapKey(slug, userId))
  } catch {
    // nothing to clear
  }
}

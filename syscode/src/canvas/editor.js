// Why this store, free of React and three: one owner of the drawing, its selection, undo and saving, tested in Node
import { toSaveable } from '@renovate/canvas/doc.js'
import { emptyHistory, isEdit, record, redo, undo } from '@renovate/canvas/history.js'
import { opened } from './start.js'

// long enough that a drag or a run of arrow keys is one save, short enough that little is lost
export const SAVE_AFTER_MS = 600

// `save(canvas, version)` is the backend's saveCanvas for this problem; `timers` lets a test run time itself
export function createEditor({ workspace, catalog, callers, save, timers = globalThis }) {
  let history = emptyHistory()
  let version = workspace.version
  // the key of the last commit: commits with the same key are one undo step
  let merging = null
  let dirty = false
  let saving = false
  // the newer copy from a 409, until the reader chooses
  let theirs = null
  let timer = null
  const listeners = new Set()
  let state = { doc: opened(workspace.doc, callers, catalog), selected: null, status: 'saved', canUndo: false, canRedo: false }

  // Why a new object per change: React compares snapshots by identity
  function emit(patch = {}) {
    const status = theirs ? 'conflict' : saving ? 'saving' : dirty ? 'unsaved' : 'saved'
    state = { ...state, ...patch, status, canUndo: history.past.length > 0, canRedo: history.future.length > 0 }
    listeners.forEach((listener) => listener())
  }

  const schedule = () => {
    timers.clearTimeout(timer)
    timer = timers.setTimeout(flush, SAVE_AFTER_MS)
  }

  // Why one save at a time: each needs the version the one before it answered with
  async function flush() {
    timers.clearTimeout(timer)
    if (!dirty || saving || theirs) return
    dirty = false
    saving = true
    let failed = false
    try {
      // the call happens before the first await, so a page that is closing still writes
      const answer = save(toSaveable(state.doc, catalog), version)
      emit()
      version = (await answer).version
    } catch (error) {
      failed = true
      dirty = true
      if (error?.status === 409 && error.body) theirs = error.body
    }
    saving = false
    emit()
    // a failed save waits for the next edit, so a full storage is not hammered
    if (dirty && !failed) schedule()
  }

  // Why: every change to the drawing passes here, so undo and saving cannot miss one
  function changed(doc, selected = state.selected) {
    dirty = true
    emit({ doc, selected: doc.nodes.some((n) => n.id === selected) ? selected : null })
    schedule()
  }

  // `edit` is one of doc.js's operations: it answers { doc, error? } and keeps the identity of what it did not touch
  function commit(edit, key = null) {
    const result = edit(state.doc)
    if (result.error || !isEdit(state.doc, result.doc)) return result
    history = key && key === merging ? { ...history, future: [] } : record(history, state.doc)
    merging = key
    changed(result.doc)
    return result
  }

  const step = (move) => () => {
    const next = move(history, state.doc)
    if (!next) return
    history = next.history
    merging = null
    changed(next.doc)
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    commit,
    // Why: the next commit with the same key starts a new undo step, as after letting go of a drag
    seal: () => {
      merging = null
    },
    select: (selected) => {
      if (selected === state.selected) return
      merging = null
      emit({ selected })
    },
    undo: step(undo),
    redo: step(redo),
    flush,
    // Why history is dropped: undoing into the replaced drawing would silently bring back what the reader gave up
    takeTheirs() {
      if (!theirs) return
      const doc = opened(theirs.doc, callers, catalog)
      version = theirs.version
      theirs = null
      dirty = false
      history = emptyHistory()
      emit({ doc, selected: null })
    },
    keepMine() {
      if (!theirs) return
      version = theirs.version
      theirs = null
      dirty = true
      return flush()
    },
  }
}

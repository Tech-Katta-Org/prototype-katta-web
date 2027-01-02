// Why this store, free of React and three: one owner of the drawing, its selection, undo and saving, tested in Node
import { idle, press } from '@renovate/canvas/connect.js'
import { connect, toSaveable } from '@renovate/canvas/doc.js'
import { emptyHistory, isEdit, record, redo, undo } from '@renovate/canvas/history.js'
import { copyOf, sameDrawing } from './copy.js'
import { opened } from './start.js'

// long enough that a drag or a run of arrow keys is one save, short enough that little is lost
export const SAVE_AFTER_MS = 600

// Why one shape for everything that can be picked: views, card and keys then agree on what is selected
export const partRef = (id) => ({ kind: 'part', id })
export const zoneRef = (id) => ({ kind: 'zone', id })
export const arrowRef = (from, to) => ({ kind: 'arrow', id: `${from}>${to}` })

// Why checked after every change: an undo or a delete must not leave the card on something that is gone
const exists = (doc, ref) =>
  Boolean(ref) &&
  (ref.kind === 'part'
    ? doc.nodes.some((n) => n.id === ref.id)
    : ref.kind === 'zone'
      ? doc.groups.some((g) => g.id === ref.id)
      : doc.edges.some((e) => arrowRef(e.from, e.to).id === ref.id))
const same = (a, b) => a?.kind === b?.kind && a?.id === b?.id

// Why clients are not counted: they are the problem's callers, not the reader's parts
const counted = (doc) => doc.nodes.filter((n) => n.component !== 'client').length

// `save(canvas, version)` is the backend's saveCanvas for this problem; `keep`, when the backend has one, puts a copy in this browser at once; `timers` lets a test run time itself
export function createEditor({ workspace, catalog, callers, save, keep, discard, maxParts, nameOf, added, timers = globalThis }) {
  let history = emptyHistory()
  let version = workspace.version
  // the key of the last commit: commits with the same key are one undo step
  let merging = null
  // `unsaved`: the drawing is a copy this browser kept and the server has not confirmed
  let dirty = Boolean(workspace.unsaved)
  let saving = false
  // the newer copy from a 409, until the reader chooses
  let theirs = null
  // the last failed save, for a caller that must know (saveNow)
  let failure = null
  let timer = null
  const listeners = new Set()
  // `marks` are the parts a result points at, by id; `shown` counts the presses of "Show on canvas", so the views know when to move
  // `spread` counts the adds that may land out of sight (a zone, a second copy), so the canvas knows when to look
  // `copies` counts the copied solutions, so the canvas knows when to fit; `copied` is true until the next edit, for its line with Undo
  // `drew` is the line about the last part added, until the next edit, for its line with Undo
  let state = { spread: 0, drew: '', copies: 0, copied: false, what: 'solution', doc: opened(workspace.doc, callers, catalog), marks: {}, shown: 0, selected: null, connecting: null, note: '', status: dirty ? 'unsaved' : 'saved', canUndo: false, canRedo: false }

  // Why a new object per change: React compares snapshots by identity
  function emit(patch = {}) {
    const status = theirs ? 'conflict' : saving ? 'saving' : dirty ? 'unsaved' : 'saved'
    state = { ...state, ...patch, status, failed: Boolean(failure), canUndo: history.past.length > 0, canRedo: history.future.length > 0 }
    listeners.forEach((listener) => listener())
  }

  const schedule = (after = SAVE_AFTER_MS) => {
    timers.clearTimeout(timer)
    timer = timers.setTimeout(flush, after)
  }

  // Why one save at a time: each needs the version the one before it answered with
  async function flush() {
    timers.clearTimeout(timer)
    if (!dirty) return
    // Why: a slow save or an open conflict can outlast the page, and the newest edits must not go with it
    if (saving || theirs) return void keep?.(toSaveable(state.doc, catalog), version)
    dirty = false
    saving = true
    let failed = false
    try {
      // the call happens before the first await, so a page that is closing still writes
      const answer = save(toSaveable(state.doc, catalog), version)
      emit()
      version = (await answer).version
      failure = null
    } catch (error) {
      failure = error
      failed = true
      dirty = true
      if (error?.status === 409 && error.body) theirs = error.body
    }
    saving = false
    emit()
    // a failed save waits for the next edit, so a full storage is not hammered
    if (dirty && !failed) schedule()
  }

  // resolves when no save is out. Why: saveNow must wait for one that started before it was called
  const quiet = () =>
    new Promise((done) => {
      const check = () => {
        if (saving) return
        listeners.delete(check)
        done()
      }
      listeners.add(check)
      check()
    })

  // Why apart from flush, which never rejects: Submit for LLD must not judge a drawing that nobody took
  async function saveNow() {
    await quiet()
    // the first pass retries a save that failed; an edit made during a save goes in the next
    do {
      await flush()
      await quiet()
    } while (dirty && !theirs && !failure)
    if (theirs) throw Object.assign(new Error('conflict'), { status: 409 })
    if (dirty) throw failure
  }

  // Why: every change to the drawing passes here, so undo and saving cannot miss one
  function changed(doc, selected = state.selected) {
    // Why at once for a part or an arrow more or fewer: a drawing is built by adding them one after another, and each press put the save off again,
    // so closing the tab then could lose them all. Moves and numbers, which come in streams, still wait
    const built = doc.nodes.length !== state.doc.nodes.length || doc.edges.length !== state.doc.edges.length
    dirty = true
    // Why the arrow too: ids are used again, so one started from a deleted part would start from the next part added
    const from = state.connecting?.from
    const connecting = from && !doc.nodes.some((n) => n.id === from) ? null : state.connecting
    emit({ doc, selected: exists(doc, selected) ? selected : null, connecting, note: '', copied: false, drew: '' })
    schedule(built ? 0 : SAVE_AFTER_MS)
  }

  // `edit` is one of doc.js's operations: it answers { doc, error? } and keeps the identity of what it did not touch
  function commit(edit, key = null, limit = maxParts) {
    let result = edit(state.doc)
    // Why also "more than before": a saved drawing already over the limit still moves, connects and deletes
    if (!result.error && limit && counted(result.doc) > limit && counted(result.doc) > counted(state.doc)) result = { doc: state.doc, error: `This problem allows at most ${limit} parts. Remove one to add another.` }
    // Why kept in the state: a refused edit says why in one line, whichever view asked for it
    if (result.error) emit({ note: result.error })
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
    state = { ...state, connecting: null }
    changed(next.doc)
  }

  const select = (selected) => {
    if (same(selected, state.selected)) return
    merging = null
    emit({ selected, note: '' })
  }

  // Why in the store: 2D, 3D and the keyboard share one half-made arrow
  // `keep` (the Connect button and the C key): the mode stays for the next line until Escape or Connect with no line drawn since its last press, so a design is wired in one go
  // Why the selection is the start or nothing: a part left highlighted from before reads as the start of the next arrow
  const startConnect = (from = null, keep = false) => {
    merging = null
    emit({ connecting: { from, ...(keep && { keep }) }, selected: from ? partRef(from) : null, note: '' })
  }
  const stopConnect = () => state.connecting && emit({ connecting: null })
  // The Connect button: on, off again when nothing was drawn since the last press, else ready for one more
  const toggleConnect = () => (state.connecting && !state.connecting.drew ? stopConnect() : startConnect(null, true))
  function connectPress(id) {
    if (!state.connecting) return
    const next = press({ from: state.connecting.from }, id)
    const { keep } = state.connecting
    const again = keep ? { from: null, keep } : null
    if (!next.connect) {
      // Why said: the second click on one part dropped the arrow, which looked like a click that was lost
      if (next.state.from === idle().from) return emit({ connecting: again, ...(keep && { selected: null }), note: 'A part cannot connect to itself, so the arrow was dropped.' })
      // the chosen start is highlighted in both views
      return emit({ connecting: { ...next.state, ...(keep && { keep }) }, selected: partRef(next.state.from), note: '' })
    }
    const [from, to] = next.connect
    // `drew`: a person who presses Connect before each arrow means "one more", not "stop"
    emit({ connecting: again && { ...again, drew: true }, ...(keep && { selected: null }), note: '' })
    merging = null
    // Why nothing is selected while the mode stays: the settings card would cover the parts the next line goes to
    if (!commit((doc) => connect(doc, from, to)).error && !keep) select(partRef(to))
  }

  // Why through commit: a copy is then one undo step and is saved like any other edit
  // `always`: the code or the settings change with it, so there must be a step to undo also when the drawing is the same
  function copyIn(drawing, what = 'solution', always = false) {
    const doc = copyOf(drawing)
    // the same drawing again would add an undo step that seems to do nothing
    const same = sameDrawing(doc, state.doc)
    const unchanged = same && !always
    merging = null
    // Why dropped: ids are used again, so a pick or half-made arrow would land on an unrelated part
    state = { ...state, selected: null, connecting: null }
    // no limit: the problem's own solution is never refused
    // Why a new list of the same parts: history records only a change of a list, and the code's way back hangs on it
    if (!unchanged) commit(() => ({ doc: same ? { ...state.doc, nodes: [...state.doc.nodes] } : doc }), null, 0)
    emit({ copies: state.copies + 1, copied: !unchanged, what, note: unchanged ? `The ${what} is already on your canvas.` : '' })
  }

  // Why in the store: 2D and 3D mark and move to the same parts
  function show(ids) {
    const found = ids.filter((id) => exists(state.doc, partRef(id)))
    if (!found.length) return
    merging = null
    emit({ marks: Object.fromEntries(found.map((id) => [id, 'bad'])), shown: state.shown + 1, selected: partRef(found[0]), note: '' })
  }
  const unmark = () => Object.keys(state.marks).length && emit({ marks: {} })

  if (dirty) schedule()

  // Why: a key that does nothing must say why in the line under the drawing
  const say = (note) => emit({ note })

  // Why a door of its own: the line is about two commits, so it is said after the last
  const tell = (drew) => emit({ drew })

  // Why apart from the edits: only some of them may put a box where the reader cannot see it
  const spread = () => emit({ spread: state.spread + 1 })

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    // both are the new judge's: the name of a new part in code, and the call that says a part is new, or the copy of another
    nameOf,
    added,
    commit,
    copyIn,
    tell,
    say,
    spread,
    // Why: the next commit with the same key starts a new undo step, as after letting go of a drag
    seal: () => {
      merging = null
    },
    select,
    show,
    unmark,
    startConnect,
    stopConnect,
    connectPress,
    toggleConnect,
    undo: step(undo),
    redo: step(redo),
    flush,
    saveNow,
    // Why history is dropped: undoing into the replaced drawing would silently bring back what the reader gave up
    takeTheirs() {
      if (!theirs) return
      const doc = opened(theirs.doc, callers, catalog)
      version = theirs.version
      theirs = null
      dirty = false
      // the reader gave up this browser's copy
      discard?.()
      history = emptyHistory()
      emit({ doc, selected: null, connecting: null, copied: false, drew: '' })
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

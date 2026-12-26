// Why this store, free of React: one owner of the reader's code and its saving, tested in Node. It makes the same promises as canvas/editor.js
import { checkFiles, emptyFiles, filesDiffer, filesFingerprint, normaliseFiles } from '@renovate/problem/files.js'
import { saveProblem } from '@renovate/judge2/lld/model.js'

// the same wait as the drawing's: long enough that typing is not a save per key, short enough that little is lost
export const SAVE_AFTER_MS = 600

// Why in words before the server refuses: the reader can then act while the text is still in front of them
export const limitOf = (files) => saveProblem(files) ?? checkFiles(files)

// The workspace with submitted code over it. Why over and not instead: files made since the Submit must stay
// `sent.gone` are paths the new code takes the place of under another name (copySolution.js)
export function withSubmitted(current, sent) {
  const files = { ...current.files, ...sent.files }
  for (const path of sent.gone ?? []) delete files[path]
  return { ...current, files, notes: { ...current.notes, ...sent.notes } }
}

// The way back. Why file by file: a file typed in since is newer work, so it is left as it is
export function withoutSubmitted(current, before, sent) {
  const back = (part) => {
    const out = { ...current[part] }
    for (const [path, text] of Object.entries(sent[part] ?? {})) {
      if (out[path] !== text) continue
      if (Object.hasOwn(before[part] ?? {}, path)) out[path] = before[part][path]
      else delete out[path]
    }
    return out
  }
  const files = back('files')
  // Why only where nothing is: a file of that path made since is newer work
  for (const path of sent.gone ?? []) if (!Object.hasOwn(files, path) && Object.hasOwn(before.files, path)) files[path] = before.files[path]
  return { ...current, files, notes: back('notes') }
}

// `save(doc, version)` is the backend's saveFiles for this problem; `keep`, when the backend has one, puts a copy in this browser at once; `timers` lets a test run time itself
export function createFiles({ workspace, save, keep, discard, timers = globalThis }) {
  let files = workspace.doc ? normaliseFiles(workspace.doc) : emptyFiles()
  // Why held: each language has a store of its own, and an empty copy must stay in this one's
  const { language } = files
  // what the server last confirmed, so a file can say it is not saved; a copy kept by this browser has no confirmed text
  let saved = workspace.unsaved ? emptyFiles(language) : files
  let version = workspace.version
  let dirty = Boolean(workspace.unsaved)
  let saving = false
  // the newer copy from a 409, until the reader chooses
  let theirs = null
  // why the last save failed, in the backend's words
  let reason = ''
  // the last failed save as it was thrown, for a caller that must know (saveNow)
  let failure = null
  let timer = null
  let state
  const listeners = new Set()

  // Why a new object per change: React compares snapshots by identity
  function emit() {
    const status = theirs ? 'conflict' : saving ? 'saving' : dirty ? 'unsaved' : 'saved'
    state = { files, saved, status, reason, limit: limitOf(files), differ: theirs ? filesDiffer(files, theirs.doc ?? emptyFiles(language)) : [] }
    listeners.forEach((listener) => listener())
  }
  emit()

  const schedule = () => {
    timers.clearTimeout(timer)
    timer = timers.setTimeout(flush, SAVE_AFTER_MS)
  }

  // Why one save at a time: each needs the version the one before it answered with
  async function flush() {
    timers.clearTimeout(timer)
    if (!dirty) return
    // Why: a slow save or an open conflict can outlast the page, and the newest text must not go with it
    if (saving || theirs) return void keep?.(files, version)
    const sent = files
    dirty = false
    saving = true
    let failed = false
    try {
      // the call happens before the first await, so a page that is closing still writes
      const answer = save(sent, version)
      emit()
      version = (await answer).version
      saved = sent
      reason = ''
      failure = null
    } catch (error) {
      // Why no conflict: the other copy is this very text (a copy kept through a sign-out can be sent twice), so there is nothing to choose
      if (error?.status === 409 && error.body?.doc && filesFingerprint(error.body.doc) === filesFingerprint(sent)) {
        version = error.body.version
        saved = sent
        reason = ''
        failure = null
        saving = false
        // the browser's copy goes only if nothing was typed meanwhile
        if (files === sent) discard?.()
        emit()
        return dirty ? schedule() : undefined
      }
      failure = error
      failed = true
      dirty = true
      if (error?.status === 409 && error.body) theirs = error.body
      else reason = error?.message || 'Your code could not be saved.'
      // Why here too: the server did not take it, so the browser must
      keep?.(files, version)
    }
    saving = false
    emit()
    // a failed save waits for the next edit, so a full storage or a dead server is not hammered
    if (dirty && !failed) schedule()
  }

  // Why the same shape as React's setter: renovate's useLld writes new and followed files through it, and answers the same object when nothing changed
  function setFiles(update) {
    const next = update(files)
    if (next === files) return
    files = next
    dirty = true
    emit()
    schedule()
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

  // Why apart from flush, which never rejects: Submit must not judge text that nobody took, so this throws what stopped the save
  async function saveNow() {
    await quiet()
    // the first pass retries a save that failed; text typed during a save goes in the next
    do {
      await flush()
      await quiet()
    } while (dirty && !theirs && !failure)
    if (theirs) throw Object.assign(new Error('conflict'), { status: 409 })
    if (dirty) throw failure
  }

  if (dirty) schedule()

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    setFiles,
    flush,
    saveNow,
    takeTheirs() {
      if (!theirs) return
      files = saved = theirs.doc ? normaliseFiles(theirs.doc) : emptyFiles(language)
      version = theirs.version
      theirs = null
      dirty = false
      reason = ''
      failure = null
      // the reader gave up this browser's copy
      discard?.()
      emit()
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

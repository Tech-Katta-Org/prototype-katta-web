// Why this file: what stays in this browser even with an account, under the user's id so two people on one computer never mix:
// drawings, code and notes the server has not confirmed, the "offered once" flag, and the signal to this person's other tabs.
import { BackendError } from './error.js'
import { PREFIX, read, readText, remove, write, writeText } from './store.js'
import { isObject } from './backup.js'
import { lessonStore } from './lessons.js'

export function createGaps(userId) {
  // Why checked: the id becomes part of a storage key
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(userId)) throw new BackendError({ status: 500, error: 'Something went wrong on the server. Try again.' })
  const at = `u.${userId}.`
  return {
    // Why kept here even signed in: the API has no route for lessons
    lessons: lessonStore({ read, write }, at),
    // a note the server has not confirmed: { text, base, sent }, see remote.js
    note: (slug) => read(`${at}draft.${slug}`, (v) => isObject(v) && typeof v.text === 'string', null),
    keepNote: (slug, draft) => write(`${at}draft.${slug}`, draft),
    dropNote: (slug) => remove(`${at}draft.${slug}`),
    // Why a stamp: bookmarks and notes are not in storage any more, and other tabs must still hear that they changed
    changed: () => writeText(`${at}changed`, `${Date.now()}.${Math.random()}`),
    // a drawing the server has not confirmed: { doc, version }
    unsaved: (slug) => read(`${at}pending.${slug}`, (v) => isObject(v) && Number.isInteger(v.version) && v.version >= 0 && isObject(v.doc), null),
    keep: (slug, doc, version) => write(`${at}pending.${slug}`, { doc, version }),
    drop: (slug) => remove(`${at}pending.${slug}`),
    // code the server has not confirmed: { doc, version }, apart from drawings because each is saved and confirmed on its own
    unsavedFiles: (slug) => read(`${at}pendingFiles.${slug}`, (v) => isObject(v) && Number.isInteger(v.version) && v.version >= 0 && isObject(v.doc), null),
    keepFiles: (slug, doc, version) => write(`${at}pendingFiles.${slug}`, { doc, version }),
    dropFiles: (slug) => remove(`${at}pendingFiles.${slug}`),
    offered: () => readText(`${at}offered`, () => true, null) !== null,
    setOffered: () => writeText(`${at}offered`, '1'),
    // Why only this user's keys: another tab's drawings must not reload this page's lists
    subscribe(callback) {
      const changed = (event) => {
        // Why not for note drafts: they change while typing, and each would reload the other tabs
        if (event.key === null || (event.key.startsWith(PREFIX + at) && !event.key.startsWith(`${PREFIX}${at}draft.`))) callback()
      }
      globalThis.addEventListener?.('storage', changed)
      return () => globalThis.removeEventListener?.('storage', changed)
    },
  }
}

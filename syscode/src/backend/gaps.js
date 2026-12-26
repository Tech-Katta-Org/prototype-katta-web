// Why this file: what stays in this browser even with an account, under the user's id so two people on one computer never mix:
// drawings, code and notes the server has not confirmed, the "offered once" flag, and the signal to this person's other tabs.
import { BackendError } from './error.js'
import { PREFIX, keys, read, readText, remove, write, writeText } from './store.js'
import { isObject } from './backup.js'
import { lessonStore } from './lessons.js'

// Why one name: contest drawings and code (contest/drafts.js) are only in this browser, so signing out must count and remove them
export const CONTEST_DRAFTS = 'contest.'

// Why two names: a draft in C++ is saved and confirmed apart from the Python one of the same problem
const pendingFiles = (language) => (language === 'cpp' ? 'pendingFilesCpp.' : 'pendingFiles.')

export function createGaps(userId) {
  // Why checked: the id becomes part of a storage key
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(userId)) throw new BackendError({ status: 500, error: 'Something went wrong on the server. Try again.' })
  const at = `u.${userId}.`
  // Why from the stored keys: one pass finds what this person has here, and no other person's
  const mine = (kind = '') => keys().filter((key) => key.startsWith(at + kind))
  // a contest's keys end in their kind
  const drafted = (kind) => mine(CONTEST_DRAFTS).filter((key) => key.endsWith(`.${kind}`)).length
  return {
    // Why counted: signing out leaves these behind, and the reader is told how many before choosing
    unconfirmed: () => ({ drawings: mine('pending.').length + drafted('design'), code: mine('pendingFiles.').length + mine('pendingFilesCpp.').length + drafted('files'), notes: mine('draft.').length }),
    // Why only the unsaved ones: on a shared computer they must be removable, while lessons stay, which only this account sees
    removeUnconfirmed: () => ['pending.', 'pendingFiles.', 'pendingFilesCpp.', 'draft.', CONTEST_DRAFTS].flatMap((kind) => mine(kind)).every(remove),
    // Why everything under the id: after the account is deleted nothing of it may stay here
    removeAll: () => mine().every(remove),
    // Why listed by name: the download must hold the lesson drawings, which only this browser has
    lessonNames: () => mine('lessonDrawing.').map((key) => key.slice(at.length + 'lessonDrawing.'.length)),
    // Why kept here even signed in: the API has no route for lessons
    lessons: lessonStore({ read, write }, at),
    // a note the server has not confirmed: { text, base, sent }, see remote.js
    note: (slug) => read(`${at}draft.${slug}`, (v) => isObject(v) && typeof v.text === 'string', null),
    keepNote: (slug, draft) => write(`${at}draft.${slug}`, draft),
    dropNote: (slug) => remove(`${at}draft.${slug}`),
    // Why a stamp: bookmarks and notes are not in storage any more, and other tabs must still hear that they changed
    changed: () => writeText(`${at}changed`, `${Date.now()}.${Math.random()}`),
    // Why kept: a Submit for LLD being judged is found again after a reload (lld-submit.js). It holds the code that was sent
    pendingSubmit: (slug) => read(`${at}pendingSubmit.${slug}`, (v) => isObject(v) && typeof v.at === 'number' && (v.id === null || typeof v.id === 'string'), null),
    keepSubmit: (slug, record) => write(`${at}pendingSubmit.${slug}`, record),
    dropSubmit: (slug) => remove(`${at}pendingSubmit.${slug}`),
    // Why on signing out: the server has these jobs, and the code must not stay on a shared computer
    dropSubmits: () => mine('pendingSubmit.').every(remove),
    // a contest's drawing or code (contest/drafts.js): { doc, version, updatedAt, end }, named `<contest>.<run>.<problem>.<kind>`
    contestDrafts: () => mine(CONTEST_DRAFTS).map((key) => key.slice(at.length + CONTEST_DRAFTS.length)),
    contestDraft: (name) => read(`${at}${CONTEST_DRAFTS}${name}`, (v) => isObject(v) && Number.isInteger(v.version) && isObject(v.doc), null),
    keepContestDraft: (name, record) => write(`${at}${CONTEST_DRAFTS}${name}`, record),
    dropContestDraft: (name) => remove(`${at}${CONTEST_DRAFTS}${name}`),
    // a drawing the server has not confirmed: { doc, version }
    unsaved: (slug) => read(`${at}pending.${slug}`, (v) => isObject(v) && Number.isInteger(v.version) && v.version >= 0 && isObject(v.doc), null),
    keep: (slug, doc, version) => write(`${at}pending.${slug}`, { doc, version }),
    drop: (slug) => remove(`${at}pending.${slug}`),
    // code the server has not confirmed: { doc, version }, apart from drawings because each is saved and confirmed on its own
    unsavedFiles: (slug, language) => read(`${at}${pendingFiles(language)}${slug}`, (v) => isObject(v) && Number.isInteger(v.version) && v.version >= 0 && isObject(v.doc), null),
    keepFiles: (slug, doc, version) => write(`${at}${pendingFiles(doc.language)}${slug}`, { doc, version }),
    dropFiles: (slug, language) => remove(`${at}${pendingFiles(language)}${slug}`),
    offered: () => readText(`${at}offered`, () => true, null) !== null,
    setOffered: () => writeText(`${at}offered`, '1'),
    // Why only this user's keys: another tab's drawings must not reload this page's lists
    subscribe(callback) {
      const changed = (event) => {
        // Why not for note and contest drafts: they change while typing or drawing, and each would reload the other tabs
        if (event.key === null || (event.key.startsWith(PREFIX + at) && !['draft.', CONTEST_DRAFTS].some((kind) => event.key.startsWith(PREFIX + at + kind)))) callback()
      }
      globalThis.addEventListener?.('storage', changed)
      return () => globalThis.removeEventListener?.('storage', changed)
    },
  }
}

// Why this file: what the API cannot hold yet stays in this browser, under the user's id so two people on one computer never mix.
// Routes that would replace it (none exists today):
//   GET /v1/me/marks, PUT|DELETE /v1/me/marks/:slug        "Revise later"
//   GET /v1/me/notes, GET|PUT /v1/me/problems/:slug/note   notes (listRecords would then not need them from here)
//   GET /v1/me/hld/submissions                             every submission in one answer, for listRecords
// The unsaved drawings and the "offered once" flag belong to this browser and stay whatever the API gains.
import { BackendError } from './error.js'
import { PREFIX, keys, read, readText, remove, write, writeText } from './store.js'
import { isObject } from './backup.js'

export function createGaps(userId) {
  // Why checked: the id becomes part of a storage key
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(userId)) throw new BackendError({ status: 500, error: 'Something went wrong on the server. Try again.' })
  const at = `u.${userId}.`
  const marks = () => read(`${at}marks`, Array.isArray, []).filter((slug) => typeof slug === 'string' && slug)
  const getNote = async (slug) => readText(`${at}note.${slug}`, () => true, '')

  return {
    getMarks: async () => marks(),
    // Why it throws: the screen must not show a bookmark as kept when storage is full or blocked
    async setMark(slug, on) {
      const next = marks().filter((other) => other !== slug)
      if (on) next.push(slug)
      if (!write(`${at}marks`, next)) throw new BackendError({ status: 507, error: 'Your browser is not saving progress.' })
      return next
    },
    getNote,
    async saveNote(slug, text) {
      if (!writeText(`${at}note.${slug}`, text)) throw new BackendError({ status: 507, error: 'Your browser is not saving notes.' })
      return text
    },
    async notes() {
      const slugs = keys().filter((key) => key.startsWith(`${at}note.`)).map((key) => key.slice(at.length + 5))
      return Object.fromEntries(await Promise.all(slugs.map(async (slug) => [slug, await getNote(slug)])))
    },
    // a drawing the server has not confirmed: { doc, version }
    unsaved: (slug) => read(`${at}pending.${slug}`, (v) => isObject(v) && Number.isInteger(v.version) && v.version >= 0 && isObject(v.doc), null),
    keep: (slug, doc, version) => write(`${at}pending.${slug}`, { doc, version }),
    drop: (slug) => remove(`${at}pending.${slug}`),
    offered: () => readText(`${at}offered`, () => true, null) !== null,
    setOffered: () => writeText(`${at}offered`, '1'),
    // Why only this user's keys: another tab's drawings must not reload this page's lists
    subscribe(callback) {
      const changed = (event) => {
        if (event.key === null || event.key.startsWith(PREFIX + at)) callback()
      }
      globalThis.addEventListener?.('storage', changed)
      return () => globalThis.removeEventListener?.('storage', changed)
    },
  }
}

// Why this file: the seam's functions over the API. Each route is mapped from the API's routes and controllers; envelopes are removed here.
import { BackendError } from './error.js'
import { createGaps } from './gaps.js'
// Why from the build: the list and statements are made from the same pinned content as the API's, and need no request
import { getProblem, listProblems } from './local.js'

// Why a limit: listRecords asks once per problem, and a long history must not open dozens of connections
const AT_ONCE = 4
// the API's own limit (models/Note.js), counted as it counts: text.length
export const NOTE_MAX = 16_000
const number = (n) => n.toLocaleString('en-US')
const NO_NOTE = { text: '', updatedAt: null }

// Why: the same keys in any order are the same drawing (the API rebuilds each object when it saves)
const canonical = (value) => JSON.stringify(value, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v))

// Why: runs `work` on every item, a few at a time, keeping the order
async function pooled(items, work) {
  const out = []
  let next = 0
  const lane = async () => {
    while (next < items.length) {
      const i = next++
      out[i] = await work(items[i])
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, lane))
  return out
}

const EMPTY = { doc: null, version: 0, updatedAt: null }
const path = (slug) => `/v1/me/problems/${encodeURIComponent(slug)}`
const markPath = (slug) => `/v1/me/marks/${encodeURIComponent(slug)}`

export function createRemote({ request, user }) {
  const gaps = createGaps(user.id)

  // Why one line per key: two writes of one thing sent together could land the older one last
  const lines = new Map()
  function inTurn(key, work) {
    const before = lines.get(key)
    // Why at once when free: a save made while the page closes must be sent in this same tick
    const run = before ? before.then(work, work) : work()
    lines.set(key, run)
    const done = () => lines.get(key) === run && lines.delete(key)
    run.then(done, done)
    return run
  }

  // the bookmarks as last known, so setMark can answer the whole list
  let marked = null
  const getMarks = async () => (marked = (await request('GET', '/v1/me/marks')).marks)
  const setMark = (slug, on) =>
    inTurn(`mark.${slug}`, async () => {
      await request(on ? 'PUT' : 'DELETE', markPath(slug), { keepalive: true })
      gaps.changed()
      // Why a failed read is let pass: the bookmark is saved, and the screen must not undo it
      if (!marked) await getMarks().catch(() => {})
      marked = [...(marked ?? []).filter((other) => other !== slug), ...(on ? [slug] : [])]
      return marked
    })

  const accountNotes = async () => (await request('GET', '/v1/me/notes')).notes
  const putNote = (slug, text) => request('PUT', `/v1/me/notes/${encodeURIComponent(slug)}`, { body: { text }, keepalive: true })

  // Why per problem: `seen` is the account's time of the note as last read or saved; `latest` the newest text on its way;
  // `states` what the editor must do with a copy found in this browser: 'send' it, or ask ({ account } is the account's text)
  const seen = new Map()
  const latest = new Map()
  const states = new Map()

  // Why the browser's copy wins only if the account has not moved on (same time, or it holds what we sent):
  // else an old text would land over a newer one from another device, so the reader is asked which to keep
  async function getNote(slug) {
    states.delete(slug)
    if (lines.has(`note.${slug}`)) {
      // Why the kept copy: a text over the limit is never in `latest`, and showing the older one would let a key replace it
      const kept = gaps.note(slug)
      if (!kept) return latest.get(slug)
      states.set(slug, 'send')
      return kept.text
    }
    const note = (await accountNotes())[slug] ?? NO_NOTE
    seen.set(slug, note.updatedAt)
    const draft = gaps.note(slug)
    if (!draft) return note.text
    if (draft.text === note.text) {
      gaps.dropNote(slug)
      return note.text
    }
    states.set(slug, note.updatedAt === draft.base || note.text === draft.sent ? 'send' : { account: note.text })
    return draft.text
  }

  // the reader chose the account's note: this browser's copy goes, and other tabs hear of it
  function dropNote(slug) {
    states.delete(slug)
    gaps.dropNote(slug)
    gaps.changed()
  }

  // Why kept first and without an await before it: a closing page, a lost connection or a text over the limit still leaves the words here
  async function saveNote(slug, text) {
    const old = gaps.note(slug)
    gaps.keepNote(slug, { text, base: seen.has(slug) ? seen.get(slug) : (old?.base ?? null), sent: old?.sent ?? null })
    if (text.length > NOTE_MAX) {
      throw new BackendError({ status: 400, error: `A note in your account can have ${number(NOTE_MAX)} characters. This one has ${number(text.length)}.` })
    }
    latest.set(slug, text)
    return inTurn(`note.${slug}`, async () => {
      const draft = gaps.note(slug)
      if (draft) gaps.keepNote(slug, { ...draft, sent: text })
      const { updatedAt } = await putNote(slug, text)
      seen.set(slug, updatedAt)
      // Why compared: newer words may have been kept since, and they are not in the account yet
      const now = gaps.note(slug)
      if (now?.text === text) gaps.dropNote(slug)
      else if (now) gaps.keepNote(slug, { ...now, base: updatedAt })
      gaps.changed()
      return text
    })
  }

  // the server's own copy, without this browser's unsaved one
  const serverWorkspace = async (slug) => (await request('GET', `${path(slug)}/workspace`)).workspace?.canvas ?? EMPTY

  // Why the error is rebuilt: the page wants the newer drawing itself in `body`, as local.js gives it
  const putCanvas = async (slug, canvas, version) => {
    try {
      return (await request('PUT', `${path(slug)}/workspace/canvas`, { body: { canvas, version } })).canvas
    } catch (error) {
      if (error.status === 409) {
        error.body = error.body?.workspace?.canvas ?? EMPTY
        error.error = 'This drawing was changed somewhere else.'
      }
      throw error
    }
  }

  async function getProgress() {
    const { problems = {}, hldPassed = {} } = await request('GET', '/v1/me/progress')
    const all = { ...problems }
    for (const [slug, at] of Object.entries(hldPassed)) all[slug] = { status: 'solved', at }
    return { problems: all, hldPassed }
  }

  const listSubmissions = async (slug) => (await request('GET', `${path(slug)}/hld/submissions`)).submissions

  // Why: the API marks a problem attempted only when a drawing is first saved, so a failed Submit of an untouched drawing would not count.
  // Best effort, and never over an existing tick: the verdict matters more than this mark.
  async function markAttempted(slug) {
    const tick = `/v1/me/progress/problems/${encodeURIComponent(slug)}`
    try {
      if (!(await request('GET', tick)).status) await request('PUT', `/v1/me/progress/problems/${encodeURIComponent(slug)}`, { body: { status: 'attempted' } })
    } catch {
      // the next saved drawing marks it
    }
  }

  return {
    HIDDEN_TESTS: true,
    listProblems,
    getProblem,
    getUser: async () => user,
    getProgress,
    getActivity: ({ year, tz } = {}) => request('GET', '/v1/me/activity', { query: { year, tz } }),
    async submitHld(slug, design) {
      const answer = await request('POST', `${path(slug)}/hld/submissions`, { body: { design } })
      if (!answer.submission.passed) await markAttempted(slug)
      return answer
    },
    listSubmissions,
    async listRecords() {
      const [saved, { problems }] = await Promise.all([accountNotes(), getProgress()])
      // the page wants the words only
      const notes = Object.fromEntries(Object.entries(saved).map(([slug, { text }]) => [slug, text]))
      const lists = await pooled(Object.keys(problems), async (slug) => (await listSubmissions(slug)).map((row) => ({ slug, ...row })))
      return { notes, submissions: lists.flat().sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)) }
    },
    getMarks,
    setMark,
    getNote,
    saveNote,
    noteState: (slug) => states.get(slug) ?? null,
    dropNote,
    // for the move of this browser's work (upload.js)
    accountNotes,
    putNote,
    subscribe: gaps.subscribe,
    serverWorkspace,
    putCanvas,
    // Why the unsaved copy wins here: `unsaved` makes the editor save it, and a newer server copy then gives the usual conflict choice
    async getWorkspace(slug) {
      const server = await serverWorkspace(slug)
      const kept = gaps.unsaved(slug)
      if (!kept) return server
      if (canonical(kept.doc) === canonical(server.doc)) {
        gaps.drop(slug)
        return server
      }
      return { doc: kept.doc, version: kept.version, updatedAt: server.updatedAt, unsaved: true }
    },
    // Why kept first and without an await before it: a page that is closing, offline or signed out still has the drawing in this browser
    async saveCanvas(slug, canvas, version) {
      gaps.keep(slug, canvas, version)
      const saved = await putCanvas(slug, canvas, version)
      // Why compared: edits made during the save may have been kept since, and they are not on the server yet
      if (JSON.stringify(gaps.unsaved(slug)?.doc) === JSON.stringify(canvas)) gaps.drop(slug)
      return saved
    },
    keepUnsaved: gaps.keep,
    dropUnsaved: gaps.drop,
    offered: gaps.offered,
    setOffered: gaps.setOffered,
  }
}

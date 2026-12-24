// Why this file: the seam's functions over the API. Each route is mapped from the API's routes and controllers; envelopes are removed here.
import { createGaps } from './gaps.js'
// Why from the build: the list and statements are made from the same pinned content as the API's, and need no request
import { getProblem, listProblems } from './local.js'

// Why a limit: listRecords asks once per problem, and a long history must not open dozens of connections
const AT_ONCE = 4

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

export function createRemote({ request, user }) {
  const gaps = createGaps(user.id)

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
      const [notes, { problems }] = await Promise.all([gaps.notes(), getProgress()])
      const lists = await pooled(Object.keys(problems), async (slug) => (await listSubmissions(slug)).map((row) => ({ slug, ...row })))
      return { notes, submissions: lists.flat().sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)) }
    },
    getMarks: gaps.getMarks,
    setMark: gaps.setMark,
    getNote: gaps.getNote,
    saveNote: gaps.saveNote,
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

// Why apart from the reader's own drawings and code: a contest starts empty, so an old solution is not filled in by itself. Same shapes,
// versions and refusals as backend/local.js, so the editors need nothing new
import { BackendError } from '../backend/error.js'

// Why a week: long enough to look back at a contest, short enough that old drafts do not fill the storage the site shares
export const KEEP_MS = 7 * 24 * 60 * 60 * 1000

// Why one place: the workspace writes under this name and the pages ask for it
const draftName = (contest, run, slug, kind) => `${contest}.${run}.${slug}.${kind}`

// Why by name: two keys are read per problem, never all of storage. Why the age: what opening would prune is not offered
const hasDrafts = (gaps, contest, run, slug, now) => ['design', 'files'].some((kind) => Date.parse(gaps.contestDraft(draftName(contest, run, slug, kind))?.end) >= now - KEEP_MS)

// After the end, with no private run going: the run whose work on this problem this browser still holds, the private one first. Else null.
// Why: that work exists only here, and must stay reachable
export function leftRun({ gaps, data, slug, now = Date.now() }) {
  const { state, virtual, end, id } = data
  if (state !== 'ended' || virtual?.state === 'running') return null
  const runs = [virtual && { key: virtual.startedAt, own: 'virtual', end: virtual.endsAt }, { key: 'live', own: 'live', end }]
  return runs.find((run) => run && hasDrafts(gaps, id, run.key, slug, now)) ?? null
}

// `gaps` is this user's storage (backend/gaps.js), so another person's work on a shared computer is never seen. `run` is "live" or a private
// run's start; `end` is that run's end, kept in each record so that it can be pruned without asking the server
export function createDrafts({ gaps, contest, run, end, now = Date.now }) {
  const name = (slug, kind) => draftName(contest, run, slug, kind)

  for (const old of gaps.contestDrafts()) {
    if (Date.parse(gaps.contestDraft(old)?.end) < now() - KEEP_MS) gaps.dropContestDraft(old)
  }

  const get = (slug, kind) => {
    const stored = gaps.contestDraft(name(slug, kind))
    return stored ? { doc: stored.doc, version: stored.version, updatedAt: stored.updatedAt ?? null } : { doc: null, version: 0, updatedAt: null }
  }
  // Why no await inside: the page saves while it is being left, so the write must happen in the same tick as the call
  const put = (slug, kind, doc, version) => {
    const next = { doc, version: version + 1, updatedAt: new Date(now()).toISOString() }
    if (!gaps.keepContestDraft(name(slug, kind), { ...next, end })) throw new BackendError({ status: 507, error: `Your browser is not saving ${kind === 'files' ? 'code' : 'drawings'}.` })
    return next
  }
  // Why normalised: a damaged copy opens as less code and never throws
  const getFiles = async (slug) => {
    const stored = get(slug, 'files')
    if (!stored.doc) return stored
    const { normaliseFiles } = await import('@renovate/problem/files.js')
    return { ...stored, doc: normaliseFiles(stored.doc) }
  }

  return {
    getWorkspace: async (slug) => get(slug, 'design'),
    // Why the newer copy travels with the refusal: the page offers "load it" or "keep mine", as for any drawing
    async saveCanvas(slug, canvas, version) {
      const current = get(slug, 'design')
      if (version !== current.version) throw new BackendError({ status: 409, error: 'This drawing was changed in another tab.', body: current })
      return put(slug, 'design', canvas, version)
    },
    getFiles,
    async saveFiles(slug, doc, version) {
      if (version !== get(slug, 'files').version) throw new BackendError({ status: 409, error: 'This code was changed in another tab.', body: await getFiles(slug) })
      const { updatedAt, version: at } = put(slug, 'files', doc, version)
      return { version: at, updatedAt }
    },
  }
}

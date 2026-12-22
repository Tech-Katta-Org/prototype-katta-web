// api: the only place that calls fetch. One wrapper (JSON, cookies, errors) and one function per route,
// so a route change is one edit here and components never build URLs or parse error bodies.

// An error the API answered with (or a network failure, status 0), carrying what the UI needs to react:
// the status for branching (401, 409, 429), the API's own `error` text to show, Retry-After for 429, the body for 409.
export class ApiError extends Error {
  constructor(status, error, { retryAfter = null, body = null } = {}) {
    super(error)
    this.name = 'ApiError'
    this.status = status
    this.error = error
    this.retryAfter = retryAfter
    this.body = body
  }

  // a failed network call is not the server's answer, and the UI treats it differently (work stays on this device)
  get isNetwork() {
    return this.status === 0
  }
}

// Module settings, changed only through configure(): the base lets a build call another origin, and the injectable fetch
// lets tests drive these functions without a browser or a global.
let base = ''
let fetchImpl = (...args) => globalThis.fetch(...args)
// who to tell about a 401 on a personal route, so the header can flip to signed out wherever it happened
let onUnauthorized = null

export const configure = (opts = {}) => {
  if (opts.base !== undefined) base = String(opts.base).replace(/\/+$/, '')
  if (opts.fetch) fetchImpl = opts.fetch
  if (opts.onUnauthorized !== undefined) onUnauthorized = opts.onUnauthorized
}

// builds /v1/x?a=b and leaves out empty values, so callers can pass an unset filter without checks
const withQuery = (path, query) => {
  const pairs = Object.entries(query || {}).filter(([, v]) => v !== undefined && v !== null && v !== '')
  if (pairs.length === 0) return path
  return `${path}?${new URLSearchParams(pairs).toString()}`
}

// Retry-After is whole seconds; anything else (a date, junk) is not worth guessing at
const parseRetryAfter = (value) => {
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? Math.ceil(n) : null
}

// One request. `keepalive` is only for the save sent while the page closes. Returns the parsed JSON, or null for 204.
export const request = async (method, path, { body, query, keepalive = false } = {}) => {
  const init = { method, credentials: 'include', headers: { Accept: 'application/json' } }
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(body)
  }
  if (keepalive) init.keepalive = true

  let res
  try {
    res = await fetchImpl(base + withQuery(path, query), init)
  } catch {
    // fetch rejects only when no answer came at all (offline, refused, aborted)
    throw new ApiError(0, 'Network error: could not reach the server')
  }

  // 204 and empty bodies are normal answers (sign-out, delete); anything else not JSON is read as an error text below
  let data = null
  if (res.status !== 204) {
    try {
      data = await res.json()
    } catch {
      data = null
    }
  }

  if (res.status >= 400) {
    const text = (data && typeof data.error === 'string' && data.error) || res.statusText || `Request failed (${res.status})`
    // /v1/me is the personal area, so a 401 there means the session ended; /v1/auth/me answering 401 is just "not signed in"
    if (res.status === 401 && path.startsWith('/v1/me') && onUnauthorized) onUnauthorized()
    throw new ApiError(res.status, text, { retryAfter: parseRetryAfter(res.headers?.get?.('Retry-After')), body: data })
  }
  return data
}

const slugPath = (slug) => encodeURIComponent(slug)

// ---- public content ----
export const getSite = () => request('GET', '/v1/site')
export const getArticles = ({ section } = {}) => request('GET', '/v1/articles', { query: { section } })
export const getArticle = (slug) => request('GET', `/v1/articles/${slugPath(slug)}`)
export const getProblems = ({ difficulty } = {}) => request('GET', '/v1/problems', { query: { difficulty } })
export const getProblem = (slug) => request('GET', `/v1/problems/${slugPath(slug)}`)
export const getComponents = () => request('GET', '/v1/components')

// ---- sign-in ----
export const getAuthConfig = () => request('GET', '/v1/auth/config')
export const signInWithGoogle = (credential, termsAccepted) => request('POST', '/v1/auth/google', { body: { credential, termsAccepted } })
// a 401 here is the normal "nobody is signed in", so it becomes null instead of an error
export const getMe = async () => {
  try {
    return (await request('GET', '/v1/auth/me')).user
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return null
    throw err
  }
}
export const signOut = () => request('POST', '/v1/auth/signout')
export const signOutAll = () => request('POST', '/v1/auth/signout-all')
// the phrase is the API's guard against an accidental call, so the caller passes what the person typed
export const deleteAccount = (confirm) => request('DELETE', '/v1/me', { body: { confirm } })

// ---- progress ----
export const getProgress = () => request('GET', '/v1/me/progress')
// the profile page's two reads (API-DESIGN 3.5): the heat map's days (`year` empty = the past 365 days; `tz` is the browser's zone, so a day is the reader's day)
// and the solved / acceptance / recent summary; both are the reader's own, so a 401 ends the session like any /v1/me route
export const getActivity = ({ year, tz } = {}) => request('GET', '/v1/me/activity', { query: { year, tz } })
export const getProfileStats = () => request('GET', '/v1/me/profile-stats')
export const getProblemProgress = (slug) => request('GET', `/v1/me/progress/problems/${slugPath(slug)}`)
export const putArticleRead = (slug) => request('PUT', `/v1/me/progress/articles/${slugPath(slug)}`, { body: { status: 'read' } })
export const putProblemStatus = (slug, status) => request('PUT', `/v1/me/progress/problems/${slugPath(slug)}`, { body: { status } })
export const deleteProgress = (kind, slug) => request('DELETE', `/v1/me/progress/${kind}/${slugPath(slug)}`)

// ---- the problem workspace (three halves with their own versions) ----
export const getWorkspace = (slug) => request('GET', `/v1/me/problems/${slugPath(slug)}/workspace`)
export const putCanvas = (slug, canvas, version, opts) =>
  request('PUT', `/v1/me/problems/${slugPath(slug)}/workspace/canvas`, { body: { canvas, version }, ...opts })
export const putAnswer = (slug, answer, version, opts) =>
  request('PUT', `/v1/me/problems/${slugPath(slug)}/workspace/answer`, { body: { answer, version }, ...opts })
// the files half: { language, files: {path: text}, notes: {nodeId: text} } with its own version (JUDGE.md 9.1)
export const putFiles = (slug, files, version, opts) =>
  request('PUT', `/v1/me/problems/${slugPath(slug)}/workspace/files`, { body: { files, version }, ...opts })
// the problem's judge file: contract functions, clients, externals and the file templates (public, cached by the browser)
export const getJudge = (slug) => request('GET', `/v1/problems/${slugPath(slug)}/judge`)
// the problem's reference solution { canvas, files, writeup } (API-DESIGN 3.1.2): signed in only (401 otherwise), and the server does not gate it further: the page decides when to offer it
export const getSolution = (slug) => request('GET', `/v1/problems/${slugPath(slug)}/solution`)
export const deleteWorkspace = (slug) => request('DELETE', `/v1/me/problems/${slugPath(slug)}/workspace`)

// ---- submissions (judge step 4: the server judges the saved work, in the background) ----
// POST answers 202 { submission: { id, status } }; the page then polls getSubmission once a second until status is "done".
export const postSubmission = (slug, body) => request('POST', `/v1/me/problems/${slugPath(slug)}/submissions`, { body })
// the reader's last 50 on one problem, newest first, rows without canvas or files
export const getSubmissions = (slug) => request('GET', `/v1/me/problems/${slugPath(slug)}/submissions`)
// one submission: { id, status, createdAt } while queued or running; when done also the verdict, the stored result, canvas and files
export const getSubmission = (slug, id) => request('GET', `/v1/me/problems/${slugPath(slug)}/submissions/${encodeURIComponent(id)}`)

// ---- Submit for HLD (the new HLD judge, 22-HLD-JUDGE-PLAN.md H7) ----
// POST judges the drawing sent in the body (not a saved workspace) and answers 200 { submission, hldDone, result } at once; there is no polling.
export const postHldSubmission = (slug, design) => request('POST', `/v1/me/problems/${slugPath(slug)}/hld/submissions`, { body: { design } })
// the reader's newest Submit for HLD on one problem and whether HLD is done for it: { hldDone, submission, result } (the last two null before a first Submit)
export const getHldLatest = (slug) => request('GET', `/v1/me/problems/${slugPath(slug)}/hld/submissions/latest`)
// the reader's past Submits for HLD on one problem, newest first: { submissions: [{ id, createdAt, verdict, title, passed, ran, ok, failed }] }
export const getHldSubmissions = (slug) => request('GET', `/v1/me/problems/${slugPath(slug)}/hld/submissions`)
// ---- Submit for LLD (the new LLD judge, 23-LLD-JUDGE-PLAN.md) ----
// Whether this drawing passed Submit for HLD: { open } or { open: false, reason, message }; asking queues and counts nothing
export const postLldGate = (slug, drawing) => request('POST', `/v1/me/problems/${slugPath(slug)}/lld/gate`, { body: { drawing } })
// POST queues the design and answers 202 { submission }; the page asks for it by id until its status is done
export const postLldSubmission = (slug, body) => request('POST', `/v1/me/problems/${slugPath(slug)}/lld/submissions`, { body })
export const getLldSubmission = (slug, id) => request('GET', `/v1/me/problems/${slugPath(slug)}/lld/submissions/${encodeURIComponent(id)}`)
// the reader's newest Submit for LLD on one problem and whether it is Solved: { solved, submission, result } (the last two null before a first Submit)
export const getLldLatest = (slug) => request('GET', `/v1/me/problems/${slugPath(slug)}/lld/submissions/latest`)
// the reader's past Submits for LLD, newest first: the same rows without `title`, with `status` while one is still waiting
export const getLldSubmissions = (slug) => request('GET', `/v1/me/problems/${slugPath(slug)}/lld/submissions`)
// the HLD price table (H9b): public, the same for everyone, served with an ETag. Why a call of its own: the cost meter above the canvas prices the drawing with the
// table the server's judge uses, so the meter and the judge's base cost read one table (22 section 10, H9b)
export const getHldPrices = () => request('GET', '/v1/hld/prices')

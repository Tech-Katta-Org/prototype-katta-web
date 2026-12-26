// Why this file: a stand-in for the API, written from its controllers (auth, workspace, progress, profile, hld submit, writeGuards, requireAuth),
// so remote.js and the pages are tried over real HTTP with cookies and the origin check. The pinned API itself needs a database to start.
import { createServer } from 'node:http'
import { activityOf } from '../src/backend/activity.js'
import { drawingHash } from '../../frontend/src/judge2/lld/gate.js'
import { LLD_CPP_PATH_REGEX, LLD_PATH_REGEX, PATH_REGEX, canonicalFiles, checkFiles } from '../../frontend/src/problem/files.js'
import { PROBLEMS } from '../src/data/problems.js'

// the API's rules for marks and notes (marksNotesController.js, models/Note.js) and for slugs (routes/me.js, models/rules.js)
const SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/
const NOT_FOUND = [404, { error: 'Problem not found' }]
const KNOWN = new Set(PROBLEMS.map((p) => p.slug))
const MAX_NOTE = 16_000

export const TERMS = '2026-12-13'
const PASSED = 'design_accepted'

// `judge(slug, design)` answers { result, brief } as the API's judge does; `origin` is the one frontend allowed to write;
// `compile(body)` answers as compileRoute.js does, and with it the API offers C++
export async function fakeApi({ origin, judge, compile, port = 0 }) {
  // Why one object replaced on reset: each test starts with no accounts
  // `down` is 'hang' (no answer ever) or a status every request gets
  const fresh = () => ({ sessions: new Map(), users: new Map(), requests: [], limited: null, down: null, lose: null, runners: 1, lld: { jobs: new Map(), verdict: 'Accepted', looks: 1, refuse: null, lose: null } })
  let state = fresh()

  // Why: everything the API keeps per account
  const account = (id) => {
    if (!state.users.has(id)) state.users.set(id, { user: { id, email: `${id}@example.com`, name: `Person ${id}`, picture: 'https://pictures.invalid/a.png' }, marks: new Set(), notes: new Map(), canvas: new Map(), ticks: {}, passed: {}, subs: {}, events: [], files: new Map(), filesCpp: new Map(), hashes: {}, lldPassed: {}, lldSubs: {} })
    return state.users.get(id)
  }

  async function answer(req, url, body) {
    const read = req.method === 'GET'
    const token = /(?:^|; )tk_session=([^;]+)/.exec(req.headers.cookie ?? '')?.[1]
    const me = state.sessions.get(token)
    const path = url.pathname.slice('/v1/'.length).split('/')
    if (!read && req.headers.origin !== origin) return [403, { error: 'bad_origin' }]
    // as app.js: public, outside /v1, with how many runners answer
    if (url.pathname === '/health') return [200, { status: 'ok', judge: { runners: 1, reachable: state.runners } }]
    if (path[0] === 'auth') {
      if (path[1] === 'config') return [200, { enabled: true, provider: 'google', clientId: 'fake-client', signinRequired: false, termsVersion: TERMS }]
      if (path[1] === 'google') {
        if (body.termsAccepted !== TERMS) return [400, { error: 'terms_required', termsVersion: TERMS }]
        const id = /^good-(\w+)$/.exec(body.credential)?.[1]
        if (!id) return [401, { error: 'Invalid Google credential' }]
        const next = `session-${id}-${Math.random().toString(36).slice(2)}`
        state.sessions.set(next, id)
        return [200, { user: account(id).user }, { 'set-cookie': `tk_session=${next}; HttpOnly; SameSite=Lax; Path=/` }]
      }
      const clear = { 'set-cookie': 'tk_session=; Path=/; Max-Age=0' }
      if (path[1] === 'signout') return state.sessions.delete(token), [204, null, clear]
      if (!me) return [401, { error: 'Signed out' }]
      if (path[1] === 'me') return [200, { user: account(me).user }]
      for (const [key, id] of state.sessions) if (id === me) state.sessions.delete(key)
      return [204, null, clear]
    }
    // Why before the account: a visitor writes C++ too
    if (path[0] === 'lld' && path[1] === 'languages') return [200, { languages: compile ? ['python', 'cpp'] : ['python'] }]
    if (path[0] === 'problems' && path[3] === 'compile') return compile ? compile(body) : [503, { error: 'language_off' }]
    if (!me) return [401, { error: 'Signed out' }]
    if (!read && state.limited && state.limited.times-- > 0) return [429, { error: 'too_many_requests' }, { 'retry-after': String(state.limited.seconds) }]
    // Why as the API's meController and accountDeletion: the typed phrase, then everything of this person, every session and the cookie
    if (path[0] === 'me' && path.length === 1 && req.method === 'DELETE') {
      // Why: `lose` is 'before' or 'after' the deletion, for a connection that drops on either side of it
      if (state.lose === 'before') return null
      if (account(me).user.test) return [403, { error: 'test_account' }]
      if (body.confirm !== 'delete my account') return [400, { error: 'confirm must be "delete my account"' }]
      state.users.delete(me)
      for (const [key, id] of state.sessions) if (id === me) state.sessions.delete(key)
      return state.lose === 'after' ? null : [204, null, { 'set-cookie': 'tk_session=; Path=/; Max-Age=0' }]
    }
    const data = account(me)
    const [, area, slug, a, b] = path
    if (area === 'activity') {
      try {
        return [200, activityOf(data.events, { year: url.searchParams.get('year') ?? undefined, tz: url.searchParams.get('tz') ?? undefined }, new Date())]
      } catch (error) {
        return [400, { error: error.error }]
      }
    }
    if (area === 'marks') {
      if (read) return [200, { marks: [...data.marks].filter((s) => KNOWN.has(s)) }]
      // only adding needs a real problem; removing needs a slug's shape, so a removed problem's mark can be cleared
      if (req.method === 'PUT' ? !KNOWN.has(slug) : !SLUG.test(slug)) return NOT_FOUND
      req.method === 'PUT' ? data.marks.add(slug) : data.marks.delete(slug)
      return [204, null]
    }
    if (area === 'notes') {
      if (read) return [200, { notes: Object.fromEntries([...data.notes].filter(([s]) => KNOWN.has(s))) }]
      const { text } = body
      if (typeof text !== 'string') return [400, { error: 'text must be a string' }]
      if (text.length > MAX_NOTE) return [400, { error: `text must be at most ${MAX_NOTE} characters` }]
      if (text.trim() === '') return data.notes.delete(slug), [200, { text: '', updatedAt: null }]
      if (!KNOWN.has(slug)) return [404, { error: 'Problem not found' }]
      // Why past the last one: two saves in one millisecond must still differ in time
      const updatedAt = new Date(Math.max(Date.now(), Date.parse(data.notes.get(slug)?.updatedAt ?? 0) + 1)).toISOString()
      data.notes.set(slug, { text, updatedAt })
      return [200, { text, updatedAt }]
    }
    if (area === 'progress') {
      if (!slug) return [200, { articles: {}, problems: data.ticks, accepted: {}, hldPassed: data.passed, lldPassed: data.lldPassed }]
      // progress/problems/:slug
      if (read) return [200, data.ticks[a] ?? { status: null }]
      data.ticks[a] = { status: body.status, at: new Date().toISOString() }
      return [200, data.ticks[a]]
    }
    if (a === 'workspace') {
      if (!KNOWN.has(slug)) return NOT_FOUND
      const EMPTY = { doc: null, version: 0, updatedAt: null }
      const both = () => (data.canvas.has(slug) || data.files.has(slug) || data.filesCpp.has(slug) ? { canvas: data.canvas.get(slug) ?? EMPTY, files: data.files.get(slug) ?? EMPTY, ...(data.filesCpp.has(slug) && { filesCpp: data.filesCpp.get(slug) }) } : null)
      if (read) return [200, { workspace: both() }]
      // workspace/canvas or workspace/files: the same versioned save
      const half = b
      if (!Number.isInteger(body.version) || body.version < 0) return [400, { error: 'version must be an integer of 0 or more' }]
      let doc = body[half]
      if (half === 'canvas' && doc?.v !== 1) return [400, { error: 'canvas.v must be 1' }]
      if (half === 'files' || half === 'filesCpp') {
        const paths = Object.keys(doc?.files ?? {})
        const cpp = half === 'filesCpp'
        const bad = doc?.language !== (cpp ? 'cpp' : 'python') || !paths.every((path) => (cpp ? LLD_CPP_PATH_REGEX.test(path) : PATH_REGEX.test(path) || LLD_PATH_REGEX.test(path)) && typeof doc.files[path] === 'string')
        if (bad) return [400, { error: 'files are not as the API takes them' }]
        const over = checkFiles(doc)
        if (over) return [400, { error: over }]
        // as models/Files.js: sorted, empty notes dropped
        doc = canonicalFiles(doc)
      }
      const current = data[half].get(slug)
      if (body.version !== (current?.version ?? 0)) return [409, { error: 'version_conflict', workspace: both() }]
      // only the save that creates the row marks the problem attempted
      const created = !both()
      const next = { doc, version: body.version + 1, updatedAt: new Date().toISOString() }
      data[half].set(slug, next)
      if (created) data.ticks[slug] ??= { status: 'attempted', at: next.updatedAt }
      return [200, { [half]: next }]
    }
    if (a === 'lld' && b === 'gate') {
      if (!KNOWN.has(slug)) return NOT_FOUND
      if (!Array.isArray(body.drawing?.parts) || !Array.isArray(body.drawing?.arrows)) return [400, { error: 'the drawing must have a parts list and an arrows list' }]
      if (data.hashes[slug]?.has(drawingHash(body.drawing))) return [200, { open: true }]
      const reason = slug in data.passed ? 'design_changed' : 'no_record'
      return [200, { open: false, reason, message: reason }]
    }
    // Why as submit/controller.js: 202 with a queued row, one unfinished per person, polled by id; the judging is `looks` polls long
    if (a === 'lld' && b === 'submissions') {
      const { lld } = state
      const [, , , , , id] = path
      const view = ({ result, looks, userId, problem, ...submission }) => ({ submission, result: submission.status === 'done' ? result : null })
      const mine = [...lld.jobs.values()].filter((job) => job.userId === me && job.problem === slug)
      if (read && !id) return [200, { submissions: data.lldSubs[slug] ?? [] }]
      if (read && id === 'latest') return [200, { solved: slug in data.lldPassed, ...(mine.length ? view(mine.at(-1)) : { submission: null, result: null }) }]
      if (read) {
        const job = mine.find((one) => one.id === id)
        if (!job) return [404, { error: 'Submission not found' }]
        if (job.status !== 'done' && job.looks-- > 0) job.status = 'running'
        else if (job.status !== 'done') {
          const passed = lld.verdict === 'Accepted'
          Object.assign(job, { status: 'done', verdict: lld.verdict, passed })
          job.result = { verdict: lld.verdict, testsVersion: 3, results: [{ id: 't', title: 'a', status: passed ? 'pass' : 'fail', visibility: 'hidden' }], errors: [] }
          if (passed) data.lldPassed[slug] ??= job.createdAt
          data.events.push({ at: job.createdAt, accepted: passed })
          data.lldSubs[slug] = [{ id: job.id, ...(job.language && { language: job.language }), createdAt: job.createdAt, status: 'done', verdict: lld.verdict, passed, ran: 1, ok: passed ? 1 : 0, failed: [] }, ...(data.lldSubs[slug] ?? [])]
        }
        return [200, view(job)]
      }
      if (lld.refuse) return lld.refuse
      // 'request' drops the connection before a job is made
      if (lld.lose === 'request') return null
      if ([...lld.jobs.values()].some((job) => job.userId === me && job.status !== 'done')) return [429, { error: 'submission_pending' }, { 'retry-after': '5' }]
      const reason = data.hashes[slug]?.has(drawingHash(body.drawing)) ? null : slug in data.passed ? 'design_changed' : 'no_record'
      if (reason) return [409, { error: 'hld_required', reason, message: reason }]
      const job = { id: `lld-${lld.jobs.size + 1}`, userId: me, problem: slug, status: 'queued', verdict: null, passed: false, ...(body.language && { language: body.language }), createdAt: new Date().toISOString(), looks: lld.looks }
      lld.jobs.set(job.id, job)
      // 'reply' drops the answer after the job was made
      if (lld.lose === 'reply') return null
      return [202, { submission: view(job).submission }]
    }
    if (a === 'hld' && b === 'submissions') {
      if (read) return [200, { submissions: data.subs[slug] ?? [] }]
      if (!KNOWN.has(slug)) return NOT_FOUND
      const { result, brief } = await judge(slug, body.design)
      const createdAt = new Date().toISOString()
      const passed = result.verdict === PASSED
      const id = `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 8)}`
      data.subs[slug] = [{ id, createdAt, verdict: result.verdict, passed, ...brief }, ...(data.subs[slug] ?? [])].slice(0, 20)
      data.events.push({ at: createdAt, accepted: passed })
      if (passed) {
        data.passed[slug] ??= createdAt
        ;(data.hashes[slug] ??= new Set()).add(drawingHash(body.design))
      }
      return [200, { submission: { id, createdAt, verdict: result.verdict, passed, testsVersion: result.testsVersion, drawingHash: 'fake' }, hldDone: slug in data.passed, result }]
    }
    return [404, { error: 'Not found' }]
  }

  const server = createServer(async (req, res) => {
    // Why as the API's cors(): only the one origin, with cookies, and Retry-After readable
    res.setHeader('access-control-allow-origin', origin)
    res.setHeader('access-control-allow-credentials', 'true')
    res.setHeader('access-control-expose-headers', 'Retry-After')
    if (req.method === 'OPTIONS') return res.writeHead(204, { 'access-control-allow-methods': 'GET,PUT,POST,DELETE', 'access-control-allow-headers': 'content-type' }).end()
    let text = ''
    for await (const chunk of req) text += chunk
    state.requests.push(`${req.method} ${req.url}`)
    if (state.down === 'hang') return
    if (state.down) return res.writeHead(state.down, { 'content-type': 'application/json' }).end('{"error":"unavailable"}')
    // Why caught: as the API, a broken body is the sender's fault, and it must not crash the test run
    let parsed
    try {
      parsed = text ? JSON.parse(text) : {}
    } catch {
      return res.writeHead(400, { 'content-type': 'application/json' }).end('{"error":"Invalid JSON"}')
    }
    const reply = await answer(req, new URL(req.url, 'http://localhost'), parsed)
    // no answer at all: the connection just ends
    if (!reply) return req.socket.destroy()
    const [status, body, headers = {}] = reply
    res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers }).end(body === null ? undefined : JSON.stringify(body))
  })
  await new Promise((done) => server.listen(port, done))

  return {
    url: `http://localhost:${server.address().port}`,
    state: () => state,
    account,
    reset: () => (state = fresh()),
    // signs a person in without Google, for tests: answers the cookie
    signIn(id) {
      account(id)
      const token = `session-${id}-${Math.random().toString(36).slice(2)}`
      state.sessions.set(token, id)
      return `tk_session=${token}`
    },
    endSessions: () => state.sessions.clear(),
    close: () => new Promise((done) => (server.closeAllConnections(), server.close(done))),
  }
}

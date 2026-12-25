// Why one request function: cookies, the time limit, Retry-After and the error shape are then the same for every route
import { BackendError } from './error.js'

// Why a limit: a request that never answers would leave the page "Saving…" for ever
const TIMEOUT_MS = 20_000
// Why under 64 KB: browsers refuse a larger body on a request that is to outlive the page
const KEEPALIVE_BYTES = 60_000
// Why our own words: the API's `error` is often a code such as version_conflict, which says nothing to a reader
const WORDS = { 0: 'Check your connection and reload.', 401: 'You are signed out.', 429: 'Too many requests. Wait a moment and try again.' }
const words = (status, text) => WORDS[status] ?? (typeof text === 'string' && text.includes(' ') ? text : 'Something went wrong on the server. Try again.')

// Why whole seconds only: that is all the API sends
const seconds = (value) => (/^\d+$/.test(value ?? '') ? Number(value) : null)

export function createHttp({ base, fetch = (...args) => globalThis.fetch(...args), timeout = TIMEOUT_MS }) {
  // Why remembered: after one 401 nothing personal is sent until the page reloads, so a sign-in as somebody else can never receive this person's unsaved work
  let ended = false
  const listeners = new Set()
  const end = () => {
    if (ended) return
    ended = true
    listeners.forEach((listener) => listener())
  }

  // `keepalive` lets the request outlive the page; `limit` replaces the time limit for one call
  async function request(method, path, { body, query, keepalive = false, limit = timeout } = {}) {
    // Why contest writes too: a join or Submit from a page whose reader is gone would count for whoever signed in since. Contest reads also work signed out
    const mine = path.startsWith('/v1/me') || (method !== 'GET' && path.startsWith('/v1/contests/'))
    if (mine && ended) throw new BackendError({ status: 401, error: words(401) })
    const search = new URLSearchParams(Object.entries(query ?? {}).filter(([, value]) => value !== undefined)).toString()
    const init = { method, credentials: 'include', headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(limit) }
    if (body !== undefined) {
      init.headers['Content-Type'] = 'application/json'
      init.body = JSON.stringify(body)
    }
    // Why measured in bytes: the browser's limit is on those, and a character can take several
    if (keepalive) init.keepalive = new TextEncoder().encode(init.body ?? '').length <= KEEPALIVE_BYTES
    const url = `${base}${path}${search && `?${search}`}`
    let res
    let data = null
    try {
      // Why a second try: the 64 KB is shared by all requests under way, so the browser can refuse one that fits alone
      res = await fetch(url, init).catch((error) => {
        if (!init.keepalive || error.name !== 'TypeError') throw error
        return fetch(url, { ...init, keepalive: false })
      })
      if (res.status !== 204) data = await res.json()
    } catch {
      // Why the split: no answer at all is status 0; an answer that is not JSON keeps its status
      if (!res || res.ok) throw new BackendError({ status: 0, error: words(0) })
    }
    if (res.ok) return data
    if (res.status === 401 && mine) end()
    throw new BackendError({ status: res.status, error: words(res.status, data?.error), retryAfter: seconds(res.headers.get('Retry-After')), body: data })
  }

  // `onEnd` is told once when the session turns out to be over
  request.onEnd = (listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }
  request.end = end
  // Why asked by the account's deletion: once over, a 401 is this page's own answer and says nothing about the server
  request.isOver = () => ended
  return request
}

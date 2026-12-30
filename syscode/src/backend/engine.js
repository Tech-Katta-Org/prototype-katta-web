// Why this file: a run takes about a minute, so the API answers with an id and this asks for the result until it is there

// Why an address in the code and not the build's VITE_API_URL: that one brings accounts in, and these pages need none
const API = import.meta.env?.VITE_ENGINE_URL || 'https://syscode-api.katta.cc'
const EVERY_MS = 2000

export const WORDS = {
  busy: 'Many designs are waiting right now. Try again in a minute.',
  tooMany: 'You have used your ten runs of the last ten minutes. Try again in a few minutes.',
  offline: 'The judge can not be reached. Check your connection and try again.',
  lost: 'This run is no longer there. Submit again.',
  odd: 'The judge did not take this design. Reload the page and try again.',
}
const sorry = (words) => Object.assign(new Error(words), { words })

async function ask(path, options, fetcher) {
  try {
    return await fetcher(`${API}/v1/engine${path}`, { ...options, credentials: 'omit', cache: 'no-store' })
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw sorry(WORDS.offline)
  }
}

export async function startRun({ problem, version, drawing, quick = false }, { signal, fetcher = fetch } = {}) {
  const res = await ask('/runs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ problem, version, drawing, ...(quick && { quick }) }), signal }, fetcher)
  if (res.status === 202) return (await res.json()).id
  throw sorry({ 429: WORDS.tooMany, 503: WORDS.busy }[res.status] ?? (res.status >= 500 ? WORDS.offline : WORDS.odd))
}

// What the judge can't read in a design, as lines of text; nothing is run
export async function checkDrawing({ problem, version, drawing }, { signal, fetcher = fetch } = {}) {
  const res = await ask('/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ problem, version, drawing }), signal }, fetcher)
  if (!res.ok) throw sorry(WORDS.odd)
  return (await res.json()).problems
}

// Tells `onState` { state: 'waiting', ahead } or { state: 'running', seconds }, and gives the result
export async function waitForRun(id, { signal, onState, fetcher = fetch, sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)) } = {}) {
  // Why a few misses are allowed: a phone changes networks within a minute, and the run goes on without us
  let missed = 0
  for (;;) {
    signal?.throwIfAborted()
    let res = null
    try {
      res = await ask(`/runs/${id}`, { signal }, fetcher)
    } catch (error) {
      if (!error.words || ++missed > 10) throw error
    }
    if (res?.status === 404) throw sorry(WORDS.lost)
    if (res?.ok) {
      missed = 0
      const run = await res.json()
      // no result means that our side failed; the panel has words for that ending
      if (run.state === 'done') return run.result ?? { ending: 'our_fault', tests: [], detail: 'no answer' }
      onState?.(run)
    } else if (res && ++missed > 10) throw sorry(WORDS.offline)
    await sleep(EVERY_MS)
  }
}

// Why apart from React: one loader that keeps itself current (boundaries, pending verdicts, waking from sleep) with at most one request and one timer
import { backoff } from './clock.js'

// Why: switching tabs back and forth must not send a request each time
const FRESH_MS = 5_000

// `shown`: an earlier feed's data is still on the page, as when the ranking turns to its next page
export function createFeed({ load, plan, onState, clock, shown = () => false, hidden = () => document.hidden, setTimer = setTimeout, clearTimer = clearTimeout, random = Math.random }) {
  let data = null
  let timer = null
  let busy = false
  let stopped = false
  let misses = 0
  let answeredAt = -Infinity
  // Why remembered: a hidden tab sends nothing, so what fell due there is owed when the tab is seen again
  let owed = false
  // a change of the reader's own was made while an older request was still under way
  let again = false

  const schedule = (wait) => {
    timer = setTimer(() => {
      timer = null
      if (hidden()) owed = true
      else reload()
    }, wait)
  }

  async function reload() {
    if (busy || stopped) return
    busy = true
    owed = false
    clearTimer(timer)
    try {
      const answer = await load()
      if (stopped) return
      data = answer
      clock.see(answer.now)
      answeredAt = clock.now()
      onState({ data, error: null })
      const next = plan(data, answeredAt, misses, random)
      misses = next?.overdue ? misses + 1 : 0
      if (next) schedule(next.wait)
    } catch (error) {
      if (stopped) return
      onState({ error })
      // Why only with something on the page: without it the page shows the error and its own "Try again"
      if (data || shown()) schedule(backoff(misses++, random))
    } finally {
      busy = false
      if (again) refresh()
    }
  }

  // Why apart from reload: after a join the running request may still carry the state from before it, so another one follows
  function refresh() {
    again = busy
    reload()
  }

  return {
    reload,
    refresh,
    // called by the ticking countdown: a sleep that no event told us of
    check() {
      if (!hidden() && clock.jumped()) reload()
    },
    // a tab that slept: its timers and performance.now may both be behind, and a fresh answer puts them right
    wake() {
      if (!hidden() && (owed || clock.jumped() || clock.now() - answeredAt > FRESH_MS)) reload()
    },
    stop() {
      stopped = true
      clearTimer(timer)
    },
  }
}

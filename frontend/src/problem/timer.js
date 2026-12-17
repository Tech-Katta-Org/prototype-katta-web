// timer: the optional stopwatch of the problem page (FRONTEND.md 8, 12 question 3), as pure state so start, pause and reset are tested without a clock or a page.
// State is { elapsedMs, startedAt }: `startedAt` is null while paused. The page ticks a display every second, but the time itself is always `now - startedAt`, so a
// throttled background tab (which delays timers) never loses seconds.

export const idleTimer = () => ({ elapsedMs: 0, startedAt: null })

export const isRunning = (t) => t.startedAt !== null

// time passed, counting the running stretch
export const elapsedOf = (t, now) => t.elapsedMs + (t.startedAt === null ? 0 : Math.max(0, now - t.startedAt))

// pressing start while running (a double click) changes nothing, so it never restarts the stretch
export const start = (t, now) => (t.startedAt === null ? { ...t, startedAt: now } : t)

// pause keeps what has passed and stops counting
export const pause = (t, now) => (t.startedAt === null ? t : { elapsedMs: elapsedOf(t, now), startedAt: null })

// reset goes back to zero and stopped, whatever it was doing
export const reset = () => idleTimer()

// "0:07", "12:05", "1:02:09": minutes and seconds always two digits after the first unit, hours only when there are some
export const formatElapsed = (ms) => {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const two = (n) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`
}

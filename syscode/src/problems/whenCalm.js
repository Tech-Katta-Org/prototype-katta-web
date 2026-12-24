// Why this file: the banner's 3D is decoration and 148 KB of three.js, so it waits until the page has done everything else

// how long after the browser first has nothing to do
const PAUSE_MS = 1000

// Why: a reader who asked to save data, or is on a very slow line, keeps the still picture
export const sparing = (connection) => Boolean(connection?.saveData) || /^(slow-)?2g$/.test(connection?.effectiveType ?? '')

// Runs `run` once: after the load event, then when idle, then a pause, then when `element` is on screen. Returns how to call it off
export function whenCalm(element, run, env = window) {
  let timer = 0
  let idle = 0
  let seen = null
  const watch = () => {
    seen = new env.IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return
      seen.disconnect()
      run()
    })
    seen.observe(element)
  }
  const pause = () => {
    timer = env.setTimeout(watch, PAUSE_MS)
  }
  // Why the fallback: Safari has no requestIdleCallback
  const rest = () => {
    if (env.requestIdleCallback) idle = env.requestIdleCallback(pause)
    else pause()
  }
  if (env.document.readyState === 'complete') rest()
  else env.addEventListener('load', rest, { once: true })
  return () => {
    env.removeEventListener('load', rest)
    if (idle) env.cancelIdleCallback(idle)
    env.clearTimeout(timer)
    seen?.disconnect()
  }
}

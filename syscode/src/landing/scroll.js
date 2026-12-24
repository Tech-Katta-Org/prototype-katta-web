// Why apart from the 3D: the words must follow the scroll before the scene has loaded and without it
export const PHONE = 760
// how much of a stop's height is travel to the next one, in window heights
const TRAVEL = 0.7
export const clamp = (v) => Math.max(0, Math.min(1, v))
export const ease = (t) => clamp(t) * clamp(t) * (3 - 2 * clamp(t))

export function makeScroll(root) {
  const stops = [...root.querySelectorAll('.l-stop')]
  let tops = [0]
  const phone = () => innerWidth < PHONE
  const measure = () => {
    const from = root.getBoundingClientRect().top
    tops = stops.map((s) => s.getBoundingClientRect().top - from)
  }
  // Why: p is where the camera should be; u how far through the travel from stop i
  function where() {
    let i = stops.length - 1
    while (i && scrollY < tops[i] - 1) i--
    const next = tops[i + 1]
    const start = phone() ? tops[i] : next - TRAVEL * innerHeight
    const u = next === undefined ? 0 : clamp((scrollY - start) / Math.max(1, next - start))
    return { i, u, p: i + ease((u - 0.2) / 0.6) }
  }
  // Why: words leave in the first quarter of a travel and arrive in the last, when the camera has all but got there
  function fade(still) {
    const { i, u } = where()
    stops.forEach((stop, k) => {
      const a = still || phone() ? 1 : clamp(k === i ? 1 - u / 0.25 : k === i + 1 ? (u - 0.75) / 0.25 : 0)
      stop.firstElementChild.style.opacity = still || phone() ? '' : a
      stop.firstElementChild.classList.toggle('live', a > 0.5)
    })
  }
  // Why: tabbing into a stop takes the reader there, so nothing focused is ever invisible
  const focused = (e) => {
    const i = stops.findIndex((s) => s.contains(e.target))
    const w = where()
    if (i >= 0 && !phone() && !root.classList.contains('flat') && (w.i !== i || w.u > 0.1)) scrollTo({ top: tops[i], behavior: 'instant' })
  }
  root.addEventListener('focusin', focused)
  measure()
  // where each level's arrow ends: just above its heading
  const groups = () => [...root.querySelectorAll('.group h3')].map((h) => {
    const r = h.getBoundingClientRect()
    return [r.left + 50, r.top - 8]
  })
  return { where, fade, measure, groups, phone, destroy: () => root.removeEventListener('focusin', focused) }
}

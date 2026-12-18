// story: the maths of the scroll story, as pure functions (FRONTEND.md 3.3). The scroll position is the only input ("no timers", as tech.katta.cc's
// story.js): where each step's section is on the page decides which step shows, how far its change has played (a) and how far its words have
// come in (t). Kept free of the DOM so a test can walk a scroll position through it.

export const clamp = (x) => Math.max(0, Math.min(1, x))
// Smoothstep: the scroll maps to motion with eased ends, so the camera does not lurch when a section starts or stops.
export const ease = (x) => x * x * (3 - 2 * x)
export const lerp = (a, b, k) => a + (b - a) * k

// How tightly the picture follows the scroll. The scroll already drives the camera and the blend, so the picture should be where the finger is,
// not trailing behind: a short ease (about 100 ms to close 90%) only smooths the steps of a mouse wheel (tech.katta.cc measured 7 and 9 as too loose).
export const CAM_RATE = 24
export const STATE_RATE = 24

// How tightly the story's own progress (the words, the step, the strip) follows the scroll position. The browser moves the page in notches of a mouse wheel;
// the words used to jump a notch at a time while the 3D beside them glided. About 75 ms to close 90% hides the notches and is not a lag the eye reads.
export const SCROLL_RATE = 30

// One step of critically damped easing toward a target: frame-rate independent (the same wall-clock time closes the same share of the gap at 30 and 144 fps),
// and it can never overshoot, so the story never runs past where the reader has scrolled. rate Infinity (reduced motion) lands on the target at once.
export const damp = (cur, target, dt, rate) => target + (cur - target) * Math.exp(-rate * Math.max(0, dt))

// Wraps a callback so it runs only when the value changes. The scroll loop calls this every frame with the step; React must hear about it only when it differs
// (a state update per scroll frame would re-render the page 60 times a second).
export const onChange = (initial, fn) => {
  let last = initial
  return (v) => {
    if (v !== last) {
      last = v
      fn(v)
    }
  }
}

// The camera between two shots, field by field.
export const lerpCam = (a, b, k) => ({
  t: [lerp(a.t[0], b.t[0], k), lerp(a.t[1], b.t[1], k)],
  dist: lerp(a.dist, b.dist, k),
  az: lerp(a.az, b.az, k),
  el: lerp(a.el, b.el, k),
  sx: lerp(a.sx, b.sx, k),
  sy: lerp(a.sy, b.sy, k),
  phoneSy: lerp(a.phoneSy, b.phoneSy, k),
})

// The camera that frames a system, from its parts' floor positions; a step's `cam` overrides parts of it. 2.2 per unit of span plus 12 is the
// distance at which tech.katta.cc's 22-degree lens fits the span with a margin.
export const frameOf = (system) => {
  const ps = Object.values(system.parts)
  let x0 = Infinity
  let x1 = -Infinity
  let z0 = Infinity
  let z1 = -Infinity
  for (const p of ps) {
    x0 = Math.min(x0, p.x)
    x1 = Math.max(x1, p.x)
    z0 = Math.min(z0, p.z)
    z1 = Math.max(z1, p.z)
  }
  const span = Math.max(x1 - x0, z1 - z0, 4)
  return { t: [(x0 + x1) / 2, (z0 + z1) / 2], dist: span * 2.2 + 12 }
}

// Each step's two shots: `centre` (the scene is the focus while the scroll plays the change) and `aside` (the words are the focus while they are
// read; the scene slides to the side). `hold` steps keep one distance for the whole chapter, because tech.katta.cc's owner found that zooming in and out
// between the two shots read as the animation "just zooming".
export const camsFor = (steps, width) =>
  steps.map((s) => {
    const f = frameOf(s.system)
    const c = s.cam || {}
    const phone = width <= 760
    const base = { t: c.t || f.t, dist: (c.dist || f.dist) * (c.zoom || 1) * (phone ? c.phoneZoom || 1 : 1), az: c.az ?? 42, el: c.el ?? 30, phoneSy: c.phoneSy ?? 0.2 }
    const side = c.side !== false
    if (c.hold) {
      return { centre: { ...base, sx: c.cx ?? 0.5, sy: c.sy ?? 0.55 }, aside: { ...base, sx: side ? c.sx ?? 0.74 : 0.5, sy: c.sy ?? 0.55 }, side }
    }
    return {
      centre: { ...base, dist: base.dist * 0.86, phoneSy: c.side === false ? base.phoneSy : 0.48, sx: c.cx ?? 0.5, sy: c.sy ?? (side ? 0.52 : 0.6) },
      aside: { ...base, dist: base.dist * 1.18, sx: side ? c.sx ?? 0.7 : 0.5, sy: c.sy ?? 0.54 },
      side,
    }
  })

// Which step shows for a scroll position. `tops` are the page positions of the steps' sections (measured on load and resize, never per frame:
// reading layout right after style writes made the browser lay the page out again on every scroll frame). The last section whose top has come into
// view wins. Returns i (the step), a (0..1: how far the section has travelled up the screen; the scene's change plays while a < 1) and t (0..1: the
// words coming in, once a is nearly done).
export const stepAt = (tops, scrollY, vh) => {
  let i = 0
  let a = 1
  let t = 1
  for (let k = 1; k < tops.length; k++) {
    const top = tops[k] - scrollY
    if (top < vh) {
      i = k
      a = clamp((vh - top) / vh)
      t = clamp((vh * 0.22 - top) / (vh * 0.42))
    }
  }
  return { i, a, t }
}

// The reveal map for the change from `prev` to `cur`: new parts rise one by one from left to right, removed parts sink in the first half. The stagger
// gap shrinks with the number of new parts so the whole reveal always fits the scroll distance.
export const revealFor = (before, after, a) => {
  const reveal = {}
  const fresh = Object.keys(after).filter((id) => !before[id]).sort((p, q) => after[p].x - after[q].x || after[p].z - after[q].z)
  const gap = Math.min(0.09, 0.45 / Math.max(1, fresh.length))
  fresh.forEach((id, n) => {
    reveal[id] = clamp((a - 0.15 - n * gap) / 0.35)
  })
  for (const id of Object.keys(before)) if (!after[id]) reveal[id] = 1 - clamp(a / 0.5)
  return reveal
}

// The union of two systems, shown while a change plays so the old and new parts can both be on stage.
export const unionOf = (A, B) => ({ parts: { ...A.parts, ...B.parts }, paths: { ...A.paths, ...B.paths } })

// How far through the whole story the scroll is, in steps (0 at the opening, 1.5 half way through chapter 1's change...): drives the progress strip.
export const progressOf = (i, a, t) => (i === 0 ? 0 : i - 1 + (a < 1 ? a * 0.5 : 0.5 + t * 0.5))


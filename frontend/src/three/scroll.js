// The scroll-story maths, as pure functions: where the page is decides everything, nothing runs on a timer (FRONTEND.md 3.3).
// Ported from tech.katta.cc's story.js. Kept apart from the DOM so a unit test can check each rule, and so the 2D figure (no camera)
// and the 3D scene read the same step numbers.

// Why these three: a step is a tall section in two phases. Phase 1 plays the change from the last step to this one while the section's
// top travels up the screen; phase 2 holds the scene while the words read. All of it is a function of the scroll position, both ways.
export const clamp = (x) => Math.max(0, Math.min(1, x))
// smoothstep: the camera and colours ease in and out of a phase instead of starting and stopping with the wheel
export const ease = (x) => x * x * (3 - 2 * x)
export const lerp = (a, b, k) => a + (b - a) * k

// How tightly the picture follows the scroll: the scroll already drives the camera and the blend, so the picture must be where the
// finger is, not trailing it; a short ease (about 100 ms to close 90%) only smooths the steps of a mouse wheel.
export const CAM_RATE = 24
export const STATE_RATE = 24

/** blend two cameras (every number the world reads), so the scroll can sit anywhere between them */
export const lerpCam = (a, b, k) => ({
  t: [lerp(a.t[0], b.t[0], k), lerp(a.t[1], b.t[1], k)],
  dist: lerp(a.dist, b.dist, k),
  az: lerp(a.az, b.az, k),
  el: lerp(a.el, b.el, k),
  sx: lerp(a.sx, b.sx, k),
  sy: lerp(a.sy, b.sy, k),
  phoneSy: lerp(a.phoneSy, b.phoneSy, k),
})

/**
 * Which step is on screen and how far through it we are.
 *   tops: each step section's top in page pixels (measured once per resize, never per frame: a layout read per scroll frame made the page lay out again)
 *   returns { i, a, t }: i the last step whose section has started to come in (0 is the opening),
 *   a 0..1 how far that section has travelled up from the bottom of the screen (phase 1: the scene plays the change),
 *   t 0..1 how far its words have come in (phase 2: the scene holds)
 */
export const stepAt = (tops, scrollY, vh) => {
  let i = 0
  let a = 1
  let t = 1
  for (let k = 1; k < tops.length; k += 1) {
    const top = tops[k] - scrollY
    if (top < vh) {
      i = k
      a = clamp((vh - top) / vh)
      t = clamp((vh * 0.22 - top) / (vh * 0.42))
    }
  }
  return { i, a, t }
}

/** how far each step's words are in (tin) and how far the outgoing ones have lifted away (out), for step k while step i is current */
export const wordsAt = (k, i, a, t) => ({
  tin: k === i ? ease(t) : k < i ? 1 : 0,
  out: k === i - 1 ? clamp((a - 0.35) * 2.4) : k < i - 1 ? 1 : 0,
})

/** the progress strip: whole steps done plus the part of the current one (0 at the opening), so its segments fill with the scroll */
export const fracOf = (i, a, t) => (i === 0 ? 0 : i - 1 + (a < 1 ? a * 0.5 : 0.5 + t * 0.5))

/** the chapter the strip names: the nearest whole step, so the name changes at the middle of a change, not at its start */
export const chapterOf = (frac, count) => Math.max(0, Math.min(count - 1, Math.round(frac)))

/**
 * Each step's two cameras: centre stage (while the scroll plays the change) and aside (while the words are read). A step with `hold`
 * keeps one shot per chapter and only slides sideways: the camera travels to the chapter's own target and keeps its distance, so the
 * story does not feel like zooming in and out. `framed` is the camera that frames the whole system.
 */
export const camsFor = (steps, framed, { phone }) => steps.map((s) => {
  // `cam.phone` replaces numbers of the shot on a narrow screen: a long system fits a tall screen when it is turned to run into the depth
  const c = phone && s.cam && s.cam.phone ? { ...s.cam, ...s.cam.phone } : s.cam || {}
  const base = {
    t: c.t || framed.t,
    dist: (c.dist || framed.dist) * (c.zoom || 1) * (phone ? c.phoneZoom || 1 : 1),
    az: c.az ?? 42,
    el: c.el ?? 30,
    phoneSy: c.phoneSy ?? 0.2,
  }
  const side = c.side !== false
  if (c.hold) {
    return { centre: { ...base, sx: c.cx ?? 0.5, sy: c.sy ?? 0.55 }, aside: { ...base, sx: side ? c.sx ?? 0.74 : 0.5, sy: c.sy ?? 0.55 }, side }
  }
  return {
    centre: { ...base, dist: base.dist * 0.86, phoneSy: side ? 0.48 : base.phoneSy, sx: c.cx ?? 0.5, sy: c.sy ?? (side ? 0.52 : 0.6) },
    aside: { ...base, dist: base.dist * 1.18, sx: side ? c.sx ?? 0.7 : 0.5, sy: c.sy ?? 0.54 },
    side,
  }
})

/** the camera that frames a system: its middle, and a distance that grows with its widest side (the world's own frame() needs the engine, this does not) */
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

/**
 * What the scene should show for the scroll position: the state to blend towards, the one to blend from and by how much, and the camera.
 * One function so the 3D (which also needs the camera) and the 2D (which only reads `to`, `from`, `mix`) cannot disagree.
 *   steps: [{ state, after? }]  (after: where the chapter ends while its words are read, e.g. the cache has arrived)
 */
export const sceneAt = (steps, cams, { i, a, t }) => {
  const endOf = (s) => s.after || s.state
  if (i > 0 && a < 1) {
    // phase 1: from the end of the previous step to the start of this one; the camera travels from the previous aside shot to this centre shot
    const m = ease(a)
    const prev = cams[i - 1]
    return {
      phase: 1,
      to: steps[i].state,
      from: endOf(steps[i - 1]),
      mix: m,
      camera: lerpCam(prev.side ? prev.aside : prev.centre, cams[i].centre, m),
      side: (1 - m) * (prev.side && i - 1 > 0 ? 1 : 0),
      read: i - 1 > 0 ? 1 - clamp(a / 0.25) : 0,
    }
  }
  // phase 2: this step while its words come in; the scene slides aside, and a chapter with an `after` plays it with the words
  const k = i === 0 ? 0 : ease(t)
  const side = cams[i].side && i > 0
  const hasAfter = !!steps[i].after
  return {
    phase: 2,
    to: hasAfter ? steps[i].after : steps[i].state,
    from: hasAfter ? steps[i].state : null,
    mix: hasAfter ? k : 1,
    camera: i === 0 ? cams[0].centre : lerpCam(cams[i].centre, cams[i].aside, k),
    side: side ? k : 0,
    read: k,
    // labels and the 2D figure avoid the left column once the words are in
    avoid: side && k > 0.5 ? 0.47 : 0,
  }
}

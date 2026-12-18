// quality: the 3D quality watchdog as plain functions, so a test can feed it frame times without a browser (world.js calls them).
// Levels: 0 full, 1 light, 2 lighter (no shadows), 3 lowest (30 fps). The levels themselves are described at the top of world.js.

// A remembered level goes stale: a phone that was slow while a page was loading should not stay low for ever (12 hours).
export const Q_TTL = 12 * 3600 * 1000

// Reads the stored "<level>@<ms>" value. Returns null for nothing, an expired value or a malformed one, so the caller falls back to the
// device guess instead of trusting garbage (an old bare number from an earlier version was kept for ever and is ignored on purpose).
export const parseQuality = (v, now = Date.now()) => {
  const m = /^([0-3])@(\d+)$/.exec(v ?? '')
  return m && now - +m[2] < Q_TTL ? +m[1] : null
}

// A fresh counter set for one world; separate worlds must not share counts or one slow canvas would lower the other.
export const newWatch = () => ({ slow: 0, fast: 0, ups: 0 })

// One reading (about 2 s of frames, avg = ms a frame) at `quality`, `sinceChange` ms after the last change.
// 'down' after two slow readings in a row (slower than 22 ms, about 45 fps: the spec's floor, FRONTEND.md 10); 'up' after three fast ones
// (faster than 17.5 ms), or eight at the lowest level (frames are held to 30 fps there, so only time can tell). Never within 15 s of a change
// and at most three times, so the level cannot flap between two values on a device that sits right at the edge.
export const judge = (w, avg, quality, sinceChange) => {
  w.slow = quality < 3 && avg > 22 ? w.slow + 1 : 0
  w.fast = quality < 3 ? (avg < 17.5 ? w.fast + 1 : 0) : w.fast + 1
  if (w.slow >= 2) {
    w.slow = 0
    w.fast = 0
    return 'down'
  }
  if (sinceChange > 15000 && w.ups < 3 && quality > 0 && w.fast >= (quality >= 3 ? 8 : 3)) {
    w.fast = 0
    w.ups++
    return 'up'
  }
  return null
}

// The level a device starts at when nothing is remembered, so its first seconds are smooth and the watchdog moves it from there.
// A device with 4 cores or fewer starts at level 2 (no shadows, the heaviest effect, and a pixel ratio of 1.25), because the 2D fallback would
// cost the reader the scene; little memory or Data Saver start at level 1 (lighter shadows). `nav` is injected so the rule is testable.
export const startQuality = (nav) => {
  if ((nav.hardwareConcurrency || 8) <= 4) return 2
  return (nav.deviceMemory || 8) <= 4 || (nav.connection && nav.connection.saveData) ? 1 : 0
}


// The pixel ratio a canvas draws at: the device's, capped by the quality level, and by the page's own cap (`maxDpr`) when it has one. Pulled out of
// world.js so a test can pin the rule: the landing caps at 1.5 because a 2880x1800 canvas with antialiasing is the costliest thing on a retina laptop,
// and the cap must hold at every level (a lower level may only lower it further).
export const pixelRatioFor = (dpr, quality, width, maxDpr = Infinity) =>
  Math.min(dpr || 1, maxDpr, quality >= 3 ? 1 : quality === 2 ? 1.25 : width <= 760 || quality === 1 ? 1.5 : 2)

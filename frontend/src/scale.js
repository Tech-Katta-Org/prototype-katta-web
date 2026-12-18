// scale: how much bigger than the 1440 px design the page is drawn on a wide screen. The CSS does the scaling (the root font-size in tokens.css grows with
// the window and every length is rem), so this file only lets script that works in pixels (3D label gaps, drag limits, card clearance, canvas drawing) agree
// with it. Pure helpers take their inputs as arguments so a test can check them without a browser.

// The curve, written once here and checked against tokens.css by test/unit/scale.test.mjs so the two cannot drift. Three stretches: a phone starts at LOW_SCALE
// (15 px of the 16 px base) at LOW_FROM wide and steps up in a straight line to 1 by LOW_TO (so tablets are in between); 1 holds through laptop widths up to
// FROM (1440, the width the design was drawn for); then it rises in a straight line to MAX at TO wide (2560 is a 1440p monitor at 100% browser zoom) and stays there.
export const LOW_FROM = 375
export const LOW_TO = 1280
export const LOW_SCALE = 0.9375
export const SCALE_FROM = 1440
export const SCALE_TO = 2560
export const SCALE_MAX = 1.6

// why: the browser's default font size is the 1rem every rem value in the CSS is written against (16 px unless the reader changed it)
export const REM = 16

// The scale for a window `vw` px wide: the same arithmetic as the CSS (a max of two clamped lines), so a test (and any script that has no document) can ask without measuring.
export const rootScale = (vw) => {
  if (!(vw > 0)) return 1
  const low = LOW_SCALE + ((1 - LOW_SCALE) * (vw - LOW_FROM)) / (LOW_TO - LOW_FROM)
  const high = 1 + ((SCALE_MAX - 1) * (vw - SCALE_FROM)) / (SCALE_TO - SCALE_FROM)
  return Math.max(Math.min(1, Math.max(LOW_SCALE, low)), Math.min(SCALE_MAX, high))
}

// A length written in design pixels (at scale 1) as a CSS rem string, for inline styles and grid tracks that must grow with the root like the stylesheet does.
export const rem = (px) => `${Math.round((px / REM) * 10000) / 10000}rem`

// Design pixels -> real pixels at `scale`, and back. Drag maths compares a pointer's real position with minimums written in design pixels, so it converts first.
export const toReal = (designPx, scale) => designPx * scale
export const toDesign = (realPx, scale) => realPx / scale

// The scale in force right now, read from the page's own root font-size, so it is right whatever made it so (the curve, a reader's larger default text, a test
// page) and never needs the formula. Outside a browser, or if the style is unreadable, the design size: scale 1.
// why cached: the 2D canvas asks on every pointer move and every wheel tick, and reading a computed style that often is wasted work; the root size only changes when the
// window does (the curve follows the width, and a browser zoom also fires resize), so the cache is dropped on resize and refilled by the next ask.
let cached = null
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('resize', () => { cached = null })
export const uiScale = () => {
  if (cached !== null) return cached
  try {
    const px = parseFloat(getComputedStyle(document.documentElement).fontSize)
    cached = px > 0 ? px / REM : 1
  } catch {
    return 1
  }
  return cached
}

// scale: the wide-screen scale (src/scale.js) and its two promises: the CSS curve in tokens.css is the one the script knows, and no stylesheet sizes anything in
// hard pixels any more (the owner's rule: lengths are rem, so the root size scales the whole site). Pure, so no browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { LOW_FROM, LOW_SCALE, LOW_TO, REM, SCALE_FROM, SCALE_MAX, SCALE_TO, rem, rootScale, toDesign, toReal, uiScale } from '../../src/scale.js'
import { cardPosition } from '../../src/landing/card.js'
import { pxPerUnit } from '../../src/canvas/geometry.js'

const stylesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src/styles')
const readCss = (name) => readFileSync(path.join(stylesDir, name), 'utf8')

// why: phones get a comfortable size, tablets a smooth step up, laptops the 16 px design, and only a window wider than the design grows, smoothly to the cap and no further
test('rootScale: phones 15 px, tablets in between, laptops 16 px, then up to 1.6 at 2560 and no further', () => {
  assert.equal(rootScale(320), LOW_SCALE, 'under the phone start it holds')
  assert.equal(rootScale(LOW_FROM), LOW_SCALE)
  assert.ok(rootScale(430) > LOW_SCALE && rootScale(430) < 0.95, 'a large phone is just above the start')
  assert.ok(rootScale(768) > rootScale(430) && rootScale(1024) > rootScale(768) && rootScale(1024) < 1, 'tablets step up')
  for (const w of [LOW_TO, 1366, 1440]) assert.equal(rootScale(w), 1, `${w} px wide is the 16 px design`)
  assert.equal(rootScale(SCALE_TO), SCALE_MAX)
  assert.equal(rootScale(3840), SCALE_MAX)
  assert.ok(Math.abs(rootScale(2000) - (1 + (0.6 * 560) / 1120)) < 1e-12, 'halfway is 1.3')
  let prev = 0
  for (let w = 300; w <= 3000; w += 20) {
    const s = rootScale(w)
    assert.ok(s >= prev - 1e-12, `never goes down as the window grows (${w})`)
    prev = s
  }
  assert.equal(rootScale(NaN), 1, 'an unreadable width is the design size')
})

// why: the CSS and the script each know the curve; if one is edited alone the 3D labels and the drag limits would drift from what the stylesheet draws
test('the root font-size in tokens.css is the same curve as rootScale', () => {
  const m = /html \{ font-size: max\(clamp\(([\d.]+)%, calc\(\1% \+ \(100vw - (\d+)px\) \* ([\d.]+)\), (\d+)%\), min\((\d+)%, calc\(100% \+ \(100vw - (\d+)px\) \* ([\d.]+)\)\)\);/.exec(readCss('tokens.css'))
  assert.ok(m, 'the html font-size rule is in the form this test reads')
  const [lowMin, lowFrom, lowSlope, lowMax, highMax, highFrom, highSlope] = [m[1], m[2], m[3], m[4], m[5], m[6], m[7]].map(Number)
  assert.equal(lowFrom, LOW_FROM)
  assert.equal(highFrom, SCALE_FROM)
  assert.equal(lowMin, LOW_SCALE * 100)
  assert.equal(highMax, SCALE_MAX * 100)
  assert.equal(lowMax, 100)
  // evaluated like the browser does it, in percent of the 16 px base; the slopes are px of font size per px of width, so they are divided by the base
  const css = (vw) => Math.max(Math.min(lowMax, Math.max(lowMin, lowMin + ((vw - lowFrom) * lowSlope * 100) / REM)), Math.min(highMax, 100 + ((vw - highFrom) * highSlope * 100) / REM)) / 100
  for (const w of [320, 375, 430, 768, 1024, 1280, 1440, 1600, 1920, 2200, 2560, 3000, 5120]) {
    assert.ok(Math.abs(css(w) - rootScale(w)) < 1e-3, `${w} px wide: css ${css(w)} vs script ${rootScale(w)}`)
  }
})

// why: inline styles and grid tracks written by script must be the same rem the stylesheet would give, so the bar and gutter grow with everything else
test('rem converts design pixels to rem and back to the same pixels', () => {
  assert.equal(rem(16), '1rem')
  assert.equal(rem(36), '2.25rem')
  assert.equal(rem(8), '0.5rem')
  assert.equal(rem(0), '0rem')
  assert.equal(REM, 16)
  assert.equal(toReal(300, 1.6), 480)
  assert.equal(toDesign(480, 1.6), 300)
  assert.equal(toDesign(toReal(123, 1.37), 1.37), 123)
})

// why: outside a browser (these tests, a worker) there is no root element to read; script must fall back to the design size, not throw
test('uiScale without a document is the design size', () => {
  assert.equal(uiScale(), 1)
})

// why: the part card is drawn in rem, so on a wide screen it is bigger in real pixels; its clamps must grow with it or it runs off the window edge
test('cardPosition keeps a scaled card inside the window', () => {
  const at = { x: 2500, y: 1400 }
  const plain = cardPosition(at, 2560, 1440)
  const big = cardPosition(at, 2560, 1440, 1.6)
  assert.ok(plain.left + 300 <= 2560 - 16 + 1e-9)
  assert.ok(big.left + 300 * 1.6 <= 2560 - 16 * 1.6 + 1e-9, 'a 480 px wide card fits with its margin')
  assert.ok(big.top + 280 * 1.6 <= 1440 + 1e-9)
  assert.deepEqual(cardPosition({ x: 100, y: 400 }, 1280, 800), cardPosition({ x: 100, y: 400 }, 1280, 800, 1), 'scale 1 is unchanged')
})

// why: the 2D editor's zoom is in pixels per world unit; at the design size it must stay the 20 px the saved views were made for
test('the 2D canvas keeps 20 px per unit at the default distance when the scale is 1', () => {
  assert.equal(pxPerUnit(30), 20)
})

// ---------- no hard pixels in the stylesheets ----------

// The px values that are allowed to stay: a hairline (2 px or less: 1px borders, rules, outlines, shadow edges, and the sub-pixel SVG units like 0.62px), the 999px
// pill radius (a "fully round" sentinel, not a size), the window widths of the root curve (`100vw - 1440px`), and the 44px floor of --touch (a finger is that big
// whatever the root size is), and the readable-text floor `max(0.6875rem, 11px)`. Those last three are removed from the text before the scan, so only that exact wording is excused.
const okPx = (n) => Math.abs(n) <= 2 || n === 999
const excused = (body) => body.replace(/100vw - \d+px/g, '').replace(/max\(2\.75rem, 44px\)/g, '').replace(/max\(0\.\d+rem, 1[01](\.5)?px\)/g, '')
// SVG user units, not CSS lengths: the drawing's viewBox scales them with its width, so rem here would scale them twice.
const SVG_UNITS = /\.fig-(ask|name|value|line|part)|\.fig2d|\.fig2 svg \.f|\.metrics \.mx-(axis|events|rowlabel|gap)/

// Every declaration block of a stylesheet as { selector, body }, comments removed. @media / @container / @supports preludes are not blocks of declarations: they
// are window widths and stay px on purpose (a media query cannot read the root size).
const blocks = (css) => {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const out = []
  const re = /([^{}]+)\{([^{}]*)\}/g
  for (let m = re.exec(text); m; m = re.exec(text)) out.push({ selector: m[1].trim(), body: m[2] })
  return out
}
const bigPx = (css, file) => {
  const found = []
  for (const { selector, body } of blocks(css)) {
    if (SVG_UNITS.test(selector)) continue
    for (const m of excused(body).matchAll(/(-?\d*\.?\d+)px\b/g)) if (!okPx(parseFloat(m[1]))) found.push(`${file}: ${selector} { ... ${m[0]} ... }`)
  }
  return found
}

// why: the owner's rule is no hard px for sizing; a new `font-size: 14px` or `padding: 12px` in the tokens would silently stop scaling on wide screens
test('tokens.css has no pixel size for type, spacing or layout', () => {
  assert.deepEqual(bigPx(readCss('tokens.css'), 'tokens.css'), [])
})

// why: the same rule for every stylesheet, since a px value in any of them is a part of the page that stays small while the rest grows
test('no stylesheet sizes anything in pixels above a hairline', () => {
  const files = readdirSync(stylesDir).filter((f) => f.endsWith('.css'))
  assert.ok(files.length >= 10)
  const all = files.flatMap((f) => bigPx(readCss(f), f))
  assert.deepEqual(all, [])
})

// why: the check above must be able to fail: a made-up stylesheet with the three kinds of hard pixel it exists to catch
test('the pixel check catches a px font-size, spacing and width', () => {
  const css = '.a { font-size: 14px; } .b { padding: 0 12px; margin: 8px; } @media (max-width: 760px) { .c { width: 300px; } } .d { border: 1px solid red; } .fig-name { font: 600 15px x; }'
  assert.equal(bigPx(css, 'x.css').length, 4)
})

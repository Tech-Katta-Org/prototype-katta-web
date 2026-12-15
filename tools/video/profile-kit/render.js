// Renders the Instagram profile kit (avatar, three highlight covers, 110 px avatar preview) from one script,
// so a colour or icon change is made once and every PNG is rebuilt the same way. Headless Chromium via Playwright
// because the reels are rendered the same way and the brand font then renders identically.
// Run: NODE_PATH=$(npm root -g) node render.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

// Why: the brand font file already lives with the reel renderer; reading it from there (not copying it) keeps a single source of truth.
const FONT = path.join(__dirname, '..', 'data-modelling-reel', 'render', 'fonts', 'instrument-sans.woff2');
const fontB64 = fs.readFileSync(FONT).toString('base64');

// Why: these are the exact reel palette values from common.css (--page, --light, --light-ink, --part-lb, --globe-land, --globe-sea-1, --card); no new colours.
const PAGE = '#121218';        // the site/reel background
const CARD = '#1C1B24';        // slightly lifted fill so the highlight circle separates from the page
const LIGHT = '#F1EFF6';       // the K tile colour of the end-card wordmark
const LIGHT_INK = '#16151D';   // the K glyph colour on that tile
const LILAC = '#E8D2FF';       // the brand accent: rings and icons
const PERI = '#7E86B8';        // periwinkle, for the soft outer glow ring
const PERI_DK = '#2C3355';     // deep periwinkle, for the avatar's inner halo
// CORAL (#FF6B4A) is deliberately unused: it is an accent for motion in reels only, and a profile image needs calm.

// Why: Instagram crops the avatar to a circle, so everything important stays inside the inner 70% (756 px of 1080) to survive the crop and the tiny 110 px display.
const AVATAR = 1080;
const TILE = 520;              // K tile side: its corner distance (368 px) stays inside the 378 px radius of the safe circle
const TILE_RADIUS = TILE * 0.3; // same 0.3 corner ratio as the end-card wordmark so it is recognisably the same logo
const K_SIZE = TILE * 0.78;    // larger than the wordmark's 0.64 so the K stays bold and legible at 110 px
const RING_R = 470;            // lilac ring sits in the outer band, clear of the circle crop edge (540) and outside the safe zone
const RING_W = 14;             // thick enough to survive downscale to 110 px (about 1.4 px) yet subtle against the tile

// Why: the highlight cover is 1080x1920 but Instagram shows only a circle around the middle, so the icon lives in a 600 px circle centred on the frame.
const HL_W = 1080, HL_H = 1920;
const HL_CIRCLE = 600;
const ICON = 340;              // icon box inside the 600 px circle: large enough to read at highlight size, with ~130 px padding on each side
const STROKE = 1.5;            // in a 24-unit icon viewBox; scales to ~19 px at 300 px, one consistent stroke weight across all three icons
const HL_RING = 8;             // thin ring: the circle is a guide, not the subject

// Why: simple line icons on the standard 24x24 grid with round caps/joins, so the three read as one family.
const ICONS = {
  reels: '<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/>',   // play triangle
  news: '<path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12z"/>',                                                // bolt
  interview: '<path d="M6.5 3.5h11a1 1 0 0 1 1 1v16.2a.5.5 0 0 1-.8.4L12 16.4l-5.7 4.7a.5.5 0 0 1-.8-.4V4.5a1 1 0 0 1 1-1z"/>', // bookmark
};

const fontFace = `@font-face{font-family:"Instrument Sans";src:url(data:font/woff2;base64,${fontB64}) format("woff2");font-weight:400 700}`;

// Why: one HTML template per image keeps the render deterministic (no network, no external files).
const avatarHtml = `<style>${fontFace}*{margin:0;box-sizing:border-box}html,body{width:${AVATAR}px;height:${AVATAR}px;background:${PAGE};overflow:hidden}
.ring{position:absolute;left:${540 - RING_R}px;top:${540 - RING_R}px;width:${RING_R * 2}px;height:${RING_R * 2}px;border-radius:50%;border:${RING_W}px solid ${LILAC};opacity:.55}
.halo{position:absolute;left:${540 - 400}px;top:${540 - 400}px;width:800px;height:800px;border-radius:50%;background:radial-gradient(circle,${PERI_DK} 0%,${PAGE} 70%)}
.tile{position:absolute;left:${540 - TILE / 2}px;top:${540 - TILE / 2}px;width:${TILE}px;height:${TILE}px;border-radius:${TILE_RADIUS}px;background:${LIGHT};color:${LIGHT_INK};display:flex;align-items:center;justify-content:center;font:700 ${K_SIZE}px/1 "Instrument Sans";padding-bottom:${TILE * 0.03}px}
</style><div class="halo"></div><div class="ring"></div><div class="tile">K</div>`;

const iconSvg = (key) => `<svg width="${ICON}" height="${ICON}" viewBox="0 0 24 24" fill="none" stroke="${LILAC}" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round">${ICONS[key]}</svg>`;
const highlightHtml = (key) => `<style>*{margin:0;box-sizing:border-box}html,body{width:${HL_W}px;height:${HL_H}px;background:${PAGE};overflow:hidden}
.c{position:absolute;left:${(HL_W - HL_CIRCLE) / 2}px;top:${(HL_H - HL_CIRCLE) / 2}px;width:${HL_CIRCLE}px;height:${HL_CIRCLE}px;border-radius:50%;background:${CARD};border:${HL_RING}px solid ${PERI};display:flex;align-items:center;justify-content:center}
</style><div class="c">${iconSvg(key)}</div>`;

(async () => {
  const browser = await chromium.launch();
  // Why: a fixed device scale of 1 makes the PNG pixel size exactly match the spec'd 1080 px dimensions.
  const shot = async (html, w, h, out) => {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready); // Why: the screenshot must wait for the embedded font or the K falls back to a system face
    await page.screenshot({ path: path.join(__dirname, out) });
    await page.close();
  };
  await shot(avatarHtml, AVATAR, AVATAR, 'avatar.png');
  await shot(highlightHtml('reels'), HL_W, HL_H, 'highlight-reels.png');
  await shot(highlightHtml('news'), HL_W, HL_H, 'highlight-news.png');
  await shot(highlightHtml('interview'), HL_W, HL_H, 'highlight-interview.png');

  // Why: Instagram shows the avatar as a ~110 px circle; checking the real downscale catches a monogram that only works big.
  const img = 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'avatar.png')).toString('base64');
  await shot(`<style>*{margin:0}html,body{width:110px;height:110px;background:#fff;overflow:hidden}img{width:110px;height:110px;border-radius:50%;display:block}</style><img src="${img}">`, 110, 110, 'avatar-preview-110.png');
  await browser.close();
})();

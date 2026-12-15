// Renders slides.html to slides/01.png ... 07.png (1080x1350) and audits them.
// Usage: NODE_PATH=$(npm root -g) node render.js
// Why a script: the slides are plain HTML + SVG, so a re-render after any wording change is one command and the PNGs
// can never drift from the source.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

// Slide size is Instagram's tallest feed ratio (4:5); margin is the brief's safe margin on every side.
const W = 1080, H = 1350, MARGIN = 80;
// Text-size floors from the brief: body >= 40 px, headings >= 72 px; the budget is about 25 words per slide.
const MIN_BODY_PX = 40, MIN_H1_PX = 72, MAX_WORDS = 27;

(async () => {
  const outDir = path.join(__dirname, 'slides');
  fs.mkdirSync(outDir, { recursive: true });
  // CHROME_PATH lets CI use an installed Chrome; with none set, Playwright's own Chromium is used.
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await page.goto('file://' + path.join(__dirname, 'slides.html'));
  // Fonts must be loaded before measuring or shooting, or the layout and the PNGs use fallback metrics.
  await page.evaluate(() => document.fonts.ready);

  const ids = await page.$$eval('section.slide', els => els.map(e => e.id));
  let problems = 0;
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    // Audit inside the page: every text node's box must sit inside the margins, no font under the floor, no overflow.
    const report = await page.evaluate(({ id, MARGIN, W, H, MIN_BODY_PX, MIN_H1_PX }) => {
      const sl = document.getElementById(id), sr = sl.getBoundingClientRect(), issues = [];
      let words = 0;
      const els = sl.querySelectorAll('*');
      els.forEach(el => {
        const hasText = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
        if (!hasText) return;
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        // SVG text reports its font size in user units; scale by the SVG's rendered size to get real pixels.
        let fs = parseFloat(cs.fontSize);
        const svg = el.ownerSVGElement;
        if (svg) fs *= svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
        const txt = el.textContent.trim();
        const isChipOrNum = el.classList.contains('chip') || el.classList.contains('num');
        // Only prose counts toward the ~25-word budget (hook, body, payoff, note, cards); diagram labels and chrome do not.
        if (!svg && !isChipOrNum && !el.closest('.foot, .step, .route, .addr, .mark')) words += [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ').split(/\s+/).filter(Boolean).length;
        const x0 = r.left - sr.left, x1 = r.right - sr.left, y0 = r.top - sr.top, y1 = r.bottom - sr.top;
        if (x0 < MARGIN - 1 || x1 > W - MARGIN + 1 || y0 < MARGIN - 1 || y1 > H - MARGIN + 1)
          issues.push(`outside 80px margins (${Math.round(x0)},${Math.round(y0)})-(${Math.round(x1)},${Math.round(y1)}): "${txt.slice(0, 40)}"`);
        const floor = el.tagName.toLowerCase() === 'h1' ? MIN_H1_PX : MIN_BODY_PX;
        if (fs < floor - 0.5 && !el.classList.contains('chip')) issues.push(`font ${fs.toFixed(0)}px < ${floor}px: "${txt.slice(0, 40)}"`);
      });
      if (sl.scrollHeight > sl.clientHeight + 1) issues.push('content overflows the slide');
      return { issues, words };
    }, { id, MARGIN, W, H, MIN_BODY_PX, MIN_H1_PX });
    const n = String(i + 1).padStart(2, '0');
    if (report.words > MAX_WORDS) report.issues.push(`${report.words} words (budget ~25)`);
    console.log(`${n} ${id}: ${report.words} words${report.issues.length ? '\n   - ' + report.issues.join('\n   - ') : ' ok'}`);
    problems += report.issues.length;
    const el = await page.$('#' + id);
    await el.screenshot({ path: path.join(outDir, `${n}.png`) });
  }
  await browser.close();
  console.log(problems ? `${problems} problem(s)` : 'all slides pass the audit');
  process.exit(problems ? 1 : 0);
})();

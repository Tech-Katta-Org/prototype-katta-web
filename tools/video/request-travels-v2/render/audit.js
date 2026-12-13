// node audit.js [step]   sweeps the whole video and lists text that leaves the frame, is under 28 px, runs into the caption or overlaps other text
// Why: "nothing overlaps and no text runs off the frame" is the rule, and a sweep every few frames finds what a few stills miss.
const { chromium } = (() => { try { return require('playwright-core'); } catch (e) { return require('playwright'); } })();
const path = require('path'), fs = require('fs');
const TL = JSON.parse(fs.readFileSync(path.join(__dirname, 'timeline.json'), 'utf8'));
(async () => {
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: process.env.CHROME_CHANNEL || 'chrome' });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', e => console.error('[pageerror]', e.message));
  await p.goto('file://' + path.join(__dirname, 'index.html'));
  await p.waitForFunction(() => window.__ready || window.__err, null, { timeout: 60000 });
  const step = +(process.argv[2] || .25), seen = new Map();
  for (let t = 0; t < TL.totalSec; t += step) {
    const bad = await p.evaluate(t => { window.seek(t); return window.audit(); }, t);
    for (const m of bad) { const e = seen.get(m) || { a: t, b: t }; e.b = t; seen.set(m, e); }
  }
  const sc = t => TL.scenes.find(s => t >= s.start && t < s.end)?.id.slice(0, 3);
  for (const [m, e] of seen) console.log(`${e.a.toFixed(2)}-${e.b.toFixed(2)} (${sc(e.a)})  ${m}`);
  console.log('audit done:', seen.size, 'issues'); await b.close();
})();

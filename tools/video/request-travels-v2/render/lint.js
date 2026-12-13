// node lint.js   lists the main elements on screen over time, per scene; EMPTY means nothing but the bar is on screen
// Why: a dead moment (nothing new, nothing moving) is the commonest flaw in a narrated video, and this finds it without watching.
const { chromium } = (() => { try { return require('playwright-core'); } catch (e) { return require('playwright'); } })();
const path = require('path');
(async () => {
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: process.env.CHROME_CHANNEL || 'chrome' });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', e => console.error('[pageerror]', e.message));
  await p.goto('file://' + path.join(__dirname, 'index.html'));
  await p.waitForFunction(() => window.__ready || window.__err, null, { timeout: 60000 });
  const r = await p.evaluate(() => window.lint());
  let id = '';
  for (const [s, a, c, k] of r) { if (s !== id) { console.log('== ' + s); id = s; } const n = k ? k.split('|').length : 0; console.log((n === 0 ? '  EMPTY ' : '        ') + a.toFixed(2) + '-' + c.toFixed(2) + '  ' + (k || '-')); }
  await b.close();
})();

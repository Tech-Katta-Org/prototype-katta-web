const { chromium } = require('playwright'); const path = require('path');
const ids = process.argv.slice(2); let failed = 0;
(async () => { const b = await chromium.launch();
  for (const id of ids) { const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
    p.on('pageerror', e => { console.error('[pageerror]', id, e.message); failed++; });
    await p.goto('file://' + path.join(__dirname, 'index.html') + '?scene=' + id);
    await p.waitForFunction(() => window.__ready || window.__err, null, { timeout: 30000 });
    const err = await p.evaluate(() => window.__err); if (err) { console.log('== ' + id + '\n  ERROR ' + err.split('\n')[0]); failed++; await p.close(); continue; }
    const r = await p.evaluate(() => window.lint());
    console.log('== ' + id); for (const [a, c, k] of r) { const n = k ? k.split('|').length : 0; console.log((n === 0 ? '  EMPTY ' : n > 1 ? '  MULTI ' : '        ') + a.toFixed(2) + '-' + c.toFixed(2) + '  ' + (k || '-')); }
    await p.close(); }
  await b.close(); if (failed) process.exit(1); })();

// quick look at the figures: node figtest.js id1,id2 t outPrefix
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ids = process.argv[2].split(','), ts = process.argv[3].split(',').map(Number), out = process.argv[4];
const figsFile = path.join(__dirname, 'src/figs.json');
if (!fs.existsSync(figsFile)) { console.error('no render/src/figs.json: run node render/build_figs.mjs first'); process.exit(1); }
const figs = JSON.parse(fs.readFileSync(figsFile, 'utf8'));
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const css = fs.readFileSync(path.join(__dirname, 'common.css'), 'utf8').replace(/url\("fonts/g, `url("file://${__dirname}/fonts`);
  for (const id of ids) for (const t of ts) {
    const f = figs[id];
    const w = 1700;
    await p.setContent(`<style>${css}</style><div id="stage"><div class="card" style="left:80px;top:60px;width:1760px;padding:30px"><div class="fig" style="width:1700px">${f.svg}</div></div></div>`);
    await p.evaluate((t) => { const s = document.querySelector('svg'); s.pauseAnimations(); s.setCurrentTime(t); }, t);
    await p.waitForTimeout(100);
    await p.screenshot({ path: `${out}-${id}-${t}.png` });
  }
  await b.close();
})();

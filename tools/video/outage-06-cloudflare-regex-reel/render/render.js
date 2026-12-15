// node render.js --png 0,3.4,6      sample frames (seconds) to out/samples/*.png
// node render.js --cover            out/cover.png (1080x1920, hook frame, no captions)
// node render.js --audit            safe-area / text-size audit over the whole timeline
// node render.js --lint            which main graphics are on screen over time (an EMPTY line is a dead moment)
// node render.js --video [--jobs 4] the silent video out/video-noaudio.mp4 (frames rendered in parallel segments)
// Playwright comes from the environment (NODE_PATH); CHROME_PATH or CHROME_CHANNEL picks a browser already installed,
// and with neither the Chromium that Playwright installed is used (what CI has).
const { chromium } = (() => { try { return require('playwright'); } catch (e) { return require('playwright-core'); } })();
const fs = require('fs'), path = require('path'), cp = require('child_process');
const V = path.resolve(__dirname, '..');
const TL = JSON.parse(fs.readFileSync(path.join(__dirname, 'timeline.json'), 'utf8'));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };

// opens the page in a browser and waits until the scene is ready (or reports the page's error)
async function open(query = '') {
  // Why: the same file runs on a laptop (an installed Chrome) and in CI (Playwright's own Chromium).
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {});
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.error('[pageerror]', e.message));
  p.on('console', m => { if (m.type() === 'error') console.error('[console]', m.text()); });
  await p.goto('file://' + path.join(__dirname, 'index.html') + query);
  await p.waitForFunction(() => window.__ready || window.__err, null, { timeout: 30000 });
  const err = await p.evaluate(() => window.__err); if (err) throw new Error(err);
  return { b, p };
}

// one browser draws frames f0 to f1 and pipes them to ffmpeg: several of these run at once, then the parts are joined
async function segment(f0, f1, outf) {
  const ff = cp.spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-',
    '-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30', '-g', '30', '-movflags', '+faststart', outf], { stdio: ['pipe', 'inherit', 'inherit'] });
  const { b, p } = await open();
  for (let f = f0; f < f1; f++) {
    await p.evaluate(t => window.seek(t), f / 30);
    const buf = await p.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); const code = await new Promise(r => ff.on('close', r)); await b.close();
  if (code !== 0) throw new Error(`ffmpeg exited ${code} for ${outf}`);
}

(async () => {
  if (args.includes('--segment')) { await segment(+opt('--segment'), +opt('--to'), opt('--out')); return; }
  if (args.includes('--png')) {
    const out = opt('--out', path.join(V, 'out/samples')); fs.mkdirSync(out, { recursive: true });
    const { b, p } = await open();
    for (const t of opt('--png').split(',').map(Number)) { await p.evaluate(t => window.seek(t), t); await p.screenshot({ path: path.join(out, `t${t.toFixed(1).padStart(5, '0')}.png`) }); }
    await b.close(); return;
  }
  if (args.includes('--cover')) {
    fs.mkdirSync(path.join(V, 'out'), { recursive: true });
    // Why: v3 reels have the hook, chip and stopwatch fully on at frame 0, so the cover IS frame 0 (no cover layout, no later time)
    const { b, p } = await open();
    await p.evaluate(() => window.seek(0)); await p.screenshot({ path: path.join(V, 'out/cover.png') }); await b.close(); return;
  }
  if (args.includes('--lint')) {
    const { b, p } = await open();
    console.log((await p.evaluate(() => window.lint(.1))).map(r => r.join('  ')).join('\n'));
    await b.close(); return;
  }
  if (args.includes('--audit')) {
    const { b, p } = await open();
    const res = await p.evaluate(() => window.audit(0, window.S.TOTAL, .1));
    console.log(res.length ? res.join('\n') : 'audit clean: all visible text is inside x 60-1020, y 250-1480 and at least 48 px');
    await b.close(); return;
  }
  // video: split the frames over parallel browsers, then join the segments without re-encoding
  const jobs = +opt('--jobs', 4), n = TL.frames, per = Math.ceil(n / jobs), tmp = path.join(V, 'out/seg'); fs.mkdirSync(tmp, { recursive: true });
  const t0 = Date.now(), parts = Array.from({ length: jobs }, (_, j) => path.join(tmp, `seg${j}.mp4`));
  await Promise.all(Array.from({ length: jobs }, (_, j) => new Promise((res, rej) => {
    const f0 = j * per, f1 = Math.min(n, f0 + per);
    cp.spawn('node', [__filename, '--segment', f0, '--to', f1, '--out', parts[j]], { stdio: 'inherit' })
      .on('error', rej).on('close', (c, sig) => c !== 0 || sig ? rej(new Error('segment ' + j + ' failed')) : res());
  })));
  fs.writeFileSync(path.join(tmp, 'list.txt'), parts.map(f => `file '${f}'`).join('\n'));
  cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), '-c', 'copy', path.join(V, 'out/video-noaudio.mp4')]);
  console.log('video done', ((Date.now() - t0) / 1000).toFixed(0) + 's');
})().catch(e => { console.error(e); process.exit(1); });

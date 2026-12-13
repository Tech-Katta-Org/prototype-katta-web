// node render.js --png 3,10,20 [--scene s03] [--out dir]    sample frames to PNG (seconds from the start of the video,
//                                                           or from the start of the scene with --scene)
// node render.js --all [--jobs 4] [--from s] [--to s] [--low] render the video in parts, one browser each -> out/seg/
// Why parts: every frame is a pure function of time, so browsers can draw different stretches at once and the
// pieces join exactly.
const fs = require('fs'), path = require('path'), cp = require('child_process');
// Playwright comes from the environment (NODE_PATH); CHROME_PATH or CHROME_CHANNEL picks a browser already installed
const { chromium } = (() => { try { return require('playwright-core'); } catch (e) { return require('playwright'); } })();
const V = path.resolve(__dirname, '..');
const TL = JSON.parse(fs.readFileSync(path.join(__dirname, 'timeline.json'), 'utf8'));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const LOW = args.includes('--low');       // a half-size pass to check timing and layout quickly
const FPS = TL.fps;

async function open() {
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: process.env.CHROME_CHANNEL || 'chrome' });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: LOW ? .5 : 1 });
  p.on('pageerror', e => console.error('[pageerror]', e.message));
  p.on('console', m => { if (m.type() === 'error') console.error('[console]', m.text()); });
  await p.goto('file://' + path.join(__dirname, 'index.html'));
  await p.waitForFunction(() => window.__ready || window.__err, null, { timeout: 60000 });
  const err = await p.evaluate(() => window.__err); if (err) throw new Error(err);
  return { b, p };
}

async function png(ts, outDir, sceneId) {
  fs.mkdirSync(outDir, { recursive: true });
  const base = sceneId ? TL.scenes.find(s => s.id.startsWith(sceneId)).start : 0, tag = sceneId ? sceneId : 'v';
  const { b, p } = await open();
  for (const t of ts) { await p.evaluate(t => window.seek(t), base + t); await p.screenshot({ path: path.join(outDir, `${tag}_${(base + t).toFixed(2).replace('.', 'p')}.png`) }); }
  await b.close();
}

// one part: frames [f0, f1) drawn and piped to ffmpeg as an MPEG-TS file (joins by plain copy, no re-encode)
async function part(i, f0, f1) {
  const dir = path.join(V, 'out', LOW ? 'seg-low' : 'seg'); fs.mkdirSync(dir, { recursive: true });
  const outf = path.join(dir, `seg${String(i).padStart(3, '0')}.ts`);
  const ff = cp.spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', LOW ? '23' : '17', '-g', '30', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-r', String(FPS), '-f', 'mpegts', outf], { stdio: ['pipe', 'inherit', 'inherit'] });
  const { b, p } = await open(), t0 = Date.now();
  for (let f = f0; f < f1; f++) {
    await p.evaluate(t => window.seek(t), f / FPS);
    const buf = await p.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if ((f - f0) % 300 === 0) console.log(`part ${i}: ${f - f0} / ${f1 - f0} frames, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  ff.stdin.end(); const code = await new Promise(r => ff.on('close', r)); await b.close();
  if (code !== 0) throw new Error(`part ${i}: ffmpeg exited with ${code}`);
  console.log(`part ${i} done: ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

(async () => {
  if (args[0] === '--all') {
    const total = TL.totalFrames, per = +opt('--per', 450), jobs = +opt('--jobs', 4), n = Math.ceil(total / per);
    let next = 0; const t0 = Date.now(), failed = [];
    // children run this file again with --part, so a crashed browser fails one part and is reported
    await Promise.all(Array.from({ length: jobs }, async () => {
      while (next < n) {
        const i = next++;
        await new Promise(res => cp.spawn('node', [__filename, '--part', String(i), String(i * per), String(Math.min(total, (i + 1) * per))].concat(LOW ? ['--low'] : []), { stdio: 'inherit' })
          .on('error', () => { failed.push(i); res(); }).on('close', (c, sig) => { if (c !== 0 || sig) { console.error('FAILED part', i, sig || c); failed.push(i); } res(); }));
      }
    }));
    console.log('all done', ((Date.now() - t0) / 1000).toFixed(0) + 's', n, 'parts');
    // a failed part must stop the build: compose.py would otherwise join a missing stretch
    if (failed.length) { console.error('failed parts:', failed.join(' ')); process.exit(1); }
    return;
  }
  if (args[0] === '--part') return part(+args[1], +args[2], +args[3]);
  if (args.includes('--png')) return png(opt('--png').split(',').map(Number), opt('--out', path.join(V, 'out/samples')), opt('--scene'));
  console.error('usage: see the top of this file'); process.exit(2);
})().catch(e => { console.error(e); process.exit(1); });

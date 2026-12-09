// node render.js --png 0,3.4,6      sample frames (seconds) to out/samples/*.png
// node render.js --cover            out/cover.png (1080x1920, hook frame, no captions)
// node render.js --audit            safe-area / text-size audit over the whole timeline
// node render.js --video [--jobs 4] the silent video out/video-noaudio.mp4 (frames rendered in parallel segments)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), cp = require('child_process');
const V = path.resolve(__dirname, '..');
const TL = JSON.parse(fs.readFileSync(path.join(__dirname, 'timeline.json'), 'utf8'));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
// the default scene is scenes/steps.js (files have no suffix); --scene <name> renders another scene file with a -<name> suffix
const SCENE = opt('--scene', 'steps'), SUF = SCENE === 'steps' ? '' : '-' + SCENE;
if (!SCENE || SCENE.startsWith('-')) { console.error('--scene needs a name, e.g. --scene steps'); process.exit(1); }

async function open(query = '') {
  query = (query ? query + '&' : '?') + 'scene=' + SCENE;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.error('[pageerror]', e.message));
  p.on('console', m => { if (m.type() === 'error') console.error('[console]', m.text()); });
  await p.goto('file://' + path.join(__dirname, 'index.html') + query);
  await p.waitForFunction(() => window.__ready || window.__err, null, { timeout: 30000 });
  const err = await p.evaluate(() => window.__err); if (err) throw new Error(err);
  return { b, p };
}

async function segment(f0, f1, outf) {
  const ff = cp.spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30', '-g', '30', '-movflags', '+faststart', outf], { stdio: ['pipe', 'inherit', 'inherit'] });
  const { b, p } = await open();
  for (let f = f0; f < f1; f++) {
    await p.evaluate(t => window.seek(t), f / 30);
    const buf = await p.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); const code = await new Promise(r => { ff.on('error', () => r(-1)); ff.on('close', (c, sig) => r(sig ? -1 : c)); }); await b.close();
  if (code !== 0) throw new Error(`ffmpeg exited ${code} for ${outf}`);
}

(async () => {
  if (args.includes('--segment')) { await segment(+opt('--segment'), +opt('--to'), opt('--out')); return; }
  if (args.includes('--png')) {
    const out = opt('--out', path.join(V, `out/samples${SUF}`)); fs.mkdirSync(out, { recursive: true });
    const { b, p } = await open();
    for (const t of opt('--png').split(',').map(Number)) { await p.evaluate(t => window.seek(t), t); await p.screenshot({ path: path.join(out, `t${t.toFixed(1).padStart(5, '0')}.png`) }); }
    await b.close(); return;
  }
  if (args.includes('--cover')) {
    fs.mkdirSync(path.join(V, 'out'), { recursive: true });
    const { b, p } = await open('?cover=1');
    await p.evaluate(() => window.seek(1.9)); await p.screenshot({ path: path.join(V, `out/cover${SUF}.png`) }); await b.close(); return;
  }
  if (args.includes('--audit')) {
    const { b, p } = await open();
    const res = await p.evaluate(() => window.audit(0, window.S.TOTAL, .1));
    console.log(res.length ? res.join('\n') : 'audit clean: all visible text is inside x 60-1020, y 250-1480 and at least 40 px');
    await b.close(); return;
  }
  // video: split the frames over parallel browsers, then join the segments without re-encoding
  const jobs = +opt('--jobs', 4), n = TL.frames, per = Math.ceil(n / jobs), tmp = path.join(V, `out/seg${SUF}`); fs.mkdirSync(tmp, { recursive: true });
  const t0 = Date.now(), parts = Array.from({ length: jobs }, (_, j) => path.join(tmp, `seg${j}.mp4`));
  await Promise.all(Array.from({ length: jobs }, (_, j) => new Promise((res, rej) => {
    const f0 = j * per, f1 = Math.min(n, f0 + per);
    cp.spawn('node', [__filename, '--scene', SCENE, '--segment', f0, '--to', f1, '--out', parts[j]], { stdio: 'inherit' })
      .on('error', rej).on('close', (c, sig) => c !== 0 || sig ? rej(new Error('segment ' + j + ' failed')) : res());
  })));
  fs.writeFileSync(path.join(tmp, 'list.txt'), parts.map(f => `file '${f}'`).join('\n'));
  // parts are joined in index order (never sorted as text); execFileSync throws, so a non-zero ffmpeg exit fails the render
  cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), '-c', 'copy', path.join(V, `out/video-noaudio${SUF}.mp4`)]);
  console.log('video done', ((Date.now() - t0) / 1000).toFixed(0) + 's');
})().catch(e => { console.error(e); process.exit(1); });

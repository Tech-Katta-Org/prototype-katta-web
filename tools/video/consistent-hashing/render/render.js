// node render.js sNN-xxx --png 2,5,9 [--out dir]        sample frames (scene seconds) to PNG
// node render.js sNN-xxx --video                         scene video -> out/scenes/<id>.mp4
// node render.js --all [ids...] [--jobs 4]               all (or the listed) scenes in parallel
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), cp = require('child_process');
const V = path.resolve(__dirname, '..');
const TL = JSON.parse(fs.readFileSync(path.join(__dirname, 'timeline.json'), 'utf8'));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };

async function open(id) {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.error('[pageerror]', id, e.message));
  p.on('console', m => { if (m.type() === 'error') console.error('[console]', id, m.text()); });
  await p.goto('file://' + path.join(__dirname, 'index.html') + '?scene=' + id);
  await p.waitForFunction(() => window.__ready || window.__err, null, { timeout: 30000 });
  const err = await p.evaluate(() => window.__err); if (err) throw new Error(id + ': ' + err);
  return { b, p };
}

async function png(id, ts, outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  const { b, p } = await open(id);
  for (const t of ts) { await p.evaluate(t => window.seek(t), t); await p.screenshot({ path: path.join(outDir, `${id}_${String(t).replace('.', 'p')}.png`) }); }
  await b.close();
}

async function video(id) {
  const sc = TL.scenes.find(s => s.id === id);
  fs.mkdirSync(path.join(V, 'out/scenes'), { recursive: true });
  const outf = path.join(V, 'out/scenes', id + '.mp4');
  const ff = cp.spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '13', '-pix_fmt', 'yuv420p', '-r', '30', outf], { stdio: ['pipe', 'inherit', 'inherit'] });
  const { b, p } = await open(id);
  const t0 = Date.now();
  for (let f = 0; f < sc.frames; f++) {
    await p.evaluate(t => window.seek(t), f / 30);
    const buf = await p.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 300 === 0) console.log(id, f, '/', sc.frames, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
  ff.stdin.end(); const code = await new Promise(r => { ff.on('error', () => r(-1)); ff.on('close', (c, sig) => r(sig ? -1 : c)); }); await b.close();
  if (code !== 0) throw new Error(id + ': ffmpeg exited with ' + code);
  console.log(id, 'done', ((Date.now() - t0) / 1000).toFixed(0) + 's');
}

(async () => {
  if (args[0] === '--all') {
    const ids = args.slice(1).filter(a => /^s\d\d/.test(a)); const list = ids.length ? ids : TL.scenes.map(s => s.id);
    list.sort((a, b) => TL.scenes.find(s => s.id === b).frames - TL.scenes.find(s => s.id === a).frames);
    const jobs = +opt('--jobs', 4); let next = 0; const t0 = Date.now(); const failed = [];
    await Promise.all(Array.from({ length: jobs }, async () => {
      while (next < list.length) {
        const id = list[next++];
        await new Promise(res => cp.spawn('node', [__filename, id, '--video'], { stdio: 'inherit' }).on('error', () => { failed.push(id); res(); }).on('close', (c, sig) => { if (c !== 0 || sig) { console.error('FAILED', id, sig || c); failed.push(id); } res(); }));
      }
    }));
    console.log('all done', ((Date.now() - t0) / 1000).toFixed(0) + 's');
    // a failed chapter must stop the build: compose.py would otherwise join a stale or missing clip
    if (failed.length) { console.error('failed chapters:', failed.join(' ')); process.exit(1); }
    return;
  }
  const id = args[0];
  if (args.includes('--png')) await png(id, opt('--png').split(',').map(Number), opt('--out', path.join(V, 'out/samples')));
  else await video(id);
})().catch(e => { console.error(e); process.exit(1); });

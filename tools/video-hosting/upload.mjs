// Upload a packaged video (package.sh) to video.katta.cc (README.md):
//   UPLOAD_TOKEN_FILE=<file holding the token> node tools/video-hosting/upload.mjs <dir> <slug> <free|paid> "<title>"
//       [--kind video|reel] [--draft] [--voice stand-in|real|none] [--source "<repo #PR or branch>"] [--length m:ss]
// The options go into meta.json for the library page at video.katta.cc/ (README.md); the length is computed from the
// playlist when not given, and `uploaded` is today's date.
// The token is read from the file, never from the command line, and never printed. meta.json goes last,
// so a video only becomes playable once every file is there.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const positional = [], opt = {};
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--draft') opt.draft = true;
  else if (['--kind', '--voice', '--source', '--length'].includes(args[i])) opt[args[i].slice(2)] = args[++i];
  else if (args[i].startsWith('--')) { console.error('unknown option', args[i]); process.exit(2); }
  else positional.push(args[i]);
}
const [dir, slug, access, title] = positional;
const base = process.env.VIDEO_BASE || 'https://video.katta.cc';
if (!dir || !/^[a-z0-9][a-z0-9-]{0,80}$/.test(slug || '') || !['free', 'paid'].includes(access) || !title) {
  console.error('usage: UPLOAD_TOKEN_FILE=<file> node upload.mjs <dir> <slug> <free|paid> "<title>" [--kind video|reel] [--draft] [--voice stand-in|real|none] [--source "<text>"] [--length m:ss]');
  process.exit(2);
}
if ((opt.kind !== undefined && !['video', 'reel'].includes(opt.kind)) || (opt.voice !== undefined && !['stand-in', 'real', 'none'].includes(opt.voice))
  || (opt.length !== undefined && !/^\d{1,3}:\d{2}$/.test(opt.length)) || positional.length !== 4) {
  console.error('bad option value: --kind video|reel, --voice stand-in|real|none, --length m:ss'); process.exit(2);
}
const token = readFileSync(process.env.UPLOAD_KEY_FILE || process.env.UPLOAD_TOKEN_FILE || '', 'utf8').trim();
const files = readdirSync(dir).filter((f) => /\.(m3u8|ts|jpg|vtt)$/.test(f)).sort();
if (!files.includes('master.m3u8')) { console.error('no master.m3u8 in', dir); process.exit(1); }

async function put(name, body) {
  for (let attempt = 1; ; attempt++) {
    let status;
    try {
      const r = await fetch(`${base}/_upload/videos/${slug}/${name}`, { method: 'PUT', headers: process.env.UPLOAD_KEY_FILE ? { 'x-upload-key': token } : { 'x-upload-token': token }, body });
      if (r.ok) return;
      status = r.status;
    } catch (e) { status = e.cause?.code || e.message; } // a dropped connection is retried like a 5xx
    const retryable = typeof status !== 'number' || status >= 500 || status === 429; // network errors, 5xx, 429
    if (!retryable || attempt >= 4) throw new Error(`${name}: ${status}`);
    await new Promise((s) => setTimeout(s, 1000 * 2 ** attempt));
  }
}

let done = 0;
const queue = [...files];
await Promise.all(Array.from({ length: 6 }, async () => {
  while (queue.length) { const f = queue.shift(); await put(f, readFileSync(join(dir, f))); done++; }
}));
// the length: the sum of the first rendition's segment durations, as m:ss
let length = opt.length;
if (!length) {
  const secs = [...readFileSync(join(dir, 'r0.m3u8'), 'utf8').matchAll(/^#EXTINF:([\d.]+)/gm)].reduce((t, m) => t + Number(m[1]), 0);
  const n = Math.round(secs);
  length = `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
}
const meta = {
  title, access, ...(files.includes('captions.vtt') ? { captions: true } : {}),
  ...(opt.kind ? { kind: opt.kind } : {}), ...(opt.draft ? { draft: true } : {}), ...(opt.voice ? { voice: opt.voice } : {}),
  ...(opt.source ? { source: opt.source } : {}), length, uploaded: new Date().toISOString().slice(0, 10),
};
await put('meta.json', JSON.stringify(meta));
console.log(`uploaded ${done} files and meta.json: ${base}/watch/${slug}`);

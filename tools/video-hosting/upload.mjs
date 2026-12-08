// Upload a packaged video (package.sh) to video.katta.cc (README.md):
//   UPLOAD_TOKEN_FILE=<file holding the token> node tools/video-hosting/upload.mjs <dir> <slug> <free|paid> "<title>"
// The token is read from the file, never from the command line, and never printed. meta.json goes last,
// so a video only becomes playable once every file is there.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const [dir, slug, access, title] = process.argv.slice(2);
const base = process.env.VIDEO_BASE || 'https://video.katta.cc';
if (!dir || !/^[a-z0-9][a-z0-9-]{0,80}$/.test(slug || '') || !['free', 'paid'].includes(access) || !title) {
  console.error('usage: UPLOAD_TOKEN_FILE=<file> node upload.mjs <dir> <slug> <free|paid> "<title>"');
  process.exit(2);
}
const token = readFileSync(process.env.UPLOAD_TOKEN_FILE || '', 'utf8').trim();
const files = readdirSync(dir).filter((f) => /\.(m3u8|ts|jpg|vtt)$/.test(f)).sort();
if (!files.includes('master.m3u8')) { console.error('no master.m3u8 in', dir); process.exit(1); }

async function put(name, body) {
  for (let attempt = 1; ; attempt++) {
    let status;
    try {
      const r = await fetch(`${base}/_upload/videos/${slug}/${name}`, { method: 'PUT', headers: { 'x-upload-token': token }, body });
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
await put('meta.json', JSON.stringify({ title, access, ...(files.includes('captions.vtt') ? { captions: true } : {}) }));
console.log(`uploaded ${done} files and meta.json: ${base}/watch/${slug}`);

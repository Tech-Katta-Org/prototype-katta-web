// Upload a packaged stand-in draft (ci_render_one.sh) with the session upload key (env UPLOAD_KEY, header x-upload-key):
//   node upload_draft.mjs HLSDIR SLUG TITLE KIND ORIGIN LENGTH
// Files first, meta.json last, so the draft is only listed once every file is there.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const [dir, slug, title, kind, origin, length] = process.argv.slice(2);
const key = (process.env.UPLOAD_KEY || '').trim();
const base = 'https://video.katta.cc';
if (!key || !/^[a-z0-9][a-z0-9-]{0,80}$/.test(slug || '') || !title) { console.error('usage: UPLOAD_KEY=... node upload_draft.mjs HLSDIR SLUG TITLE KIND ORIGIN LENGTH'); process.exit(2); }
const files = readdirSync(dir).filter((f) => /\.(m3u8|ts|jpg|vtt)$/.test(f)).sort();
if (!files.includes('master.m3u8')) { console.error('no master.m3u8 in', dir); process.exit(1); }

async function put(name, body) {
  for (let a = 1; ; a++) {
    let s;
    try {
      const r = await fetch(`${base}/_upload/videos/${slug}/${name}`, { method: 'PUT', headers: { 'x-upload-key': key }, body });
      if (r.ok) return;
      s = r.status;
    } catch (e) { s = e.message; }
    if (s === 403) throw new Error('403: the upload key was not accepted');
    if (a >= 4) throw new Error(`${name}: ${s}`);
    await new Promise((r) => setTimeout(r, 1000 * 2 ** a));
  }
}
const q = [...files];
await Promise.all(Array.from({ length: 6 }, async () => { while (q.length) { const f = q.shift(); await put(f, readFileSync(join(dir, f))); } }));
const meta = { title, access: 'free', ...(files.includes('captions.vtt') ? { captions: true } : {}), kind, draft: true, voice: 'stand-in', source: origin, length, uploaded: new Date().toISOString().slice(0, 10) };
await put('meta.json', JSON.stringify(meta));
console.log(`uploaded ${files.length} files and meta.json: ${base}/watch/${slug}`);

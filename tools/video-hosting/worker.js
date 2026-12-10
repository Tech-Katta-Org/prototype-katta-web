// video.katta.cc: the article videos, streamed from the R2 bucket `katta-videos` (README.md beside this file).
//
//   GET /                         the library: every video and reel in the bucket, newest first (owner, 2026-12-10)
//   GET /watch/<slug>             the player page (embeddable in an iframe); paid videos need ?t=<token>
//   GET /v/<slug>/<file>          the stream: master.m3u8, the renditions' playlists and segments, poster.jpg
//   PUT /_upload/<key>            uploads, only with the upload token (its SHA-256 is UPLOAD_TOKEN_SHA256)
//
// Every video has `videos/<slug>/meta.json` in the bucket: {"title": "...", "access": "free" | "paid", "captions": true?,
// and for the library: "kind": "video" | "reel", "draft": true, "voice": "stand-in" | "real" | "none", "source": "<repo #PR>",
// "length": "m:ss", "uploaded": "YYYY-MM-DD"}
// (captions: the folder has captions.vtt, English, offered by the player but off until the viewer turns them on: the
// article videos have their captions drawn in, and the track is for screen readers and larger text).
// A video without one is not served. Free videos are cached at the edge for a year (files never change
// in place: a new cut gets a new slug or a new folder). Paid videos need a token that the API signs with
// VIDEO_SIGNING_KEY: "<expiry unix seconds>.<base64url HMAC-SHA256 of '<slug>.<expiry>'>". Until that key
// is set, paid videos are refused.

// only what package.sh makes (MPEG-TS segments, playlists, a poster) and meta.json
const TYPES = { m3u8: 'application/vnd.apple.mpegurl', ts: 'video/mp2t', jpg: 'image/jpeg', vtt: 'text/vtt; charset=utf-8', json: 'application/json' };
const SLUG = /^[a-z0-9][a-z0-9-]{0,80}$/;
const FILE = /^[a-z0-9][a-z0-9_.-]{0,80}$/i;
const HLS_JS = 'https://cdn.jsdelivr.net/npm/hls.js@1.7.4/dist/hls.min.js';
const HLS_SRI = 'sha384-p9vgU/7IYJWd3I4STrtqxqR/2cAQlhIX7D/HrTnIMEjjcUox165b7se7sxmm3zDg';
const enc = new TextEncoder();

const text = (status, body, headers = {}) =>
  new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...headers } });

const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

// constant-time string comparison
function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

// meta.json per video, kept in memory for a minute so a playback doesn't read it once per segment
const metaCache = new Map();
const META_MAX = 500; // made-up slugs must not grow memory without bound
async function metaOf(env, slug) {
  const hit = metaCache.get(slug);
  if (hit && hit.until > Date.now()) return hit.meta;
  metaCache.delete(slug);
  const obj = await env.VIDEOS.get(`videos/${slug}/meta.json`);
  let meta = null;
  if (obj) { try { meta = await obj.json(); } catch { meta = null; } }
  if (meta && meta.access !== 'free' && meta.access !== 'paid') meta = null;
  // a missing video is remembered only briefly, so a fresh upload shows up within seconds everywhere
  if (metaCache.size >= META_MAX) metaCache.delete(metaCache.keys().next().value); // the oldest entry
  metaCache.set(slug, { meta, until: Date.now() + (meta ? 60_000 : 5_000) });
  return meta;
}

// The API issues tokens that outlast the video (README: expiry at least the video's length plus an hour);
// every playlist and segment request is checked against it.
let signingKey = null, signingKeyFor = '';
async function tokenOk(env, slug, token) {
  if (!env.VIDEO_SIGNING_KEY || !token) return false;
  const [exp, sig] = String(token).split('.');
  if (!/^\d{9,11}$/.test(exp || '') || !sig || Number(exp) < Date.now() / 1000) return false;
  if (signingKeyFor !== env.VIDEO_SIGNING_KEY) {
    signingKey = await crypto.subtle.importKey('raw', enc.encode(env.VIDEO_SIGNING_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    signingKeyFor = env.VIDEO_SIGNING_KEY;
  }
  return same(b64url(await crypto.subtle.sign('HMAC', signingKey, enc.encode(`${slug}.${exp}`))), sig);
}

async function upload(request, env, key) {
  // two accepted credentials: the owner's token (x-upload-token) and a session upload key (x-upload-key, owner,
  // 2026-12-10); the Worker holds only their SHA-256s (UPLOAD_TOKEN_SHA256, UPLOAD_KEY_SHA256, plain variables)
  const okFor = async (given, want) => !!(given && want) && same(hex(await crypto.subtle.digest('SHA-256', enc.encode(given))), want.trim().toLowerCase());
  if (!(await okFor(request.headers.get('x-upload-token') || '', env.UPLOAD_TOKEN_SHA256))
    && !(await okFor(request.headers.get('x-upload-key') || '', env.UPLOAD_KEY_SHA256))) return text(403, 'forbidden');
  const [top, slug, file, ...rest] = key.split('/');
  if (top !== 'videos' || !SLUG.test(slug || '') || !FILE.test(file || '') || rest.length) return text(400, 'bad key');
  const ext = key.split('.').pop().toLowerCase();
  if (!TYPES[ext]) return text(400, 'bad type');
  if (!request.headers.get('content-length')) return text(411, 'length required'); // R2 needs a known length
  await env.VIDEOS.put(key, request.body, { httpMetadata: { contentType: TYPES[ext] } });
  if (file === 'meta.json') { metaCache.delete(slug); library = null; }
  return text(201, 'stored');
}

async function stream(request, env, ctx, slug, file) {
  const meta = await metaOf(env, slug);
  if (!meta) return text(404, 'not found');
  const ext = file.split('.').pop().toLowerCase();
  if (!TYPES[ext] || file === 'meta.json') return text(404, 'not found');
  const free = meta.access === 'free';
  if (!free && !(await tokenOk(env, slug, new URL(request.url).searchParams.get('t')))) return text(403, 'sign in to watch');

  // free files are the same for everyone: cache them at the edge, keyed without the query
  const cacheKey = new Request(new URL(`/v/${slug}/${file}`, request.url).toString());
  if (free) {
    const cached = await caches.default.match(cacheKey);
    if (cached) return cached;
  }
  const head = request.method === 'HEAD';
  const obj = head ? await env.VIDEOS.head(`videos/${slug}/${file}`) : await env.VIDEOS.get(`videos/${slug}/${file}`);
  if (!obj) return text(404, 'not found');
  let body = head ? null : obj.body;
  if (!head && !free && ext === 'm3u8') body = withToken(await obj.text(), new URL(request.url).searchParams.get('t'));
  const response = new Response(body, {
    headers: {
      'content-type': TYPES[ext],
      'cache-control': free ? 'public, max-age=31536000, immutable' : 'private, max-age=300',
      'access-control-allow-origin': '*',
      etag: obj.httpEtag,
    },
  });
  if (free && !head) ctx.waitUntil(caches.default.put(cacheKey, response.clone()));
  return response;
}

// A native HLS player (older iOS Safari, TVs) resolves a playlist's URIs without our query, so a paid
// playlist gets the token written onto every URI: the plain URI lines and URI="..." inside tags.
function withToken(playlist, token) {
  const t = encodeURIComponent(token);
  const add = (uri) => `${uri}${uri.includes('?') ? '&' : '?'}t=${t}`;
  return playlist.split(/\r?\n/).map((line) => {
    const l = line.trim();
    if (!l) return l;
    if (l.startsWith('#')) return l.replace(/URI="([^"]+)"/g, (_, uri) => `URI="${add(uri)}"`);
    return add(l);
  }).join('\n');
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function watch(request, env, slug) {
  const meta = await metaOf(env, slug);
  if (!meta) return text(404, 'not found');
  const token = new URL(request.url).searchParams.get('t') || '';
  const free = meta.access === 'free';
  if (!free && !(await tokenOk(env, slug, token))) return text(403, 'sign in to watch');
  const q = free ? '' : `?t=${encodeURIComponent(token)}`;
  const src = `/v/${slug}/master.m3u8${q}`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(meta.title || slug)}</title>
<meta name="robots" content="${free ? 'index' : 'noindex'}">
<style>html,body{margin:0;height:100%;background:#000;overflow:hidden}video{width:100%;height:100%;display:block;background:#000;object-fit:contain}
body.reel{display:flex;justify-content:center}body.reel video{width:auto;max-width:100%;height:100%;aspect-ratio:9/16}
a.lib{display:none;position:absolute;top:8px;left:8px;z-index:2;padding:4px 10px;border-radius:999px;background:rgba(21,20,15,.72);color:#f4f1e8;font:600 12px/1.4 system-ui,sans-serif;text-decoration:none}
a.lib:hover{background:rgba(21,20,15,.92)}</style>
</head><body${meta.kind === 'reel' ? ' class="reel"' : ''}><a class="lib" id="lib" href="/">&larr; Library</a><video id="v" controls playsinline preload="none" poster="/v/${slug}/poster.jpg${q}">${meta.captions === true ? `<track kind="captions" srclang="en" label="English" src="/v/${slug}/captions.vtt${q}">` : ''}</video>
<script src="${HLS_JS}" integrity="${HLS_SRI}" crossorigin="anonymous"></script>
<script>
// the Library link only when the page is opened on its own, not inside an article's frame
if (window.self === window.top) document.getElementById('lib').style.display = 'block';
const v = document.getElementById('v'), src = ${JSON.stringify(src)};
if (window.Hls && Hls.isSupported()) {
  // paid playlists already carry the token on every URI. Nothing but the playlists loads until the reader presses play:
  // an article page shows the player to everyone, and most readers never start it.
  const hls = new Hls({ autoStartLoad: false });
  hls.loadSource(src); hls.attachMedia(v);
  v.addEventListener('play', () => hls.startLoad(), { once: true });
} else if (v.canPlayType('application/vnd.apple.mpegurl')) { v.src = src; }
</script></body></html>`;
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': free ? 'public, max-age=300' : 'private, no-store',
      'content-security-policy': "default-src 'none'; script-src 'unsafe-inline' https://cdn.jsdelivr.net; media-src 'self' blob:; worker-src blob:; img-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; frame-ancestors https://*.katta.cc https://katta.cc",
      'referrer-policy': 'strict-origin-when-cross-origin',
    },
  });
}

// ---- the library at GET / ------------------------------------------------------------------------------------
// Every `videos/<slug>/meta.json` in the bucket, as a page of cards: videos, then reels, newest upload first. Slugs
// starting with `test-` are hidden. The slugs come from one delimited listing (paginated); the page is built once a
// minute per Worker instance (and again right after an upload through this instance).
let library = null; // { until, html } or { until, pending }
const LIBRARY_TTL = 60_000;

async function listLibrary(env) {
  const slugs = [];
  let cursor;
  do {
    const page = await env.VIDEOS.list({ prefix: 'videos/', delimiter: '/', cursor, limit: 1000 });
    for (const p of page.delimitedPrefixes || []) {
      const slug = p.slice('videos/'.length).replace(/\/$/, '');
      if (SLUG.test(slug) && !slug.startsWith('test-')) slugs.push(slug);
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  const items = [];
  for (let i = 0; i < slugs.length; i += 16) { // 16 reads at a time
    const metas = await Promise.all(slugs.slice(i, i + 16).map(async (slug) => {
      try {
        const obj = await env.VIDEOS.get(`videos/${slug}/meta.json`);
        if (!obj) return null;
        const meta = await obj.json();
        if (!meta || (meta.access !== 'free' && meta.access !== 'paid')) return null;
        const t = obj.uploaded ? new Date(obj.uploaded).getTime() : 0;
        return { slug, meta, t: Number.isFinite(t) ? t : 0 };
      } catch { return null; }
    }));
    items.push(...metas.filter(Boolean));
  }
  // newest first; a bare date in meta.uploaded orders old uploads that predate the bucket's own timestamps
  items.sort((a, b) => (b.t - a.t) || String(b.meta.uploaded || '').localeCompare(String(a.meta.uploaded || '')) || a.slug.localeCompare(b.slug));
  return items;
}

function card({ slug, meta }) {
  const reel = meta.kind === 'reel';
  const badges = [];
  if (meta.draft === true) badges.push('<span class="b draft">draft</span>');
  if (meta.voice === 'stand-in') badges.push('<span class="b warn">stand-in voice</span>');
  else if (meta.voice === 'none') badges.push('<span class="b warn">silent</span>');
  else if (meta.voice === 'real') badges.push('<span class="b ok">real voice</span>');
  badges.push(`<span class="b ${meta.access === 'free' ? 'free' : 'paid'}">${meta.access === 'free' ? 'free' : 'paid'}</span>`);
  const when = typeof meta.uploaded === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(meta.uploaded) ? meta.uploaded : '';
  return `<a class="card" href="/watch/${slug}"><div class="thumb ${reel ? 'r' : 'v'}"><img src="/v/${slug}/poster.jpg" alt="" loading="lazy" decoding="async" width="${reel ? 405 : 640}" height="${reel ? 720 : 360}">`
    + `${meta.length ? `<span class="len">${esc(meta.length)}</span>` : ''}</div><div class="info"><h3>${esc(meta.title || slug)}</h3>`
    + `<div class="badges">${badges.join('')}</div>${meta.source ? `<p class="src">${esc(meta.source)}</p>` : ''}<p class="slug">${esc(slug)}${when ? ` · ${when}` : ''}</p></div></a>`;
}

function libraryHtml(items) {
  const section = (name, list, cls) => (list.length
    ? `<section><h2>${name} <span>${list.length}</span></h2><div class="grid ${cls}">${list.map(card).join('')}</div></section>` : '');
  const videos = items.filter((i) => i.meta.kind !== 'reel'), reels = items.filter((i) => i.meta.kind === 'reel');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Tech Katta videos</title><meta name="robots" content="noindex"><meta name="color-scheme" content="dark">
<style>
:root{--page:#15140f;--bg:#1e1c16;--surface:#28261e;--hover:#2e2b22;--ink:#f4f1e8;--ink-2:#dbd7ca;--muted:#aca695;--faint:#8d8777;--line:#322f26;--line-soft:#3d3a2f;
--brand:#ffc233;--on-brand:#1d1b16;--warn:#ffab66;--warn-tint:#2d1d10;--warn-line:#693c14;--success:#5fd38a;--success-tint:#15261b;--success-line:#2c5e3c;
--accent-tint:#2b230f;--accent-line:#5f4813}
*{box-sizing:border-box}body{margin:0;background:var(--page);color:var(--ink-2);font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
main{max-width:1200px;margin:0 auto;padding:28px 20px 60px}h1{margin:0 0 4px;color:var(--ink);font:700 28px/1.2 Georgia,serif}
.lead{margin:0 0 28px;color:var(--muted)}h2{margin:32px 0 14px;color:var(--ink);font-size:20px}h2 span{margin-left:6px;padding:1px 9px;border-radius:999px;background:var(--surface);color:var(--muted);font-size:13px;font-weight:600}
.grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(270px,1fr))}.grid.reels{grid-template-columns:repeat(auto-fill,minmax(170px,1fr))}
.card{display:block;overflow:hidden;border:1px solid var(--line);border-radius:14px;background:var(--bg);color:inherit;text-decoration:none;transition:border-color .14s,transform .14s}
.card:hover,.card:focus-visible{border-color:var(--brand);transform:translateY(-2px);outline:0}
.thumb{position:relative;background:#000}.thumb.v{aspect-ratio:16/9}.thumb.r{aspect-ratio:9/16}.thumb img{display:block;width:100%;height:100%;object-fit:cover}
.len{position:absolute;right:6px;bottom:6px;padding:1px 7px;border-radius:6px;background:rgba(0,0,0,.78);color:#fff;font:600 12px/1.6 ui-monospace,monospace}
.info{padding:10px 12px 12px}h3{margin:0 0 8px;color:var(--ink);font-size:15px;line-height:1.35}.reels h3{font-size:13px}
.badges{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px}.b{padding:1px 8px;border:1px solid var(--line-soft);border-radius:999px;color:var(--muted);font-size:11.5px;font-weight:600}
.b.draft{border-color:var(--accent-line);background:var(--accent-tint);color:var(--brand)}.b.warn{border-color:var(--warn-line);background:var(--warn-tint);color:var(--warn)}
.b.ok,.b.free{border-color:var(--success-line);background:var(--success-tint);color:var(--success)}.b.paid{border-color:var(--accent-line);color:var(--brand)}
.src,.slug{margin:2px 0 0;overflow-wrap:anywhere;color:var(--muted);font-size:12.5px}.slug{color:var(--faint);font:11.5px ui-monospace,monospace}
</style></head><body><main><h1>Tech Katta videos</h1>
<p class="lead">Every video and reel, drafts included. Drafts and stand-in voices are for review.</p>
${section('Videos', videos, 'videos')}${section('Reels', reels, 'reels')}${items.length ? '' : '<p>Nothing here yet.</p>'}
</main></body></html>`;
}

async function libraryPage(env) {
  const now = Date.now();
  if (!library || library.until <= now) {
    const entry = { until: now + LIBRARY_TTL, pending: null, html: null };
    entry.pending = listLibrary(env).then((items) => { entry.html = libraryHtml(items); }, (e) => { if (library === entry) library = null; throw e; });
    library = entry; // concurrent requests share one build
  }
  const entry = library;
  await entry.pending;
  return new Response(entry.html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=60',
      'content-security-policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      'referrer-policy': 'strict-origin-when-cross-origin',
    },
  });
}

export default {
  async fetch(request, env, ctx) {
    try { return await route(request, env, ctx); }
    catch { return text(500, 'error'); } // an R2 fault: a plain 500, nothing internal
  },
};

async function route(request, env, ctx) {
  const url = new URL(request.url);
  const parts = url.pathname.split('/').filter(Boolean);
  if (request.method === 'PUT' && parts[0] === '_upload') return upload(request, env, parts.slice(1).join('/'));
  if (request.method !== 'GET' && request.method !== 'HEAD') return text(405, 'method not allowed');
  if (parts[0] === 'watch' && parts.length === 2 && SLUG.test(parts[1])) return watch(request, env, parts[1]);
  if (parts[0] === 'v' && parts.length === 3 && SLUG.test(parts[1]) && FILE.test(parts[2])) return stream(request, env, ctx, parts[1], parts[2]);
  if (url.pathname === '/') return libraryPage(env);
  return text(404, 'not found');
}

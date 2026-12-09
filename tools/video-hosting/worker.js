// video.katta.cc: the article videos, streamed from the R2 bucket `katta-videos` (README.md beside this file).
//
//   GET /watch/<slug>             the player page (embeddable in an iframe); paid videos need ?t=<token>
//   GET /v/<slug>/<file>          the stream: master.m3u8, the renditions' playlists and segments, poster.jpg
//   PUT /_upload/<key>            uploads, only with the upload token (its SHA-256 is UPLOAD_TOKEN_SHA256)
//
// Every video has `videos/<slug>/meta.json` in the bucket: {"title": "...", "access": "free" | "paid", "captions": true?}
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
  const given = request.headers.get('x-upload-token') || '';
  if (!env.UPLOAD_TOKEN_SHA256 || !given) return text(403, 'forbidden');
  // UPLOAD_TOKEN_SHA256 may list several hashes (comma or space separated), so a new uploader can be added without
  // breaking an existing one
  const h = hex(await crypto.subtle.digest('SHA-256', enc.encode(given)));
  if (!env.UPLOAD_TOKEN_SHA256.toLowerCase().split(/[\s,]+/).filter(Boolean).some(x => same(h, x))) return text(403, 'forbidden');
  const [top, slug, file, ...rest] = key.split('/');
  if (top !== 'videos' || !SLUG.test(slug || '') || !FILE.test(file || '') || rest.length) return text(400, 'bad key');
  const ext = key.split('.').pop().toLowerCase();
  if (!TYPES[ext]) return text(400, 'bad type');
  if (!request.headers.get('content-length')) return text(411, 'length required'); // R2 needs a known length
  await env.VIDEOS.put(key, request.body, { httpMetadata: { contentType: TYPES[ext] } });
  if (file === 'meta.json') metaCache.delete(slug);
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
<style>html,body{margin:0;height:100%;background:#000}video{width:100%;height:100%;display:block;background:#000}</style>
</head><body><video id="v" controls playsinline preload="none" poster="/v/${slug}/poster.jpg${q}">${meta.captions === true ? `<track kind="captions" srclang="en" label="English" src="/v/${slug}/captions.vtt${q}">` : ''}</video>
<script src="${HLS_JS}" integrity="${HLS_SRI}" crossorigin="anonymous"></script>
<script>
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
  if (url.pathname === '/') return text(200, 'Tech Katta videos');
  return text(404, 'not found');
}

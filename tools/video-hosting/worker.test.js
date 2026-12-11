// node --test tools/video-hosting/worker.test.js — the Worker against an in-memory bucket, with a throwaway key.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, createHash } from 'node:crypto';
import worker from './worker.js';

const store = new Map(Object.entries({
  'videos/free1/meta.json': '{"title":"Free","access":"free"}',
  'videos/free1/master.m3u8': '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1\nr0.m3u8\n',
  'videos/cap1/meta.json': '{"title":"Captioned","access":"free","captions":true}',
  'videos/rl-draft/meta.json': JSON.stringify({ title: 'A <b>reel</b> & "more"', access: 'free', kind: 'reel', draft: true, voice: 'stand-in', source: 'repo #1 <x>', length: '0:34', uploaded: '2026-12-10' }),
  'videos/sil-draft/meta.json': JSON.stringify({ title: 'Silent', access: 'free', kind: 'video', draft: true, voice: 'none', length: '1:02' }),
  'videos/test-hidden/meta.json': '{"title":"Hidden","access":"free"}',
  'videos/broken/meta.json': 'not json',
  'videos/paid1/meta.json': '{"title":"Paid","access":"paid","captions":true}',
  'videos/paid1/master.m3u8': '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1\nr0.m3u8\n',
  'videos/paid1/r0.m3u8': '#EXTM3U\n#EXTINF:6.0,\nr0_0000.ts\n#EXT-X-ENDLIST\n',
  'videos/paid1/r0_0000.ts': 'segment',
  'videos/paid1/r1.m3u8': '#EXTM3U\r\n#EXT-X-MAP:URI="init.ts"\r\n#EXTINF:6.0,\r\nr1_0000.ts?v=2\r\n',
}));
const obj = (v) => ({ body: v, httpEtag: '"e"', text: async () => v, json: async () => JSON.parse(v) });
const env = {
  VIDEOS: {
    get: async (k) => (store.has(k) ? obj(store.get(k)) : null),
    head: async (k) => (store.has(k) ? { httpEtag: '"e"' } : null),
    put: async (k, v) => store.set(k, v),
    // the part of R2's list() the library uses: one level of "folders", two per page to exercise the cursor
    list: async ({ prefix, delimiter, cursor }) => {
      const all = [...new Set([...store.keys()].filter((k) => k.startsWith(prefix)).map((k) => prefix + k.slice(prefix.length).split(delimiter)[0] + delimiter))];
      const from = Number(cursor || 0);
      return { objects: [], delimitedPrefixes: all.slice(from, from + 2), truncated: from + 2 < all.length, cursor: String(from + 2) };
    },
  },
  VIDEO_SIGNING_KEY: 'test-only-key',
  UPLOAD_TOKEN_SHA256: createHash('sha256').update('test-upload').digest('hex').toUpperCase(),
};
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const ctx = { waitUntil: () => {} };
const get = (path, init) => worker.fetch(new Request(`https://video.katta.cc${path}`, init), env, ctx);
const token = (slug, exp) => `${exp}.${createHmac('sha256', 'test-only-key').update(`${slug}.${exp}`).digest('base64url')}`;
const later = Math.floor(Date.now() / 1000) + 3600;

test('free video: page and stream, meta.json never served', async () => {
  assert.equal((await get('/watch/free1')).status, 200);
  assert.equal((await get('/v/free1/master.m3u8')).status, 200);
  assert.equal((await get('/v/free1/meta.json')).status, 404);
  assert.equal((await get('/watch/nope')).status, 404);
});

test('the player: captions only when the video has them, and no video loads until play', async () => {
  const plain = await (await get('/watch/free1')).text();
  assert.doesNotMatch(plain, /<track/);
  assert.match(plain, /preload="none"/);
  assert.match(plain, /autoStartLoad: false/);
  assert.match(await (await get('/watch/cap1')).text(), /<track kind="captions" srclang="en" label="English" src="\/v\/cap1\/captions\.vtt">/);
  const t = token('paid1', later);
  assert.match(await (await get(`/watch/paid1?t=${t}`)).text(), new RegExp(`src="/v/paid1/captions\\.vtt\\?t=${encodeURIComponent(t).replace(/[.]/g, '\\.')}"`), 'a paid video\'s captions carry the token');
});

test('paid video: refused without a valid token, and playlists carry the token on every URI', async () => {
  assert.equal((await get('/watch/paid1')).status, 403);
  assert.equal((await get(`/v/paid1/master.m3u8?t=${token('paid1', later)}x`)).status, 403);
  assert.equal((await get(`/v/paid1/master.m3u8?t=${token('free1', later)}`)).status, 403, 'a token for another video');
  assert.equal((await get(`/v/paid1/master.m3u8?t=${token('paid1', 1000000000)}`)).status, 403, 'expired');
  const t = token('paid1', later);
  const master = await get(`/v/paid1/master.m3u8?t=${t}`);
  assert.equal(master.status, 200);
  assert.match(await master.text(), new RegExp(`^r0\\.m3u8\\?t=${t.replace(/[.]/g, '\\.')}$`, 'm'));
  assert.match(await (await get(`/v/paid1/r0.m3u8?t=${t}`)).text(), /^r0_0000\.ts\?t=/m);
  assert.equal((await get(`/v/paid1/r0_0000.ts?t=${t}`)).status, 200);
  assert.equal((await get(`/watch/paid1?t=${t}`)).status, 200);
  const r1 = await (await get(`/v/paid1/r1.m3u8?t=${t}`)).text();
  assert.match(r1, /URI="init\.ts\?t=/, 'URIs inside tags carry the token');
  assert.match(r1, /^r1_0000\.ts\?v=2&t=/m, 'an existing query is joined with &');
  assert.doesNotMatch(r1, /\r/);
  assert.equal((await get(`/v/paid1/r0_0000.ts?t=${t}`, { method: 'HEAD' })).status, 200);
});

test('uploads: token required, lowercase slugs only, hash compared case-insensitively', async () => {
  const put = (key, tok) => get(`/_upload/${key}`, { method: 'PUT', body: 'x', headers: { 'content-length': '1', ...(tok ? { 'x-upload-token': tok } : {}) } });
  assert.equal((await put('videos/new1/a.ts')).status, 403);
  assert.equal((await put('videos/new1/a.ts', 'wrong')).status, 403);
  assert.equal((await put('videos/New1/a.ts', 'test-upload')).status, 400);
  assert.equal((await put('videos/new1/a.exe', 'test-upload')).status, 400);
  assert.equal((await put('videos/new1/a.mp4', 'test-upload')).status, 400, 'only what package.sh makes');
  assert.equal((await put('videos/new1/a.ts', 'test-upload')).status, 201);
});

test('library: videos and reels, badges, escaped text, test- and broken ones skipped', async () => {
  const r = await get('/');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /text\/html/);
  assert.match(r.headers.get('content-security-policy'), /default-src 'none'/);
  const html = await r.text();
  assert.match(html, /<h2>Videos <span>4<\/span>/); // free1, cap1, sil-draft, paid1 (the reel is separate)
  assert.match(html, /<h2>Reels <span>1<\/span>/);
  assert.ok(html.includes('href="/watch/rl-draft"') && html.includes('src="/v/rl-draft/poster.jpg"'));
  assert.ok(html.includes('A &lt;b&gt;reel&lt;/b&gt; &amp; &quot;more&quot;') && html.includes('repo #1 &lt;x&gt;'));
  assert.ok(!html.includes('<b>reel</b>'));
  for (const label of ['draft', 'stand-in voice', 'silent', 'paid', '0:34']) assert.ok(html.includes(label), label);
  assert.ok(!html.includes('test-hidden') && !html.includes('/watch/broken'));
});

test('watch page: a reel is shaped 9:16, the Library link is there', async () => {
  const reel = await (await get('/watch/rl-draft')).text();
  assert.ok(reel.includes('<body class="reel">') && reel.includes('href="/"'));
  assert.ok(!(await (await get('/watch/free1')).text()).includes('class="reel"'));
});

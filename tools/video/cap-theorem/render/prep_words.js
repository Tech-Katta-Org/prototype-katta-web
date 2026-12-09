// Builds audio/<id>.words.json for every scene.
// Scenes with a times file use the voice provider's timestamps; the others (and --test <id>) derive them from silencedetect.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const V = path.resolve(__dirname, '..');
const scenes = JSON.parse(fs.readFileSync(path.join(V, 'scenes.json'), 'utf8')).scenes;

function dur(f) { return parseFloat(cp.execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${f}"`).toString()); }

function silences(f) {
  const r = cp.spawnSync('ffmpeg', ['-hide_banner', '-i', f, '-af', 'silencedetect=noise=-33dB:d=0.12', '-f', 'null', '-'], { encoding: 'utf8' });
  const out = r.stderr, s = [];
  let st = null;
  for (const line of out.split('\n')) {
    let m = line.match(/silence_start: ([\d.]+)/); if (m) st = parseFloat(m[1]);
    m = line.match(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/); if (m && st !== null) { s.push({ a: st, b: parseFloat(m[1]), d: parseFloat(m[2]) }); st = null; }
  }
  return s;
}

function derive(narr, file) {
  const total = dur(file), sil = silences(file);
  // speech extent
  const lead = sil.length && sil[0].a < 0.05 ? sil[0].b : 0;
  const last = sil.length && Math.abs(sil[sil.length - 1].b - total) < 0.08 ? sil[sil.length - 1].a : total;
  const inner = sil.filter(s => s.a > lead + 0.3 && s.b < last - 0.3);
  const sents = narr.replace(/(\d)\.(\d)/g, '$1\u0001$2').match(/[^.?!]+[.?!]+(?:\s|$)/g).map(x => x.trim().replace(/\u0001/g, '.'));
  const N = sents.length;
  const chars = sents.map(x => x.replace(/\s/g, '').length);
  const totalChars = chars.reduce((a, b) => a + b, 0);
  const speech = last - lead;
  // expected boundary positions
  const expB = []; let cum = 0;
  for (let i = 0; i < N - 1; i++) { cum += chars[i]; expB.push(lead + (cum / totalChars) * speech); }
  // DP: pick N-1 of inner silences in order (one sentence, or too few silences: use the expected positions)
  const K = inner.length, INF = 1e18;
  if (N === 1 || K < N - 1) return spread(sents, [lead, ...expB.map(p => [p, p]), last], lead, last);
  const cost = (i, k) => { const p = (inner[k].a + inner[k].b) / 2; return Math.pow(p - expB[i], 2) / 4 - 40 * Math.min(inner[k].d, 0.8); };
  const dp = Array.from({ length: N }, () => new Array(K).fill(INF)), bk = Array.from({ length: N }, () => new Array(K).fill(-1));
  for (let k = 0; k < K; k++) dp[0][k] = cost(0, k);
  for (let i = 1; i < N - 1; i++) for (let k = i; k < K; k++) {
    for (let j = 0; j < k; j++) { const c = dp[i - 1][j] + cost(i, k); if (c < dp[i][k]) { dp[i][k] = c; bk[i][k] = j; } }
  }
  let bestK = -1, bestC = INF;
  for (let k = 0; k < K; k++) if (dp[N - 2][k] < bestC) { bestC = dp[N - 2][k]; bestK = k; }
  const chosen = new Array(N - 1);
  for (let i = N - 2, k = bestK; i >= 0; i--) { chosen[i] = k; k = bk[i][k]; }
  return spread(sents, [lead, ...chosen.map(k => [inner[k].a, inner[k].b]), last], lead, last);
}

// Spreads each sentence's words over its span, weighted by length and trailing punctuation.
function spread(sents, bounds, lead, last) {
  const N = sents.length, words = [];
  sents.forEach((sent, i) => {
    const s0 = i === 0 ? lead : bounds[i][1], s1 = i === N - 1 ? last : bounds[i + 1][0];
    const toks = sent.split(/\s+/);
    // weights: chars + pause weight after commas/colons
    const w = toks.map(t => t.replace(/[^\w$]/g, '').length + 1.2 + (/[,:;]$/.test(t) ? 2.5 : 0) + (/[.?!]$/.test(t) ? 0.3 : 0));
    const W = w.reduce((a, b) => a + b, 0);
    let c = s0;
    toks.forEach((t, j) => {
      const len = (w[j] / W) * (s1 - s0);
      const pause = /[,:;]$/.test(t) ? Math.min(0.25, len * 0.35) : 0;
      words.push({ text: t, start: +c.toFixed(3), end: +(c + len - pause).toFixed(3) });
      c += len;
    });
  });
  return words;
}

function fromTimes(narr, file) {
  const toks = narr.split(/\s+/);
  const nums = fs.readFileSync(file, 'utf8').split(/\s+/).filter(Boolean).map(Number);
  const words = [];
  if (nums.length === toks.length + 1) {
    toks.forEach((t, i) => {
      const st = nums[i], nx = nums[i + 1];
      const end = i === toks.length - 1 ? nx : Math.min(nx - 0.03, st + 0.12 + 0.065 * t.length);
      words.push({ text: t, start: st, end: Math.max(end, st + 0.05) });
    });
  } else if (nums.length === toks.length * 2) {
    toks.forEach((t, i) => words.push({ text: t, start: nums[2 * i], end: nums[2 * i + 1] }));
  } else throw new Error(`${file}: ${nums.length} numbers for ${toks.length} words`);
  return words;
}

if (process.argv[2] === '--test') {
  const id = process.argv[3], sc = scenes.find(s => s.id === id);
  const truth = fromTimes(sc.narration, path.join(V, 'audio', id + '.times.txt'));
  const est = derive(sc.narration, path.join(V, 'audio', id + '.mp3'));
  let se = 0, mx = 0;
  truth.forEach((t, i) => { const e = Math.abs(t.start - est[i].start); se += e; mx = Math.max(mx, e); });
  console.log(id, 'mean abs err', (se / truth.length).toFixed(3), 'max', mx.toFixed(3));
  process.exit(0);
}

for (const sc of scenes) {
  const f = path.join(V, 'audio', sc.id + '.times.txt');
  const words = fs.existsSync(f) ? fromTimes(sc.narration, f) : derive(sc.narration, path.join(V, 'audio', sc.id + '.mp3'));
  fs.writeFileSync(path.join(V, 'audio', sc.id + '.words.json'), JSON.stringify(words));
  console.log(sc.id, fs.existsSync(f) ? 'provider timestamps' : 'DERIVED (silencedetect)', words.length, 'words, last end', words[words.length - 1].end.toFixed(2), 'audio', dur(path.join(V, 'audio', sc.id + '.mp3')).toFixed(2));
}

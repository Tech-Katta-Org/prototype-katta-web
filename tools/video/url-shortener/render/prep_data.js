// Builds render/data.js (scenes, words, caption cues, figures) and out/url-shortener.srt pieces (cues.json).
const fs = require('fs'), path = require('path'), cp = require('child_process');
const V = path.resolve(__dirname, '..');
const J = JSON.parse(fs.readFileSync(path.join(V, 'scenes.json'), 'utf8'));
const figs = JSON.parse(fs.readFileSync(path.join(__dirname, 'src/figs.json'), 'utf8'));
const dur = f => parseFloat(cp.execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${f}"`).toString());
const LEAD = 0.6, TAIL = 0.6, FPS = 30, XF = 12;

// caption text only (cues still use the spoken words): "three oh one" -> 301, "four oh four" -> 404,
// "zot dot to" -> zot.to, "tech dot katta dot cc" -> tech.katta.cc
const DIG = { one: 1, two: 2, three: 3, four: 4, five: 5, eight: 8 };
const shown = s => s
  .replace(/\b(three|four|five) oh (one|two|three|four|eight)\b/gi, (m, a, b) => `${DIG[a.toLowerCase()]}0${DIG[b.toLowerCase()]}`)
  .replace(/\b(\w+)((?: dot \w+)+)/gi, (m, a, rest) => a + rest.replace(/ dot /gi, '.'));

function phrases(spoken) {
  // a spoken status code is one caption word, so a caption never breaks inside "three oh one"
  const words = [];
  for (let i = 0; i < spoken.length; i++) {
    const t3 = spoken.slice(i, i + 3).map(w => w.text.toLowerCase().replace(/[^a-z]/g, ''));
    if (t3.length === 3 && t3[0] in DIG && t3[1] === 'oh' && t3[2] in DIG) {
      const last = spoken[i + 2];
      words.push({ text: shown(spoken.slice(i, i + 3).map(w => w.text).join(' ')), start: spoken[i].start, end: last.end }); i += 2;
    } else words.push(spoken[i]);
  }
  // split on punctuation
  let cur = [], out = [];
  words.forEach(w => { cur.push(w); if (/[.,:;?!]["')]?$/.test(w.text)) { out.push(cur); cur = []; } });
  if (cur.length) out.push(cur);
  // split long
  const split = [];
  for (const p of out) {
    if (p.length <= 8) { split.push(p); continue; }
    const parts = Math.ceil(p.length / 8), size = Math.ceil(p.length / parts);
    for (let i = 0; i < p.length; i += size) split.push(p.slice(i, i + size));
  }
  // merge tiny with next if it fits
  const merged = [];
  for (let i = 0; i < split.length; i++) {
    const p = split[i];
    if (p.length <= 2 && i + 1 < split.length && p.length + split[i + 1].length <= 8 && !/[.?!]$/.test(p[p.length - 1].text)) { split[i + 1] = p.concat(split[i + 1]); continue; }
    merged.push(p);
  }
  const caps = merged.map(p => ({ text: shown(p.map(w => w.text).join(' ')).replace(/[,:;.]+$/, ''), start: p[0].start, end: p[p.length - 1].end + .18 }));
  for (let i = 0; i < caps.length - 1; i++) { if (caps[i].end > caps[i + 1].start - .02) caps[i].end = caps[i + 1].start - .02; if (caps[i + 1].start - caps[i].end < .35) caps[i].end = caps[i + 1].start - .02; }
  return caps.map(c => ({ ...c, start: +c.start.toFixed(3), end: +c.end.toFixed(3) }));
}

const scenes = J.scenes.map((s, i) => {
  const words = JSON.parse(fs.readFileSync(path.join(V, 'audio', s.id + '.words.json'), 'utf8'));
  const a = dur(path.join(V, 'audio', s.id + '.mp3'));
  const m = s.heading.match(/^(\d+)\.\s+(.*)$/);
  let num, title;
  if (m) { num = m[1] + ' ·'; title = m[2]; } else if (s.id === 's00-open') { num = 'Intro'; title = s.heading; } else { num = 'Wrap-up ·'; title = s.heading; }
  const frames = Math.round((LEAD + a + TAIL) * FPS);
  return { id: s.id, idx: i, heading: s.heading, num, title, audio: a, frames, words, caps: phrases(words) };
});
// timeline (frames)
let off = 0;
scenes.forEach((s, i) => { s.offFrames = off; off += s.frames - (i < scenes.length - 1 ? XF : 0); });
const total = off;
fs.writeFileSync(path.join(__dirname, 'data.js'), 'window.DATA=' + JSON.stringify({ scenes, figs }) + ';');
fs.writeFileSync(path.join(__dirname, 'timeline.json'), JSON.stringify({ fps: FPS, xf: XF, lead: LEAD, totalFrames: total, totalSec: total / FPS, scenes: scenes.map(s => ({ id: s.id, frames: s.frames, offFrames: s.offFrames, audio: s.audio, caps: s.caps })) }, null, 1));
console.log('total', (total / FPS).toFixed(2), 's', scenes.map(s => `${s.id}:${(s.frames / FPS).toFixed(1)}`).join(' '));

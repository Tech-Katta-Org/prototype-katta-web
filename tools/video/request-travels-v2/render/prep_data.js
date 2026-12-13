// Builds render/data.js (the timeline, words and caption cues) and render/timeline.json from scenes.json and audio/.
// Why: every frame, every cue and the audio mix read the same timeline, so picture and voice cannot drift apart.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const V = path.resolve(__dirname, '..');
const J = JSON.parse(fs.readFileSync(path.join(V, 'scenes.json'), 'utf8'));
// duration of one audio clip, from the file itself, so the timeline follows the real clip when the voice is swapped
const dur = f => parseFloat(cp.execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${f}"`).toString());
const LEAD = 0.7, TAIL = 0.6, FPS = 30;   // silence before and after each voice clip: time for the globe and bar to move

// caption text only (cues still use the spoken words): a spoken address such as "tech dot katta dot cc" is shown as
// tech.katta.cc, and a lone "dot com" as ".com" ("the people who run dot com" shows as "who run .com").
// Why: the voice says "dot", the viewer should read the real address; only a word + dot + word + dot + word is an
// address, so a sentence like "run dot com" is never glued into "run.com".
const shown = s => s
  .replace(/\b(\w+) dot (\w+) dot (\w+)\b/gi, '$1.$2.$3')
  .replace(/\bdot (com|org|net|io|cc)\b/gi, '.$1');

// Why: captions are short phrases that break at punctuation, so a viewer can read each one in a glance.
function phrases(spoken) {
  let cur = [], out = [];
  spoken.forEach(w => { cur.push(w); if (/[.,:;?!]["'”’)]*$/.test(w.text)) { out.push(cur); cur = []; } });
  if (cur.length) out.push(cur);
  const split = [];
  for (const p of out) {                                   // long phrases are cut into equal parts of at most 8 words
    if (p.length <= 8) { split.push(p); continue; }
    const parts = Math.ceil(p.length / 8), size = Math.ceil(p.length / parts);
    for (let i = 0; i < p.length; i += size) split.push(p.slice(i, i + size));
  }
  const merged = [];                                       // a tiny phrase joins the next one when it fits
  for (let i = 0; i < split.length; i++) {
    const p = split[i];
    if (p.length <= 2 && i + 1 < split.length && p.length + split[i + 1].length <= 8 && !/[.?!]$/.test(p[p.length - 1].text)) { split[i + 1] = p.concat(split[i + 1]); continue; }
    merged.push(p);
  }
  const caps = merged.map(p => ({ text: shown(p.map(w => w.text).join(' ')).replace(/[,:;.]+$/, ''), start: p[0].start, end: p[p.length - 1].end + .18 }));
  for (let i = 0; i < caps.length - 1; i++) { if (caps[i].end > caps[i + 1].start - .02) caps[i].end = caps[i + 1].start - .02; if (caps[i + 1].start - caps[i].end < .35) caps[i].end = caps[i + 1].start - .02; }
  return caps.map(c => ({ ...c, start: +c.start.toFixed(3), end: +c.end.toFixed(3) }));
}

let off = 0;
const scenes = J.scenes.map((s, i) => {
  const voiced = s.narration.trim() !== '';
  const words = voiced ? JSON.parse(fs.readFileSync(path.join(V, 'audio', s.id + '.words.json'), 'utf8')) : [];
  const audio = voiced ? dur(path.join(V, 'audio', s.id + '.mp3')) : 0;
  // a silent scene lasts its own `seconds`; a voiced one lasts lead + clip + tail, rounded to whole frames
  const frames = Math.round((voiced ? LEAD + audio + TAIL : s.seconds) * FPS);
  const sc = { id: s.id, idx: i, heading: s.heading, voiced, audio, lead: voiced ? LEAD : 0, startFrame: off, frames, start: off / FPS, end: (off + frames) / FPS, words, caps: phrases(words) };
  off += frames;
  return sc;
});
fs.writeFileSync(path.join(__dirname, 'data.js'), 'window.DATA=' + JSON.stringify({ fps: FPS, totalFrames: off, total: off / FPS, scenes }) + ';');
fs.writeFileSync(path.join(__dirname, 'timeline.json'), JSON.stringify({ fps: FPS, totalFrames: off, totalSec: off / FPS, scenes: scenes.map(s => ({ id: s.id, heading: s.heading, voiced: s.voiced, start: s.start, end: s.end, lead: s.lead, audio: s.audio, caps: s.caps })) }, null, 1));
console.log('total', (off / FPS).toFixed(2), 's,', off, 'frames;', scenes.map(s => `${s.id.slice(0, 3)}:${(s.frames / FPS).toFixed(1)}`).join(' '));

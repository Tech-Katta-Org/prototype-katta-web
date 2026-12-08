// Builds render/data.js (words, caption chunks) and render/timeline.json from audio/reel.words.json and scenes.json.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const V = path.resolve(__dirname, '..');
const J = JSON.parse(fs.readFileSync(path.join(V, 'scenes.json'), 'utf8'));
const raw = JSON.parse(fs.readFileSync(path.join(V, 'audio/reel.words.json'), 'utf8'));
const audio = parseFloat(cp.execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${path.join(V, 'audio/reel.mp3')}"`).toString());
const FPS = 30, HOLD = J.format.holdAfterVoice;

// "tech dot katta dot cc." -> "tech" ".katta" ".cc" (shown as tech.katta.cc); any other "dot" stays a word
const words = [];
for (let i = 0; i < raw.length; i++) {
  const w = raw[i];
  if (w.text.toLowerCase() === 'dot' && i + 1 < raw.length && i > 0 && /^(tech|katta)$/i.test(raw[i - 1].text)) { const n = raw[++i]; words.push({ text: '.' + n.text.replace(/\.$/, ''), start: w.start, end: n.end, glue: true }); }
  else words.push({ text: w.text, start: w.start, end: w.end });
}
// caption chunks come from scenes.json (written by hand: 1-4 words, broken at the voice's phrases)
let k = 0; const caps = [];
for (const c of J.captions) {
  const n = c.split(' ').length + (c.includes('tech.katta.cc') ? 2 : 0);
  const ws = words.slice(k, k + n); k += n;
  const shown = ws.map(w => w.text).join('').replace(/\s+/g, ' ');
  caps.push({ words: ws.map(w => ({ text: w.text, start: w.start, end: w.end, glue: !!w.glue })), start: ws[0].start, end: ws[ws.length - 1].end });
}
if (k !== words.length) throw new Error(`captions cover ${k} of ${words.length} words`);
const frames = Math.round((audio + HOLD) * FPS);
fs.writeFileSync(path.join(__dirname, 'data.js'), 'window.DATA=' + JSON.stringify({ words, caps, audio, total: frames / FPS }) + ';');
fs.writeFileSync(path.join(__dirname, 'timeline.json'), JSON.stringify({ fps: FPS, frames, total: frames / FPS, audio }, null, 1));
console.log('audio', audio.toFixed(2), 's, total', (frames / FPS).toFixed(2), 's,', frames, 'frames,', caps.length, 'caption chunks');

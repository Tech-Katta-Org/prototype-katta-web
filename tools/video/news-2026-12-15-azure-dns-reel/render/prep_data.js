// Builds render/data.js (spoken words, caption chunks, the length) and render/timeline.json from audio/reel.words.json
// and scenes.json. Why: every frame, every cue and the audio mix read one timeline, so picture and voice cannot drift.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const V = path.resolve(__dirname, '..');
const J = JSON.parse(fs.readFileSync(path.join(V, 'scenes.json'), 'utf8'));
const raw = JSON.parse(fs.readFileSync(path.join(V, 'audio/reel.words.json'), 'utf8'));
const audio = parseFloat(cp.execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${path.join(V, 'audio/reel.mp3')}"`).toString());
const FPS = 30, HOLD = J.format.holdAfterVoice;

// The narration in scenes.json must equal the voice's words one for one (the words are final, so any drift is an error).
// Why: the captions and every cue are built from the voice's word list; a changed script word would silently mis-time the picture.
{
  const spoken = raw.map(w => w.text).join(' '), written = J.narration.split(/\s+/).join(' ');
  if (spoken !== written) throw new Error('narration differs from audio/reel.words.json:\n' + spoken + '\n' + written);
  if (raw.length !== 79) throw new Error('expected 79 words, got ' + raw.length);
}

// The voice says "tech dot katta dot cc"; the screen shows tech.katta.cc, so "dot katta" becomes one word ".katta".
// Why: the viewer should read the real address while the cues still follow the spoken words.
const words = [];
for (let i = 0; i < raw.length; i++) {
  const w = raw[i];
  if (w.text.toLowerCase() === 'dot' && i + 1 < raw.length) { const n = raw[++i]; words.push({ text: '.' + n.text.replace(/\.$/, ''), start: w.start, end: n.end, glue: true }); }
  else words.push({ text: w.text, start: w.start, end: w.end });
}

// Words as they are shown: scenes.json "display" turns a spoken word (or two) into a figure ("sixty-three milliseconds," -> "63 ms,").
// Why: a number reads faster than its spelling, and the caption still lights up while the words are spoken.
const disp = [], D = Object.entries(J.display || {}).map(([k, v]) => [k.toLowerCase().split(' '), v]);
for (let i = 0; i < words.length;) {
  const hit = D.find(([toks]) => toks.every((t, j) => i + j < words.length && words[i + j].text.toLowerCase() === t));
  if (hit) { const n = hit[0].length; disp.push({ text: hit[1], start: words[i].start, end: words[i + n - 1].end, glue: false }); i += n; }
  else { disp.push({ ...words[i] }); i++; }
}

// Caption chunks come from scenes.json (written by hand: 1-4 words, broken where the voice pauses). Each chunk must equal,
// letter for letter, the next shown words, so a typo or a missing word stops the build instead of drifting the captions.
const squash = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
let k = 0; const caps = [];
for (const c of J.captions) {
  let n = 0, acc = '';
  while (squash(acc) !== squash(c)) {
    if (k + n >= disp.length || squash(acc).length > squash(c).length) throw new Error(`caption "${c}" does not match the words at ${k}: "${disp.slice(k, k + 4).map(w => w.text).join(' ')}"`);
    acc += disp[k + n].text; n++;
  }
  const ws = disp.slice(k, k + n); k += n;
  caps.push({ words: ws.map(w => ({ text: w.text, start: w.start, end: w.end, glue: !!w.glue })), start: ws[0].start, end: ws[ws.length - 1].end });
}
if (k !== disp.length) throw new Error(`captions cover ${k} of ${disp.length} words`);
const frames = Math.round((audio + HOLD) * FPS);
fs.writeFileSync(path.join(__dirname, 'data.js'), 'window.DATA=' + JSON.stringify({ words, caps, audio, total: frames / FPS }) + ';');
fs.writeFileSync(path.join(__dirname, 'timeline.json'), JSON.stringify({ fps: FPS, frames, total: frames / FPS, audio }, null, 1));
console.log('audio', audio.toFixed(2), 's, total', (frames / FPS).toFixed(2), 's,', frames, 'frames,', caps.length, 'caption chunks');

// Builds render/data.js (words, caption chunks) and render/timeline.json from audio/reel.words.json and scenes.json.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const V = path.resolve(__dirname, '..');
const J = JSON.parse(fs.readFileSync(path.join(V, 'scenes.json'), 'utf8'));
const raw = JSON.parse(fs.readFileSync(path.join(V, 'audio/reel.words.json'), 'utf8'));
const audio = parseFloat(cp.execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${path.join(V, 'audio/reel.mp3')}"`).toString());
const FPS = 30, HOLD = J.format.holdAfterVoice;

// Spoken forms become what is shown: "tech dot katta dot cc." -> "tech" ".katta" ".cc" (shown as tech.katta.cc),
// number words of 10 or more become digits ("fifty" -> "50", "one hundred ninety two" -> "192", "three hundred fifty
// thousand" -> "350,000"; a lone "one" ... "nine" stays a word) and "gibibytes" -> "GiB". Each group keeps its first
// word's start and its last word's end, so a spoken group is one token and can never be split across two captions.
const bare = x => x.toLowerCase().replace(/[^a-z]/g, ''), tail = x => (x.match(/[.,:;?!]+$/) || [''])[0];
const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const isNum = x => bare(x) in NUM || bare(x) === 'hundred' || bare(x) === 'thousand';
const numValue = ws => { let total = 0, cur = 0; for (const w of ws) { const b = bare(w.text); if (b === 'hundred') cur *= 100; else if (b === 'thousand') { total += cur * 1000; cur = 0; } else cur += NUM[b]; } return total + cur; };
const words = [];
for (let i = 0; i < raw.length; i++) {
  const w = raw[i], b0 = bare(w.text);
  if (b0 === 'dot' && i + 1 < raw.length) { const n = raw[++i]; words.push({ text: '.' + n.text.replace(/\.$/, ''), start: w.start, end: n.end, glue: true }); continue; }
  if (b0 in NUM) {
    let j = i; while (j + 1 < raw.length && isNum(raw[j + 1].text) && !/[.,:;?!]$/.test(raw[j].text)) j++;
    const run = raw.slice(i, j + 1), v = numValue(run);
    if (v >= 10) { words.push({ text: v.toLocaleString('en-US') + tail(raw[j].text), start: w.start, end: raw[j].end }); i = j; continue; }
  }
  if (b0 === 'gibibytes') { words.push({ text: 'GiB' + tail(w.text), start: w.start, end: w.end }); continue; }
  words.push({ text: w.text, start: w.start, end: w.end });
}
// caption chunks come from scenes.json (written by hand, 1-4 shown words each, broken at the voice's phrases). A chunk
// takes whole tokens until its letters and digits equal the chunk's, so it can't split a group or skip a word.
const alnum = x => x.toLowerCase().replace(/[^a-z0-9]/g, '');
let k = 0; const caps = [];
for (const c of J.captions) {
  const want = alnum(c); let n = 0, got = '';
  while (got.length < want.length && k + n < words.length) got += alnum(words[k + n++].text);
  if (got !== want) throw new Error(`caption "${c}" does not match the words from #${k} ("${words.slice(k, k + n).map(w => w.text).join(' ')}"): a caption must cover whole spoken groups, in order`);
  const ws = words.slice(k, k + n); k += n;
  caps.push({ words: ws.map(w => ({ text: w.text, start: w.start, end: w.end, glue: !!w.glue })), start: ws[0].start, end: ws[ws.length - 1].end });
}
if (k !== words.length) throw new Error(`captions cover ${k} of ${words.length} words`);
const frames = Math.round((audio + HOLD) * FPS);
fs.writeFileSync(path.join(__dirname, 'data.js'), 'window.DATA=' + JSON.stringify({ words, caps, audio, total: frames / FPS }) + ';');
fs.writeFileSync(path.join(__dirname, 'timeline.json'), JSON.stringify({ fps: FPS, frames, total: frames / FPS, audio }, null, 1));
console.log('audio', audio.toFixed(2), 's, total', (frames / FPS).toFixed(2), 's,', frames, 'frames,', caps.length, 'caption chunks');

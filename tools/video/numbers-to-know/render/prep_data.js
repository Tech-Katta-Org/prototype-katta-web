// Builds render/data.js (scenes, words, caption cues, figures) and the caption cues in timeline.json.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const V = path.resolve(__dirname, '..');
const J = JSON.parse(fs.readFileSync(path.join(V, 'scenes.json'), 'utf8'));
const figs = JSON.parse(fs.readFileSync(path.join(__dirname, 'src/figs.json'), 'utf8'));
const dur = f => parseFloat(cp.execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${f}"`).toString());
const LEAD = 0.6, TAIL = 0.6, FPS = 30, XF = 12;

// Caption text only (the cues still use the spoken words). Spoken forms become the written ones:
//   "four hundred million" -> 400 million, "three point seven million" -> 3.7 million, "twelve thousand five hundred" -> 12,500,
//   "a hundred and forty" -> 140, "seventy-seven" -> 77, "ninety-one oh one" -> 9101, "seven thirty in the evening" -> 7:30,
//   "eight kilobytes" -> 8 KB, "two gigabytes a second" -> 2 GB/s, "a tenth of a millisecond" -> 0.1 ms,
//   "L S M" -> LSM, "tech dot katta dot cc" -> tech.katta.cc.
//   Also: "three hundred fifty thousand" -> 350,000, "seven hundred sixty-eight gibibytes" -> 768 GiB, "forty-eight tebibytes" -> 48 TiB,
//   "sixty-three megabytes a second" -> 63 MB/s, "fifty gigabits a second" -> 50 Gbit/s, "one hundred nanoseconds" -> 100 ns,
//   "ninety-nine point nine per cent" -> 99.9%, "one to two megabytes" -> 1 to 2 MB, "one kilobyte" -> 1 KB,
//   "S S D" -> SSD, "C P U" -> CPU, "v C P Us" -> vCPUs, "F I F O" -> FIFO.
// grouping() finds those groups in a word list, so the caption builder can keep each one as ONE caption word and a
// caption never breaks inside it. A bare "one" ("one question", "one insert") stays a word.
const D = o => Object.assign(Object.create(null), o);                     // no inherited keys: 'constructor' is not a number
const UNITS = D({ zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14,
  fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 });
const TENS = D({ twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 });
const BIG = D({ million: 1, billion: 1 });                                   // kept as words: 400 million, 4 billion
const DATA = D({ byte: 'B', bytes: 'B', kilobyte: 'KB', kilobytes: 'KB', megabyte: 'MB', megabytes: 'MB', gigabyte: 'GB', gigabytes: 'GB', terabyte: 'TB', terabytes: 'TB',
  kibibyte: 'KiB', kibibytes: 'KiB', mebibyte: 'MiB', mebibytes: 'MiB', gibibyte: 'GiB', gibibytes: 'GiB', tebibyte: 'TiB', tebibytes: 'TiB',
  megabit: 'Mbit', megabits: 'Mbit', gigabit: 'Gbit', gigabits: 'Gbit', terabit: 'Tbit', terabits: 'Tbit' });
const SHORT = D({ nanosecond: 'ns', nanoseconds: 'ns', microsecond: '\u00b5s', microseconds: '\u00b5s', millisecond: 'ms', milliseconds: 'ms' });   // written short: 100 ns, 0.1 ms
const TIMEU = new Set(['second', 'seconds', 'minute', 'minutes', 'hour', 'hours', 'day', 'days']);
const fmt = n => n >= 1000 ? n.toLocaleString('en-US') : String(n);

function grouping(toks) {                                                  // toks: [{text, ...}] -> [{n, text}] (n = words used)
  const core = j => j < toks.length ? toks[j].text.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, '') : '';
  const raw = j => j < toks.length ? toks[j].text : '';
  const tail = j => (raw(j).match(/[.,:;?!)"'”’]+$/) || [''])[0];       // punctuation after word j
  const head = j => (raw(j).match(/^[("'“‘]+/) || [''])[0];
  const stop = j => tail(j) !== '';                                         // a group never runs past punctuation
  const word = j => /^[A-Za-z0-9]+$/.test(raw(j).replace(/[.,:;?!)"'”’]+$/, ''));
  const small = j => { const c = core(j); if (c in UNITS) return UNITS[c]; if (c in TENS) return TENS[c]; const p = c.split('-');   // 0-19, 20-90, 21-99 ("seventy-seven")
    return p.length === 2 && p[0] in TENS && p[1] in UNITS && UNITS[p[1]] > 0 && UNITS[p[1]] < 10 ? TENS[p[0]] + UNITS[p[1]] : null; };
  // 1-999 starting at word j: [value, next index] or null
  const under1000 = j => {
    let v = 0, any = false;
    const h = small(j), isDigit = h !== null && h >= 1 && h <= 9 && !core(j).includes('-');
    const bareHundred = core(j) === 'hundred' && core(j + 1) === 'and' && small(j + 2) !== null;   // "hundred and forty" ("a few hundred" stays words)
    if (bareHundred || ((isDigit || core(j) === 'a') && core(j + 1) === 'hundred' && !stop(j))) {
      v = isDigit ? h * 100 : 100; j += bareHundred ? 1 : 2; any = true;
      if (core(j) === 'and' && !stop(j - 1) && small(j + 1) !== null) j++;   // "a hundred and forty"
      if (stop(j - 1)) return [v, j];
    }
    const w = small(j);
    if (w === null) return any ? [v, j] : null;
    if (w >= 20 && w % 10 === 0 && !core(j).includes('-') && !stop(j)) {     // "twenty one"
      const u = small(j + 1); if (u !== null && u >= 1 && u <= 9) return [v + w + u, j + 2];
    }
    return [v + w, j + 1];
  };
  // letters said one by one: "S S D" -> SSD, "F I F O" -> FIFO, "v C P Us" -> vCPUs (two or more capitals, an optional leading v, an optional plural s)
  const acronym = i => {
    const cap = j => /^[A-Z]$/.test(raw(j).replace(/[.,:;?!)"'”’]+$/, ''));
    let j = i, letters = '', count = 0;
    if (raw(j) === 'v' && cap(j + 1)) { letters = 'v'; j++; }
    while (j < toks.length) {
      const b = raw(j).replace(/[.,:;?!)"'”’]+$/, '');
      if (/^[A-Z]$/.test(b)) { letters += b; count++; j++; if (stop(j - 1)) break; }
      else if (count >= 1 && /^[A-Z]s$/.test(b)) { letters += b; count++; j++; break; }
      else break;
    }
    return count >= 2 ? { n: j - i, text: head(i) + letters + tail(j - 1) } : null;
  };
  const out = [];
  for (let i = 0; i < toks.length;) {
    let g = null;
    if (core(i) === 'a' && core(i + 1) === 'tenth' && core(i + 2) === 'of' && core(i + 3) === 'a' && core(i + 4) === 'millisecond') g = { n: 5, text: '0.1 ms' + tail(i + 4) };
    else if (core(i) === 'uber' && core(i + 1) === 'eats') g = { n: 2, text: head(i) + raw(i).replace(head(i), '').replace(tail(i), '') + ' ' + raw(i + 1) };   // "Uber Eats" stays one caption word
    else if (core(i) === 'nine' && i > 0 && core(i - 1) === 'extra') g = { n: 1, text: raw(i) };   // "each extra nine": the word, not 9
    else if (raw(i) === 'L' && raw(i + 1) === 'S' && raw(i + 2).replace(/[^A-Za-z]/g, '') === 'M') g = { n: 3, text: 'LSM' + tail(i + 2) };
    else if ((g = acronym(i)) !== null) { /* g set */ }
    else if (word(i) && core(i + 1) === 'dot' && word(i + 2)) {              // tech dot katta dot cc -> tech.katta.cc
      let j = i; const parts = [raw(i).replace(tail(i), '')];
      while (core(j + 1) === 'dot' && word(j + 2) && !stop(j)) { parts.push(raw(j + 2).replace(tail(j + 2), '')); j += 2; }
      g = { n: j - i + 1, text: head(i) + parts.join('.') + tail(j) };
    } else {
      const r = under1000(i);
      if (r) {
        let [v, j] = r, text = fmt(v);
        if (core(j) === 'thousand' && !stop(j - 1)) {                         // 12,500 / 50,000 in full
          v *= 1000; j++;
          if (!stop(j - 1)) { const r2 = under1000(j); if (r2) { v += r2[0]; j = r2[1]; } }
          text = fmt(v);
        } else if (core(j) in BIG && !stop(j - 1)) { text += ' ' + core(j); j++; }              // 400 million
        else if (core(j) === 'point' && !stop(j - 1) && core(j + 1) in UNITS && UNITS[core(j + 1)] < 10) {   // 3.7 million
          text += '.'; j++;
          while (j < toks.length && core(j) in UNITS && UNITS[core(j)] < 10) { text += UNITS[core(j)]; j++; if (stop(j - 1)) break; }
          if (core(j) in BIG && !stop(j - 1)) { text += ' ' + core(j); j++; }
        } else if (core(j) === 'oh' && !stop(j - 1) && core(j + 1) in UNITS && UNITS[core(j + 1)] > 0 && UNITS[core(j + 1)] < 10) {   // ninety-one oh one -> 9101
          text = String(v);
          while (core(j) === 'oh' && core(j + 1) in UNITS && UNITS[core(j + 1)] > 0 && UNITS[core(j + 1)] < 10) { text += '0' + UNITS[core(j + 1)]; j += 2; if (stop(j - 1)) break; }
        } else if (v >= 1 && v <= 12 && j === i + 1 && core(j) in TENS && v === small(i) && !stop(i) && ['in', 'am', 'pm'].includes(core(j + 1))) {   // seven thirty in the evening
          text = v + ':' + TENS[core(j)]; j++;
        }
        // a bare "one" stays a word ("one machine"), unless a data unit follows ("one kilobyte" -> 1 KB) or it opens a range ("one to two megabytes" -> 1 to 2 MB)
        const unitAt = k => core(k) in DATA || core(k) in SHORT;
        let bare = j === i + 1 && core(i) === 'one' && !(unitAt(j) && !stop(j - 1));
        if (bare && !stop(i) && (core(i + 1) === 'to' || core(i + 1) === 'or')) { const r2 = under1000(i + 2); if (r2 && unitAt(r2[1])) bare = false; }
        if (!bare) {
          if (core(j) in DATA && !stop(j - 1)) {                              // 8 KB, 30 GB, 2 GB/s
            text += ' ' + DATA[core(j)]; j++;
            if (core(j) === 'a' && core(j + 1) === 'second' && !stop(j - 1)) { text += '/s'; j += 2; }
          } else if (core(j) in SHORT && !stop(j - 1)) { text += ' ' + SHORT[core(j)]; j++; }   // 100 ns, 0.1 ms
          else if (TIMEU.has(core(j)) && !stop(j - 1)) { text += ' ' + core(j); j++; }   // 15 seconds
          else if (core(j) === 'percent' && !stop(j - 1)) { text += '%'; j++; }
          else if (core(j) === 'per' && core(j + 1) === 'cent' && !stop(j - 1)) { text += '%'; j += 2; }
          g = { n: j - i, text: head(i) + text + tail(j - 1) };
        }
      }
    }
    if (g) { out.push(g); i += g.n; } else { out.push({ n: 1, text: raw(i) }); i++; }
  }
  return out;
}

function phrases(spoken) {
  // a spoken number (or id, time, size, LSM, dotted address) is ONE caption word, so a caption never breaks inside it
  const words = []; let k = 0;
  for (const g of grouping(spoken)) { words.push({ text: g.text, start: spoken[k].start, end: spoken[k + g.n - 1].end }); k += g.n; }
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
  const caps = merged.map(p => ({ text: p.map(w => w.text).join(' ').replace(/[,:;.]+$/, ''), start: p[0].start, end: p[p.length - 1].end + .18 }));
  for (let i = 0; i < caps.length - 1; i++) { if (caps[i].end > caps[i + 1].start - .02) caps[i].end = caps[i + 1].start - .02; if (caps[i + 1].start - caps[i].end < .35) caps[i].end = caps[i + 1].start - .02; }
  return caps.map(c => ({ ...c, start: +c.start.toFixed(3), end: +c.end.toFixed(3) }));
}

module.exports = { grouping, phrases };
if (require.main !== module) return;                                       // required by a test: only the caption builders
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

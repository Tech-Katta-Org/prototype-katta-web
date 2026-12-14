/* The reel, v3 "attention" (PREPRODUCTION.md). Every time in it is a word cue from audio/reel.words.json.
   One hero for the whole reel: four tall shard cylinders in a row that double as gauges (the fill is the writes a second,
   a dashed line is the 10,000 limit). Frame 1 is already the problem: three cool, dim shards and New York glowing coral,
   on fire and cracking, with the huge text "3 fine. 1 on fire." A quick rewind, then the cause: orders sharded by city,
   "40%", "12,000" shooting past the dashed "10,000", the hot shard melts (snapped crack + white cross). A hard cut to calm:
   THE FIX, hash(customer_id), four white bars level at 7,500 (EVEN), Sofia's orders fly into one shard, one big white
   arrow beside four crossed-out coral ones (ONE QUERY), the rule, the save prompt and the end card.
   Everything except the caption pill and the end card is one SVG drawn per frame in S.draw. The globe is switched off. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE } = S, { C, W } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);
  const f2 = K.f2;

  // ================================================================ cues (the narration is the clock)
  const cFour = cue('four', 0), cFire = cue('fire'), cUber = cue('Uber'), cCity = cue('city'), cForty = cue('forty'), cAll = cue('all orders');
  const cTwelve = cue('twelve'), cWrites = cue('writes', 0), cLimitW = cue('shard that'), cTen = cue('ten thousand'), cThree = cue('Three'), cFine = cue('fine'), cMelt = cue('melting');
  const cSo = cue('So shard'), cHash = cue('hash'), cCust = cue('customer'), cEven = cue('evenly'), cSev = cue('seventy-five'), cEach = cue('each');
  const cHist = cue('order history'), cSofia = cue("Sofia's"), cOneShard = cue('one shard'), cOneQ = cue('one query'), cNotFour = cue('not four');
  const cAlready = cue('already'), cHas = cue('has'), cPick = cue('Pick'), cBusiest = cue('busiest'), cQuery2 = cue('query already');
  const cSave = cue('Save this'), cBefore = cue('before you'), cShardEnd = cue('shard', 3);
  const cEnd = S.endOf('shard', 3) + .12;   // the end card follows the last spoken word

  GLOBE.key(0, { op: 0 });   // the template's globe is not part of this reel
  S.capFrom = cUber;         // the hook has no caption pill (owner: frame 1 is the problem, not subtitles)

  // ================================================================ palette (the globe's family only)
  const COL = { peri: '#7E86B8', indigo: '#2C3355', deep: '#181B2C', label: '#D9D5E6', grey: '#ABA6BC', lilac: '#E8D2FF', line: '#3B4472', coral: C.req, white: '#FFFFFF', ink: C.lightInk, bg: '#121218' };

  // ================================================================ easing helpers
  // Why: the owner wants springy pops, not linear fades; one damped spring (about 13 % overshoot) is reused for every pop.
  const springE = x => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-7 * x) * Math.cos(11 * x));
  const pop = (t, a, d = .45) => springE(clamp((t - a) / d));
  // a quick 0 -> 1 -> 0 bump: how a pulse, a button press or a "ping" is made
  const bump = (t, a, d = .3) => { const u = (t - a) / d; return u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0; };
  const seg = (t, a, d, f = ease.o3) => P(t, a, d, f);
  // Why: dots must scatter the same way on every render (frames are rendered in parallel), so "random" is a fixed hash of the index.
  const rnd = i => { const x = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return x - Math.floor(x); };

  // ================================================================ scene times
  const WH = .2;                                  // a whip pan lasts 0.2 s (long enough to read as a pan, short enough to stay a cut)
  const tRew = cUber - .18;                       // the rewind from the hook to "how it happened"
  const tFix = cSo - .03;                         // hard cut: crash -> calm
  const WP = cPick - .08;                         // whip pan: shards -> the rule
  const tSave = cSave - .05;                      // hard cut: rule -> save prompt
  // Why: shakes are short decaying bursts on the beats that hurt; the biggest is the melt.
  const BURSTS = [[cFour, 6], [cFire, 14], [tRew + .05, 9], [cForty, 5], [cTwelve, 7], [cTen, 17], [cTen + .3, 9], [cMelt, 24], [cMelt + .3, 12], [cOneShard, 4], [cOneQ, 4], [cNotFour, 5]];
  const shake = t => {
    let x = 0, y = 0;
    // Why: the hook is a shard that is already breaking, so the screen never stops trembling until the rewind
    if (t < tRew) { const a = 6 * (1 - .25 * clamp(t / 2)); x += a * Math.sin(t * 61) * Math.cos(t * 17); y += a * .7 * Math.sin(t * 53 + 1); }
    // Why: the tremble builds while the shard melts (the build-up before the crack)
    if (t > cThree && t < cMelt) { const a = 1 + 3 * clamp((t - cThree) / (cMelt - cThree)); x += a * Math.sin(t * 70); y += a * .6 * Math.sin(t * 57 + 2); }
    for (const [a, A] of BURSTS) { const u = t - a, len = A > 20 ? .85 : .55; if (u < 0 || u > len) continue; const d = Math.exp(-(A > 20 ? 4.5 : 6.5) * u); x += A * d * Math.sin(u * 95); y += A * .6 * d * Math.sin(u * 80 + 1.3); }
    return [x, y];
  };
  // Why: a slow push-in keeps frame 1 from ever being still.
  const hookZoom = t => 1 + .045 * clamp(t / tRew);

  // ================================================================ small drawing helpers
  // a group with opacity, translate, rotate and scale about (cx, cy)
  const G = (op, inner, o = {}) => {
    if (op < .01) return '';
    const { tx = 0, ty = 0, s = 1, sy, cx = 0, cy = 0, rot = 0 } = o;
    return `<g opacity="${op.toFixed(3)}" transform="translate(${f2(tx)} ${f2(ty)}) translate(${f2(cx)} ${f2(cy)}) rotate(${f2(rot)}) scale(${s.toFixed(4)} ${(sy === undefined ? s : sy).toFixed(4)}) translate(${f2(-cx)} ${f2(-cy)})">${inner}</g>`;
  };
  // text with a dark halo so it stays readable over dots and glows; centred unless o.a says otherwise
  const T = (x, y, s, fs, fill, o = {}) => `<text x="${f2(x)}" y="${f2(y)}" font-size="${fs}" font-weight="${o.w || 700}" fill="${fill}" text-anchor="${o.a || 'middle'}"${o.m ? ' class="m"' : ''} stroke="${COL.bg}" stroke-width="${f2((o.halo === undefined ? .08 : o.halo) * fs)}" paint-order="stroke" stroke-linejoin="round"${o.ls ? ` letter-spacing="${o.ls}"` : ''}>${s}</text>`;
  // Why: a phone is the viewer's own device, so it is Sofia (small and simple, no logo).
  const phone = (x, y, w, h, scr = COL.deep) => `<rect x="${f2(x - w / 2)}" y="${f2(y - h / 2)}" width="${f2(w)}" height="${f2(h)}" rx="${f2(w * .2)}" fill="${COL.peri}"/><rect x="${f2(x - w * .42)}" y="${f2(y - h * .43)}" width="${f2(w * .84)}" height="${f2(h * .86)}" rx="${f2(w * .13)}" fill="${scr}"/>`;

  // ================================================================ the shard gauge (hero of the whole reel)
  // Why: one cylinder serves every picture of a shard (calm, hot, cracked, level), so the hook and the melt are the same
  // object; the fill is the writes a second, so "12,000 > 10,000" is something the viewer SEES cross a line.
  // Why: bot is 1225 (was 1250) so the city / S1-S4 labels under the shards end >= 24 px above the caption pill (top ~1331)
  const SH = { cx: [200, 435, 670, 905], w: 200, top: 760, bot: 1225, ry: 50 };
  const yFill = fr => lerp(SH.bot, SH.top + SH.ry, fr);       // the level of a fill fraction (1 = the cap's centre line)
  const LIMIT = .75, LEVEL = .5625;                           // 10,000 and 7,500 writes a second on a scale where 13,333 is full
  const Y_LIMIT = yFill(LIMIT);
  const CITY = ['New York', 'Chicago', 'LA', 'Miami'];        // the order the shards stand in (New York first: it is the hot one)
  const CRACK = [[.10, 0], [.01, .17], [.15, .33], [.03, .52], [.17, .70], [.06, .86], [.12, 1]];   // zigzag, fractions of width (from centre) and height
  // o: fr (fill fraction), fill (colour), stroke, crack 0-1, split 0-1
  const gauge = (id, cx, o) => {
    const rx = SH.w / 2, ry = SH.ry, x0 = cx - rx, x1 = cx + rx, yt = SH.top + ry, yb = SH.bot - ry, fy = yFill(o.fr), stroke = o.stroke || COL.peri;
    const body = `M${f2(x0)} ${f2(yt)}A${rx} ${ry} 0 0 1 ${f2(x1)} ${f2(yt)}V${f2(yb)}A${rx} ${ry} 0 0 1 ${f2(x0)} ${f2(yb)}Z`;
    const piece = () => {
      let s = `<path d="${body}" fill="url(#scr)" stroke="${stroke}" stroke-width="8" stroke-linejoin="round"/>`;
      if (o.fr > .004) {
        // the fill is clipped to the body so it follows the curved bottom; a bright surface line makes the level readable
        s += `<clipPath id="${id}f"><path d="${body}"/></clipPath><rect x="${f2(x0 - 8)}" y="${f2(fy)}" width="${SH.w + 16}" height="${f2(SH.bot - fy + 10)}" fill="${o.fill}" clip-path="url(#${id}f)" opacity=".93"/>` +
          `<rect x="${f2(x0 - 8)}" y="${f2(fy - 3)}" width="${SH.w + 16}" height="7" fill="${COL.white}" clip-path="url(#${id}f)" opacity=".55"/>`;
      }
      for (const f of [.45, .78]) { const y = yt + (yb - yt) * f; s += K.path(`M${f2(x0)} ${f2(y)}A${rx} ${ry} 0 0 0 ${f2(x1)} ${f2(y)}`, stroke, 5, 'opacity=".35"'); }
      // Why: the cap is see-through so a fill that rises into it still shows its level; it floods fully when the shard is overfull
      s += `<ellipse cx="${cx}" cy="${yt}" rx="${rx}" ry="${ry}" fill="${COL.line}" fill-opacity=".38" stroke="${stroke}" stroke-width="8"/>`;
      if (o.fr > .86) s += `<ellipse cx="${cx}" cy="${yt}" rx="${rx - 4}" ry="${ry - 4}" fill="${o.fill}" opacity="${(.8 * clamp((o.fr - .86) / .1)).toFixed(2)}"/>`;
      return s;
    };
    const cr = o.crack || 0, sp = o.split || 0;
    if (cr <= 0) return piece();
    const yTop = yt - ry, yBot = yb + ry, pts = CRACK.map(([fx, fy2]) => [cx + fx * SH.w, yTop + fy2 * (yBot - yTop)]);
    // the crack line grows from the top rim downward (cr 0..1)
    const n = (pts.length - 1) * clamp(cr), k = Math.floor(n), part = pts.slice(0, k + 1);
    if (k < pts.length - 1) { const a = pts[k], b = pts[k + 1], u = n - k; part.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u)]); }
    const line = 'M' + part.map(p => f2(p[0]) + ' ' + f2(p[1])).join('L');
    const crackLn = K.path(line, COL.coral, 20, 'opacity=".55"') + K.path(line, COL.white, 7);
    if (sp <= 0) return piece() + crackLn;
    // after the crack has run through, the two halves pull apart: the right one drops and tilts
    const full = pts.map(p => f2(p[0]) + ' ' + f2(p[1])).join('L'), poly = side => `M${side} ${f2(yTop - 20)}L${full}L${side} ${f2(yBot + 20)}Z`, pc = piece();
    return `<clipPath id="${id}l"><path d="${poly(x0 - 80)}"/></clipPath><clipPath id="${id}r"><path d="${poly(x1 + 80)}"/></clipPath>` +
      `<g transform="translate(${f2(-10 * sp)} ${f2(2 * sp)}) rotate(${f2(-2.5 * sp)} ${f2(x0)} ${f2(yb)})"><g clip-path="url(#${id}l)">${pc}</g></g>` +
      `<g transform="translate(${f2(22 * sp)} ${f2(16 * sp)}) rotate(${f2(5 * sp)} ${f2(x1)} ${f2(yb)})"><g clip-path="url(#${id}r)">${pc}</g></g>` +
      // Why: the broken edge stays outlined in white so the crack reads on a coral fill
      K.path(line, COL.white, 5, 'opacity=".85"');
  };

  // flames on the hot shard: coral teardrops with a white core, flickering; h is 0 to 1
  const flames = (t, cx, h) => {
    if (h < .02) return '';
    let s = '';
    for (let k = 0; k < 4; k++) {
      const x = cx - 70 + k * 46 + 4 * Math.sin(t * 9 + k * 2), b = 790, hh = (46 + 40 * rnd(k + 7)) * (.7 + .3 * Math.sin(t * 13 + k * 1.9)) * h * (t < tRew ? .95 : .62), w = 21;   // Why: tall in the hook (nothing above it but the title), shorter later so it never touches ">10,000"
      s += `<path d="M${f2(x - w)} ${b}C${f2(x - w - 4)} ${f2(b - hh * .45)} ${f2(x - 3)} ${f2(b - hh * .55)} ${f2(x + 3 * Math.sin(t * 11 + k))} ${f2(b - hh)}C${f2(x + 5)} ${f2(b - hh * .55)} ${f2(x + w + 4)} ${f2(b - hh * .45)} ${f2(x + w)} ${b}Z" fill="${COL.coral}"/>` +
        `<path d="M${f2(x - w * .5)} ${b}C${f2(x - w * .6)} ${f2(b - hh * .3)} ${f2(x)} ${f2(b - hh * .35)} ${f2(x)} ${f2(b - hh * .62)}C${f2(x + w * .1)} ${f2(b - hh * .35)} ${f2(x + w * .65)} ${f2(b - hh * .3)} ${f2(x + w * .5)} ${b}Z" fill="${COL.white}" opacity=".85"/>`;
    }
    return s;
  };

  // ================================================================ the story of each shard over time
  // New York's fill (writes a second as a fraction of the gauge): full and on fire in the hook, drained by the rewind,
  // rises with the orders ("40%"), creeps toward the limit ("12,000") and shoots past the dashed line on "ten thousand".
  const nyFill = t => {
    if (t >= tFix) return t < cEven ? 0 : LEVEL * seg(t, cEven, .6, ease.o3);
    if (t < tRew) return .92 + .012 * Math.sin(t * 7);
    if (t < tRew + .5) return lerp(.92, .12, ease.io2(seg(t, tRew, .5, ease.lin)));
    return .12 + .43 * seg(t, cForty, 1.3, ease.io2) + .15 * seg(t, cTwelve + .2, 1.2, ease.io2) + .20 * seg(t, cTen - .05, .4, ease.o4);
  };
  // the three others: under the limit, to scale (their own tiny wobble), level 7,500 after the fix
  // Why: drawn to scale against the 10,000 limit (fraction .75): Chicago 7,500, LA 6,000, Miami 4,500 writes a second
  const idleBase = [0, LIMIT * .75, LIMIT * .6, LIMIT * .45];
  const otherFill = (i, t) => {
    if (t >= tFix) return t < cHash ? 0 : t < cEven ? .3 * seg(t, cHash + .2, 2.2, ease.io2) : lerp(.3, LEVEL, seg(t, cEven + .06 * i, .6, ease.o3));
    return idleBase[i] * (1 + .015 * Math.sin(t * 2 + i * 2));
  };
  // how hot New York is (0 calm, 1 on fire): drives the glow and the flames
  const heat = t => (t >= tFix ? 0 : t < tRew ? 1 : t < tRew + .4 ? 1 - seg(t, tRew, .4, ease.lin) : clamp((nyFill(t) - .6) / .25));
  // the crack on New York: alive in the hook, healed by the rewind, and the real break on "melting"
  const nyCrack = t => {
    if (t >= tFix) return [0, 0];
    if (t < tRew) return [.6 + .4 * clamp(t / .7), .12 + .45 * seg(t, .4, 1.8, ease.io2) + .04 * Math.sin(t * 8)];
    if (t < tRew + .4) { const u = seg(t, tRew, .4, ease.lin); return [1 - u, .57 * (1 - u)]; }
    if (t < cMelt - .05) return [0, 0];
    return [seg(t, cMelt - .05, .35, ease.o3), seg(t, cMelt + .1, .5, ease.o3)];
  };
  // dim: the hook shows three cool, dim shards; they wake for the cause, and stay awake on "three fine"
  const dimOf = (i, t) => {
    if (i === 0) return 1;
    if (t < tRew) return .6;
    if (t < tFix) return .6 + .4 * seg(t, tRew, .3, ease.lin);   // Why: the other three are fine, so they stay fully awake in the cause
    if (t >= cOneShard + .2 && i !== 1 && t < WP + WH) return lerp(1, .42, seg(t, cOneShard + .2, .35, ease.io2));
    return 1;
  };

  // ================================================================ orders: dots pour into the shards
  // Why: the dots say where the writes go: almost all into New York while it is hot, evenly into all four after the fix.
  const dotsMk = t => {
    let s = '';
    const hook = t < tRew + .2, city = t >= tRew + .45 && t < tFix,   // Why: the orders start pouring as soon as the rewind ends, so the beat after it is never still
           fix = t >= cHash && t < cOneShard;
    if (!(hook || city || fix)) return '';
    const N = hook ? 46 : city ? 40 : 28;
    for (let i = 0; i < N; i++) {
      const per = .6 + .35 * rnd(i + 3), u = ((t / per + rnd(i)) % 1 + 1) % 1, r = rnd(i + 31);
      let tgt;
      if (hook) tgt = r < .86 ? 0 : 1 + Math.floor(rnd(i + 17) * 3);
      else if (city) tgt = (t < cForty ? r < .4 : r < .72) ? 0 : 1 + Math.floor(rnd(i + 17) * 3);
      else tgt = i % 4;
      const tx = SH.cx[tgt] + (rnd(i + 5) - .5) * 100, ty = 805, x0 = fix ? tx + (rnd(i + 9) - .5) * 40 : 70 + 940 * rnd(i + 9), y0 = fix ? 650 : 690 + 40 * rnd(i + 13);
      const e = ease.io2(u), x = lerp(x0, tx, e), y = lerp(y0, ty, u * u * .5 + u * .5 * u + .3 * u);
      const col = fix ? COL.label : COL.coral, rr = (fix ? 8 : 10) + 5 * rnd(i + 5);
      s += K.dot(x, y, rr, col, Math.min(1, u * 7) * (1 - clamp((u - .88) / .12)) * (fix ? .85 : .95) * dimOf(tgt, t) ** .5);
    }
    return s;
  };

  // ================================================================ labels under the shards (city names, then S1-S4)
  // Why: the city and S1-S4 labels are 25 px higher (baseline 1283) to follow the shorter shards and stay clear of the caption pill
  const labelsMk = t => {
    let s = '';
    for (let i = 0; i < 4; i++) {
      if (t >= tFix) {
        // after the hard cut the city names are gone; on "customer" the shards are relabelled S1-S4, each flipping in (a vertical flip is the "relabel" cue)
        if (t < cCust + .1 * i || t >= WP + WH) continue;
        const f = seg(t, cCust + .1 * i, .35, ease.io2);
        s += G(dimOf(i, t) * clamp(f * 3), T(SH.cx[i], 1283, 'S' + (i + 1), 56, COL.label, { halo: .1 }), { cx: SH.cx[i], cy: 1265, sy: Math.max(.05, f) });
        continue;
      }
      const a = i === 0 ? 0 : cCity + .13 * (i - 1), k = i === 0 ? 1 : pop(t, a, .4);   // New York is there from frame 0; the rest are stamped on "city"
      if (k < .02) continue;
      const hot = i === 0, name = CITY[i];
      let x = SH.cx[i]; const w = W(name, 52, { w: 700 }); if (x - w / 2 < 80) x = 80 + w / 2;   // 52 px so New York and Chicago keep a gap   // keep the name inside the safe area while the screen shakes
      const stamp = i === 0 ? 1 : 1.7 - .7 * Math.min(k, 1.1);
      s += G(clamp(k * 2) * (i === 0 ? 1 : dimOf(i, t)), T(x, 1283, name, 52, hot ? COL.coral : COL.label, { halo: .1 }), { cx: x, cy: 1260, s: stamp });
      // Why: the stamp ring is faded by a mask above the caption pill (y 1331-1431) so it never runs behind the caption
      if (i > 0 && k > .02 && k < 1) s += `<defs><linearGradient id="fadeG" gradientUnits="userSpaceOnUse" x1="0" y1="1230" x2="0" y2="1295"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="fadeM" maskUnits="userSpaceOnUse" x="-300" y="0" width="1700" height="2000"><rect x="-300" y="0" width="1700" height="2000" fill="url(#fadeG)"/></mask></defs><g mask="url(#fadeM)">${K.ring(SH.cx[i], 1260, 30 + 130 * k, COL.label, 6 * (1 - k), .5 * (1 - k))}</g>`;   // an ink-stamp ring
    }
    return s;
  };

  // "fine" tags on the three shards that are under the limit; set just under the limit line, above every fill
  const idleMk = t => {
    if (t < cThree || t >= tFix) return '';
    let s = '';
    for (let i = 1; i < 4; i++) { const k = pop(t, cThree + .2 * i, .35); if (k < .02) continue; s += G(clamp(k * 2) * .95, T(SH.cx[i], 984, 'fine', 56, COL.white, { halo: .1 }), { cx: SH.cx[i], cy: 962, s: .6 + .4 * Math.min(k, 1.1) }); }
    return s;
  };
  // the 7,500 on each level bar, one at a time
  const levelMk = t => {
    if (t < cSev || t >= WP + WH) return '';
    let s = '';
    for (let i = 0; i < 4; i++) {
      const k = pop(t, cSev + .12 * i, .4); if (k < .02) continue;
      const fy = yFill(LEVEL);
      s += G(clamp(k * 2) * dimOf(i, t), T(SH.cx[i], fy + 62, '7,500', 56, COL.deep, { m: 1, halo: 0 }), { cx: SH.cx[i], cy: fy + 40, s: .5 + .5 * Math.min(k, 1.1) });
    }
    // the "each" ripple: a white ring runs along the four bars
    for (let i = 0; i < 4; i++) { const u = (t - cEach - .07 * i) / .5; if (u > 0 && u < 1) s += K.ring(SH.cx[i], yFill(LEVEL), 40 + 90 * ease.o3(u), COL.white, 8 * (1 - u), .8 * (1 - u)); }
    return s;
  };

  // ================================================================ the shard row: four gauges, glow, flames, limit line
  const hotBox = t => { const j = t < tRew || (t > cTwelve + .8 && t < tFix) ? 1.6 * Math.sin(t * 47) * (t < tRew ? 1 : .8) : 0; return j; };
  const shardsMk = t => {
    let s = '';
    const h = heat(t), pulse = .5 + .5 * Math.sin(t * 9);
    // the coral glow behind New York while it burns
    if (h > .02) s += `<ellipse cx="200" cy="1000" rx="${f2(330 + 25 * pulse)}" ry="560" fill="url(#coralGlow)" opacity="${((.55 + .3 * pulse) * h).toFixed(2)}"/>`;
    const calm = t >= tFix, cutK = calm ? pop(t, tFix, .45) : 1;   // after the hard cut the row re-pops (a visible "reset")
    for (let i = 3; i >= 0; i--) {
      const fr = i === 0 ? nyFill(t) : otherFill(i, t), cx = SH.cx[i], dim = dimOf(i, t);
      let fill = COL.peri, stroke = COL.peri;
      if (i === 0 && !calm) { fill = COL.coral; stroke = h > .3 ? COL.coral : COL.peri; }
      if (calm) { fill = COL.white; stroke = i === 1 && t >= cOneShard - .1 && t < WP + WH ? COL.white : COL.peri; }
      const [cr, sp] = i === 0 ? nyCrack(t) : [0, 0], jx = i === 0 ? hotBox(t) : 0;
      const g = gauge('g' + i, cx, { fr, fill, stroke, crack: cr, split: sp });
      s += G(dim * clamp(cutK * 2), g, { cx, cy: 1005, s: .75 + .25 * Math.min(cutK, 1.12), tx: jx });
    }
    // the white cross on the melted shard (snapped line + cross: the sign of a failure)
    if (t >= cMelt + .15 && t < tFix) { const ck = pop(t, cMelt + .2, .35); s += G(clamp(ck * 2), K.cross(238, 1010, 62, COL.white, 20), { cx: 238, cy: 1010, s: .4 + .6 * ck }); }
    // the melt leaks coral out of the crack
    if (t >= cMelt && t < tFix) for (let i = 0; i < 14; i++) { const u = ((t - cMelt - i * .04) * 1.1) % 1; if (u <= 0) continue; s += K.dot(206 + (rnd(i + 30) - .3) * 90, 960 + 330 * u * u, 10, COL.coral, (1 - u) * .9); }
    s += flames(t, SH.cx[0] + 2, h * (t >= cMelt ? 1 : 1));
    // the dashed limit line: draws across the four shards on "a shard that takes", flashes on "ten thousand"
    if (t >= cLimitW && t < tFix) {
      const k = seg(t, cLimitW, .5, ease.o3), over = bump(t, cTen, .5);
      s += K.path(`M70 ${f2(Y_LIMIT)}L${f2(lerp(70, 1010, k))} ${f2(Y_LIMIT)}`, COL.white, 6 + 5 * over, 'stroke-dasharray="26 16"');
      if (k > .9) s += G(clamp((k - .9) * 10), K.R(838, Y_LIMIT - 70, 180, 56, 28, COL.indigo, `stroke="${COL.peri}" stroke-width="3"`) + T(928, Y_LIMIT - 29, 'limit', 44, COL.white, { halo: 0 }));
    }
    // after the fix the limit line stays (dimmer): the four 7,500 bars sit clearly below it, at 75 % of its height
    if (t >= tFix + .3 && t < WP + WH) { const k = seg(t, tFix + .3, .5, ease.o3); s += K.path(`M70 ${f2(Y_LIMIT)}L${f2(lerp(70, 1010, k))} ${f2(Y_LIMIT)}`, COL.white, 5, 'stroke-dasharray="26 16" opacity=".6"'); if (k > .9) s += G(clamp((k - .9) * 10) * .8, K.R(838, Y_LIMIT - 70, 180, 56, 28, COL.indigo, `stroke="${COL.peri}" stroke-width="3"`) + T(928, Y_LIMIT - 29, 'limit', 44, COL.white, { halo: 0 })); }
    // the rewind flash and the hard-cut flash
    return s;
  };

  // ================================================================ rings and flashes over the whole picture
  const flashMk = t => {
    let s = '';
    const u1 = (t - cFire) / .2; if (u1 > 0 && u1 < 1) s += `<rect x="-60" y="0" width="1200" height="1920" fill="${COL.coral}" opacity="${(.22 * (1 - u1)).toFixed(2)}"/>`;
    const u2 = (t - tRew) / .22; if (u2 > 0 && u2 < 1) s += `<rect x="-60" y="${f2(lerp(300, 1500, u2))}" width="1200" height="${f2(30 + 140 * (1 - u2))}" fill="${COL.white}" opacity="${(.5 * (1 - u2)).toFixed(2)}"/>`;   // a scan band: "rewind"
    const u3 = (t - cTen) / .18; if (u3 > 0 && u3 < 1) s += `<rect x="-60" y="0" width="1200" height="1920" fill="${COL.white}" opacity="${(.26 * (1 - u3)).toFixed(2)}"/>`;
    const u4 = (t - cMelt) / .18; if (u4 > 0 && u4 < 1) s += `<rect x="-60" y="0" width="1200" height="1920" fill="${COL.white}" opacity="${(.4 * (1 - u4)).toFixed(2)}"/>`;
    const u5 = (t - tFix) / .22; if (u5 > 0 && u5 < 1) s += `<rect x="-60" y="0" width="1200" height="1920" fill="${COL.white}" opacity="${(.6 * (1 - u5)).toFixed(2)}"/>`;
    return s;
  };
  // the four-ring "four shards" pulse on the first narration beat
  const fourMk = t => {
    if (S.COVER) return "";   // Why: the cover is frame 1.6 s; the pulse rings would sit over a shard there
    let s = '';
    for (let i = 0; i < 4; i++) { const u = (t - cFour - .09 * i) / .5; if (u > 0 && u < 1) s += K.ring(SH.cx[i], 1005, 90 + 150 * ease.o3(u), i === 0 ? COL.coral : COL.label, 9 * (1 - u), .75 * (1 - u)); }
    return s;
  };

  // ================================================================ kinetic words in the top slot (one at a time)
  // Why: the owner wants each beat's key words to land huge and leave; they all share one slot so two texts never overlap.
  const slotItem = (t, it) => {
    const a = it.a, ex = seg(t, it.b - .1, .12, ease.io2); if (t < a || ex >= 1) return '';
    const str = typeof it.s === 'function' ? it.s(t) : it.s, fill = typeof it.fill === 'function' ? it.fill(t) : (it.fill || COL.white);
    const fs0 = it.fs || 200, w = W(it.ref || str, fs0, { w: 700, m: it.m }), fs = Math.floor(fs0 * Math.min(1, (it.maxW || 860) / w)), k = it.still ? 1 : pop(t, a, .38), SB = it.base || 610, cx = it.cx || 540;
    // Why: words start at 35 % size so they punch in; a still item (frame 0) is already at full size
    let sc = (it.still ? 1 : .35 + .65 * k) * (1 - .4 * ex); for (const bt of it.bumps || []) sc *= 1 + .07 * bump(t, bt, .3);
    return G(it.still ? 1 - ex : clamp((t - a) / .07) * (1 - ex), T(cx, SB, str, fs, fill, { a: it.a2 || 'middle', m: it.m, ls: -2, halo: .09 }), { cx: it.a2 === 'start' ? it.cx : cx, cy: SB - .35 * fs, s: sc, ty: -34 * ex + (it.ty || 0) });
  };
  const SLOT = [
    // the hook (moved down and trimmed a little so the topic chip owns y 262-374 above it, lesson d): frame 0 already shows them at full size; "fire" turns the second line into ON FIRE
    { s: '3 fine.', a: 0, b: cFire - .05, still: 1, fs: 150, base: 527, fill: COL.label, bumps: [cFour] },
    { s: '1 on fire.', a: 0, b: cFire - .05, still: 1, fs: 205, base: 702, fill: COL.coral, bumps: [cFour + .1], maxW: 840 },
    { s: 'ON FIRE', a: cFire - .05, b: tRew + .02, fs: 240, base: 600, fill: COL.coral },
    // the cause (the 12,000 / 10,000 stack sits 25 px lower than before so it clears the docked topic label at y 254-320)
    { s: 'BY CITY', a: cUber + .1, b: cForty - .05, fs: 210, base: 610, fill: COL.white },
    { s: '40%', a: cForty, b: cTwelve - .05, fs: 270, base: 640, fill: COL.coral, cx: 372, maxW: 540 },
    { s: 'of all orders', a: cAll, b: cTwelve - .05, fs: 64, base: 640, fill: COL.label, cx: 745, maxW: 500 },
    { s: '12,000', a: cTwelve, b: cMelt - .05, fs: 215, base: 510, fill: COL.coral, bumps: [cTen + .3] },
    { s: 'writes a second', a: cWrites, b: cTen - .1, fs: 64, base: 606, fill: COL.label },
    { s: '&gt; 10,000', ref: '> 10,000', a: cTen, b: cMelt - .05, fs: 200, base: 722, fill: COL.white },
    { s: 'MELTING', a: cMelt, b: tFix + .1, fs: 220, base: 610, fill: COL.coral },
    // the fix
    { s: 'THE FIX', a: tFix + .02, b: cHash + .7, fs: 240, base: 610, fill: COL.white },
    { s: 'EVEN', a: cEven, b: cEach + .1, fs: 280, base: 620, fill: COL.white },
    { s: 'ONE QUERY', a: cOneQ, b: WP + .02, fs: 175, base: 500, fill: COL.white },
  ];
  const slotAll = t => SLOT.map(it => slotItem(t, it)).join('');

  // "Our own estimates, not Uber's." once, small, while the Uber Eats numbers (40 %, 12,000, 10,000) are on screen
  const noteMk = t => {
    const a = cForty, b = cMelt - .05; if (t < a || t >= b) return '';
    return G(clamp((t - a) / .25) * (1 - seg(t, b - .2, .2)), T(540, 1466, "Our own estimates, not Uber's.", 42, COL.grey, { w: 500, halo: .1 }));
  };

  // the key chip: which key the shards use right now (a small pill, never in the way of the big words)
  const chipMk = t => {
    let s = '';
    const chip = (txt, a, b) => {
      if (t < a || t >= b) return '';
      // Why: the docked topic label owns the top-left corner (x 60-360, y 254-320) from 3 s on, so the key chip is right-aligned
      // and smaller (42 px) to sit beside it instead of under or over it.
      const fs = 42, h = 64, y0 = 256, k = pop(t, a, .4), ex = seg(t, b - .15, .15, ease.io2), w = W(txt, fs, { w: 600, m: 1 }) + 56, x0 = 1020 - w;
      return G(clamp(k * 2) * (1 - ex), K.R(x0, y0, w, h, h / 2, COL.indigo, `stroke="${COL.peri}" stroke-width="4"`) + T(x0 + w / 2, y0 + h / 2 + fs * .35, txt, fs, COL.white, { m: 1, w: 600, halo: 0 }), { cx: x0 + w / 2, cy: y0 + h / 2, s: .6 + .4 * Math.min(k, 1.1) });
    };
    s += chip('shard key: city', cCity + .1, cForty - .05);
    s += chip('key = hash(customer_id)', cHash, cSofia - .25);
    return s;
  };

  // ================================================================ Sofia's orders fly into one shard; the big white arrow and the four crossed-out ones
  const PH = { x: 690, y: 520 };
  const sofiaMk = t => {
    if (t < cSofia - .15 || t >= cOneQ - .05) return '';
    const k = pop(t, cSofia - .15, .4), ex = seg(t, cOneShard + .5, .25, ease.io2);
    let s = G(clamp(k * 2) * (1 - ex), phone(PH.x, PH.y, 130, 210) + T(PH.x + 100, PH.y + 24, 'Sofia', 76, COL.white, { a: 'start', halo: .1 }), { cx: PH.x, cy: PH.y, s: .5 + .5 * Math.min(k, 1.1) });
    // five orders leave the phone one after another and land on S2, which rings white on each landing
    const tx = SH.cx[1], ty = 808;
    for (let j = 0; j < 5; j++) {
      const a = cSofia + .02 + j * .16, u = (t - a) / .5; if (u <= 0) continue;
      if (u < 1) { const e = ease.io2(u), x = lerp(PH.x - 20, tx, e), y = lerp(PH.y + 100, ty, e) - 90 * Math.sin(Math.PI * e); s += K.dot(x, y, 19, COL.white, 1); }
      const v = (t - (a + .5)) / .5; if (v > 0 && v < 1) s += K.ring(tx, ty + 20, 30 + 110 * ease.o3(v), COL.white, 10 * (1 - v), .85 * (1 - v));
    }
    return s;
  };
  // her five orders settle inside S2 as a stack of white bars on "order history": all of them in one place (a visible change in a slow stretch)
  const stackMk = t => {
    if (t < cHist || t >= WP + WH) return '';
    let s = '';
    for (let j = 0; j < 5; j++) { const k = pop(t, cHist + .09 * j, .35); if (k < .02) continue; const y = 842 + j * 30; s += G(clamp(k * 2), K.R(SH.cx[1] - 52, y, 104, 18, 9, COL.white), { cx: SH.cx[1], cy: y + 9, s: .4 + .6 * Math.min(k, 1.1), ty: -24 * (1 - Math.min(k, 1)) }); }
    const u = (t - cHist) / .6; if (u > 0 && u < 1) s += K.ring(SH.cx[1], 920, 70 + 90 * ease.o3(u), COL.white, 8 * (1 - u), .7 * (1 - u));
    return s;
  };
  const arrowsMk = t => {
    if (t < cOneQ || t >= WP + WH) return '';
    const k = pop(t, cOneQ + .05, .45);
    // one big white arrow straight into S2
    const x = SH.cx[1];
    let s = G(clamp(k * 2), K.path(`M${x} 540V680`, COL.white, 68) + `<path d="M${x - 104} 676h208L${x} 752Z" fill="${COL.white}" stroke="${COL.white}" stroke-width="8" stroke-linejoin="round"/>`, { cx: x, cy: 650, s: .4 + .6 * Math.min(k, 1.12), ty: -30 * (1 - Math.min(k, 1)) });
    // beside it, a ghost of four coral arrows (one per shard) that appear together, with ONE big white cross over the group
    const ak = pop(t, cNotFour, .35), xk = pop(t, cNotFour + .25, .3);
    if (ak > .02) {
      let grp = '';
      for (let j = 0; j < 4; j++) { const ax = 625 + j * 120; grp += K.path(`M${ax} 560V684`, COL.coral, 30, 'stroke-dasharray="20 14"') + `<path d="M${ax - 46} 686h92L${ax} 750Z" fill="${COL.coral}"/>`; }
      s += G(clamp(ak * 2) * .92, grp, { cx: 805, cy: 655, s: .5 + .5 * Math.min(ak, 1.1) });
      s += G(xk, K.cross(805, 655, 105, COL.white, 20), { cx: 805, cy: 655, s: .4 + .6 * Math.min(xk, 1.1) });
    }
    return s;
  };

  // ================================================================ the rule scene: "Shard by what you query."
  const ruleScene = t => {
    const lines = [['Shard by', cPick, COL.white], ['what you', cBusiest, COL.white], ['query.', cQuery2, COL.lilac]];
    let s = '';
    lines.forEach(([l, a, f], i) => {
      const kk = pop(t, a, .4), y = 800 + i * 220;
      s += G(clamp((t - a) / .07), T(540, y, l, 210, f, { ls: -3, halo: .06 }), { cx: 540, cy: y - 70, s: (.5 + .5 * Math.min(kk, 1.1)) * (i === 2 ? 1 + .09 * bump(t, cAlready, .3) + .09 * bump(t, cHas, .3) : 1), ty: 36 * (1 - Math.min(kk, 1)) });
    });
    const sw = seg(t, cQuery2 + .05, .5, ease.o3); s += K.R(540 - 330 * sw, 1250, 660 * sw, 14, 7, COL.lilac);
    return s;
  };

  // ================================================================ the last lines: save prompt with a bookmark
  const saveMk = t => {
    if (t < tSave || t >= cEnd) return '';
    const k = pop(t, cSave, .5), fall = 1 - clamp(k > 1 ? 1 : k);
    let s = G(clamp((t - cSave) / .08), `<path d="M470 360H610V600L540 540L470 600Z" fill="${COL.white}" stroke="${COL.peri}" stroke-width="10" stroke-linejoin="round"/>`, { ty: -240 * fall, cx: 540, cy: 480, s: 1.5 * (1 + .04 * Math.sin((t - cSave) * 7) * (1 - fall)), rot: 4 * Math.sin((t - cSave) * 5) * (1 - fall) });
    const lines = [['Save this', cSave], ['before you', cBefore], ['shard.', cShardEnd]];
    lines.forEach(([l, a], i) => { const kk = pop(t, a, .4), y = 850 + i * 165; s += G(clamp((t - a) / .07), T(540, y, l, 128, i === 2 ? COL.lilac : COL.white, { halo: .06 }), { cx: 540, cy: y - 36, s: .5 + .5 * kk, ty: 30 * (1 - kk) }); });
    return s;
  };

  // ================================================================ draw: one SVG per frame, a whip pan into the rule, shake on the picture
  const DEFS = `<defs><linearGradient id="scr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${COL.indigo}"/><stop offset=".55" stop-color="${COL.deep}"/></linearGradient>` +
    `<radialGradient id="coralGlow"><stop offset="0" stop-color="${COL.coral}" stop-opacity=".38"/><stop offset="1" stop-color="${COL.coral}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="heroGlow"><stop offset="0" stop-color="${COL.indigo}" stop-opacity=".75"/><stop offset="1" stop-color="${COL.indigo}" stop-opacity="0"/></radialGradient></defs>`;
  // Why: a whip pan (the old scene slides out left, the new one in from the right, both horizontally blurred) is a visible
  // change that also says "next". The outgoing scene fades in the first quarter of the pan and the incoming one only appears
  // in its last third, so readable text is never seen half off the screen.
  const place = (t, o, fn) => {
    if (t < o.a || t >= o.b) return '';
    let x = 0, u = 0;
    if (o.inW !== undefined && t < o.inW + WH) { u = clamp((t - o.inW) / WH); x = (1 - ease.io3(u)) * 1200; }
    if (o.outW !== undefined && t >= o.outW) { u = clamp((t - o.outW) / WH); x = -ease.io3(u) * 1200; }
    const sd = x === 0 ? 0 : 55 * Math.sin(Math.PI * u) + 3, fid = 'wb' + (o.id || '');
    const filt = sd > 3.5 ? ` filter="url(#${fid})"` : '', def = sd > 3.5 ? `<filter id="${fid}" x="-30%" y="-5%" width="160%" height="110%"><feGaussianBlur stdDeviation="${sd.toFixed(1)} 0"/></filter>` : '';
    let op = 1;
    if (o.inW !== undefined && t < o.inW + WH) op = Math.min(op, clamp((clamp((t - o.inW) / WH) - .7) / .2));
    if (o.outW !== undefined && t >= o.outW) op = Math.min(op, 1 - clamp(clamp((t - o.outW) / WH) / .25));
    return op < .01 ? '' : def + `<g transform="translate(${f2(x)} 0)" opacity="${op.toFixed(3)}"${filt}>${fn(t)}</g>`;
  };
  // the shard scene: the picture (full shake) and the words (a third of the shake, so text stays readable and inside the safe area)
  const shardScene = t => {
    const [sx, sy] = shake(t), hz = t < tRew + .05 ? hookZoom(t) : 1;
    const world = `<g transform="translate(${f2(sx)} ${f2(sy)})">${shardsMk(t)}${dotsMk(t)}${fourMk(t)}${sofiaMk(t)}${stackMk(t)}${arrowsMk(t)}</g>`;
    const words = `<g transform="translate(${f2(sx * .3)} ${f2(sy * .3)})">${labelsMk(t)}${idleMk(t)}${levelMk(t)}${chipMk(t)}${noteMk(t)}${slotAll(t)}</g>`;
    return `<g transform="translate(540 960) scale(${hz.toFixed(4)}) translate(-540 -960)">${world}${words}</g>${flashMk(t)}`;
  };
  S.draw(t => {
    if (t >= cEnd) return '';
    let s = DEFS;
    if (t < tSave) {
      // Why: a soft indigo glow behind the hero gives depth without a coloured background (owner: globe palette only)
      s += `<ellipse cx="540" cy="1000" rx="760" ry="900" fill="url(#heroGlow)" opacity=".8"/>`;
      s += place(t, { a: 0, b: WP + WH, outW: WP, id: 'a' }, shardScene);
      s += place(t, { a: WP, b: tSave, inW: WP, id: 'b' }, ruleScene);
    }
    s += saveMk(t);
    return s;
  });

  // ================================================================ topic chip (REEL-BRIEF lesson d): the viewer must know the topic from frame 0
  // Why: the reel opened on the problem but never named the subject; a viewer saw the crash and not what it teaches. The chip is
  // big (and in the cover at 1.6 s) while the hook plays, then docks as a small label top-left so a late joiner still sees it.
  const TOPIC = 'SHARDING';
  const CHIP_BIG = 72, CHIP_DOCK = 42;  // px: the brief wants >= 64 big and >= 40 docked
  const CHIP_HOLD = 2.6, CHIP_MOVE = .4;     // s: held >= 2.5 s, then docks during the next cut so the move is hidden in motion
  const CHIP_Y = 262, CHIP_DOCK_Y = 254;     // px: both below the top safe zone (y >= 250); the hook text sits under the big chip
  // Why: lilac caps on the indigo card with the globe's periwinkle rim is the palette's one accent-on-card pairing; it is an HTML
  // layer above the SVG so the camera shake and whip pans never move it (a label that wobbles is harder to read).
  const chip = S.mk(TOPIC, 'width:max-content;z-index:25;white-space:nowrap;font:700 72px/1 var(--sans);letter-spacing:.1em;color:#E8D2FF;background:#2C3355;border:3px solid #7E86B8;border-radius:999px;padding:.26em .4em .26em .55em');
  S.each(t => {
    const k = ease.io3(clamp((t - CHIP_HOLD) / CHIP_MOVE)), fs = lerp(CHIP_BIG, CHIP_DOCK, k);
    chip.style.fontSize = fs.toFixed(2) + 'px';
    // Why: the docked label is a thin strip (8 px padding) so it stays clear of the kinetic words that start near y 330 in later scenes
    const pv = lerp(.26 * CHIP_BIG, 8, k); chip.style.paddingTop = chip.style.paddingBottom = pv.toFixed(1) + 'px';
    // Why: left is the centre-aligned big position easing into the left margin (x 60), so measure the chip at its current size
    const w = chip.offsetWidth;
    chip.style.left = lerp(540 - w / 2, 60, k).toFixed(1) + 'px'; chip.style.top = lerp(CHIP_Y, CHIP_DOCK_Y, k).toFixed(1) + 'px';
    // Why: the end card names the topic itself in big type, so the dock label fades out as the card arrives
    const o = 1 - clamp((t - cEnd) / .25); chip.style.opacity = o.toFixed(3); chip.style.visibility = o < .004 ? 'hidden' : 'visible';
  });

  // ================================================================ end card: wordmark, address, topic line, link in bio
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  S.mk(mark(64, 56), 'left:0;width:1080px;top:560px;display:flex;justify-content:center;align-items:center;gap:20px', endG);
  S.mk('<div style="font:600 150px/1 var(--sans);letter-spacing:-.05em;white-space:nowrap">tech.katta.cc</div>', 'left:0;width:1080px;top:650px;text-align:center', endG);
  const topic = S.mk('<div style="font:600 92px/1.1 var(--sans);letter-spacing:-.03em;color:#E8D2FF;white-space:nowrap">Sharding</div>', 'left:0;width:1080px;top:860px;text-align:center', endG);
  const bio = S.mk('<span style="display:inline-flex;align-items:center;padding:16px 46px 18px;border-radius:999px;background:var(--light);color:var(--light-ink);font:700 60px/1 var(--mono)">link in bio</span>', 'left:0;width:1080px;top:1040px;text-align:center', endG);
  S.each(t => {
    const a = pop(t, cEnd, .5), o = clamp(a * 2);
    endG.style.opacity = o.toFixed(3); endG.style.visibility = o < .004 ? 'hidden' : 'visible';
    endG.style.transform = `scale(${(.9 + .1 * a).toFixed(4)})`; endG.style.transformOrigin = '540px 900px';
    const b = pop(t, cEnd + .35, .4); bio.style.opacity = clamp(b).toFixed(3); bio.style.transform = `translateY(${((1 - b) * 30 + 7 * Math.sin((t - cEnd) * 5) * b).toFixed(1)}px)`;   // Why: a small bounce keeps the end card alive for its hold
    topic.style.opacity = clamp(pop(t, cEnd + .18, .4)).toFixed(3);
  });

  // ================================================================ lint panels: what is on screen when (an EMPTY line would be a dead moment)
  S.panel('hook: 3 fine, 1 on fire', 0, tRew); S.panel('rewind', tRew, cCity); S.panel('sharded by city', cCity, cForty); S.panel('40% of orders', cForty, cTwelve); S.panel('12,000 writes', cTwelve, cTen);
  S.panel('12,000 > 10,000', cTen, cMelt); S.panel('melting: crack, cross', cMelt, tFix); S.panel('THE FIX', tFix, cCust); S.panel('hash(customer_id)', cCust, cEven); S.panel('EVEN at 7,500', cEven, cSofia);
  S.panel("Sofia's orders into one shard", cSofia, cOneQ); S.panel('one query vs four', cOneQ, WP); S.panel('the rule', WP, tSave); S.panel('save prompt', tSave, cEnd); S.panel('end card', cEnd, S.TOTAL + 1);
};

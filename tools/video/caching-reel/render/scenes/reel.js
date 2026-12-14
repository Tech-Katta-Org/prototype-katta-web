/* The reel, v3 "attention" (PREPRODUCTION.md). Every time in it is a word cue from audio/reel.words.json.
   Frame 1 is the problem already moving: a big database cracking under a flood of coral request dots, with the huge text
   "Your cache did this." Then a whip pan to the cause: 7 PM, 10,000 phones, one menu card, Redis catching every request
   in 1 ms; the copy's TTL runs out (shatter), 5,000 requests fall through the empty Redis box and the database floods,
   cracks and gets a white cross. A hard cut to calm: THE FIX; one lone request rebuilds the copy while a grey queue waits,
   then a white burst. "1" next to a struck-out 5,000, the price flip ($14 to $16) with the cached copy deleted (not
   overwritten), the save prompt and the end card. Everything except the caption pill and the end card is one SVG
   drawn per frame in S.draw. The globe of the template engine is switched off. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE } = S, { C, W } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);
  const f2 = K.f2;

  // ================================================================ cues (the narration is the clock)
  const cDb0 = cue('database', 0), cSeven = cue('Seven'), cTen = cue('Ten thousand'), cPeople = cue('people'), cOpen = cue('open the'), cSame = cue('same', 0), cUber = cue('Uber'), cMenu = cue('menu');
  const cCached = cue('cached'), cRedis = cue('Redis'), cOneMs = cue('one millisecond'), cEach = cue('each'), cThen = cue('Then the'), cExpires = cue('expires');
  const cFive = cue('Five thousand', 0), cMiss = cue('miss'), cSameInst = cue('same instant'), cEvery = cue('every one'), cHits = cue('hits the'), cDb1 = cue('database', 1), cFalls = cue('falls over');
  const cFix = cue('The fix'), cLetOne = cue('let one'), cOneReq = cue('one request'), cRebuild = cue('rebuild the'), cWhile = cue('while the'), cWaitW = cue('wait for'), cIt = cue('for it', 0, .2);
  const cOneRebuild = cue('One rebuild'), cNot = cue('not five'), cFive2 = cue('five thousand', 1);
  const cAnd = cue('And when'), cPrice = cue('price'), cChanges = cue('changes'), cDelete = cue('delete'), cDont = cue("don't"), cOverwrite = cue('overwrite');
  const cSave = cue('Save this'), cBefore = cue('before your'), cNext = cue('next launch');
  const cEnd = S.endOf('launch') + .12;   // the end card follows the last spoken word

  GLOBE.key(0, { op: 0 });   // the template's globe is not part of this reel
  S.capFrom = cSeven;        // the hook has no caption pill (owner: frame 1 is the problem, not subtitles)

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
  const fmt = n => n.toLocaleString('en-US');   // 5,000 / 10,000 with the comma the viewer expects

  // ================================================================ scene times and camera
  const WH = .2;                                  // a whip pan lasts 0.2 s (long enough to read as a pan, short enough to stay a cut)
  const W1 = cSeven - .12, W2 = cOneRebuild - .08, W3 = cAnd - .08;   // whip pans: hook -> cause, fix -> "1", "1" -> price
  const tFix = cFix - .02, tSave = cSave - .05;   // hard cuts: crash -> calm, price -> save prompt
  // Why: shakes are short decaying bursts on the beats that hurt or land; the biggest is the crash on "falls over".
  const BURSTS = [[cSeven, 8], [cTen, 6], [cSame, 6], [cCached + .2, 6], [cExpires, 16], [cFive, 8], [cMiss, 8], [cFalls - .05, 24], [cFalls + .22, 16], [cOneRebuild, 8], [cNot, 8], [cPrice, 7], [cDelete, 9], [cOverwrite + .1, 6]];
  const shake = t => {
    let x = 0, y = 0;
    // Why: the hook is a database that is already breaking, so the screen never stops trembling until the whip pan
    if (t < W1 + WH) { const a = 7 * (1 - .3 * clamp(t / 2)); x += a * Math.sin(t * 61) * Math.cos(t * 17); y += a * .7 * Math.sin(t * 53 + 1); }
    // Why: the database trembles harder and harder as the flood rises (the build-up before the crash)
    if (t > cEvery && t < cFalls - .05) { const a = 1.5 + 7 * clamp((t - cEvery) / (cFalls - cEvery)); x += a * Math.sin(t * 70); y += a * .6 * Math.sin(t * 57 + 2); }
    for (const [a, A] of BURSTS) { const u = t - a, len = A > 20 ? .85 : .55; if (u < 0 || u > len) continue; const d = Math.exp(-(A > 20 ? 4.5 : 6.5) * u); x += A * d * Math.sin(u * 95); y += A * .6 * d * Math.sin(u * 80 + 1.3); }
    return [x, y];
  };
  // Why: a slow push-in keeps frame 1 from ever being still; the punch-in on the crash puts the database in your face.
  const hookZoom = t => 1 + .05 * clamp(t / W1);

  // ================================================================ small drawing helpers
  // a group with opacity, translate, rotate and scale about (cx, cy)
  const G = (op, inner, o = {}) => {
    if (op < .01) return '';
    const { tx = 0, ty = 0, s = 1, sy, cx = 0, cy = 0, rot = 0 } = o;
    return `<g opacity="${op.toFixed(3)}" transform="translate(${f2(tx)} ${f2(ty)}) translate(${f2(cx)} ${f2(cy)}) rotate(${f2(rot)}) scale(${s.toFixed(4)} ${(sy === undefined ? s : sy).toFixed(4)}) translate(${f2(-cx)} ${f2(-cy)})">${inner}</g>`;
  };
  // text with a dark halo so it stays readable over dots and glows; centred unless o.a says otherwise
  const T = (x, y, s, fs, fill, o = {}) => `<text x="${f2(x)}" y="${f2(y)}" font-size="${fs}" font-weight="${o.w || 700}" fill="${fill}" text-anchor="${o.a || 'middle'}"${o.m ? ' class="m"' : ''} stroke="${COL.bg}" stroke-width="${f2((o.halo === undefined ? .08 : o.halo) * fs)}" paint-order="stroke" stroke-linejoin="round"${o.ls ? ` letter-spacing="${o.ls}"` : ''}>${s}</text>`;
  // Why: a phone is the viewer's own device, so it is the "person" in every crowd (small and simple, no logo).
  const phone = (x, y, w, h, scr = COL.deep, lit = 0) => `<rect x="${f2(x - w / 2)}" y="${f2(y - h / 2)}" width="${f2(w)}" height="${f2(h)}" rx="${f2(w * .2)}" fill="${COL.peri}"/><rect x="${f2(x - w * .42)}" y="${f2(y - h * .43)}" width="${f2(w * .84)}" height="${f2(h * .86)}" rx="${f2(w * .13)}" fill="${scr}"/>` +
    (lit > .01 ? `<rect x="${f2(x - w * .42)}" y="${f2(y - h * .43)}" width="${f2(w * .84)}" height="${f2(h * .86)}" rx="${f2(w * .13)}" fill="${COL.lilac}" opacity="${lit.toFixed(2)}"/>` : '');
  // a small padlock: "this request holds the rebuild"
  const lock = (x, y, s, fill = COL.lilac) => G(1, `<rect x="-20" y="-6" width="40" height="32" rx="8" fill="${fill}"/>` + K.path('M-11 -6V-16Q-11 -28 0 -28Q11 -28 11 -16V-6', fill, 7) + `<circle cx="0" cy="10" r="5" fill="${COL.deep}"/>`, { tx: x, ty: y, s });

  // ================================================================ the database cylinder (hero of the hook and of the crash)
  // Why: one cylinder serves every picture of the database (calm, flooded, cracked), so the crash in the hook and the crash
  // at the end look like the same object. (cx, cy) is its centre; w wide, h tall including both ellipses.
  const CRACK = [[.10, 0], [.01, .17], [.15, .33], [.03, .52], [.17, .70], [.06, .86], [.12, 1]];   // zigzag, fractions of width (from centre) and height
  const cyl = (id, cx, cy, w, h, o = {}) => {
    const ry = o.ry || 60, rx = w / 2, x0 = cx - rx, x1 = cx + rx, yt = cy - h / 2 + ry, yb = cy + h / 2 - ry, flood = o.flood || 0, stroke = o.stroke || COL.peri;
    const body = `M${f2(x0)} ${f2(yt)}A${rx} ${ry} 0 0 1 ${f2(x1)} ${f2(yt)}V${f2(yb)}A${rx} ${ry} 0 0 1 ${f2(x0)} ${f2(yb)}Z`;
    const piece = () => {
      let s = `<path d="${body}" fill="url(#scr)" stroke="${stroke}" stroke-width="9" stroke-linejoin="round"/>`;
      for (const f of [.4, .74]) { const y = yt + (yb - yt) * f; s += K.path(`M${f2(x0)} ${f2(y)}A${rx} ${ry} 0 0 0 ${f2(x1)} ${f2(y)}`, stroke, 6, 'opacity=".5"'); }
      // the coral flood rises inside the body (clipped to its outline)
      if (flood > .01) { const top = lerp(yb + ry, yt - ry, flood); s += `<clipPath id="${id}f"><path d="${body}"/></clipPath><rect x="${f2(x0 - 10)}" y="${f2(top)}" width="${w + 20}" height="${f2(yb + ry - top + 10)}" fill="${COL.coral}" clip-path="url(#${id}f)" opacity=".93"/>`; }
      s += `<ellipse cx="${cx}" cy="${f2(yt)}" rx="${rx}" ry="${ry}" fill="${COL.line}" stroke="${stroke}" stroke-width="9"/>`;
      if (flood > .55) s += `<ellipse cx="${cx}" cy="${f2(yt)}" rx="${rx - 5}" ry="${ry - 5}" fill="${COL.coral}" opacity="${(.93 * clamp((flood - .55) / .35)).toFixed(2)}"/>`;
      if (o.label) s += T(cx, yt + 20, o.label, 56, flood > .8 ? COL.white : COL.label, { halo: flood > .8 ? .1 : .06 });
      return s;
    };
    const yTop = yt - ry, yBot = yb + ry, pts = CRACK.map(([fx, fy]) => [cx + fx * w, yTop + fy * (yBot - yTop)]);
    const cr = o.crack || 0, sp = o.split || 0;
    if (cr <= 0) return piece();
    // the crack line grows from the top rim downward (cr 0..1)
    const n = (pts.length - 1) * clamp(cr), k = Math.floor(n), part = pts.slice(0, k + 1);
    if (k < pts.length - 1) { const a = pts[k], b = pts[k + 1], u = n - k; part.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u)]); }
    const line = 'M' + part.map(p => f2(p[0]) + ' ' + f2(p[1])).join('L');
    const crackLn = K.path(line, COL.coral, 22, 'opacity=".55"') + K.path(line, COL.white, 7);
    if (sp <= 0) return piece() + crackLn;
    // after the crack has run through, the two halves pull apart: the right one drops and tilts
    const full = pts.map(p => f2(p[0]) + ' ' + f2(p[1])).join('L'), poly = side => `M${side} ${f2(yTop - 20)}L${full}L${side} ${f2(yBot + 20)}Z`;
    const pc = piece();
    return `<clipPath id="${id}l"><path d="${poly(x0 - 80)}"/></clipPath><clipPath id="${id}r"><path d="${poly(x1 + 80)}"/></clipPath>` +
      `<g transform="translate(${f2(-10 * sp)} ${f2(2 * sp)}) rotate(${f2(-2.5 * sp)} ${f2(x0)} ${f2(yb)})"><g clip-path="url(#${id}l)">${pc}</g></g>` +
      `<g transform="translate(${f2(24 * sp)} ${f2(18 * sp)}) rotate(${f2(5 * sp)} ${f2(x1)} ${f2(yb)})"><g clip-path="url(#${id}r)">${pc}</g></g>` +
      // Why: the broken edge of the left half stays outlined in white so the crack reads on a coral flood
      K.path(line, COL.white, 5, 'opacity=".85"');
  };

  // ================================================================ scene 1: the hook (database cracking under the coral flood)
  const HK = { cx: 540, cy: 1030, w: 640, h: 740, ry: 90 };
  // Why: frame 0 must already be mid-disaster, so the flood starts at 55 % and the crack at 60 %, then both keep growing until the cross lands.
  const hookFlood = t => .55 + .45 * seg(t, 0, 1.5, ease.io2);
  const hookCrack = t => .6 + .4 * clamp(t / .7);
  const hookSplit = t => .18 + .82 * seg(t, .4, 1.4, ease.io2);
  const hookDots = t => {
    let s = '';
    for (let i = 0; i < 170; i++) {
      // Why: a wall of dots falling onto the database from the first frame (phases are offset so frame 0 is already full)
      const per = .55 + .35 * rnd(i + 3), u = ((t / per + rnd(i)) % 1 + 1) % 1, x0 = 110 + 860 * rnd(i + 9), y0 = 650 + 40 * rnd(i + 13);
      const k = u * u * .5 + u * .5, x = lerp(x0, 540 + (x0 - 540) * .5, ease.o2(u)), y = lerp(y0, 850 + 560 * rnd(i + 21), k);
      s += K.dot(x, y, 10 + 6 * rnd(i + 5), COL.coral, Math.min(1, u * 8) * (1 - clamp((u - .8) / .2)) * .95);
    }
    return s;
  };
  const hookScene = t => {
    const fl = hookFlood(t), pulse = .5 + .5 * Math.sin(t * 9), cx = HK.cx;
    let s = `<ellipse cx="${cx}" cy="1040" rx="${f2(560 + 30 * pulse)}" ry="640" fill="url(#coralGlow)" opacity="${(.6 + .3 * pulse).toFixed(2)}"/>`;
    s += cyl('hk', HK.cx, HK.cy, HK.w, HK.h, { ry: HK.ry, flood: fl, crack: hookCrack(t), split: hookSplit(t) });
    // coral spills out of the crack and falls (a leak the viewer reads as the database failing)
    for (let i = 0; i < 26; i++) { const u = ((t * 1.1 + rnd(i + 50)) % 1), side = i % 2 ? 1 : -1, x = 560 + side * (30 + 190 * u * rnd(i + 60)), y = 900 + rnd(i + 70) * 260 + 220 * u * u; s += K.dot(x, y, 9 + 5 * rnd(i + 80), COL.coral, (1 - u) * .9); }
    s += hookDots(t);
    // the white cross lands on the break before the voice says "database": the cover (1.6 s) already shows it
    const ck = pop(t, cDb0 - .3, .4);
    s += G(clamp(ck * 2), K.cross(620, 1110, 70, COL.white, 22), { cx: 620, cy: 1110, s: .4 + .6 * ck });
    // Why: the topic chip (lesson d) owns y 262-374 above the title, so the database group (everything built above, glow, flood,
    // dots, cross) is shrunk to 94 % and pushed down below the title instead of letting the chip collide with either.
    s = `<g transform="translate(32.4 124.6) scale(.94)">${s}</g>`;
    // the huge title: two lines, the stake in coral (moved down 85 px to make room for the topic chip above it)
    const sc = (t < .3 ? lerp(1.08, 1, ease.o3(t / .3)) : 1) * (1 + .05 * bump(t, cue('cache'), .3) + .06 * bump(t, cDb0, .3));
    s += G(1, T(540, 525, 'Your cache', 144, COL.white, { ls: -3, halo: .09 }) + T(540, 675, 'did this.', 150, COL.coral, { ls: -3, halo: .09 }), { cx: 540, cy: 595, s: sc });
    return s;
  };

  // ================================================================ scene 2-5: the cause (7 PM, 10,000 phones, one menu, Redis, TTL, miss, flood, crash)
  const STRIP_Y = 580, strip = j => 540 + (j - 5.5) * 82;   // 12 phones in a row stand for the 10,000
  const RD = { x0: 100, x1: 980, cy: 850, h: 240 };         // the Redis box
  // Why: 280 tall at cy 1160 puts the database's bottom edge at ~1305, >= 24 px above the caption pill (top ~1331); it was touching it
  const DB = { cx: 540, cy: 1160, w: 600, h: 280, ry: 70 };   // the database in the stack
  const DB_TOP = DB.cy - DB.h / 2 + DB.ry + 10;             // where dots land on the database
  const CHIP = { cx: 685, w: 400, h: 110 };                  // the cached copy inside Redis

  const clockMk = t => {
    const a = cSeven, b = cTen - .08; if (t < a || t >= b + .3) return '';
    const k = pop(t, a + .1, .45), ex = seg(t, b, .25, ease.io2), x = 540, y = 960, r = 220;
    // Why: the minute hand sweeps the last 15 minutes in half a second and stops on 12 (it is exactly 7:00); the hour hand sits on 7
    const m = 270 + 90 * seg(t, a + .15, .7, ease.io3) + 2 * bump(t, a + .85, .25), h = 210;
    const hand = (deg, len, w) => K.path(`M${x} ${y}L${f2(x + len * Math.sin(deg * Math.PI / 180))} ${f2(y - len * Math.cos(deg * Math.PI / 180))}`, COL.white, w);
    let ticks = ''; for (let i = 0; i < 12; i++) { const d = i * 30 * Math.PI / 180; ticks += K.path(`M${f2(x + (r - 34) * Math.sin(d))} ${f2(y - (r - 34) * Math.cos(d))}L${f2(x + (r - 10) * Math.sin(d))} ${f2(y - (r - 10) * Math.cos(d))}`, COL.peri, i % 3 ? 8 : 14); }
    return G(clamp(k * 2) * (1 - ex), `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#scr)" stroke="${COL.peri}" stroke-width="14"/>` + ticks + hand(m, 150, 15) + hand(h, 96, 22) + `<circle cx="${x}" cy="${y}" r="14" fill="${COL.white}"/>`, { cx: x, cy: y, s: (.3 + .7 * k) * (1 - .4 * ex) });
  };

  // the crowd: 54 phones in a grid that pops in on "Ten thousand", lights up on "open", then 12 of them move to the strip on "same"
  const GR = { cols: 9, rows: 6 };
  const crowdMk = t => {
    if (t < cTen || t >= tFix) return '';
    const m = seg(t, cSame - .05, .55, ease.io3);   // grid -> strip
    let s = '';
    for (let i = 0; i < GR.cols * GR.rows; i++) {
      const c = i % GR.cols, r = Math.floor(i / GR.cols), d = Math.hypot(c - 4, (r - 2.5) * 1.1);
      const k = pop(t, cTen + .04 * d, .4); if (k < .01) continue;
      const j = i % 12, gx = 540 + (c - 4) * 108, gy = 720 + r * 104 + 4 * Math.sin(t * 4 + i), sx = strip(j), sy = STRIP_Y;
      const keep = i < 12, sc = lerp(1, keep ? 52 / 58 : 0, m), lit = clamp((t - cOpen - rnd(i) * .55) / .12);
      // Why: the phones that stay in the strip are the first 12; the others shrink into them so the crowd seems to funnel upward
      s += G(clamp(k * 2), phone(0, 0, 58, 86, COL.deep, lit), { tx: lerp(gx, sx, m), ty: lerp(gy, sy, m), s: Math.max(.001, sc * (.3 + .7 * Math.min(k, 1.15))) });
    }
    return s;
  };

  const cardMk = t => {
    const a = cSame + .1, b = cCached; if (t < a || t >= cCached + .6) return '';
    const k = pop(t, a, .5), sh = seg(t, b, .5, ease.io3), x = lerp(540, DB.cx, sh), y = lerp(1025, DB.cy, sh);
    let s = `<rect x="220" y="860" width="640" height="330" rx="44" fill="url(#scr)" stroke="${COL.peri}" stroke-width="9"/><rect x="220" y="860" width="640" height="120" rx="44" fill="${COL.peri}"/><rect x="220" y="930" width="640" height="50" fill="${COL.peri}"/>`;
    s += T(540, 945, "Joe's Pizza", 72, COL.deep, { halo: 0 }) + T(260, 1090, 'Margherita', 56, COL.label, { a: 'start', halo: 0 }) + T(820, 1095, '$14', 84, COL.white, { a: 'end', m: 1, halo: 0 });
    return G(clamp(k * 2) * (1 - sh), s, { cx: 540, cy: 1025, tx: x - 540, ty: y - 1025, s: (.4 + .6 * k) * (1 - .75 * sh) });
  };
  // dashed lines from every phone to the card top: "everyone opens the same menu"
  const pointMk = t => {
    const a = cSame + .15, b = cCached; if (t < a || t >= b + .1) return '';
    let s = '';
    for (let j = 0; j < 12; j++) { const u = seg(t, a + j * .02, .35), x0 = strip(j), y0 = STRIP_Y + 45, x1 = lerp(x0, 540, .85), y1 = 860; s += K.path(`M${f2(x0)} ${y0}L${f2(lerp(x0, x1, u))} ${f2(lerp(y0, y1, u))}`, COL.lilac, 4, 'opacity=".45"'); }
    return G(1 - seg(t, b - .05, .2), s);
  };
  const noteMk = t => {   // "Our own estimates, not Uber's." once, while Uber Eats traffic numbers are on screen
    const a = cUber, b = cCached + .1; if (t < a || t >= b) return '';
    return G(clamp((t - a) / .2) * (1 - seg(t, b - .2, .2)), T(540, 1275, "Our own estimates, not Uber's.", 44, COL.grey, { w: 500, halo: .1 }));
  };

  // Redis: a wide box with its label and, while it is alive, the cached copy (a chip with a draining TTL bar)
  const redisMk = t => {
    const a = cCached + .15; if (t < a) return '';
    const k = pop(t, a, .5), dead = t >= cExpires;
    const y0 = RD.cy - RD.h / 2, w = RD.x1 - RD.x0;
    let s = `<rect x="${RD.x0}" y="${y0}" width="${w}" height="${RD.h}" rx="52" fill="url(#scr)" stroke="${dead ? COL.grey : COL.peri}" stroke-width="9"${dead ? ' stroke-dasharray="22 16"' : ''}/>`;
    s += T(150, RD.cy + 14, 'Redis', 84, dead ? COL.grey : COL.label, { a: 'start', halo: 0 });
    if (t >= cThen && t < cExpires + .6) s += G(clamp((t - cThen) / .15) * (1 - clamp((t - cExpires - .3) / .3)), T(150, RD.cy + 88, 'TTL', 56, COL.grey, { a: 'start', halo: 0 }));
    if (!dead) {
      // the copy chip pops in with the box; its TTL bar drains between "then" and "expires"
      const ck = pop(t, a + .2, .4), left = 1 - clamp((t - cThen) / (cExpires - cThen)), wob = t >= cThen ? 3 * Math.sin(t * 40) * (1 - left) : 0;
      let chip = `<rect x="${CHIP.cx - CHIP.w / 2}" y="${RD.cy - 55}" width="${CHIP.w}" height="${CHIP.h}" rx="34" fill="${COL.peri}"/>` + T(CHIP.cx, RD.cy + 20, "Joe's Pizza", 58, COL.deep, { halo: 0 });
      if (t >= cThen) chip += `<rect x="${CHIP.cx - 170}" y="${RD.cy + 36}" width="340" height="12" rx="6" fill="${COL.deep}" opacity=".5"/><rect x="${CHIP.cx - 170}" y="${RD.cy + 36}" width="${f2(340 * left)}" height="12" rx="6" fill="${left < .4 ? COL.coral : COL.white}"/>`;
      s += G(clamp(ck * 2), chip, { cx: CHIP.cx, cy: RD.cy, s: .5 + .5 * ck, tx: wob });
    } else {
      // Why: the copy shatters into 8 fragments that fly out and fade, with a coral ring: the "disaster" beat before the flood
      const u = (t - cExpires) / .9;
      if (u < 1) for (let i = 0; i < 8; i++) {
        const fx = CHIP.cx - CHIP.w / 2 + (i % 4) * CHIP.w / 4, fy = RD.cy - 55 + Math.floor(i / 4) * CHIP.h / 2, ang = (rnd(i + 90) - .5) * 2.2 + (i % 4 < 2 ? Math.PI * .9 : 0) + Math.PI * .05;
        const sp = 90 + 220 * rnd(i + 91), e = ease.o3(Math.min(1, u * 1.3));
        s += G(1 - clamp((u - .45) / .55), `<rect x="${f2(fx)}" y="${f2(fy)}" width="${CHIP.w / 4}" height="${CHIP.h / 2}" rx="6" fill="${COL.peri}"/>`, { tx: Math.cos(ang) * sp * e, ty: Math.sin(ang) * sp * e + 160 * e * e, rot: 140 * (rnd(i + 92) - .5) * e, cx: fx + CHIP.w / 8, cy: fy + CHIP.h / 4 });
      }
      s += K.ring(CHIP.cx, RD.cy, 60 + 360 * ease.o3(clamp(u)), COL.coral, 16 * (1 - clamp(u)), .9 * (1 - clamp(u)));
    }
    return G(clamp(k * 2), s, { cx: 540, cy: RD.cy, s: .5 + .5 * k, ty: -80 * (1 - Math.min(k, 1)) });
  };

  // the dots: a coral request falls from a phone; a hit comes back white (the cached answer) with a "1 ms" flash
  const dotsMk = t => {
    let s = '';
    const y0 = STRIP_Y + 45;
    if (t >= cSame + .25 && t < cCached + .1) {   // everyone asks the same menu
      for (let i = 0; i < 36; i++) { const j = i % 12, u = (t * 1.4 + rnd(i)) % 1, e = ease.io2(u); s += K.dot(lerp(strip(j), 540, .85 * e), lerp(y0, 860, e), 11, COL.coral, Math.min(1, u * 8) * (1 - clamp((u - .85) / .15))); }
    } else if (t >= cRedis - .1 && t < cExpires) {   // Redis catches every request: down in coral, back in white
      for (let i = 0; i < 36; i++) {
        const j = i % 12, tx = lerp(strip(j), 540, .4), u = (t * 1.7 + rnd(i)) % 1, ry = RD.cy - RD.h / 2 - 6;
        if (u < .5) s += K.dot(lerp(strip(j), tx, ease.io2(u / .5)), lerp(y0, ry, ease.io2(u / .5)), 11, COL.coral, Math.min(1, u * 10));
        else s += K.dot(lerp(tx, strip(j), ease.io2((u - .5) / .5)), lerp(ry, y0, ease.io2((u - .5) / .5)), 11, COL.white, 1 - clamp((u - .85) / .15));
      }
    } else if (t >= cExpires + .1 && t < tFix) {   // the copy is gone: every request falls through the empty Redis box onto the database
      const t0 = cExpires + .1;
      for (let i = 0; i < 170; i++) {
        const st = t0 + Math.pow(i / 170, 1.25) * (cEvery - t0 + .4), tk = t - st; if (tk < 0) continue;
        const j = i % 12, u = (tk / .85) % 1, x1 = 540 + (rnd(i + 5) - .5) * 440, k = u * .6 + u * u * .4;
        if (t > cFalls + .4) { /* after the crash the dots keep falling past the broken halves */ }
        s += K.dot(lerp(strip(j), x1, ease.io2(u)), lerp(y0, DB_TOP + 8, k), 10 + 3 * rnd(i + 11), COL.coral, Math.min(1, u * 8) * (1 - clamp((u - .9) / .1)));
      }
    }
    return s;
  };
  const msChips = t => {   // "1 ms" flashes on every bounce, alternating left and right of the box
    let s = '';
    for (let k = 0; k < 14; k++) {
      const a = cOneMs - .1 + .3 * k, u = (t - a) / .5; if (u <= 0 || u >= 1 || a > cExpires - .4) continue;
      const x = k % 2 ? 840 : 240, y = 700 - 22 * ease.o2(u);
      s += G(1 - clamp((u - .6) / .4), T(x, y, '1 ms', 64, COL.white, { m: 1, halo: .12 }), { cx: x, cy: y - 20, s: .6 + .5 * pop(t, a, .25) });
    }
    return s;
  };

  const dbStack = t => {
    const a = cCached - .05; if (t < a) return '';
    const k = pop(t, a, .5);
    // Why: while Redis answers, the database sleeps (dim, "Zz"); once the copy is gone it wakes up and fills with requests
    const asleep = t >= cRedis && t < cExpires ? seg(t, cRedis, .3) * (1 - seg(t, cExpires - .05, .2)) : 0;
    const fl = t < cExpires + .1 ? 0 : seg(t, cFive + .8, cFalls - cFive - .8 - .05, ease.io2);
    const crack = seg(t, cFalls - .05, .3, ease.o3), split = seg(t, cFalls + .1, .5, ease.o3);
    let s = G(1 - .55 * asleep, cyl('db', DB.cx, DB.cy, DB.w, DB.h, { ry: DB.ry, flood: fl, crack, split, label: 'Database' }));
    if (asleep > .3) s += G(asleep, T(870, DB.cy - 60, 'Zz', 80, COL.grey, { halo: .06 }), { ty: -10 * Math.sin(t * 3) });
    if (t >= cFalls) { const ck = pop(t, cFalls + .2, .35); s += G(clamp(ck * 2), K.cross(DB.cx + 120, DB.cy + 40, 70, COL.white, 22), { cx: DB.cx + 120, cy: DB.cy + 40, s: .4 + .6 * ck }); }
    // the crash spills coral out of the crack
    for (let i = 0; i < 16; i++) { const u = (t - cFalls - .1 - i * .03) / .6; if (u <= 0 || u >= 1) continue; s += K.dot(DB.cx + (rnd(i + 30) - .3) * 150 + (i % 2 ? 60 : -40) * u, DB.cy + 120 * u * u - 10, 11, COL.coral, 1 - u); }
    return G(clamp(k * 2), s, { cx: DB.cx, cy: DB.cy, s: .5 + .5 * k });
  };
  const flashMk = t => {   // a white flash on the crack itself: the screen "hurts" for 0.15 s
    const u = (t - (cFalls - .05)) / .16; return u > 0 && u < 1 ? `<rect x="-60" y="0" width="1200" height="1920" fill="${COL.white}" opacity="${(.38 * (1 - u)).toFixed(2)}"/>` : '';
  };

  // the cause scene: everything between the hook and the hard cut to THE FIX
  const causeScene = t => {
    // Why: on the crash everything else dims and the database alone punches up to hero size (not a zoom of the whole world,
    // which would cut the phone strip at the screen edges); the kinetic slot is outside it so it stays in the safe area.
    const dim = 1 - .8 * seg(t, cFalls - .05, .25);
    let s = G(dim, clockMk(t) + crowdMk(t) + pointMk(t) + cardMk(t) + noteMk(t) + redisMk(t) + dotsMk(t));
    const cz = 1 + .38 * ease.o4(clamp((t - (cFalls - .05)) / .3)) - .04 * bump(t, cFalls + .3, .4), up = -85 * ease.o4(clamp((t - (cFalls - .05)) / .3));
    s += G(1, dbStack(t), { cx: DB.cx, cy: DB.cy, s: cz, ty: up });
    return s + slotAll(t, 'cause') + flashMk(t);
  };

  // ================================================================ kinetic words in the top slot (one at a time, baseline 466)
  // Why: the owner wants each beat's key words to land huge and leave; they all share one slot so two texts never overlap.
  const SLOT_B = 480, SLOT_M = 505;   // digits are bigger (230 px) so they sit lower; the content starts below them
  const slotItem = (t, it) => {
    const a = it.a, ex = seg(t, it.b - .1, .12, ease.io2); if (t < a || ex >= 1) return '';
    const str = typeof it.s === 'function' ? it.s(t) : it.s, fill = typeof it.fill === 'function' ? it.fill(t) : (it.fill || COL.white);
    const fs0 = it.m ? (it.fs || 230) : (it.fs || 190), w = W(it.ref || str, fs0, { w: 700, m: it.m }), fs = Math.floor(fs0 * Math.min(1, 860 / w)), k = pop(t, a, .38), SB = it.m ? SLOT_M : SLOT_B;
    // Why: digits start at 60 % size so the numbers are huge from their first frame, not small and dim
    let sc = ((it.m ? .6 : .35) + (it.m ? .4 : .65) * k) * (1 - .4 * ex); for (const bt of it.bumps || []) sc *= 1 + .07 * bump(t, bt, .3);
    return G(clamp((t - a) / .07) * (1 - ex), T(540, SB, str, fs, fill, { m: it.m, ls: -2, halo: .09 }), { cx: 540, cy: SB - .35 * fs, s: sc, ty: -34 * ex + (it.ty || 0) });
  };
  const timer = t => { const n = 3 - Math.floor(clamp((t - cThen) / (cExpires - cThen)) * 3.0001); return '0:0' + Math.max(0, n); };
  const SLOT = [
    // the cause
    { sc: 'cause', s: '7 PM', a: cSeven, b: cTen - .05, m: 1, fill: COL.white },
    { sc: 'cause', s: t => fmt(Math.round(10000 * seg(t, cTen, .8, ease.o3))), ref: '10,000', a: cTen, b: cSame - .05, m: 1 },
    { sc: 'cause', s: 'SAME MENU', a: cSame, b: cCached - .1, fs: 180 },
    { sc: 'cause', s: 'CACHED', a: cCached, b: cRedis - .04, fs: 190 }, { sc: 'cause', s: 'REDIS', a: cRedis, b: cOneMs - .04, fs: 190 },
    { sc: 'cause', s: '1 ms', a: cOneMs, b: cThen - .04, m: 1, fill: COL.white },
    { sc: 'cause', s: timer, ref: '0:00', a: cThen, b: cFive - .05, m: 1, fill: t => (t >= cExpires - .35 ? COL.coral : COL.white), bumps: [cExpires] },
    { sc: 'cause', s: t => fmt(Math.round(5000 * seg(t, cFive, 1.0, ease.o3))), ref: '5,000', a: cFive, b: cMiss - .05, m: 1, fill: COL.coral },
    { sc: 'cause', s: 'MISS', a: cMiss, b: cSameInst - .05, fs: 205, fill: COL.coral }, { sc: 'cause', s: 'SAME INSTANT', a: cSameInst, b: cEvery - .05, fs: 170, fill: COL.coral },
    { sc: 'cause', s: 'EVERY ONE', a: cEvery, b: cHits - .04, fs: 190, fill: COL.coral }, { sc: 'cause', s: 'HITS', a: cHits, b: cFalls - .22, fs: 210, fill: COL.coral },
    // Why: the beat is the crash, so the last word is the whole sentence, bright coral and held to the cut (no fade before it)
    { sc: 'cause', s: 'IT FALLS OVER', a: cFalls - .2, b: tFix + .1, fs: 200, fill: COL.coral },
    // the fix
    { sc: 'fix', s: 'ONE REQUEST', a: cOneReq, b: cRebuild - .05, fs: 170 }, { sc: 'fix', s: 'REBUILDS', a: cRebuild, b: cWhile - .05, fs: 190 },
    { sc: 'fix', s: 'THE REST WAIT', a: cWhile, b: W2 + .02, fs: 190 },
    // "1, not 5,000"
    { sc: 'one', s: 'ONE REBUILD', a: cOneRebuild, b: cNot - .05, fs: 170 }, { sc: 'one', s: 'NOT', a: cNot, b: W3 + .02, fs: 210 },
    // the price flip and the delete
    { sc: 'price', s: 'PRICE', a: cPrice, b: cChanges - .04, fs: 210 }, { sc: 'price', s: 'CHANGES', a: cChanges, b: cDelete - .04, fs: 190 },
    { sc: 'price', s: 'DELETE', a: cDelete, b: cDont - .04, fs: 210 }, { sc: 'price', s: "DON'T", a: cDont, b: cOverwrite - .04, fs: 210, fill: COL.coral }, { sc: 'price', s: 'OVERWRITE', a: cOverwrite, b: tSave - .02, fs: 190, fill: COL.coral },
  ];
  const slotAll = (t, sc) => SLOT.filter(it => it.sc === sc).map(it => slotItem(t, it)).join('');

  // ================================================================ scene 6: THE FIX, a hard cut to calm, then the calm picture
  const fixTitle = t => {
    if (t < tFix || t >= cLetOne + .05) return '';
    const k = pop(t, tFix, .45), ex = seg(t, cLetOne - .12, .2, ease.io2), w = W('THE FIX', 230, { w: 700 }), fs = Math.floor(230 * Math.min(1, 880 / w)), sweep = seg(t, tFix + .15, .5, ease.o3);
    return G(1 - ex, T(540, 990, 'THE FIX', fs, COL.white, { ls: -4, halo: .08 }) + K.R(540 - 280 * sweep, 1040, 560 * sweep, 12, 6, COL.lilac), { cx: 540, cy: 940, s: (.4 + .6 * k) * (1 - .3 * ex) });
  };
  // the waiting queue: 4 rows of 8 grey dots at the top right; the first one (bottom left) is the request that rebuilds
  const QX = c => 650 + c * 50, QY = r => 560 + r * 36;
  const LONE = { c: 0, r: 3 };
  const loneAt = t => {   // [x, y, phase]: slides out, goes down alone, reads the database, comes back as the white copy
    const x0 = QX(LONE.c), y0 = QY(LONE.r), tA = cOneReq, tB = tA + .5, tC = cRebuild + .3, tD = tC + .8, tE = tD + .35, tF = cIt - .02;
    if (t < tA) return [x0, y0, 0];
    if (t < tB) { const u = ease.io2((t - tA) / (tB - tA)); return [lerp(x0, 540, u), lerp(y0, y0 + 40, u), 1]; }
    if (t < tC) return [540, 700 + 8 * Math.sin((t - tB) * 9), 1];
    if (t < tD) { const u = ease.io3((t - tC) / (tD - tC)); return [540, lerp(700, DB_TOP, u), 2]; }
    if (t < tE) return [540, DB_TOP, 3];
    const u = ease.io3(clamp((t - tE) / (tF - tE))); return [lerp(540, CHIP.cx, u), lerp(DB_TOP, RD.cy, u), 4];
  };
  const fixScene = t => {
    let s = fixTitle(t);
    const a = cLetOne - .02; if (t < a) return s;
    const [lx, ly, ph] = loneAt(t), landed = t >= cIt, burst = t - cIt;
    // database (calm, with the "pulse" when the lone request reads it) and the empty Redis box (dashed), then the copy lands
    const pulse = bump(t, cRebuild + 1.1, .5);
    s += G(1, cyl('fd', DB.cx, DB.cy, DB.w, DB.h, { ry: DB.ry, label: 'Database' }) + (pulse > 0 ? K.ring(DB.cx, DB_TOP, 70 + 160 * pulse, COL.white, 8 * (1 - pulse), .8 * (1 - pulse)) : ''), { cx: DB.cx, cy: DB.cy, s: .6 + .4 * pop(t, a + .08, .45), });
    const y0 = RD.cy - RD.h / 2, w = RD.x1 - RD.x0, rk = pop(t, a, .45);
    let rd = `<rect x="${RD.x0}" y="${y0}" width="${w}" height="${RD.h}" rx="52" fill="url(#scr)" stroke="${landed ? COL.white : COL.grey}" stroke-width="9"${landed ? '' : ' stroke-dasharray="22 16"'}/>` + T(150, RD.cy + 14, 'Redis', 84, landed ? COL.label : COL.grey, { a: 'start', halo: 0 });
    if (landed) { const ck = pop(t, cIt, .4); rd += G(clamp(ck * 2), `<rect x="${CHIP.cx - CHIP.w / 2}" y="${RD.cy - 55}" width="${CHIP.w}" height="${CHIP.h}" rx="34" fill="${COL.peri}" stroke="${COL.white}" stroke-width="6"/>` + T(CHIP.cx, RD.cy + 20, "Joe's Pizza", 58, COL.deep, { halo: 0 }), { cx: CHIP.cx, cy: RD.cy, s: .5 + .5 * ck }); }
    s += G(clamp(rk * 2), rd, { cx: 540, cy: RD.cy, s: .6 + .4 * rk });
    // the queue: grey and frozen (a slow shimmer so it reads "waiting", not "broken")
    const qk = pop(t, a + .05, .5);
    if (burst < .5) for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
      if (r === LONE.r && c === LONE.c) continue;
      const i = r * 8 + c, e = pop(t, a + .05 + (c + r) * .015, .35), go = landed ? clamp((burst - (c % 4) * .02) / .4) : 0;
      // Why: when the copy lands, every queued dot receives it at once: it turns white and rushes down into the chip
      const x = lerp(QX(c), CHIP.cx + (rnd(i) - .5) * 220, ease.io2(go)), y = lerp(QY(r) + 2 * Math.sin(t * 3 + i), RD.cy + (rnd(i + 4) - .5) * 60, ease.io2(go));
      s += K.dot(x, y, 13 * e * (1 - .6 * go), go > .02 ? COL.white : COL.grey, clamp(e * 2) * (1 - clamp((go - .85) / .15)) * (go > .02 ? 1 : .9));
    }
    if (t >= a && !landed) s += G(clamp((t - a - .2) / .2), T(80, 645, 'waiting', 64, COL.grey, { a: 'start', halo: .1 }), { cx: 150, cy: 620, s: .6 + .4 * pop(t, a + .2, .4) });
    if (burst >= 0 && burst < .8) { const u = burst / .8; s += K.ring(CHIP.cx, RD.cy, 40 + 460 * ease.o3(u), COL.white, 18 * (1 - u), .9 * (1 - u)) + K.ring(CHIP.cx, RD.cy, 20 + 300 * ease.o3(clamp(u * 1.3)), COL.white, 10 * (1 - u), .7 * (1 - u)); }
    // the lone request: coral dot, a lock and "rebuilding" while it is on its way; white once it carries the copy
    if (t >= cOneReq - .02 && !landed) {
      const col = ph === 4 ? COL.white : COL.coral, k = pop(t, cOneReq, .3);
      s += K.dot(lx, ly, 20 * Math.min(1.2, k), col, 1);
      if (ph >= 1 && ph <= 3 && t >= cRebuild) {
        const lk = pop(t, cRebuild, .35), fo = 1 - seg(t, cRebuild + 1.05, .2);
        s += G(lk * fo, lock(lx + 34, ly - 30, 1), {}) + G(lk * fo, T(lx + 70, ly + 20, 'rebuilding', 56, COL.white, { a: 'start', halo: .1 }), { cx: lx + 70, cy: ly, s: .6 + .4 * lk });
      }
    }
    return s;
  };

  // ================================================================ scene 7: "1" next to a struck-out 5,000
  const oneScene = t => {
    const k = pop(t, cOneRebuild, .45), k5 = pop(t, cNot, .4), strike = seg(t, cFive2 + .05, .35, ease.o3);
    let s = G(clamp(k * 2), T(540, 985, '1', 430, COL.white, { m: 1, halo: .05 }), { cx: 540, cy: 800, s: .35 + .65 * k + .05 * bump(t, cOneRebuild + .5, .4) });
    s += G(clamp(k5 * 2) * (1 - .35 * strike), T(540, 1255, '5,000', 220, COL.coral, { m: 1, ls: -4, halo: .06 }), { cx: 540, cy: 1180, s: .35 + .65 * k5 });
    s += K.R(540 - 345 * strike, 1175, 690 * strike, 18, 9, COL.white);
    return s + slotAll(t, 'one');
  };

  // ================================================================ scene 8: the price flips, the cached copy is deleted (not overwritten)
  const PR = { rd: { cy: 720, h: 240 }, db: { cx: 540, cy: 1130, w: 560, h: 330, ry: 60 } };
  const priceScene = t => {
    const y0 = PR.rd.cy - PR.rd.h / 2, w = RD.x1 - RD.x0, gone = t >= cDelete, stale = t >= cPrice + .55;
    const rk = pop(t, W3, .45);
    let rd = `<rect x="${RD.x0}" y="${y0}" width="${w}" height="${PR.rd.h}" rx="52" fill="url(#scr)" stroke="${gone ? COL.grey : stale ? COL.coral : COL.peri}" stroke-width="9"${gone ? ' stroke-dasharray="22 16"' : ''}/>` + T(150, PR.rd.cy + 14, 'Redis', 84, gone ? COL.grey : COL.label, { a: 'start', halo: 0 });
    if (!gone) rd += G(1, `<rect x="580" y="${PR.rd.cy - 62}" width="320" height="124" rx="38" fill="${stale ? COL.coral : COL.peri}"/>` + T(740, PR.rd.cy + 32, '$14', 100, stale ? COL.white : COL.deep, { m: 1, halo: 0 }), { cx: 740, cy: PR.rd.cy, s: 1 + .08 * bump(t, cPrice + .55, .3) });
    else {
      // Why: the copy "poofs" (a white puff ring and coral bits flying out) so the delete reads as a clean removal, not a fade
      const u = (t - cDelete) / .7;
      if (u < 1) { for (let i = 0; i < 12; i++) { const ang = rnd(i + 40) * 6.283, sp = 60 + 200 * rnd(i + 41), e = ease.o3(u); rd += K.dot(740 + Math.cos(ang) * sp * e, PR.rd.cy + Math.sin(ang) * sp * e * .7, 12 * (1 - u), COL.coral, 1 - u); } rd += K.ring(740, PR.rd.cy, 30 + 200 * ease.o3(u), COL.white, 12 * (1 - u), .9 * (1 - u)); }
    }
    let s = G(clamp(rk * 2), rd, { cx: 540, cy: PR.rd.cy, s: .6 + .4 * rk });
    // the database with the price: it squashes flat and comes back as $16 (white)
    const D = PR.db, fk = (t - cPrice) / .45, flip = fk <= 0 ? 1 : fk >= 1 ? 1 : Math.abs(Math.cos(Math.PI * fk)), newp = t >= cPrice + .225;
    const dk = pop(t, W3 + .05, .5);
    let db = cyl('pd', D.cx, D.cy, D.w, D.h, { ry: D.ry, label: 'Database' });
    db += G(1, T(D.cx, D.cy + 78, newp ? '$16' : '$14', 150, COL.white, { m: 1, halo: .05 }), { cx: D.cx, cy: D.cy + 30, sy: Math.max(.02, flip), s: 1 + .1 * bump(t, cPrice + .22, .35) });
    // Why: the ripple is faded out above the caption pill (y 1331-1431) by a mask so it never runs behind the caption
    if (t >= cPrice && t < cPrice + .8) { const u = (t - cPrice) / .8; db += `<defs><linearGradient id="fadeG" gradientUnits="userSpaceOnUse" x1="0" y1="1230" x2="0" y2="1295"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="fadeM" maskUnits="userSpaceOnUse" x="-300" y="0" width="1700" height="2000"><rect x="-300" y="0" width="1700" height="2000" fill="url(#fadeG)"/></mask></defs><g mask="url(#fadeM)">${K.ring(D.cx, D.cy + 30, 120 + 260 * ease.o3(u), COL.peri, 12 * (1 - u), .9 * (1 - u))}</g>`; }
    s += G(clamp(dk * 2), db, { cx: D.cx, cy: D.cy, s: .6 + .4 * dk });
    // the ghost "overwrite" arrow (dashed, from the database up to Redis) with a white cross over it
    if (t >= cDont) {
      const ak = pop(t, cDont, .35), xk = pop(t, cOverwrite + .1, .35), ay0 = 950, ay1 = 860;
      s += G(clamp(ak * 2) * (1 - .5 * xk), K.path(`M540 ${ay0}V${ay1 + 12}`, COL.lilac, 18, 'stroke-dasharray="26 18"') + `<path d="M540 ${ay1 - 22}l-44 54h88z" fill="${COL.lilac}"/>`, { cx: 540, cy: 905, s: .5 + .5 * ak });
      s += G(clamp(xk * 2), K.cross(540, 905, 58, COL.white, 20), { cx: 540, cy: 905, s: .4 + .6 * xk });
    }
    return s + slotAll(t, 'price');
  };

  // ================================================================ the last lines: save prompt with a bookmark
  const saveMk = t => {
    if (t < tSave || t >= cEnd) return '';
    const k = pop(t, cSave, .5), fall = 1 - clamp(k > 1 ? 1 : k);
    let s = G(clamp((t - cSave) / .08), `<path d="M470 360H610V600L540 540L470 600Z" fill="${COL.white}" stroke="${COL.peri}" stroke-width="10" stroke-linejoin="round"/>`, { ty: -240 * fall, cx: 540, cy: 480, s: 1.5 * (1 + .04 * Math.sin((t - cSave) * 7) * (1 - fall)), rot: 4 * Math.sin((t - cSave) * 5) * (1 - fall) });
    const lines = [['Save this', cSave], ['before your', cBefore], ['next launch.', cNext]];
    lines.forEach(([l, a], i) => { const kk = pop(t, a, .4), y = 850 + i * 165; s += G(clamp((t - a) / .07), T(540, y, l, 128, i === 2 ? COL.lilac : COL.white, { halo: .06 }), { cx: 540, cy: y - 36, s: .5 + .5 * kk, ty: 30 * (1 - kk) }); });
    return s;
  };

  // ================================================================ draw: one SVG per frame, a whip pan between scenes, shake on everything but the caption pill
  const DEFS = `<defs><linearGradient id="scr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${COL.indigo}"/><stop offset=".55" stop-color="${COL.deep}"/></linearGradient>` +
    `<radialGradient id="coralGlow"><stop offset="0" stop-color="${COL.coral}" stop-opacity=".34"/><stop offset="1" stop-color="${COL.coral}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="heroGlow"><stop offset="0" stop-color="${COL.indigo}" stop-opacity=".75"/><stop offset="1" stop-color="${COL.indigo}" stop-opacity="0"/></radialGradient></defs>`;
  // Why: a whip pan (the old scene slides out left, the new one in from the right, both horizontally blurred) is a visible
  // change that also says "next", so no two beats ever feel like one static slide. o.inW / o.outW are the pan start times.
  const place = (t, o, fn) => {
    if (t < o.a || t >= o.b) return '';
    let x = 0, u = 0;
    if (o.inW !== undefined && t < o.inW + WH) { u = clamp((t - o.inW) / WH); x = (1 - ease.io3(u)) * 1200; }
    if (o.outW !== undefined && t >= o.outW) { u = clamp((t - o.outW) / WH); x = -ease.io3(u) * 1200; }
    const sd = x === 0 ? 0 : 55 * Math.sin(Math.PI * u) + 3;
    const filt = sd > 3.5 ? ` filter="url(#wb)"` : '', def = sd > 3.5 ? `<filter id="wb" x="-30%" y="-5%" width="160%" height="110%"><feGaussianBlur stdDeviation="${sd.toFixed(1)} 0"/></filter>` : '';
    // Why: the audit (and a viewer) must never see readable text half off the screen, so the outgoing scene fades in the
    // first quarter of the pan and the incoming one only appears in its last third, when it is almost in place.
    let op = 1;
    if (o.inW !== undefined && t < o.inW + WH) op = Math.min(op, clamp((clamp((t - o.inW) / WH) - .7) / .2));
    if (o.outW !== undefined && t >= o.outW) op = Math.min(op, 1 - clamp(clamp((t - o.outW) / WH) / .25));
    return op < .01 ? '' : def + `<g transform="translate(${f2(x)} 0)" opacity="${op.toFixed(3)}"${filt}>${fn(t)}</g>`;
  };
  S.draw(t => {
    if (t >= cEnd) return '';
    const [sx, sy] = shake(t);
    let s = DEFS + `<g transform="translate(${f2(sx)} ${f2(sy)})">`;
    if (t < tSave) {
      // Why: a soft indigo glow behind the hero gives depth without a coloured background (owner: globe palette only)
      s += `<ellipse cx="540" cy="940" rx="760" ry="900" fill="url(#heroGlow)" opacity=".8"/>`;
      const hz = hookZoom(t);
      s += place(t, { a: 0, b: W1 + WH, outW: W1 }, tt => `<g transform="translate(540 960) scale(${hz.toFixed(4)}) translate(-540 -960)">${hookScene(tt)}</g>`);
      s += place(t, { a: W1, b: tFix, inW: W1 }, causeScene);
      s += place(t, { a: tFix, b: W2 + WH, outW: W2 }, tt => fixScene(tt) + slotAll(tt, 'fix'));
      s += place(t, { a: W2, b: W3 + WH, inW: W2, outW: W3 }, oneScene);
      s += place(t, { a: W3, b: tSave, inW: W3 }, priceScene);
    }
    s += saveMk(t);
    return s + '</g>';
  });

  // ================================================================ topic chip (REEL-BRIEF lesson d): the viewer must know the topic from frame 0
  // Why: the reel opened on the problem but never named the subject; a viewer saw the crash and not what it teaches. The chip is
  // big (and in the cover at 1.6 s) while the hook plays, then docks as a small label top-left so a late joiner still sees it.
  const TOPIC = 'CACHING';
  const CHIP_BIG = 72, CHIP_DOCK = 42;      // px: the brief wants >= 64 big and >= 40 docked
  const CHIP_HOLD = 2.6, CHIP_MOVE = .4;    // s: held >= 2.5 s, then docks during the whip pan to the next scene
  const CHIP_Y = 262, CHIP_DOCK_Y = 254;    // px: both below the top safe zone (y >= 250); the title sits under the big chip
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
  const topic = S.mk('<div style="font:600 92px/1.1 var(--sans);letter-spacing:-.03em;color:#E8D2FF;white-space:nowrap">Caching</div>', 'left:0;width:1080px;top:860px;text-align:center', endG);
  const bio = S.mk('<span style="display:inline-flex;align-items:center;padding:16px 46px 18px;border-radius:999px;background:var(--light);color:var(--light-ink);font:700 60px/1 var(--mono)">link in bio</span>', 'left:0;width:1080px;top:1040px;text-align:center', endG);
  S.each(t => {
    const a = pop(t, cEnd, .5), o = clamp(a * 2);
    endG.style.opacity = o.toFixed(3); endG.style.visibility = o < .004 ? 'hidden' : 'visible';
    endG.style.transform = `scale(${(.9 + .1 * a).toFixed(4)})`; endG.style.transformOrigin = '540px 900px';
    const b = pop(t, cEnd + .35, .4); bio.style.opacity = clamp(b).toFixed(3); bio.style.transform = `translateY(${((1 - b) * 30 + 7 * Math.sin((t - cEnd) * 5) * b).toFixed(1)}px)`;   // Why: a small bounce keeps the end card alive for its 2.6 s hold
    topic.style.opacity = clamp(pop(t, cEnd + .18, .4)).toFixed(3);
  });

  // ================================================================ lint panels: what is on screen when (an EMPTY line would be a dead moment)
  S.panel('hook: cracking database, Your cache did this', 0, W1); S.panel('7 PM clock', W1, cTen); S.panel('10,000 phones', cTen, cSame); S.panel('one menu card', cSame, cCached);
  S.panel('Redis catches, 1 ms', cCached, cThen); S.panel('TTL runs out, shatter', cThen, cFive); S.panel('5,000 fall through, flood', cFive, cFalls); S.panel('crash: crack, cross', cFalls, tFix);
  S.panel('THE FIX', tFix, cLetOne); S.panel('one request rebuilds, queue waits', cLetOne, W2); S.panel('1 vs 5,000', W2, W3); S.panel('price flip, delete', W3, tSave); S.panel('save prompt', tSave, cEnd); S.panel('end card', cEnd, S.TOTAL + 1);
};

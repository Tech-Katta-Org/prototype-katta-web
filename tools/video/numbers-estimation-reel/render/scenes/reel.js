/* The reel, v3 "attention" (PREPRODUCTION.md). Every time in it is a word cue from audio/reel.words.json.
   Frame 0 is the hook, fully on (no fade-in): the topic chip, the huge "Your servers handled the average." and a calm lilac
   server rack with a coral wave of request dots about to hit it (the dots jitter, the LEDs blink). "Then dinner happened."
   the wave hits: the rack flashes coral, shakes and a 503 pops. A city does 1,000,000 orders a day over a skyline; divided by
   86,400 s the counter rolls to about 12 a second ("Easy."). On a 24 h chart a coral spike grows at 19:00-21:00 (30 % of
   orders, 40+/s) and doubles on a Friday (80+/s). One order splits into 10 requests; two bars on one scale show the real peak
   (800+/s) against the average plan (120/s), about 7 times too small. The rack is rebuilt tall enough to meet the peak line
   and the wave bounces off. Save prompt, then an end card whose rack is back in the frame-0 pose (a clean loop).
   Everything except the chip, the caption pill and the end card is SVG drawn per frame. The globe of the engine is off. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE } = S, { C, W } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt), endOf = (p, o = 0) => S.endOf(p, o);
  const f2 = K.f2;

  // ================================================================ the cues (the narration is the clock)
  const cAvg0 = cue('average', 0), cThen = cue('Then'), cDinner = cue('dinner'), cHappened = cue('happened');                                     // beat 1: the wave hits
  const cCity = cue('A city'), cMillion = cue('million'), cOrders = cue('orders'), cDay0 = cue('a day', 0);            // beat 2: a million orders
  const cDivide = cue('Divide'), cSeconds = cue('seconds'), cAbout = cue('about twelve'), cTwelve = cue('twelve'), cSec0 = cue('second', 0), cEasy = cue('Easy'); // beat 3: divide
  const cBut = cue('But'), cThirty = cue('thirty'), cLand = cue('land'), cSeven = cue('seven and nine'), cNine = cue('nine'), cPm = cue('p m'), cThats = cue("That's"), cForty = cue('forty'), cSec1 = cue('second', 1); // beat 4: the dinner spike
  const cOn = cue('On a Friday'), cFriday = cue('Friday'), cDouble = cue('double');                                      // beat 5: Friday
  const cEach = cue('Each'), cOrder = cue('order'), cAbout2 = cue('about ten'), cTen = cue('ten'), cReq0 = cue('requests', 0); // beat 6a: ten requests
  const cPlan = cue('plan'), cEight = cue('eight'), cHund = cue('hundred', 0), cReq1 = cue('requests', 1), cNot0 = cue('not one'), cTwenty = cue('twenty'); // beat 6b: bars
  const cSize = cue('Size'), cPeak = cue('peak'), cNot1 = cue('not the'), cAvg = cue('average', 1);                       // beat 7: payoff
  const cSave = cue('Save this'), cBefore = cue('before your'), cSystem = cue('system'), cDesign = cue('design'), cInterview = cue('interview'); // beat 8
  // Why: the whole sentence "Save this before your next system design interview." must be readable, so the end card waits a second after the last word
  const cEnd = endOf('interview') + 1.0;

  GLOBE.key(0, { op: 0 });   // the engine's globe is not part of this reel
  // Why: the hook is the big text and the pill would repeat it; the pill starts with "Then". The save prompt carries its own words, so the pill hides there.
  S.capFrom = cThen;
  const WH = .2;                                            // a whip pan lasts 0.2 s: long enough to read as a pan, short enough to stay a cut
  const tCut1 = cCity - .08, tCut2 = cEach - .2, tCut3 = cSize - .08;   // whip pans: rack -> city, chart -> order, bars -> payoff (each starts just before its word; the chart -> order pan starts .2 s early, as "it." ends so the order tile is in place on "Each" and 18.5-19.0 s is not empty)
  const tSave = cSave - .05;                                // a hard cut to the save prompt on its first word
  S.capHide = [[tSave - .05, cEnd]];

  // ================================================================ palette (the globe's family only, owner 2026-12-14)
  // Why: one table so no beat invents a colour; periwinkle/indigo are the globe's land and sea, lilac is calm, coral the load.
  const COL = { peri: '#7E86B8', indigo: '#2C3355', deep: '#181B2C', line: '#3B4472', lilac: C.lb, coral: C.req, white: C.ans, grey: C.ink3, ink: C.ink, ink2: C.ink2, dark: C.lightInk, bg: '#121218' };

  // ================================================================ small helpers
  // Why: one damped spring (about 13 % overshoot) is how everything pops in; the same feel on every beat.
  const springE = x => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-7 * x) * Math.cos(11 * x));
  const pop = (t, a, d = .45) => springE(clamp((t - a) / d));
  const seg = (t, a, d, f = ease.o3) => P(t, a, d, f);
  // Why: a quick 0 -> 1 -> 0 bump is how a pulse or a "ping" is made without a second animation system
  const bump = (t, a, d = .3) => { const u = (t - a) / d; return u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0; };
  // Why: dots must scatter the same way on every render (frames render in parallel browsers), so "random" is a fixed hash of the index
  const rnd = i => { const x = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return x - Math.floor(x); };
  const fmt = n => n.toLocaleString('en-US');                // 1,000,000 / 86,400 with the commas the viewer expects
  // Why: a text's width scales with its size, so measuring at 100 px once lets any size be fitted to a width
  const wpx = (s, o) => W(s, 100, o) / 100;
  // Why: a decaying shake burst starting at a is the "hit" of a word or a number that lands hard
  const shakeAt = (t, a, A, len = .5) => { const u = t - a; if (u < 0 || u > len) return [0, 0]; const d = Math.exp(-7 * u); return [A * d * Math.sin(u * 95), A * .6 * d * Math.sin(u * 80 + 1.3)]; };
  // Why: counters must be at their final number when it is spoken, so every counter is a value that eases from 0 to its end over [a, a + d]
  const roll = (t, a, d, v) => Math.round(v * seg(t, a, d, ease.lin));   // Why: linear, so no number lingers on the way (an eased roll stalls on 22 or 414 and reads as a real value)
  // a group with opacity, translate, rotate and scale about (cx, cy)
  const G = (op, inner, o = {}) => {
    if (op < .01) return '';
    const { tx = 0, ty = 0, s = 1, sy, cx = 0, cy = 0, rot = 0 } = o;
    return `<g opacity="${op.toFixed(3)}" transform="translate(${f2(tx)} ${f2(ty)}) translate(${f2(cx)} ${f2(cy)}) rotate(${f2(rot)}) scale(${s.toFixed(4)} ${(sy === undefined ? s : sy).toFixed(4)}) translate(${f2(-cx)} ${f2(-cy)})">${inner}</g>`;
  };
  // text with a dark halo so it stays readable over dots and glows; centred unless o.a says otherwise
  const T = (x, y, s, fs, fill, o = {}) => `<text x="${f2(x)}" y="${f2(y)}" font-size="${f2(fs)}" font-weight="${o.w || 700}" fill="${fill}" text-anchor="${o.a || 'middle'}"${o.m ? ' class="m"' : ''}${o.op !== undefined ? ` opacity="${f2(o.op)}"` : ''} stroke="${COL.bg}" stroke-width="${f2((o.halo === undefined ? .07 : o.halo) * fs)}" paint-order="stroke" stroke-linejoin="round"${o.ls ? ` letter-spacing="${o.ls}"` : ''} style="font-variant-numeric:tabular-nums">${s}</text>`;
  // Why: a big number and its small unit are centred as ONE pair (ref reserves the number's final width) so the pair never leans while digits roll
  const bigNum = (x, base, num, ref, unit, fs, ufs, fill, o = {}) => {
    const wn = W(ref, fs, { w: 700, m: 1 }), wu = unit ? W(unit, ufs, { w: 700, m: 1 }) : 0, x0 = x - (wn + wu) / 2;
    return T(x0 + wn, base, num, fs, fill, { a: 'end', m: 1, halo: .05 }) + (unit ? T(x0 + wn, base, unit, ufs, o.ufill || fill, { a: 'start', m: 1, halo: .05, op: o.uop === undefined ? 1 : o.uop }) : '');
  };

  // ================================================================ camera: shakes and whip pans
  // Why: shakes are short decaying bursts on the beats that hurt or land; the wave hitting the rack is the biggest.
  const BURSTS = [[cDinner, 20], [cHappened, 10], [cEasy, 6], [cThirty, 5], [cDouble, 9], [cTen, 6], [cEight, 6], [cTwenty, 6], [cPeak + .45, 4]];
  const shake = t => {
    let x = 0, y = 0;
    // Why: frame 0 has a small constant tremble (the wave is about to crash), so the hook is never a still picture; it eases off by the hit
    if (t < cDinner) { const a = 2.5 * (1 - .4 * clamp(t / cDinner)); x += a * Math.sin(t * 47); y += a * .7 * Math.sin(t * 39 + 1); }
    // Why: after the hit the rack keeps trembling until the whip pan (it is down, not still)
    if (t >= cDinner && t < tCut1) { const a = 2; x += a * Math.sin(t * 70); y += a * .6 * Math.sin(t * 57 + 2); }
    for (const [a, A] of BURSTS) { const u = t - a, len = A > 15 ? .8 : .5; if (u < 0 || u > len) continue; const d = Math.exp(-(A > 15 ? 4.5 : 7) * u); x += A * d * Math.sin(u * 95); y += A * .6 * d * Math.sin(u * 80 + 1.3); }
    return [x, y];
  };
  // Why: a whip pan (the old scene slides out left, the new one in from the right, both blurred sideways) is a visible
  // change that also says "next". o.inW / o.outW are the pan start times. Text is faded while it is off-screen so no word is half cut.
  const place = (t, o, fn) => {
    if (t < o.a || t >= o.b) return '';
    let x = 0, u = 0;
    if (o.inW !== undefined && t < o.inW + WH) { u = clamp((t - o.inW) / WH); x = (1 - ease.io3(u)) * 1200; }
    if (o.outW !== undefined && t >= o.outW) { u = clamp((t - o.outW) / WH); x = -ease.io3(u) * 1200; }
    const sd = x === 0 ? 0 : 55 * Math.sin(Math.PI * u) + 3;
    const filt = sd > 3.5 ? ` filter="url(#wb)"` : '', def = sd > 3.5 ? `<filter id="wb" x="-30%" y="-5%" width="160%" height="110%"><feGaussianBlur stdDeviation="${sd.toFixed(1)} 0"/></filter>` : '';
    let op = 1;
    if (o.inW !== undefined && t < o.inW + WH) op = Math.min(op, clamp((clamp((t - o.inW) / WH) - (o.inVis || .7)) / .2));   // o.inVis: how far into the pan the new scene starts to show (default .7)
    if (o.outW !== undefined && t >= o.outW) op = Math.min(op, 1 - clamp(clamp((t - o.outW) / WH) / .25));
    return op < .01 ? '' : def + `<g transform="translate(${f2(x)} 0)" opacity="${op.toFixed(3)}"${filt}>${fn(t)}</g>`;
  };
  // a kinetic word: slams in at a (spring from large), holds to b, then leaves in .12 s (4 frames or fewer) so nothing ghosts under the next word
  // Why: the beat's key word fills the middle (780 px wide at most keeps it out of the right 150 px); the short exit lets the next text take its place cleanly.
  const kinetic = (t, txt, a, b, size, fill, base = 600, shk = 0) => {
    if (t < a || t > b + .12) return '';
    const k = pop(t, a, .38), out = P(t, b, .12, ease.io2), z = Math.min(size, 780 / wpx(txt, { w: 700 })), [dx, dy] = shakeAt(t, a, shk);
    return G(clamp(k * 3) * (1 - out), T(540, base, txt, z, fill, { halo: .09, ls: -2 }), { s: lerp(1.25, 1, k) * (1 - .35 * out), cx: 540, cy: base - z * .35, tx: dx, ty: dy });
  };

  // ================================================================ gradients
  const DEFS = `<defs><linearGradient id="scr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${COL.indigo}"/><stop offset=".55" stop-color="${COL.deep}"/></linearGradient>` +
    `<radialGradient id="coralGlow"><stop offset="0" stop-color="${COL.coral}" stop-opacity=".38"/><stop offset="1" stop-color="${COL.coral}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="calmGlow"><stop offset="0" stop-color="${COL.lilac}" stop-opacity=".30"/><stop offset="1" stop-color="${COL.lilac}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="heroGlow"><stop offset="0" stop-color="${COL.indigo}" stop-opacity=".75"/><stop offset="1" stop-color="${COL.indigo}" stop-opacity="0"/></radialGradient></defs>`;

  // ================================================================ topic chip (REEL-BRIEF lesson d): the viewer knows the topic from frame 0
  // Why: the chip is two lines when big because one line at 64 px is about 940 px wide and would run into the right 150 px.
  const CHIP_HOLD = 2.6, CHIP_MOVE = .4;                    // s: held at least 2.5 s (the brief), then docks as "dinner" lands
  const chipCss = 'z-index:25;white-space:nowrap;color:#E8D2FF;background:#2C3355;border:3px solid #7E86B8;font-weight:700;letter-spacing:.06em;text-align:center';
  const chipBig = S.mk('CAPACITY<br>ESTIMATION', `left:150px;width:780px;top:290px;${chipCss};font-size:64px;line-height:1.08;padding:.22em .5em;border-radius:52px`);
  const chipDock = S.mk('CAPACITY ESTIMATION', `left:60px;top:254px;${chipCss};font-size:42px;line-height:1;padding:8px 22px;border-radius:999px;opacity:0`);
  S.each(t => {
    const k = ease.io3(clamp((t - CHIP_HOLD) / CHIP_MOVE)), o = 1 - clamp((t - (cEnd - .1)) / .12);
    // Why: the big chip lifts and shrinks toward the corner while the small label fades in, so the eye follows it there
    chipBig.style.opacity = (clamp(1 - k * 1.6) * o).toFixed(3); chipBig.style.visibility = chipBig.style.opacity < .004 ? 'hidden' : 'visible';
    chipBig.style.transformOrigin = '50% 0'; chipBig.style.transform = `translateY(${(-24 * k).toFixed(1)}px) scale(${(1 - .35 * k).toFixed(3)})`;
    // Why: the end card names the topic itself in big type, so the dock label is gone (in .12 s) just before the card's wordmark lands at the same height
    chipDock.style.opacity = (clamp((k - .35) / .65) * o).toFixed(3); chipDock.style.visibility = chipDock.style.opacity < .004 ? 'hidden' : 'visible';
  });

  // ================================================================ the server rack (hero of the hook, the crash, the payoff and the end card)
  // Why: the rack is the one object that is the same in frame 0, the crash and the end card, so the loop is clean.
  // GH (hook / crash / end card) is 600 px wide so it is the hero of frame 0; its bottom is y 1300, 31 px above the caption pill (top 1331), clearing the required 24 px.
  // GE (payoff) is the smaller 520 px rack: seven units must fit under the kinetic words, so its units are shorter.
  const GH = { x: 80, w: 600, yb: 1300, uh: 88, pitch: 98 }, GE = { x: 100, w: 520, yb: 1285, uh: 74, pitch: 84 };
  const unitTop = (i, g = GH) => g.yb - (i + 1) * g.pitch;
  // nf = how many units (a float, so the cabinet grows smoothly), pops(i) = how far unit i has popped in, hit 0..1 = how coral it is
  const rack = (t, o = {}) => {
    const g = o.g || GH, nf = o.nf || 4, hit = o.hit || 0, pops = o.pops || (() => 1), top = g.yb - nf * g.pitch - 10, hu = g.uh / 2;
    const edge = hit > .5 ? COL.coral : COL.peri;
    let s = `<ellipse cx="${g.x + g.w / 2}" cy="${f2((top + g.yb) / 2)}" rx="${f2(g.w * .75 + 20 * Math.sin(t * 3) + (o.pulse || 0))}" ry="${f2((g.yb - top) * .62)}" fill="url(#${hit > .3 ? 'coralGlow' : 'calmGlow'})" opacity="${(.85 - .25 * hit).toFixed(2)}"/>`;
    s += K.R(g.x, top, g.w, g.yb - top, 30, COL.deep, `stroke="${edge}" stroke-width="9"`);
    for (let i = 0; i < Math.ceil(nf); i++) {
      const k = pops(i); if (k < .01) continue;
      const y = unitTop(i, g), led = .45 + .55 * (Math.sin(t * 7 + i * 1.7) > 0 ? 1 : .35);   // Why: blinking LEDs are the idle motion of frame 0
      let u = K.R(g.x + 16, y, g.w - 32, g.uh, 16, 'url(#scr)', `stroke="${COL.peri}" stroke-width="4"`);
      u += `<circle cx="${g.x + 54}" cy="${y + hu}" r="11" fill="${hit > .5 ? COL.coral : COL.lilac}" opacity="${led.toFixed(2)}"/><circle cx="${g.x + 86}" cy="${y + hu}" r="8" fill="${COL.grey}" opacity=".5"/>`;
      for (let j = 0; j < 6; j++) u += K.R(g.x + g.w - 290 + j * 34, y + g.uh * .25, 8, g.uh * .5, 4, COL.peri, 'opacity=".55"');   // vents
      if (hit > .01) u += K.R(g.x + 16, y, g.w - 32, g.uh, 16, COL.coral, `opacity="${(hit * .55).toFixed(2)}"`);
      s += G(clamp(k * 2), u, { cx: g.x + g.w / 2, cy: y + hu, s: .5 + .5 * Math.min(k, 1.12) });
    }
    return s;
  };

  // the wave of coral request dots coming from the right: 8 rows, each a streak of 7 dots that thins and shrinks with distance
  // Why: a crest that bulges toward the rack in the middle, with dots trailing off to the right edge (bigger at the front, small at the tail,
  // each row undulating), reads as a wave about to crash, not as a clump. Rows span y 930-1290, level with the rack (y 898-1300).
  const WAVE = Array.from({ length: 56 }, (_, i) => {
    const k = i % 7, row = Math.floor(i / 7), v = row / 7;
    return { col: k, bx: 740 + 60 * (1 - Math.sin(Math.PI * v)) + k * 40 + 8 * (rnd(i) - .5), by: 930 + row * 51 + 16 * Math.sin(k * .9 + row * .7) + 8 * (rnd(i + 3) - .5), r: 15 - k * 1.3 + 2 * rnd(i + 5), ph: rnd(i + 9) * 6.283 };
  });
  const HITX = GH.x + GH.w + 14, HITX_E = GE.x + GE.w + 14;    // where the wave touches the rack face (hook rack / payoff rack)
  // Why: the two idle periods (1.2 s and 0.9 s) both divide 3.6 s, so the jitter repeats every 3.6 s and the end card's last frame matches frame 0
  const jit = (t, d) => [9 * Math.sin(6.2832 * t / 1.2 + d.ph), 7 * Math.sin(6.2832 * t / .9 + d.ph * 1.3)];
  // Why: on the spoken word "average" (1.2 s) the whole wave steps 24 px closer to the rack: the one visible change inside the 2.2 s hook (frame 0 is unchanged, step = 0)
  const STEP = 24, stepAt = t => STEP * pop(t, cAvg0, .35);
  const waveIdle = (ti, step = 0) => WAVE.map(d => { const [jx, jy] = jit(ti, d); return K.dot(d.bx - step + jx, d.by + jy, d.r, COL.coral, .95); }).join('');
  // Why: from "Then" the wave surges and every dot lands on the rack face on "dinner" (the far columns a beat later); each landing is a ripple ring
  const tHitOf = d => cDinner + .03 * d.col;
  const waveHit = t => {
    let s = '';
    for (const d of WAVE) {
      const tH = tHitOf(d), u = clamp((t - cThen) / (tH - cThen)), e = Math.pow(u, 2.2);
      if (t < tH) { const [jx, jy] = jit(t, d); s += K.dot(lerp(d.bx - STEP + jx * (1 - u), HITX, e), lerp(d.by + jy * (1 - u), d.by, e), d.r * (1 + .3 * u), COL.coral, .95); }
      else { const k = clamp((t - tH) / .45); if (k < 1) s += K.ring(HITX, d.by, 14 + 70 * ease.o3(k), COL.coral, 8 * (1 - k), .9 * (1 - k)); }
    }
    return s;
  };
  // Why: the flood keeps coming after the first hit (the dinner rush does not stop), so a stream of dots keeps landing until the whip pan
  const stream = t => {
    let s = '';
    for (let j = 0; j < 20; j++) {
      const a = cDinner + .12 + .08 * j, y = 960 + 300 * rnd(j + 31), u = (t - a) / .4;
      if (u < 0 || u > 1.6) continue;
      if (u < 1) s += K.dot(lerp(1060, HITX, ease.o2(u)), y, 12, COL.coral, .95);
      else s += K.ring(HITX, y, 14 + 60 * ease.o3(clamp(u - 1) / .6), COL.coral, 7 * (1 - clamp(u - 1) / .6), .85 * (1 - clamp(u - 1) / .6));
    }
    return s;
  };

  // ================================================================ beat 0-1: the hook, the wave hits (frame 0 = the cover)
  // Why: 120 px keeps the widest line ("Your servers", about 700 px) well inside x 60-930 and clear of the chip above and the rack below.
  const HZ = 120;
  const hookText = t => {
    // Why: the hook leaves in .12 s on "Then" (4 frames or fewer) and is whole, fully on, from t = 0
    const ex = P(t, cThen, .12, ease.io2); if (t >= cThen + .15) return '';
    const br = 1 + .06 * bump(t, cAvg0, .4);            // Why: "average." swells on its own spoken word (1.2 s) as the wave steps closer: a change inside the hook while frame 0 stays whole
    return G(1 - ex, T(540, 570, 'Your servers', HZ, COL.ink, { ls: -3 }) + T(540, 695, 'handled the', HZ, COL.ink, { ls: -3 }) + G(1, T(540, 820, 'average.', HZ, COL.lilac, { ls: -3 }), { cx: 540, cy: 780, s: br }), { ty: -40 * ex });
  };
  const hitK = t => t < cDinner ? 0 : ease.o2(clamp((t - cDinner) / .1)) * (t < cDinner + .7 ? .65 + .35 * Math.pow(Math.sin((t - cDinner) * 30), 2) : 1);   // Why: it flashes coral in the first .7 s (the hit), then stays coral (the rack is down)
  const sceneA = t => {
    let s = '';
    s += rack(t, { hit: hitK(t), pulse: t < cThen ? 50 * bump(t, cAvg0, .5) : 0 });
    s += t < cThen ? waveIdle(t, stepAt(t)) : waveHit(t) + stream(t);
    s += hookText(t);
    // the coral flash on impact: the screen "hurts" for .15 s
    const fu = (t - cDinner) / .15; if (fu > 0 && fu < 1) s += `<rect x="-60" y="0" width="1200" height="1920" fill="${COL.coral}" opacity="${(.28 * (1 - fu)).toFixed(2)}"/>`;
    // Why: 503 (service unavailable) is the one number a developer reads as "it is down"; it pops on "happened" so it is a second change inside the 1.8 s beat
    const k = pop(t, cHappened, .4);
    s += G(clamp(k * 2), K.R(230, 720, 300, 150, 36, COL.coral) + T(380, 835, '503', 120, COL.dark, { m: 1, halo: 0 }), { cx: 380, cy: 795, s: .4 + .6 * k, rot: 4 * Math.sin((t - cHappened) * 22) * Math.exp(-5 * Math.max(0, t - cHappened)) });
    s += kinetic(t, 'DINNER', cDinner, cHappened + .5, 190, COL.coral, 600, 12);
    return s;
  };
  S.panel('hook: chip, "Your servers handled the average.", rack + wave', 0, cThen);
  S.panel('wave hits: coral rack, 503, DINNER', cThen, tCut1);

  // ================================================================ beat 2: a city does 1,000,000 orders a day (our own estimates)
  // Why: a skyline silhouette says "city" at a glance; its windows are the orders (coral dots rise from them while the counter climbs).
  const BLD = [[100, 150], [180, 230], [260, 190], [340, 280], [420, 210], [500, 260], [580, 180], [660, 270], [740, 220], [820, 240]], SKY_Y = 1250;   // x, height: 10 buildings 72 wide, x 100-892, tallest top at y 970
  const skyline = t => {
    if (t < cCity || t >= cDivide + .3) return '';
    const ex = seg(t, cDivide, .15, ease.io2);                // Why: the city drops away on "Divide" so the numbers take the whole frame
    let s = '';
    BLD.forEach(([x, h], i) => {
      const k = pop(t, cCity + .04 * i, .45); if (k < .01) return;
      s += G(1, K.R(x, SKY_Y - h, 72, h, 8, 'url(#scr)', `stroke="${COL.peri}" stroke-width="5"`) + Array.from({ length: Math.floor(h / 46) * 2 }, (_, j) => { const on = rnd(i * 17 + j) > .4; return on ? K.R(x + 14 + (j % 2) * 30, SKY_Y - h + 18 + Math.floor(j / 2) * 46, 14, 20, 3, COL.lilac, `opacity="${(.45 + .45 * Math.sin(t * 2 + j * 1.3 + i)).toFixed(2)}"`) : ''; }).join(''), { cx: x + 36, cy: SKY_Y, s: 1, sy: Math.min(k, 1.1) });
    });
    // orders: coral dots rising from the rooftops, one every few frames, faster while the counter climbs
    if (t > cCity + .15) for (let j = 0; j < 30; j++) {
      const [bx, bh] = BLD[j % 10], u = (((t - cCity) / .9 + rnd(j + 40)) % 1 + 1) % 1;
      s += K.dot(bx + 12 + 48 * rnd(j + 50), SKY_Y - bh - 10 - 100 * u, 9, COL.coral, (1 - u) * Math.min(1, (t - cCity - .15) * 4) * .95);
    }
    return G(1 - ex, s, { ty: 140 * ex });
  };
  // Why: sans digits fitted to 820 px and centred at x 510 span x 100-920, so "1,000,000" stays out of the right 150 px (x > 930) and is as big as it can be in one line
  const MZ = Math.min(200, 820 / wpx('1,000,000', { w: 700 })), MX = 510;
  const millionHero = t => {
    // Why: the counter climbs from the first beat of the city and is at 1,000,000 when "million" starts
    if (t < cCity + .1 || t >= cDivide + .2) return '';
    const v = Math.round(1e6 * seg(t, cCity + .15, cMillion - .04 - cCity - .15, ease.o3) / 1000) * 1000, ex = seg(t, cDivide - .04, .1, ease.io2);   // Why: the counter leaves just before "Divide" so row 1 lands on a clean frame
    // Why: the number never scales above 100 % (it already fills its width), so its beats are small dips (a squash), not swells
    const k = pop(t, cCity + .1, .4), b = 1 - .04 * bump(t, cMillion, .3) - .03 * bump(t, cDay0, .3);
    let s = G(Math.min(1, k * 2), T(MX, 790, fmt(v), MZ, COL.white, { ls: -2, halo: .06 }), { cx: MX, cy: 790 - MZ * .35, s: (.7 + .3 * Math.min(k, 1)) * b });
    // Why: "orders / day" says what is counted, on its spoken word
    const ok = pop(t, cOrders, .4); s += G(clamp(ok * 2), T(MX, 875, 'orders / day', 64, COL.ink2, { w: 600 }), { cx: MX, cy: 850, s: .6 + .4 * ok });
    return G(1 - ex, s, { ty: -30 * ex });
  };
  S.panel('skyline, 1,000,000 orders/day counter', tCut1, cDivide);

  // ================================================================ beat 3: divide by 86,400 s: about 12 a second. Easy.
  const HERO_Y = 800;                                       // the centred slot of the ORDER beat's "x10" (digits stand between y 655 and 800)
  // Why: from "Easy" on, the chart takes the whole width (900 px), so its big number moves INSIDE the chart's empty top-left, left-aligned at x 70.
  // The spike stands at x 772-847, so a number up to 574 px wide never touches it.
  const HX = 74, HY = 870;   // Why: 74 keeps the left edge >= 60 even while a shake burst (up to 9 px) moves it
  // width of a big number and its unit as one pair, so a pair can be left-aligned (centre = HX + width / 2)
  const pairW = (ref, fs) => W(ref, fs, { w: 700, m: 1 }) + W('/s', fs * .6, { w: 700, m: 1 });
  const divideRows = t => {
    if (t < cDivide || t >= cEasy + .2) return '';
    const ex = seg(t, cEasy - .02, .1, ease.io2);           // Why: the rows leave in .1 s on "Easy" while the result glides up, so nothing sits under the chart
    let s = '';
    const k1 = pop(t, cDivide + .08, .35);   // Why: .08 s after "Divide" so the old counter is gone before this row lands (no ghost)
    s += G(clamp(k1 * 2), T(540, 740, '<tspan fill="#FFFFFF">1,000,000</tspan> <tspan fill="#D9D5E6" font-weight="600">orders/day</tspan>', 72, COL.white, { halo: .05 }), { cx: 540, cy: 710, s: .8 + .2 * k1 });
    const k2 = pop(t, cDivide + .16, .4), zz = Math.min(130, 760 / wpx('÷ 86,400 s', { w: 700, m: 1 }));
    s += G(clamp(k2 * 2), T(540, 900, '÷ 86,400 s', zz, COL.lilac, { m: 1, halo: .05 }), { cx: 540, cy: 860, ty: -50 * (1 - k2), s: .85 + .15 * Math.min(k2, 1) });
    const k3 = pop(t, cSeconds, .4); s += G(clamp(k3 * 2), T(540, 965, 'seconds in a day', 56, COL.ink2, { w: 600 }), { cx: 540, cy: 945, s: .7 + .3 * k3 });
    // Why: the division rule draws just before the answer, so the answer has something to stand under
    const rl = seg(t, cAbout - .12, .3); if (rl > 0) s += K.R(540 - 340 * rl, 1005, 680 * rl, 8, 4, COL.peri);
    return G(1 - ex, s);
  };
  // the result: "≈12/s", rolled up to 12 by the time "twelve" is spoken; glides from under the rule to the chart's hero slot on "Easy"
  const resultHero = t => {
    if (t < cAbout || t >= cBut + .08) return '';
    const v = roll(t, cAbout, cTwelve - .04 - cAbout, 12), gl = seg(t, cEasy, .4, ease.io3), base = lerp(1215, HY, gl), fs = lerp(230, 200, gl), cx = lerp(540, HX + pairW('≈12', 200) / 2, gl);
    const k = pop(t, cAbout, .4), ex = seg(t, cBut - .04, .1, ease.io2);   // Why: 12/s leaves in .1 s before the 30 % lands in the same slot (no ghost)
    const us = pop(t, cSec0, .35);                           // Why: the unit "/s" lands on "second", the word that gives the number its meaning
    let s = bigNum(cx, base, '≈' + v, '≈12', '/s', fs, fs * .6, COL.lilac, { uop: clamp(us * 2) });
    s += us > 0 && us < 1 ? K.ring(cx + 150, base - fs * .3, 30 + 90 * ease.o3(clamp((t - cSec0) / .5)), COL.lilac, 5, .8 * (1 - clamp((t - cSec0) / .5))) : '';
    return G(clamp(k * 2) * (1 - ex), s, { cx, cy: base - fs * .35, s: (.7 + .3 * Math.min(k, 1.1)) * (1 - .35 * ex) * (1 + .05 * bump(t, cTwelve, .3)) });
  };
  S.panel('÷ 86,400 s, rolls to about 12/s', cDivide, cEasy);

  // ================================================================ beats 3-5: the 24 h chart (flat average, dinner spike, Friday double)
  // Why: one chart carries three beats, drawn to scale (5 px per order a second), so the doubling of the spike is a true doubling.
  // It uses the empty band down to y 1200 (the tag row under it ends at 1302, 29 px above the caption pill) and is 900 px wide for 24 h,
  // so the 2 h band is 75 px wide. Its axis lines are drawn only to x 930 (the app's buttons use the right 150 px); the band and every label are inside.
  const CH = { x0: 60, x1: 960, yb: 1200, k: 5, top: 700, xe: 930 }, hx = h => CH.x0 + (CH.x1 - CH.x0) * h / 24;
  const BA = hx(19), BB = hx(21), BW = BB - BA, BCX = (BA + BB) / 2;   // the 19:00-21:00 band: x 772-847
  const AVG_Y = CH.yb - 12 * CH.k;
  const spikeV = t => {
    let v = 41.7 * seg(t, cPm - .1, cForty - (cPm - .1) - .05, ease.o3);        // Why: 300,000 orders / 7,200 s = 41.7 a second, reached just as "forty" starts
    if (t >= cDouble) v += 41.7 * pop(t, cDouble, .5);                          // Why: Friday doubles it (83.3), with a bounce
    return v;
  };
  // a grey label under the hero. Why: "orders per second" is only true once the number IS a rate (12/s, 40+/s, 80+/s); under 30 % the label says where it lands.
  const subLabel = (t, txt, a, b) => {
    if (t < a || t >= b + .12) return '';
    const k = pop(t, a, .3), ex = seg(t, b, .1, ease.io2);
    return G(clamp(k * 2) * (1 - ex), T(HX, HY + 72, txt, 48, COL.grey, { a: 'start', w: 500, halo: .05 }), { cx: HX, cy: HY + 55, s: .85 + .15 * Math.min(k, 1) });
  };
  const chart = t => {
    if (t < cEasy + .1) return '';
    let s = '';
    const ax = seg(t, cEasy + .1, .45); s += K.R(CH.x0, CH.yb - 3, (CH.xe - CH.x0) * ax, 6, 3, COL.line);
    const lk = pop(t, cEasy + .3, .4);
    s += G(clamp(lk * 2), T(HX, CH.yb + 78, '00:00', 48, COL.grey, { a: 'start', w: 500, halo: .05 }) + T(hx(12), CH.yb + 78, '12:00', 48, COL.grey, { w: 500, halo: .05 }), { cx: 540, cy: 1250, s: 1 });
    s += subLabel(t, 'orders per second', cEasy + .3, cBut - .04) + subLabel(t, 'land 7–9 PM', cBut + .08, cForty - .52) + subLabel(t, 'orders per second', cForty - .4, 1e9);
    // the average line: draws left to right after "Easy", is solid at first (the calm answer), then turns dashed on "But" (a reference, not the truth)
    const al = seg(t, cEasy + .35, .6, ease.o3), dashed = t >= cBut;
    if (al > .01) s += K.path(`M${CH.x0} ${f2(AVG_Y)}H${f2(CH.x0 + (CH.xe - CH.x0) * al)}`, COL.lilac, 8, dashed ? 'stroke-dasharray="22 16"' : '');
    // the hero number shrinks into the line's label on "But"
    const lb = pop(t, cBut + .1, .35); if (lb > 0) s += G(clamp(lb * 2), T(HX + 2, AVG_Y - 22, 'average 12/s', 48, COL.lilac, { a: 'start', w: 600 }), { cx: 200, cy: AVG_Y - 40, s: .8 + .2 * lb });
    // the 19:00-21:00 band wipes in left to right across "seven and nine" (the word "nine" ends it)
    const bw = seg(t, cSeven, cNine + .1 - cSeven, ease.io2);
    if (bw > .01) {
      s += K.R(BA, CH.top, BW * bw, CH.yb + 20 - CH.top, 6, COL.lilac, 'opacity=".14"');
      const tk = pop(t, cNine, .35); s += G(clamp(tk * 2), K.tag(BCX, CH.yb + 20, '7–9 PM', COL.indigo, COL.lilac, 48, { mid: 1, stroke: COL.peri }), { cx: BCX, cy: CH.yb + 60, s: .8 + .2 * tk });
    }
    // orders landing in the band: coral dots fall into it while the 30 % is spoken, until the spike has grown
    if (t >= cLand && t < cForty) for (let j = 0; j < 14; j++) {
      const u = (((t - cLand) / .6 + rnd(j + 70)) % 1 + 1) % 1, v = spikeV(t) * CH.k;
      s += K.dot(BA + 10 + (BW - 20) * rnd(j + 80), lerp(CH.top + 30, CH.yb - v - 8, u * u), 9, COL.coral, Math.min(1, (t - cLand) * 5) * (1 - clamp((u - .85) / .15)));
    }
    // the spike: a coral bar over the band, drawn to scale; the white tick marks the weekday level (41.7) once Friday starts
    const v = spikeV(t), h = v * CH.k;
    if (h > 1) {
      s += K.R(BA, CH.yb - h, BW, h, 8, COL.coral);
      if (t >= cOn) { const wk = pop(t, cOn, .3); s += K.R(BA - 12, CH.yb - 41.7 * CH.k - 2, BW + 24, 5, 2, COL.white, `opacity="${clamp(wk).toFixed(2)}"`); }
      const pr = clamp((t - cSec1) / .6); if (pr > 0 && pr < 1) s += K.ring(BCX, CH.yb - h, 20 + 60 * ease.o3(pr), COL.coral, 6, .8 * (1 - pr));   // Why: a ping on "second" confirms the number is a per-second rate
      if (t >= cDouble && t < cDouble + .6) s += K.ring(BCX, CH.yb - h, 20 + 90 * ease.o3((t - cDouble) / .6), COL.coral, 8 * (1 - (t - cDouble) / .6), .85 * (1 - (t - cDouble) / .6));
    }
    // Friday tag, centred above the spike's top (its overshoot peaks at y 730, so the tag at y 630-712 stays clear)
    const fk = pop(t, cDouble + .15, .4); if (fk > 0) s += G(clamp(fk * 2), K.tag(BCX, 630, 'FRI ×2', COL.coral, COL.dark, 48, { mid: 1 }), { cx: BCX, cy: 670, s: .7 + .3 * fk });
    return s;
  };
  // the hero number in the chart's top-left, one at a time: 30 % -> 40+/s -> 80+/s (each is final before its word ends)
  const heroNums = t => {
    let s = '';
    // 30 % (coral) with "of orders", counted up by the time "thirty" starts
    if (t >= cBut && t < cForty - .38) {
      const ex = seg(t, cForty - .52, .12, ease.io2), k = pop(t, cBut + .08, .3), v = roll(t, cBut + .08, cThirty - .04 - cBut - .08, 30), wn = W('30%', 200, { w: 700, m: 1 });
      s += G(clamp(k * 2) * (1 - ex), T(HX + wn, HY, v + '%', 200, COL.coral, { a: 'end', m: 1, halo: .05 }) + T(HX + wn + 24, HY, 'of orders', 56, COL.ink2, { a: 'start', w: 600 }), { cx: HX, cy: HY - 70, s: (.7 + .3 * Math.min(k, 1.1)) * (1 - .3 * ex) * (1 + .05 * bump(t, cThirty, .3)) });
    }
    // 40+/s (coral): counted to 40 by the time "forty" starts, then the "+" joins it. On "double" it is a HARD swap to 80+ with a bounce,
    // so no in-between value (51, 69 ...) is ever on screen. It stays until the whip pan.
    if (t >= cForty - .4) {
      const k = pop(t, cForty - .4, .3), dbl = t >= cDouble;   // Why: the hero starts .4 s before "forty" and rolls linearly in .33 s, so no in-between number (22, 31 ...) holds on screen
      const n = dbl ? 80 : roll(t, cForty - .38, .33, 40), done = dbl || t >= cForty - .05;
      s += G(clamp(k * 2), bigNum(HX + pairW('80+', 200) / 2, HY, n + (done ? '+' : ''), '80+', '/s', 200, 120, COL.coral), { cx: HX, cy: HY - 70, s: (.7 + .3 * Math.min(k, 1)) * (1 + .05 * bump(t, cForty, .3) + .14 * bump(t, cDouble, .4)) });
    }
    return s;
  };
  S.panel('chart: calm 12/s average line', cEasy, cBut);
  S.panel('30 % of orders land 7-9 PM, spike grows to 40+/s', cBut, cOn);
  S.panel('Friday: spike doubles to 80+/s', cOn, tCut2);

  // kinetic words of beats 3-5 (they share the slot at base 600; each leaves before the next lands)
  const kineticBC = t => kinetic(t, 'EASY', cEasy, cBut - .1, 190, COL.white, 600, 6) + kinetic(t, 'FRIDAY', cFriday, cDouble - .16, 160, COL.ink, 590) + kinetic(t, '×2', cDouble, tCut2 - .04, 150, COL.coral, 585, 8);
  const sceneBC = t => skyline(t) + millionHero(t) + divideRows(t) + resultHero(t) + chart(t) + heroNums(t) + kineticBC(t);

  // ================================================================ beat 6a: one order is about 10 requests
  // Why: the chips sit at y 1030-1230, 65 px under the "1 order" tile (y 835-965), and fly out from under it (the tile is drawn on top), so no chip ever overlaps the pill
  const CHIPS = { w: 148, h: 92, gx: 8, gy: 16, y0: 1030 }, chipX = i => 540 - (5 * CHIPS.w + 4 * CHIPS.gx) / 2 + (i % 5) * (CHIPS.w + CHIPS.gx), chipY = i => CHIPS.y0 + Math.floor(i / 5) * (CHIPS.h + CHIPS.gy);
  const LABELS = ['menu', 'cart', 'pay', 'track'];            // Why: the four calls a real order makes (menu, cart, pay, tracking polls); the rest are the same kind of call, shown as arrows
  const tOutA = cPlan - .12;                                  // Why: the order and its requests leave (in 4 frames) just before "plan" so the bars start on a clean frame
  // Why: the first three arrows leave the order right after "Each" (so the beat is never an empty frame with one pill); the other seven burst out on "ten"
  const chipStart = i => (i < 3 ? tCut2 + .35 + .25 * i : cTen + .035 * (i - 3));
  const orderScene = t => {
    if (t < tCut2 || t >= tOutA + .15) return '';
    const ex = seg(t, tOutA, .12, ease.io2);
    let s = '';
    // ten request chips fly out from under the order tile into a 5 x 2 grid; the four real calls get their label one by one
    for (let i = 0; i < 10; i++) {
      const a = chipStart(i); if (t < a) continue;
      const ck = pop(t, a, .45), e = ease.o3(clamp((t - a) / .35)), x = lerp(466, chipX(i), e), y = lerp(960, chipY(i), e);
      let c = K.R(x, y, CHIPS.w, CHIPS.h, 22, COL.coral, 'opacity=".2"') + K.R(x, y, CHIPS.w, CHIPS.h, 22, 'none', `stroke="${COL.coral}" stroke-width="5"`);
      const la = cReq0 + .2 * i, lk = pop(t, la, .3);
      if (i < 4) c += G(clamp(lk * 2), T(x + CHIPS.w / 2, y + 62, LABELS[i], 48, COL.white, { halo: .06 }), { cx: x + CHIPS.w / 2, cy: y + 46, s: .7 + .3 * lk });
      if (i >= 4 || t < la) c += K.path(`M${f2(x + 44)} ${f2(y + 46)}H${f2(x + 102)}m-18 -18l18 18l-18 18`, COL.coral, 8, i < 4 ? `opacity="${(1 - clamp(lk * 3)).toFixed(2)}"` : '');
      s += G(clamp(ck * 2), c, { cx: x + CHIPS.w / 2, cy: y + 46, s: .4 + .6 * Math.min(ck, 1.1) });
    }
    // the order: one small receipt tile that bumps on the word "order" (drawn after the chips, so it is on top of them)
    const k = pop(t, tCut2 + .05, .4), ob = 1 + .1 * bump(t, cOrder, .3);
    s += G(clamp(k * 2), K.R(390, 835, 300, 130, 30, 'url(#scr)', `stroke="${COL.peri}" stroke-width="6"`) + T(540, 920, '1 order', 64, COL.white, { halo: .05 }), { cx: 540, cy: 900, s: (.5 + .5 * Math.min(k, 1.1)) * ob });
    // the hero "×10": counted up by the time "ten" starts
    if (t >= cAbout2) {
      const hk = pop(t, cAbout2, .3), v = Math.max(1, roll(t, cAbout2, cTen - .03 - cAbout2, 10));
      s += G(clamp(hk * 2), T(540, HERO_Y, '×' + v, 200, COL.coral, { m: 1, halo: .05 }), { cx: 540, cy: HERO_Y - 70, s: (.7 + .3 * Math.min(hk, 1.1)) * (1 + .06 * bump(t, cTen, .3)) });
    }
    return G(1 - ex, s);
  };
  S.panel('one order splits into 10 requests', tCut2, cPlan);

  // ================================================================ beat 6b: the real peak against the average plan, on one scale
  // Why: both bars share one baseline and one scale (430 px = 833 a second), so the 7x gap is the true 833 / 120.
  const BR = { yb: 1235, k: 430 / 833, tx0: 560, tx1: 840, sx0: 100, sx1: 300 };
  const barsScene = t => {
    if (t < cPlan) return '';
    let s = '';
    const bl = seg(t, cPlan, .3); s += K.R(80, BR.yb - 3, 800 * bl, 6, 3, COL.line);
    // the real peak: a tall coral bar that grows with its counter in a quick linear roll that ENDS on "eight" (21.84 s), so "800+" is not on screen before it is spoken
    // and no mid-count value (414, 600 ...) holds for more than a frame or two. Before the roll only the axis and the label are up.
    const tcx = (BR.tx0 + BR.tx1) / 2, ra = cEight - .35, rv = clamp((t - ra) / .35), th = (t >= cEight ? 1 : rv) * 833 * BR.k;
    if (t >= ra) {
      s += K.R(BR.tx0, BR.yb - th, BR.tx1 - BR.tx0, th, 10, COL.coral);
      const nk = pop(t, ra, .2), shown = t >= cEight ? '800+' : String(Math.min(799, Math.round(800 * rv)));
      s += G(clamp(nk * 2), bigNum(tcx, BR.yb - th - 20, shown, '800+', '/s', 130, 76, COL.coral), { cx: tcx, cy: BR.yb - th - 80, s: (.8 + .2 * Math.min(nk, 1.1)) * (1 + .07 * bump(t, cEight, .3) + .05 * bump(t, cHund, .3)) });
    }
    const rk = pop(t, cPlan + .2, .35); s += G(clamp(rk * 2), T(tcx, BR.yb + 56, 'real peak', 48, COL.white, { w: 600, halo: .05 }), { cx: tcx, cy: BR.yb + 40, s: .8 + .2 * rk });
    // Why: requests keep arriving (small dots climb through the tall bar) from "requests a second", so the bar is a flow, not a static block
    if (t >= cReq1) for (let j = 0; j < 12; j++) { const u = (((t - cReq1) / .8 + rnd(j + 90)) % 1 + 1) % 1; s += K.dot(BR.tx0 + 24 + (BR.tx1 - BR.tx0 - 48) * rnd(j + 100), BR.yb - 20 - (th - 40) * u, 8, COL.white, .8 * (1 - clamp((u - .8) / .2))); }
    // the average plan: its label pops on "not"; the bar and its number roll to 120 in .32 s (linear) and are final at 24.60 s, before "twenty" (24.64 s)
    if (t >= cNot0 - .05) {
      const a = cTwenty - .36, sv = t >= a ? Math.round(120 * clamp((t - a) / .32)) : 0, sh = sv * BR.k, scx = (BR.sx0 + BR.sx1) / 2, sk = pop(t, cNot0 - .05, .35), nk = pop(t, a, .2);
      s += G(clamp(sk * 2), T(scx + 14, BR.yb + 56, 'average plan', 48, COL.lilac, { w: 600, halo: .05 }), { cx: scx, cy: BR.yb + 40, s: .8 + .2 * Math.min(sk, 1.1) });
      if (t >= a) s += K.R(BR.sx0, BR.yb - sh, BR.sx1 - BR.sx0, Math.max(sh, 1), 8, COL.lilac) + G(clamp(nk * 2), bigNum(scx, BR.yb - sh - 20, String(sv), '120', '/s', 110, 64, COL.lilac), { cx: scx, cy: BR.yb - sh - 70, s: .85 + .15 * Math.min(nk, 1) });
      // Why: a dashed guide at the plan's height carries it across to the real bar, so the gap is read at one glance
      const gk = seg(t, cTwenty - .04, .35); if (gk > 0) s += K.path(`M${BR.sx1 + 6} ${f2(BR.yb - 120 * BR.k)}H${f2(lerp(BR.sx1 + 6, BR.tx0 - 6, gk))}`, COL.grey, 5, 'stroke-dasharray="14 12"');
      // the bracket and "≈7×" on "twenty": the real peak is about 7 times the plan
      const bk = pop(t, cTwenty - .02, .4);
      if (bk > 0) s += G(clamp(bk * 2), K.path(`M510 ${f2(BR.yb - 120 * BR.k)}H534V${f2(BR.yb - 833 * BR.k)}H510`, COL.white, 7) + T(498, BR.yb - 477 * BR.k + 8, '≈7×', 100, COL.white, { a: 'end', m: 1, halo: .05 }), { cx: 520, cy: 1000, s: .7 + .3 * Math.min(bk, 1.1) });
    }
    return s + kinetic(t, 'TOO SMALL', cTwenty, tCut3 - .04, 160, COL.coral, 590, 6);
  };
  S.panel('bars on one scale: 800+/s against 120/s, ≈7×', cPlan, tCut3);

  // ================================================================ beat 7: size for the peak (the rack is rebuilt tall enough, the wave bounces off)
  const PEAK_Y = unitTop(6, GE) + 37;                              // the peak line stands level with the middle of the seventh unit
  const sceneE = t => {
    // Why: units 5-7 pop in one by one on "peak", so the stack visibly climbs to the line
    const tu = i => cPeak + .05 + .2 * (i - 4), pops = i => (i < 4 ? 1 : pop(t, tu(i), .4));
    const nf = 4 + [4, 5, 6].reduce((a, i) => a + ease.o3(clamp((t - tu(i)) / .35)), 0);
    let s = '';
    const pl = seg(t, cPeak, .35); if (pl > 0) s += K.path(`M80 ${PEAK_Y}H${f2(80 + 820 * pl)}`, COL.coral, 7, 'stroke-dasharray="22 14"');
    s += rack(t, { nf, pops, hit: 0, g: GE });
    // the new units ping a lilac outline as they land. Why: the outline grows only 18 px around the unit itself (the old circle reached the kinetic word above), so it stays on the rack
    for (let i = 4; i < 7; i++) { const r = clamp((t - tu(i)) / .5); if (r > 0 && r < 1) { const e = 18 * ease.o3(r), y = unitTop(i, GE); s += K.R(GE.x + 16 - e, y - e, GE.w - 32 + 2 * e, GE.uh + 2 * e, 16 + e, 'none', `stroke="${COL.lilac}" stroke-width="6" opacity="${(.9 * (1 - r)).toFixed(2)}"`); } }
    // Why: from "peak" ends the wave comes back and every dot bounces off the calm rack with a lilac ping: "it passes harmlessly"
    if (t >= cPeak + .6) for (let j = 0; j < 22; j++) {
      const per = 1.1, a = cPeak + .6 + (j / 22) * per, u = ((t - a) / per % 1 + 1) % 1, y0 = 740 + 520 * rnd(j + 120), hit = .55;
      if (u < hit) s += K.dot(lerp(1040, HITX_E + 8, ease.o2(u / hit)), y0, 11, COL.coral, .95);
      else { const r = (u - hit) / (1 - hit); s += K.dot(HITX_E + 8 + 90 * r, y0 + (j % 2 ? -1 : 1) * 80 * r, 11 * (1 - r), COL.lilac, 1 - r) + K.ring(HITX_E, y0, 12 + 40 * ease.o3(r), COL.lilac, 5 * (1 - r), .8 * (1 - r)); }
    }
    // the label sits above the dots (drawn after them) so a bouncing dot never cuts through its text
    const tk = pop(t, cPeak + .25, .4); if (tk > 0) s += G(clamp(tk * 2), K.tag(925, PEAK_Y + 14, 'peak', COL.coral, COL.dark, 48, { right: 1 }), { cx: 850, cy: PEAK_Y + 55, s: .7 + .3 * tk });
    // Why: the payoff is two kinetic lines, so PEAK is read first (coral) and AVERAGE second (grey), with ">" between them
    s += kinetic(t, 'SIZE', cSize, cPeak - .16, 190, COL.white, 600) + kinetic(t, 'PEAK', cPeak, cAvg - .16, 190, COL.coral, 600, 8);
    const ak = pop(t, cAvg, .4), ex = P(t, tSave - .12, .12, ease.io2);
    if (t >= cAvg) s += G(clamp(ak * 2) * (1 - ex), T(540, 535, 'PEAK', 104, COL.coral, { halo: .08, ls: -2 }) + T(540, 635, '> AVERAGE', 104, COL.grey, { halo: .08, ls: -2 }), { cx: 540, cy: 585, s: (1.2 - .2 * Math.min(ak, 1)) * (1 - .3 * ex) });
    return s;
  };
  S.panel('payoff: rack rebuilt to the peak line, wave bounces off', tCut3, tSave);

  // ================================================================ the draw: one SVG per frame, a whip pan between scenes, shake on all but the chip, tag and pill
  S.draw(t => {
    if (t >= cEnd) return '';
    const [sx, sy] = shake(t);
    let s = DEFS + `<g transform="translate(${f2(sx)} ${f2(sy)})">`;
    if (t < tSave) {
      // Why: a soft indigo glow behind the hero gives depth without a coloured background (globe palette only)
      s += `<ellipse cx="540" cy="940" rx="760" ry="900" fill="url(#heroGlow)" opacity=".8"/>`;
      s += place(t, { a: 0, b: tCut1 + WH, outW: tCut1 }, sceneA);
      s += place(t, { a: tCut1, b: tCut2 + WH, inW: tCut1, outW: tCut2 }, sceneBC);
      s += place(t, { a: tCut2, b: tCut3 + WH, inW: tCut2, inVis: .2, outW: tCut3 }, tt => orderScene(tt) + barsScene(tt));
      s += place(t, { a: tCut3, b: tSave, inW: tCut3 }, sceneE);
    }
    return s + saveMk(t) + '</g>';
  });

  // Why: the estimates tag is its own layer, above the shaking scene, so it never wobbles; it is on whenever a city number can be on screen (from "A city" to the save prompt).
  // It is 54 px (the critic wanted 52-56), sits under the docked chip (y 326-418) and stays clear of the kinetic words, which start at about y 460.
  S.draw(t => {
    if (t < cCity || t >= tSave) return '';
    const k = pop(t, cCity, .4);
    return G(clamp(k * 2), K.tag(60, 326, 'our own estimates', COL.indigo, COL.lilac, 54, { stroke: COL.peri }), { cx: 60, cy: 372, s: .8 + .2 * k });
  });

  // ================================================================ beat 8: save prompt (a bookmark) and the end card
  // Why: a save is what Instagram ranks, so the ask gets its own full screen with a bookmark that drops in on "Save this"
  const saveMk = t => {
    if (t < tSave || t >= cEnd) return '';
    const k = pop(t, cSave, .5), fall = 1 - clamp(k > 1 ? 1 : k);
    // Why: the bookmark drops in hollow and FILLS white on "before your" (the save is made), with a small bump and a ring: a second motion in the beat
    const fill = P(t, cBefore, .2), bm = 1 + .1 * Math.sin(Math.PI * clamp((t - cBefore) / .3));
    let s = G(clamp((t - cSave) / .08), `<path d="M470 360H610V600L540 540L470 600Z" fill="${COL.white}" fill-opacity="${f2(fill)}" stroke="${COL.peri}" stroke-width="10" stroke-linejoin="round"/>`, { ty: 50 - 290 * fall, cx: 540, cy: 500, s: 1.3 * bm * (1 + .04 * Math.sin((t - cSave) * 7) * (1 - fall)), rot: 4 * Math.sin((t - cSave) * 5) * (1 - fall) });
    const rk = clamp((t - cBefore) / .6); if (rk > 0 && rk < 1) s += K.ring(540, 520, 90 + 170 * ease.o3(rk), COL.lilac, 6, (1 - rk) * .8);
    // four lines, each on its spoken words; the last is lilac like the topic
    [['Save this', cSave], ['before your next', cBefore], ['system design', cSystem], ['interview.', cDesign]].forEach(([l, a], i) => {
      const kk = pop(t, a, .4), y = 850 + i * 128, z = Math.min(112, 700 / wpx(l, { w: 600 }));   // Why: 700 px leaves room for the pop overshoot inside x 60-930
      s += G(clamp((t - a) / .07), T(540, y, l, z, i === 3 ? COL.lilac : COL.white, { w: 600, halo: .06 }), { cx: 540, cy: y - 36, s: .5 + .5 * kk, ty: 30 * (1 - kk) });
    });
    return s;
  };
  S.panel('save prompt', tSave, cEnd);

  // the end card's rack and wave sit where they were in frame 0 (same pose, jitter time counted back from the last frame), so the loop is a clean cut
  S.draw(t => {
    if (t < cEnd) return '';
    const op = P(t, cEnd + .1, .4), ti = t - S.TOTAL;
    return op < .01 ? '' : DEFS + G(op, rack(ti, {}) + waveIdle(ti), {});
  });

  // the wordmark: a light square with a K and the name; the same on the end card as everywhere on the channel
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  // the end card sits in the top block where the hook was, and the rack + wave below are in the frame-0 pose
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  S.mk(mark(72, 60), 'left:0;width:1080px;top:368px;display:flex;justify-content:center;align-items:center;gap:20px', endG);
  const url = S.mk('<div style="font:600 150px/1 var(--sans);letter-spacing:-.05em;white-space:nowrap">tech.katta.cc</div>', 'left:0;width:1080px;top:442px;text-align:center', endG);
  { const w = url.firstChild.getBoundingClientRect().width; if (w > 800) url.firstChild.style.fontSize = Math.floor(150 * 800 / w) + 'px'; }   // the address always fits 800 px (x 140-940), clear of the right 150 px
  const topic = S.mk('<div style="font:600 70px/1.1 var(--sans);letter-spacing:-.03em;color:#E8D2FF;white-space:nowrap">Numbers and estimation</div>', 'left:0;width:1080px;top:610px;text-align:center', endG);
  const bio = S.mk('<span style="display:inline-flex;align-items:center;padding:14px 44px 16px;border-radius:999px;background:var(--light);color:var(--light-ink);font:700 54px/1 var(--mono)">link in bio</span>', 'left:0;width:1080px;top:702px;text-align:center', endG);
  S.each(t => {
    const a = pop(t, cEnd, .5), o = clamp(a * 2);
    endG.style.opacity = o.toFixed(3); endG.style.visibility = o < .004 ? 'hidden' : 'visible';
    endG.style.transform = `scale(${(.92 + .08 * a).toFixed(4)})`; endG.style.transformOrigin = '540px 530px';
    topic.style.opacity = clamp(pop(t, cEnd + .18, .4)).toFixed(3);
    // Why: a small bounce keeps the end card alive for its hold
    const b = pop(t, cEnd + .35, .4); bio.style.opacity = clamp(b).toFixed(3); bio.style.transform = `translateY(${((1 - b) * 30 + 6 * Math.sin((t - cEnd) * 5) * b).toFixed(1)}px)`;
  });
  S.panel('end card + rack in the frame-0 pose', cEnd, S.TOTAL + 1);
};

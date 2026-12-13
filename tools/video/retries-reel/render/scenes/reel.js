/* The reel, one scene. Every time in it is a word cue from audio/reel.words.json, so the picture follows the voice.
   The globe is the one object that stays from the first frame to the last; each beat puts one main graphic on it
   (or above it) and dims what the viewer has finished with. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE, COVER } = S, { C, T, R, g, dot, ring, path, W, tag, bez, Path, packet, cross, door } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt), endOf = (p, o = 0) => S.endOf(p, o);
  const SYD = [151.2, -33.9], SIN = [103.8, 1.35], ANCHOR = [143.5, -32.8];   // Sofia, the data center, the door beside Sofia

  // ================================================================ the cues (one per beat, plus a few inside a beat)
  const cSofia = cue('Sofia'), cSyd = cue('in Sydney'), cHas = cue('Google has'), cDC = cue('data center'), cSing = cue('Singapore');
  const cEven = cue('Even at'), cLight = cue('speed of light'), cTakes = cue('that trip takes'), c63 = cue('sixty-three'), e63 = endOf('sixty-three'), cThere = cue('there and back'), eBack = endOf('there and back');
  const cBut = cue('But in our'), cHello = cue('Google said hello'), cSeven = cue('seven'), eSeven = endOf('seven');
  const cNothing = cue('Nothing an ocean'), cOcean = cue('ocean'), cReply = cue('reply that fast'), eReply = endOf('reply that fast');
  const cSo = cue('So who answered'), cDoor = cue('A front door'), cKeeps = cue('Google keeps them'), cWorld = cue('all over the world');
  const cNow = cue('Now you know'), cFast = cue('the fastest'), cShort = cue('is the short one'), eShort = endOf('is the short one');
  const cFull = cue('The full lesson'), cTech = cue('tech'), cKatta = cue('katta'), cCC = cue('cc');

  // ================================================================ the globe: where it is, and how it turns, at each beat
  // Why: one object carries the whole reel, so its poses are fixed here and every beat only chooses the next pose.
  const HOOK = { cx: 540, cy: 1125, r: 335, lam: -165, phi: 22 };   // frame 1 and the end card: the loop returns here
  const NEAR = { cx: 540, cy: 1125, r: 315, lam: -131, phi: 17 };   // Sydney and Singapore both in view, room above for numbers
  const ZOOM = { cx: 540, cy: 1070, r: 490, lam: -146, phi: 33 };   // close on Sydney, so the door stands right beside Sofia
  const WORLD = { cx: 540, cy: 930, r: 350, lam: -40, phi: 14 };    // the far end of the turn: Asia, the Middle East, Africa, Europe
  GLOBE.key(0, { ...HOOK, op: 1 }).key(cSofia - .1, { lam: -158 })                 // the hook: a slow turn
    .key(cSyd + .6, { ...NEAR, lam: -133 }).key(cEven, { lam: -129 }).key(eReply + .15, { lam: -121 })   // beats 2 to 5: turns to Sydney, then drifts slowly
    .key(cSo + 1.0, ZOOM).key(cKeeps + .15, { lam: -148 })                           // beat 6: close on Sydney
    .key(cNow - .15, WORLD)                                                         // beat 7: the turn to the far side
    .key(cNow + 1.6, ZOOM).key(cFull - .4, { lam: -148 })                           // beat 8: back to Sydney
    .key(cFull + .55, { ...HOOK, lam: -172, op: .6 })                               // end card: the hook's pose, dimmed...
    .key(S.TOTAL, { lam: -165 });                                                   // ...and turning into it, so the loop continues the turn

  // ================================================================ 1. the hook (frame 1 already shows it, no caption)
  // the wordmark: a light square with a K and the name; the same on the hook and on the end card
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  const hookG = S.mk('', 'inset:0');
  const hookDy = COVER ? 140 : 0;
  S.mk(mark(66, 50), `left:0;width:1080px;top:${COVER ? 320 : 270}px;display:flex;justify-content:center;align-items:center;gap:20px`, hookG);
  if (COVER) S.mk('What happens when you type www.google.com?', 'left:0;width:1080px;top:410px;text-align:center;font:500 42px/1.2 var(--sans);color:var(--ink-3)', hookG);
  const hookT = S.mk('<div style="font:600 108px/1.06 var(--sans);letter-spacing:-.04em">Which computer<br>answers when you<br>open Google?</div>', `left:0;width:1080px;top:${375 + hookDy}px;text-align:center`, hookG);
  const tHookOut = cSofia - .2;
  S.each(t => {
    const k = P(t, 0, 1.5, ease.o3), ex = P(t, tHookOut, .4, ease.io2);
    hookT.style.transform = `scale(${lerp(1.04, 1, k)})`;   // frame 1 is already readable; the slow settle keeps it alive
    hookG.style.opacity = (1 - ex).toFixed(3); hookG.style.visibility = ex > .995 ? 'hidden' : 'visible';
    hookG.style.transform = `translateY(${(-ex * 40).toFixed(1)}px)`;
  });
  S.panel('hook text + globe', 0, tHookOut + .4);

  // ================================================================ helpers for the beats on the globe
  // a place's position on screen; a safe fallback keeps a frame drawable while the place is on the far side
  const at = (G, ll) => G.at(ll) || [540, 960];
  // a label beside a place on the globe: side 'r' puts it to the right, 'l' to the left; kept inside the safe width
  const tagBy = (G, ll, s, side, f, ink, o = {}) => {
    const [x, y] = at(G, ll), w = W(s, 40, { w: 600 }) + 44; let x0 = side === 'r' ? x + 34 : x - 34 - w; x0 = clamp(x0, 66, 1014 - w);
    return tag(x0, y + (o.dy ?? -34), s, f, ink, 40, o);
  };
  // a dashed trip along a path: the outward line (coral) up to ko and the return (white) from the far end back to kb,
  // with a packet at the head of whichever leg is moving
  const trip = (p, ko, kb, w = 7, dash = [18, 14], rP = 11) => {
    let s = p.dashed(0, ko, C.req, w, dash) + p.dashed(1 - kb, 1, C.ans, w, dash);
    if (ko > 0 && ko < 1) s += packet(p, ko, C.req, rP);
    else if (kb > 0 && kb < 1) s += packet(p, 1 - kb, C.ans, rP);
    return s;
  };

  // the cover only: the subject of the reel on the globe, Sofia's coral dot and the lilac door beside her
  if (COVER) S.draw((t, G) => {
    const [sx, sy] = at(G, SYD);
    return dot(sx, sy, 15, C.req) + door(sx - 92, sy - 26, 100, 136, 1) + tagBy(G, SYD, 'Sofia', 'r', C.ink, C.lightInk, { dy: 14 });
  });

  // ================================================================ 2. "Sofia is in Sydney": the coral dot and her name tag
  S.draw((t, G) => {
    const [sx, sy] = at(G, SYD), a = P(t, cSofia + .1, .4), ex = 1 - P(t, cSo, .3), vis = G.vis(SYD);
    if (a <= 0 || vis <= 0) return '';
    let s = '';
    // two rings spread from the dot now and then: the request has a starting place
    if (t > cSofia && t < cHas + 1) { const k = ((t - cSofia - .1) % 1.9) / 1.9; s += ring(sx, sy, 16 + 50 * k, C.req, 4, (1 - k) * .6 * a); }
    // the dot stays all the way through (it is Sofia); her name tag leaves when the question changes
    s += g(a * vis * (1 - P(t, cFull - .1, .3)), dot(sx, sy, 14, C.req));
    s += g(P(t, cSyd + .15, .4) * ex, tagBy(G, SYD, 'Sofia, Sydney', 'r', C.ink, C.lightInk, { dy: 14 }), { dy: 8 * (1 - P(t, cSyd + .15, .4)) });
    return s;
  });
  S.panel('Sofia dot', cSofia, cNothing);

  // ================================================================ 3. Singapore and the 63 ms trip (coral out, white back)
  const ARC_LIFT = .2;
  // the long arc is rebuilt once per frame (the globe moves), however many draws ask for it
  let arcCache = { t: -1, p: null };
  const arcAt = (G, t) => { if (arcCache.t !== t) arcCache = { t, p: Path(G.arcPts(SYD, SIN, ARC_LIFT, 70)) }; return arcCache.p; };
  const tOut0 = cEven + .15, tOut1 = cTakes + .75, tBack0 = c63 + .4, tBack1 = eBack + .1;   // the trip: out while "even at the speed of light", back with "there and back"
  // how far the coral dot (out) and the white dot (back) have travelled along the arc, from 0 to 1
  const KO = t => P(t, tOut0, tOut1 - tOut0, ease.io2), KB = t => P(t, tBack0, tBack1 - tBack0, ease.io2);
  const snapAt = cOcean + .1;   // when the long arc snaps (beat 5)
  S.draw((t, G) => {
    if (t < cHas) return '';
    const [ix, iy] = at(G, SIN), a = P(t, cDC - .05, .35), ex = 1 - P(t, cSo, .4), vis = G.vis(SIN);
    // the data center: a small server box (dark, with two light bars) at Singapore, named once the word is said
    const rack = (x, y) => R(x - 28, y - 28, 56, 56, 13, C.card, `stroke="${C.ink}" stroke-width="4"`) + R(x - 16, y - 15, 32, 9, 4.5, C.ink) + R(x - 16, y + 6, 32, 9, 4.5, C.ink);
    const pk = ((t - cDC) % 1.8) / 1.8;
    let s = g(a * ex * vis, (t > cDC && t < cEven + .6 ? ring(ix, iy, 34 + 44 * pk, C.ink, 3, (1 - pk) * .6) : '') + rack(ix, iy));
    s += g(P(t, cSing - .05, .4) * ex * vis, tagBy(G, SIN, 'Singapore', 'l', C.sunken, C.ink, { stroke: 'rgba(237,234,245,.22)' }), { dy: 8 * (1 - P(t, cSing - .05, .4)) });
    if (t < tOut0) return s;
    const arc = arcAt(G, t), ko = KO(t), kb = KB(t);
    // snap (beat 5): the long arc breaks in the middle, a white cross sits in the gap, and the arc dims to about 28%
    const sn = P(t, snapAt, .35, ease.o3), dimSnap = P(t, snapAt + .15, .5, ease.io2);
    let op = 1;
    if (t >= cBut) op = lerp(1, .4, P(t, cBut, .5));
    if (t >= cNothing - .1) op = lerp(.4, 1, P(t, cNothing - .1, .35));
    if (t >= snapAt) op = lerp(1, .28, dimSnap);
    if (t > cSo + .6) op *= 1 - P(t, cSo + .6, .6);
    if (sn <= 0) s += g(op * ex, trip(arc, ko, kb));
    else {
      const gap = .035 + .05 * sn;
      s += g(op * ex, arc.dashed(0, .5 - gap, C.ans, 7) + arc.dashed(.5 + gap, 1, C.ans, 7));
      const [cx, cy] = arc.at(.5);
      s += g(clamp(sn * 1.4) * ex * (1 - P(t, cSo + .2, .5)), cross(cx, cy, 24 * (.7 + .3 * ease.o4(sn)), C.ans, 10) , { s: 1 });
    }
    return s;
  });
  S.panel('arc to Singapore', cHas, cSo);

  // the number that counts the trip: very large at first, then it moves to the top row of the comparison (beat 4)
  const NUM_END = c63 + .3;
  // the number on screen: it climbs slowly and then fast, so it reaches 63 just as "sixty-three" is said
  const counted = t => { const u = clamp((t - tOut0) / (NUM_END - tOut0)); return Math.round(63 * Math.pow(u, 2.1)); };
  // The comparison is two equal rows (guide 8.9: one picture, same grammar twice): a number at the left edge, a bar that
  // starts at the same x and has the same height and the same vertical centre as its number, and a label under the number.
  // The bars share one scale: 63 ms is 600 px, so 7 ms is 67 px. 7 ms is the biggest thing on screen.
  const LX = 70, BX = 420, BW = 600, SC = BW / 63, BH = 56;
  const ROW1 = { size: 130, base: 392 }, ROW2 = { size: 230, base: 682 }, LABEL_DROP = 58;
  const barY = r => r.base - r.size * .36 - BH / 2;      // the bar's middle sits on the middle of the digits
  const lab63 = 'at best, for light in a glass cable', lab7 = 'our own test, from our desk';
  // a number and its unit at a left edge: the digits are right-aligned in the width of `wide`, so a counting number stays put
  const numUnit = (left, base, size, str, wide, fill, unit, ufill) => {
    const w = W(wide, size, { m: 1, w: 600 }), gap = size * .16;
    return T(left + w, base, str, size, fill, { a: 'end', m: 1, w: 600 }) + T(left + w + gap, base, unit, size * .5, ufill, { m: 1, w: 500 });
  };
  // a bar of `ms` milliseconds grown to fraction k: coral for the way out, white for the way back (a round trip)
  const bar = (y, ms, k) => R(BX, y, Math.min(SC * ms * k, SC * ms / 2), BH, 8, C.req) + R(BX + SC * ms / 2, y, Math.max(SC * ms * k - SC * ms / 2, 0), BH, 8, C.ans);
  S.draw((t, G) => {
    if (t < tOut0) return '';
    const pn = 1 - P(t, eReply + .02, .35);
    if (pn <= 0) return '';
    // order of events at "But in our own test": the big label fades, the number moves up to row 1, then its label and bar
    // arrive, then row 2 ("? ms" and its label); "seven" turns the "?" into 7
    const labOut = P(t, cBut - .15, .25, ease.o2), k4 = P(t, cBut + .05, .75, ease.io3), labIn = P(t, cBut + .85, .3);
    const size = lerp(250, ROW1.size, k4), base = lerp(506, ROW1.base, k4), v = counted(t);
    const wBig = W('63', 250, { m: 1, w: 600 }), wbigms = W('ms', 125, { m: 1, w: 500 }), bigLeft = 540 - (wBig + 250 * .16 + wbigms) / 2;
    const left = lerp(bigLeft, LX, k4);
    let s = numUnit(left, base, size, String(v), '63', C.ink, 'ms', C.ink3);
    const lw = W(lab63, 40, { w: 500 });
    s += g(P(t, cLight, .4) * (1 - labOut), T(540 - lw / 2, 506 + 64, lab63, 40, C.ink2, { w: 500 }));   // under the big number, until it moves
    s += g(labIn, T(LX, ROW1.base + LABEL_DROP, lab63, 40, C.ink2, { w: 500 }));                           // under row 1
    s += bar(barY(ROW1), 63, P(t, cBut + .8, .6, ease.io2));
    // row 2: the placeholder, then the measured number
    const r2 = P(t, cBut + .8, .35), qa = r2 * (1 - P(t, cSeven - .05, .15)), k7 = P(t, cSeven - .05, .4, ease.o3), v7 = Math.round(7 * k7);
    s += g(qa * .55, numUnit(LX, ROW2.base, ROW2.size, '?', '7', C.ink3, 'ms', C.ink3));
    s += g(k7, numUnit(LX, ROW2.base, ROW2.size, String(v7), '7', C.ink, 'ms', C.ink2), { s: lerp(.95, 1, k7), cx: LX + 100, cy: ROW2.base - 80 });
    s += g(r2, T(LX, ROW2.base + LABEL_DROP, lab7, 40, C.ink2, { w: 500 }));
    s += bar(barY(ROW2), 7, P(t, cSeven, .45, ease.o3));
    return g(pn, s);
  });
  S.panel('63 vs 7 ms comparison', tOut0, eReply + .4);

  // ================================================================ 4. "in our own test, seven": the ring on the globe
  // beat 4 on the globe: a ring leaves Sydney (our request), a white ring comes back (the answer), a quick pulse at "seven"
  S.draw((t, G) => {
    if (t < cBut + .2 || t > cNothing + .2) return '';
    const [sx, sy] = at(G, SYD); let s = '';
    const o = P(t, cBut + .3, .6, ease.o3), b = P(t, cHello + .1, .5, ease.o3), p7 = P(t, cSeven, .5, ease.o3);
    if (o > 0 && o < 1) s += ring(sx, sy, 16 + 60 * o, C.req, 5, (1 - o) * .8);
    if (b > 0 && b < 1) s += ring(sx, sy, 76 - 60 * b, C.ans, 5, (.3 + .7 * b) * (1 - b * .4));
    if (p7 > 0 && p7 < 1) s += ring(sx, sy, 16 + 44 * p7, C.ans, 5, (1 - p7) * .8);
    return s;
  });

  // ================================================================ 6. "So who answered? A front door.": a lilac door opens close to the dot
  const DOOR_OFF = [-112, -30], DW = 104, DH = 142;   // where the door stands, from the dot, and its size
  // whether the door is drawn as a door (1) or has shrunk to a dot (0): a door in beat 6 and 8, a dot in beat 7
  const dm = t => clamp(P(t, cDoor - .05, .35) * (1 - P(t, cKeeps + .25, .5, ease.io2)) + P(t, cNow + .9, .5, ease.io2)) * (1 - P(t, cFull - .1, .3));   // the door as a door (1) or as a dot (0)
  // how visible the door's lilac dot is (only while the door is not drawn as a door)
  const dotOp = t => P(t, cKeeps + .25, .5, ease.io2) * (1 - P(t, cNow + .9, .5, ease.io2)) * (1 - P(t, cFull - .1, .3));
  const tTrip = cDoor + .6, tLoop = cShort - .2;   // the short trip at the door, then the same loop on repeat in beat 8
  S.draw((t, G) => {
    if (t < cSo + .3) return '';
    const [sx, sy] = at(G, SYD), [ax, ay] = at(G, ANCHOR), m = dm(t);
    const bx = lerp(ax, sx + DOOR_OFF[0], m), by = lerp(ay, sy + DOOR_OFF[1], m), sc = lerp(.1, 1, m), open = P(t, cDoor + .15, .4, ease.o3);
    let s = '';
    // the question first: a dashed outline of a door with a "?" in it, then the door itself
    const gh = P(t, cSo + .35, .4) * (1 - P(t, cDoor - .05, .25));
    s += g(gh, door(sx + DOOR_OFF[0], sy + DOOR_OFF[1], DW, DH, 0, true) + T(sx + DOOR_OFF[0], sy + DOOR_OFF[1] - 40, '?', 90, C.lb, { a: 'middle', m: 1 }));
    if (m > .02) s += g(m < .5 ? m * 2 : 1, door(bx, by, DW * sc, DH * sc, open));
    // the label above the door (the trip comes in from below, so the label stays clear of it)
    s += g(P(t, cDoor + .15, .35) * (1 - P(t, cKeeps + .15, .3)) * (1 - P(t, cNow, .01)), tag(bx, by - DH * sc - 78, 'front door', C.lb, C.lightInk, 40, { mid: 1 }));
    // the short trip: coral out to the door, white back
    const doorPt = [sx + DOOR_OFF[0] + DW * .22, sy + DOOR_OFF[1] - 6];
    const p = Path(bez([sx, sy], [sx - 25, sy - 40], [doorPt[0] + 30, doorPt[1] - 10], doorPt, 30));
    const phase = t < tLoop ? t - tTrip : ((t - tLoop) % 1.5);
    const ko = P(phase + tTrip, tTrip, .4, ease.io2), kb = P(phase + tTrip, tTrip + .5, .4, ease.io2);
    const live = (t >= tTrip && t < cKeeps + .7) || (t >= tLoop && t < cFull - .1);
    if (live) s += g(m, trip(p, ko, kb, 7, [10, 8], 11));
    // the dot is drawn over the line so the trip leaves from it
    if (t >= cKeeps + .6 && t < cNow) s += g(dotOp(t) * (1 - .0), dot(ax, ay, 11, C.lb));
    return s;
  });
  S.panel('front door', cSo, cKeeps + .3);

  // ================================================================ 7. "all over the world": lilac door dots light up in several regions
  // example places only, no names; each lights up when it first turns into view
  const DOORS = [[139.7, 35.7], [121, 14.6], [106.8, -6.2], [115.9, -32], [174.8, -36.8], [77.2, 28.6], [72.9, 19.1], [55.3, 25.2], [37, -1.3], [28, -26], [31.2, 30], [13.4, 52.5], [2.3, 48.8], [-46.6, -23.5]];
  let litT = null;
  // when each door dot lights up: the first moment it is in view, one at a time (computed once, from the globe's own turn)
  const lit = () => {
    if (litT) return litT;
    const first = DOORS.map(d => { for (let t = cKeeps + .1; t < cNow + 1.2; t += .04) if (S.globeAt(t).vis(d) > .7) return t; return Infinity; });
    // one at a time: a door never lights less than .13 s after the one before it
    const order = first.map((t, i) => [t, i]).sort((a, b) => a[0] - b[0]); let prev = -1; litT = [];
    for (const [t, i] of order) { const tt = Math.max(t, prev + .13); litT[i] = tt; prev = tt; }
    return litT;
  };
  S.draw((t, G) => {
    if (t < cKeeps) return '';
    const L = lit(), ex = 1 - P(t, cNow + .9, .4);
    let s = '';
    DOORS.forEach((d, i) => {
      const a = P(t, L[i], .35, ease.o3), vis = G.vis(d); if (a <= 0 || vis <= 0 || !G.at(d)) return;
      const [x, y] = G.at(d), k = P(t, L[i], .7, ease.o3);
      s += g(a * vis * ex, dot(x, y, 14, C.lb) + (k < 1 ? ring(x, y, 12 + 44 * k, C.lb, 4, (1 - k) * .9) : ''));
    });
    // the label that says these are examples
    const la = P(t, cKeeps + .1, .4) * (1 - P(t, cNow - .1, .3)), lw = W('example places', 40, { w: 600 }) + 44 + 38;
    s += g(la, R(540 - lw / 2, 285, lw, 68, 34, C.sunken, 'stroke="rgba(237,234,245,.22)" stroke-width="2"') + dot(540 - lw / 2 + 40, 319, 9, C.lb) + T(540 - lw / 2 + 62, 332, 'example places', 40, C.ink, { w: 600 }), { dy: 8 * (1 - la) });
    return s;
  });
  S.panel('lilac door dots', cKeeps, cNow);

  // ================================================================ 8. "Now you know": the short loop beside the dot, and the line
  const lineEl = S.mk(`<div style="font:600 96px/1.08 var(--sans);letter-spacing:-.04em;text-align:center"><span class="w">The</span> <span class="w">fastest</span> <span class="w">trip</span><br><span class="w">is</span> <span class="w">the</span> <span class="w">short</span> <span class="w">one.</span></div>`, 'left:0;width:1080px;top:280px');
  const ws = [...lineEl.querySelectorAll('.w')], wAt = [cFast, cue('fastest'), cue('trip', 1), cue('is the short'), cue('is the short', 0, .17), cue('short'), cue('short', 0, .3)];
  S.each(t => {
    const a = P(t, cNow + .4, .4), ex = 1 - P(t, cFull - .15, .35);
    lineEl.style.opacity = (a * ex).toFixed(3); lineEl.style.visibility = a * ex < .004 ? 'hidden' : 'visible';
    lineEl.style.transform = `translateY(${((1 - a) * 24).toFixed(1)}px)`;
    ws.forEach((w, i) => { const k = P(t, wAt[i] - .05, .2, ease.o3); w.style.color = `rgba(255,255,255,${lerp(.3, 1, k).toFixed(3)})`; });
  });
  S.panel('short loop + line', cNow, cFull);

  // ================================================================ 9. the end card: wordmark, address, lesson, link in bio, the globe behind
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  S.mk(mark(64, 56), 'left:0;width:1080px;top:252px;display:flex;justify-content:center;align-items:center;gap:20px', endG);
  const url = S.mk('<span class="u">tech</span><span class="u">.katta</span><span class="u">.cc</span>', 'left:0;width:1080px;top:318px;text-align:center;white-space:nowrap;font:600 150px/1 var(--sans);letter-spacing:-.05em', endG);
  const uparts = [...url.querySelectorAll('.u')], uat = [cTech, cKatta, cCC];
  { const fullW = uparts.reduce((a, p) => a + p.getBoundingClientRect().width, 0); if (fullW > 940) url.style.fontSize = Math.floor(150 * 940 / fullW) + 'px'; }   // the address always fits 940 px
  const lesson = S.mk('<div style="font:600 58px/1.12 var(--sans);letter-spacing:-.03em">What happens when you<br>type www.google.com?</div>', 'left:0;width:1080px;top:480px;text-align:center', endG);
  const bio = S.mk(`<span style="display:inline-flex;align-items:center;padding:16px 46px 18px;border-radius:999px;background:var(--light);color:var(--light-ink);font:700 54px/1 var(--mono)">link in bio</span>`, 'left:0;width:1080px;top:628px;text-align:center', endG);
  const endIn = cFull - .1;
  S.each(t => {
    const a = P(t, endIn, .45, ease.o4);
    endG.style.opacity = a.toFixed(3); endG.style.visibility = a < .004 ? 'hidden' : 'visible';
    endG.style.transform = `translateY(${((1 - a) * 30).toFixed(1)}px)`;
    uparts.forEach((p, i) => { const k = P(t, uat[i] - .08, .25, ease.o3); p.style.color = `rgba(255,255,255,${lerp(.3, 1, k).toFixed(3)})`; });
    const s1 = P(t, cFull + .35, .4, ease.o4), s2 = P(t, cCC - .1, .4, ease.o4);
    lesson.style.opacity = s1; bio.style.opacity = s2; bio.style.transform = `translateY(${((1 - s2) * 20).toFixed(1)}px)`;
  });
  S.panel('end card + globe', cFull - .1, S.TOTAL + 1);
};

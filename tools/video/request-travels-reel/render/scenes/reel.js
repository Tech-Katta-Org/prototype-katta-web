/* The reel, v3 "attention" (PREPRODUCTION.md). Every time in it is a word cue from audio/reel.words.json.
   Frame 0 is the hook, fully on (no fade-in): the topic chip, the huge "Google answered in 7 ms." and a stopwatch frozen at
   7 ms over the globe. "Physics says it can't." slams in IMPOSSIBLE? and the globe turns to Sydney (Sofia opens Google on a
   phone), Singapore and a ruler counting 6,300 km, then a coral pulse out and a white one back while a counter climbs to
   63 ms (a floor). Two bars on one scale ask who replied in 7 ms; the long arc snaps and a lilac door opens beside Sydney
   (edge server); the globe pulls back and door dots light up worldwide; the save prompt and an end card whose globe is back
   in the frame-0 pose, so the loop is clean. The globe is the one object that stays from the first frame to the last. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE } = S, { C, T, R, g, dot, ring, path, W, tag, bez, Path, packet, cross, door, f2 } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt), endOf = (p, o = 0) => S.endOf(p, o);
  const SYD = [151.2, -33.9], SIN = [103.8, 1.35], ANCHOR = [143.5, -32.8];   // Sofia, the data center, the door beside Sofia

  // ================================================================ the cues (the narration is the clock; one per beat plus a few inside)
  const cPhysics = cue('Physics'), cCant = cue("can't"), cSeven0 = cue('seven'), cMs0 = cue('milliseconds');                              // beat 0 / 1
  const cSofia = cue('Sofia'), cSydney = cue('Sydney'), cOpens = cue('opens'), cOpenG = cue('Google', 1);                                  // beat 2
  const cHas = cue('Google has'), cDC = cue('data center'), cSing = cue('Singapore'), cSix = cue('six thousand'), cKm = cue('kilometres'); // beat 3
  const cLight = cue('Light in a'), cLeast = cue('at least'), c63 = cue('sixty-three'), e63 = endOf('sixty-three'), eBack = endOf('there and back'); // beat 4
  const cSo = cue('So who'), cReplied = cue('replied'), cSeven1 = cue('seven', 1);                                                          // beat 5
  const cKeeps = cue('Google keeps'), cFront = cue('A front door'), cFrontW = cue('front'), cDoor = cue('door'), cEdge = cue('an edge server'), cRight = cue('right in Sydney');                  // beat 6
  const cFastest = cue('The fastest'), cShort = cue('is the short'), cShortW = cue('short');                                               // beat 7
  const cSave = cue('Save this'), cBefore = cue('before your'), cSystem = cue('system'), cDesign = cue('design'), cInterview = cue('interview');             // beat 8
  // Why: the whole sentence "Save this before your next system design interview." must be readable, so the end card waits a second after the last word
  const cEnd = endOf('interview') + 1.0;
  const tRowsOut = cFront - .25;           // the bars/counters are gone (0.15 s fade) before "A front door" starts, so nothing sits under the new word
  const tSave = cSave - .05;               // the save prompt is a hard cut from the payoff (a visible change on the voice's cue)

  S.capHide = [[tSave - .05, cEnd]];   // Why: the save prompt is big text that already says the sentence; the pill would repeat it and crowd it
  S.capFrom = cPhysics - .05;   // the hook sentence has no caption pill (it is already the big text); the pill starts with "Physics"

  // ================================================================ palette (the globe's family only, owner 2026-12-14)
  // Why: one table so no beat invents a colour; periwinkle/indigo are the globe's land and sea, lilac is the edge, coral the problem.
  const COL = { peri: '#7E86B8', indigo: '#2C3355', deep: '#181B2C', lilac: C.lb, coral: C.req, white: C.ans, grey: C.ink3, ink: C.ink, ink2: C.ink2, dark: C.lightInk, light: C.light };

  // ================================================================ small helpers
  // Why: one damped spring (about 13 % overshoot) is how everything pops in; the same feel on every beat.
  const springE = x => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-7 * x) * Math.cos(11 * x));
  const pop = (t, a, d = .45) => springE(clamp((t - a) / d));
  const fmt = n => n.toLocaleString('en-US');                // 6,300 with the comma the viewer expects
  // Why: a text's width scales with its size, so measuring at 100 px once lets any size be fitted to a width.
  const wpx = (s, o) => W(s, 100, o) / 100;
  // a decaying shake burst starting at a: the "short shake" of a word that lands hard
  const shakeAt = (t, a, A, len = .5) => { const u = t - a; if (u < 0 || u > len) return [0, 0]; const d = Math.exp(-7 * u); return [A * d * Math.sin(u * 95), A * .6 * d * Math.sin(u * 80 + 1.3)]; };

  // ================================================================ the globe: where it is, and how it turns, at each beat
  // Why: one object carries the whole reel, so its poses are fixed here and every beat only chooses the next pose.
  // Every globe is at least 600 px across (r >= 300), and every pose keeps cy + 1.03 r <= 1306 (the halo is 1.03 r): the caption pill starts at y 1331, and art must clear it by 24 px.
  const HOOK = { cx: 540, cy: 997, r: 300, lam: -170, phi: 22 };   // frame 0 and the end card: the loop returns here
  const NEAR = { cx: 540, cy: 955, r: 340, lam: -131, phi: 17 };    // Sydney and Singapore both in view, room above for the numbers
  const SMALL = { cx: 540, cy: 997, r: 300, lam: -126, phi: 17 };   // lower and dimmer while two bars take the top: the bars never touch the globe, and it is still 600 px across
  const ZOOM = { cx: 540, cy: 940, r: 355, lam: -146, phi: 33 };    // close on Sydney, so the door stands right beside Sofia
  const WORLD = { cx: 540, cy: 955, r: 340, lam: -78, phi: 14 };    // pulled back: Asia, Africa, Europe and Australia's edge, for the door dots
  GLOBE.key(0, { ...HOOK, op: 1 }).key(cPhysics - .05, { lam: -166 })                       // the hook: a slow turn
    .key(cSydney + .25, { ...NEAR, lam: -133 }).key(cSix, { lam: -130 }).key(eBack, { lam: -126 })   // beats 1-4: turns to Sydney, then drifts slowly
    .key(cSo + .45, { ...SMALL, op: .4 }).key(cFront - .05, {})                             // beat 5: smaller and dim while the bars are up
    .key(cDoor + .4, { ...ZOOM, op: 1 }).key(cRight, { lam: -150 })                         // beat 6: close on Sydney
    .key(cFastest - .05, {}).key(cFastest + 1.0, WORLD).key(tSave - .02, { lam: -74 })      // beat 7: pulls back to the world
    .key(tSave + .1, { op: 0 }).key(tSave + .11, { ...HOOK, lam: -176, op: 0 })             // the prompt hides the globe, which jumps to the hook pose unseen
    .key(cEnd, { op: 0 }).key(cEnd + .3, { op: 1 }).key(S.TOTAL, { lam: -170 });            // end card: the hook pose again, turning into frame 0 (the loop)

  // ================================================================ topic chip (REEL-BRIEF lesson d): the viewer knows the topic from frame 0
  // Why: the chip is two lines when big because one line at 64 px is about 940 px wide and would run into the right 150 px.
  const CHIP_HOLD = Math.max(2.6, cPhysics + .15), CHIP_MOVE = .4;   // s: held at least 2.5 s, then docks as the next sentence lands
  const chipCss = 'z-index:25;white-space:nowrap;color:#E8D2FF;background:#2C3355;border:3px solid #7E86B8;font-weight:700;letter-spacing:.06em;text-align:center';
  const chipBig = S.mk('HOW A REQUEST<br>TRAVELS', `left:150px;width:780px;top:290px;${chipCss};font-size:64px;line-height:1.08;padding:.22em .5em;border-radius:52px`);
  const chipDock = S.mk('HOW A REQUEST TRAVELS', `left:60px;top:254px;${chipCss};font-size:42px;line-height:1;padding:8px 22px;border-radius:999px;opacity:0`);
  S.each(t => {
    const k = ease.io3(clamp((t - CHIP_HOLD) / CHIP_MOVE)), o = 1 - clamp((t - cEnd) / .25);
    // Why: the big chip lifts and shrinks toward the corner while the small label fades in, so the eye follows it there
    chipBig.style.opacity = (clamp(1 - k * 1.6) * o).toFixed(3); chipBig.style.visibility = chipBig.style.opacity < .004 ? 'hidden' : 'visible';
    chipBig.style.transformOrigin = '50% 0'; chipBig.style.transform = `translateY(${(-24 * k).toFixed(1)}px) scale(${(1 - .35 * k).toFixed(3)})`;
    // Why: the end card names the topic itself in big type, so the dock label leaves as the card arrives
    chipDock.style.opacity = (clamp((k - .35) / .65) * o).toFixed(3); chipDock.style.visibility = chipDock.style.opacity < .004 ? 'hidden' : 'visible';
  });

  // ================================================================ 0. frame 0: the hook and the stopwatch frozen at 7 ms (no fade-in)
  // Why: frame 0 is the cover, so the hook is final from the very first frame; the line is sized to the widest word pair (900 px max).
  // Why: 100 px keeps the widest line (after its tight letter-spacing) at about 775 px, x 152-928, clear of the right 150 px that the app's buttons use.
  const HZ = Math.min(100, 780 / wpx('Google answered', { w: 600 }));
  const hookSvg = `<text x="540" y="575" font-size="${f2(HZ)}" font-weight="600" fill="${COL.ink}" text-anchor="middle" letter-spacing="${f2(-.03 * HZ)}">Google answered</text>` +
    `<text x="540" y="${f2(575 + HZ * 1.08)}" font-size="${f2(HZ)}" font-weight="600" fill="${COL.ink}" text-anchor="middle" letter-spacing="${f2(-.03 * HZ)}">in <tspan fill="${COL.coral}">7 ms.</tspan></text>`;
  S.draw(t => {
    // Why: the hook leaves in .2 s on "Physics" and IMPOSSIBLE? takes its place; before that it is on, whole, from t = 0
    const ex = P(t, cPhysics, .2, ease.o2);
    return t >= cPhysics + .3 ? '' : g(1 - ex, hookSvg, { dy: -40 * ex });
  });

  // a stopwatch (a bezel, ticks, a coral wedge and hand, the reading in the middle): the picture of "7 ms" frozen
  // Why: the hook claims a time, so the first picture is a clock that has stopped on it; "our own test" sits under it so the claim is sourced
  const stopwatch = (cx, cy, pulse = 0, deg = 28) => {
    const Rr = 205, th = deg * Math.PI / 180, hx = cx + Math.sin(th) * (Rr - 38), hy = cy - Math.cos(th) * (Rr - 38);
    let s = R(cx - 24, cy - Rr - 46, 48, 34, 8, COL.peri) + R(cx - 38, cy - Rr - 20, 76, 18, 6, COL.peri);   // crown and its stem
    s += `<g transform="rotate(38 ${cx} ${cy})">${R(cx - 14, cy - Rr - 36, 28, 26, 6, COL.peri)}</g>`;       // the side button
    s += `<circle cx="${cx}" cy="${cy}" r="${Rr}" fill="${COL.deep}" stroke="${COL.peri}" stroke-width="14"/>`;
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, l = i % 3 ? 16 : 30; s += path(`M${f2(cx + Math.sin(a) * (Rr - 14 - l))} ${f2(cy - Math.cos(a) * (Rr - 14 - l))}L${f2(cx + Math.sin(a) * (Rr - 14))} ${f2(cy - Math.cos(a) * (Rr - 14))}`, COL.grey, 6); }
    const dm = ((deg % 360) + 360) % 360;   // the coral wedge runs from 12 o'clock to the hand; the large-arc flag is needed past 180 degrees
    s += `<path d="M${cx} ${cy}L${cx} ${f2(cy - (Rr - 38))}A${Rr - 38} ${Rr - 38} 0 ${dm > 180 ? 1 : 0} 1 ${f2(hx)} ${f2(hy)}Z" fill="${COL.coral}" opacity=".3"/>`;
    s += path(`M${cx} ${cy}L${f2(hx)} ${f2(hy)}`, COL.coral, 10) + dot(cx, cy, 11, COL.coral);
    return g(1, s + T(cx, cy + 105, '7 ms', 110, COL.ink, { a: 'middle', m: 1, w: 600 }), { s: 1 + .07 * pulse, cx, cy });
  };
  const sw = { cx: 540, cy: HOOK.cy };
  S.draw((t, G) => {
    // Why: it is on from t = 0, leaves with the hook, and returns on the end card in the same place so the last frame equals frame 0
    const op = t < tSave ? 1 - P(t, cPhysics, .45, ease.o2) : P(t, cEnd + .2, .4);
    if (op < .004) return '';
    const pulse = Math.max(0, Math.sin(Math.PI * clamp((t - cSeven0) / .35)), Math.sin(Math.PI * clamp((t - cMs0) / .35)) * .6);   // a bump on "seven" and "milliseconds": something changes inside the hook
    let s = '';
    for (const a of [cSeven0, cMs0]) { const k = clamp((t - a) / .7); if (k > 0 && k < 1 && t < cPhysics) s += ring(sw.cx, sw.cy, 215 + 70 * ease.o3(k), COL.coral, 6, (1 - k) * .7); }   // a ping ring on each spoken beat
    // Why: the hand ticks every half second from frame 0 (it recoils 4 degrees and settles back to 28, so t = 0 and the cover show the settled pose);
    // on the end card it sweeps one slow turn during the hold and ends at 28 again, the frame-0 pose, so the loop is clean
    const tk = ((t + .2) % .5) / .12, tick = t < tSave ? 4 * (1 - ease.o3(clamp(tk))) : 0;
    const u = t >= cEnd + .3 ? clamp((t - cEnd - .3) / (S.TOTAL - cEnd - .3)) : 1, deg = t >= tSave ? 28 - 360 * (1 - ease.io2(u)) : 28 + tick;
    s += stopwatch(sw.cx, sw.cy, t < cPhysics ? pulse : 0, deg);
    s += tag(sw.cx, sw.cy + 205 + 18, 'our own test', COL.indigo, COL.lilac, 48, { mid: 1, stroke: COL.peri });   // 48 px; its bottom stays at y 1302, 29 px above the pill
    return g(op, s, { s: lerp(1, .8, 1 - op) * (t < tSave ? 1 : 1), cx: sw.cx, cy: sw.cy });
  });
  S.panel('hook + chip + stopwatch 7 ms', 0, cPhysics);

  // ================================================================ 1. "Physics says it can't.": the kinetic word IMPOSSIBLE?
  // a kinetic word: slams in at a (spring from large), holds to b, then shrinks away; a shake on landing
  // Why: the beat's key word fills the middle (as large as 780 px wide allows, which keeps it out of the right 150 px), then leaves so it never sits on the next picture
  // Why: it leaves in .12 s (about 4 frames), so the next word or number can take its place with no ghost of this one under it
  const kinetic = (t, txt, a, b, size, fill, base = 580, shk = 0) => {
    if (t < a || t > b + .12) return '';
    const k = pop(t, a, .38), out = P(t, b, .12, ease.io2), z = Math.min(size, 780 / wpx(txt, { w: 700 })), [dx, dy] = shakeAt(t, a, shk);
    return g(clamp(k * 3) * (1 - out), T(540, base, txt, z, fill, { a: 'middle', w: 700 }), { s: lerp(1.45, 1, k) * (1 - .35 * out), cx: 540, cy: base - z * .35, dx, dy });
  };
  S.draw(t => {
    // Why: the second, lighter shake on "can't" is the second change inside a 1.5 s beat
    let s = kinetic(t, 'IMPOSSIBLE?', cPhysics, cSofia - .05, 150, COL.coral, 580, 16);
    const [dx, dy] = shakeAt(t, cCant, 7, .4);
    return s ? g(1, s, { dx, dy }) : '';
  });
  S.panel('IMPOSSIBLE? + globe turns', cPhysics, cSofia);

  // ================================================================ helpers for the beats on the globe
  // a place's position on screen; a safe fallback keeps a frame drawable while the place is on the far side
  const at = (G, ll) => G.at(ll) || [540, 960];
  // a label beside a place on the globe: side 'r' to the right, 'l' to the left; kept inside x 66-924 (nothing in the right 150 px)
  const tagBy = (G, ll, s, side, f, ink, o = {}) => {
    const [x, y] = at(G, ll), w = W(s, 46, { w: 600 }) + 44; let x0 = side === 'r' ? x + 34 : x - 34 - w; x0 = clamp(x0, 66, 924 - w);
    return tag(x0, y + (o.dy ?? -39), s, f, ink, 46, o);   // 46 px: the labels grow with the bigger globe
  };
  // a dashed trip along a path: coral out up to ko, white back from the far end to kb, with a packet at the moving head
  const trip = (p, ko, kb, w = 7, dash = [18, 14], rP = 11) => {
    let s = p.dashed(0, ko, COL.coral, w, dash) + p.dashed(1 - kb, 1, COL.white, w, dash);
    if (ko > 0 && ko < 1) s += packet(p, ko, COL.coral, rP);
    else if (kb > 0 && kb < 1) s += packet(p, 1 - kb, COL.white, rP);
    return s;
  };

  // ================================================================ 2. "Sofia, in Sydney, opens Google.": the coral dot, the Sydney tag, the phone tapping
  // Why: Sofia is the request's origin, so she is the one coral dot on the globe; it stays until the save prompt
  S.draw((t, G) => {
    const [sx, sy] = at(G, SYD), a = P(t, cSofia + .1, .4), vis = G.vis(SYD);
    if (a <= 0 || vis <= 0 || t >= tSave) return '';
    let s = '';
    // two rings spread now and then: the request has a starting place
    if (t > cSofia && t < cHas + 1) { const k = ((t - cSofia - .1) % 1.9) / 1.9; s += ring(sx, sy, 16 + 50 * k, COL.coral, 4, (1 - k) * .6 * a); }
    s += g(a * vis, dot(sx, sy, 14, COL.coral));
    const ta = P(t, cSydney + .05, .35) * (1 - P(t, cFront, .3));   // the name tag says it once, then clears for the door's label
    s += g(ta * vis, tagBy(G, SYD, 'Sydney', 'l', COL.light, COL.dark, { dy: 14 }), { dy: 8 * (1 - ta) });
    return s;
  });
  // the phone and its G search bar: it slides in on "opens", is tapped on "Google", and goes away with "Google has"
  const phone = (x, y, tap) => {
    const w = 150, h = 250; let s = R(x, y, w, h, 30, COL.indigo, `stroke="${COL.peri}" stroke-width="6"`) + R(x + 12, y + 26, w - 24, h - 52, 18, COL.deep);
    s += R(x + 22, y + 74, w - 44, 54, 27, COL.light, tap > 0 ? `stroke="${COL.coral}" stroke-width="5"` : '') + T(x + 49, y + 112, 'G', 40, COL.dark, { a: 'middle', w: 700 }) + R(x + 74, y + 96, w - 112, 12, 6, COL.grey);
    s += R(x + 26, y + 156, w - 52, 12, 6, COL.peri, 'opacity=".55"') + R(x + 26, y + 182, w - 80, 12, 6, COL.peri, 'opacity=".55"');
    if (tap > 0 && tap < 1) s += ring(x + w / 2, y + 101, 18 + 52 * tap, COL.coral, 5, (1 - tap) * .9) + ring(x + w / 2, y + 101, 10 + 30 * tap, COL.coral, 4, (1 - tap) * .9);
    return s;
  };
  S.draw((t, G) => {
    if (t < cOpens || t > cHas + .7) return '';
    const [sx, sy] = at(G, SYD), a = P(t, cOpens - .05, .4, ease.o3) * (1 - P(t, cHas, .35)), x = Math.min(sx + 70, 924 - 188) + 60 * (1 - P(t, cOpens - .05, .4)), y = sy - 290;
    const tap = (t - cOpenG) / .6;
    // Why: the phone is drawn at 150x250 and scaled 1.25 about its corner, to match the bigger globe
    return g(a * G.vis(SYD), g(1, phone(x, y, tap), { s: 1.25, cx: x, cy: y }) + T(x + 94, y + 312 + 52, 'Sofia', 44, COL.ink, { a: 'middle' }), { dy: 10 * (1 - a) });
  });
  S.draw(t => {
    // Why: the city is the beat's key word; it fills the middle for a moment so the first thing seen is where we are
    return kinetic(t, 'SYDNEY', cSydney, cOpens - .05, 150, COL.ink, 580) +
      // Why: the next two words of the sentence are the next two stakes (where it is asked, and where the answer lives), so the top slot never goes quiet
      kinetic(t, 'GOOGLE', cOpenG, cDC - .15, 150, COL.ink, 580) + kinetic(t, 'DATA CENTER', cDC, cSix - .2, 150, COL.grey, 580);
  });
  S.panel('Sydney dot, phone taps Google', cSofia, cDC - .1);

  // ================================================================ 3. Singapore, the dashed arc and the ruler that counts 6,300 km
  // Why: Sydney and Singapore sit near the middle of the globe, where a surface arc barely lifts and would just look like a line across
  // Australia; so the arc is a curve drawn over the globe, bulging 115 px upward, which reads as "a long way" and keeps clear of the land.
  const ARC_BULGE = 115;
  // Why: the arc is rebuilt once per frame (the globe moves), however many draws ask for it
  let arcCache = { t: -1, p: null };
  const arcAt = (G, t) => {
    if (arcCache.t !== t) {
      const a = at(G, SYD), b = at(G, SIN), dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; let n = [dy / d, -dx / d]; if (n[1] > 0) n = [-n[0], -n[1]];
      const c = [(a[0] + b[0]) / 2 + n[0] * 2 * ARC_BULGE, (a[1] + b[1]) / 2 + n[1] * 2 * ARC_BULGE];   // a quadratic's control point sits at twice the bulge
      arcCache = { t, p: Path(bez(a, [a[0] + (c[0] - a[0]) * 2 / 3, a[1] + (c[1] - a[1]) * 2 / 3], [b[0] + (c[0] - b[0]) * 2 / 3, b[1] + (c[1] - b[1]) * 2 / 3], b, 70)) };
    }
    return arcCache.p;
  };
  const tArc0 = cSix - .05, tArc1 = cKm;                                    // the arc, the ruler and the km counter finish as "kilometres" starts (6,300 is already shown when it is said)
  const tOut0 = cLight + .05, tOut1 = cLeast + .05, tBack0 = tOut1, tBack1 = Math.max(e63, tOut1 + .7);   // the trip: out while "light in a fibre cable", home by the end of "sixty-three", where the counter reaches 63
  const KD = t => P(t, tArc0, tArc1 - tArc0, ease.io2);                     // how much of the arc is drawn (0 to 1)
  const KO = t => P(t, tOut0, tOut1 - tOut0, ease.io2), KB = t => P(t, tBack0, tBack1 - tBack0, ease.io2);   // the coral dot out and the white dot back
  const snapAt = cFront + .05;                                              // beat 6: the long arc snaps here
  // the small grey server box that stands for Google's data center
  const rack = (x, y) => R(x - 34, y - 34, 68, 68, 15, COL.deep, `stroke="${COL.grey}" stroke-width="5"`) + R(x - 20, y - 18, 40, 11, 5.5, COL.grey) + R(x - 20, y + 7, 40, 11, 5.5, COL.grey);
  S.draw((t, G) => {
    if (t < cDC - .1 || t >= tSave) return '';
    const [ix, iy] = at(G, SIN), a = P(t, cDC - .05, .35), ex = 1 - P(t, cFront, .4), vis = G.vis(SIN);
    const pk = ((t - cDC) % 1.8) / 1.8;
    // Why: the data center is grey (inactive, far away); a soft ring on "data center" says "look here"
    let s = g(a * ex * vis, (t > cDC && t < cSix ? ring(ix, iy, 40 + 50 * pk, COL.grey, 3, (1 - pk) * .6) : '') + g(1, rack(ix, iy), { s: 1.25, cx: ix, cy: iy }));
    s += g(P(t, cSing - .05, .4) * ex * vis, tagBy(G, SIN, 'Singapore', 'l', COL.indigo, COL.lilac, { stroke: COL.peri }), { dy: 8 * (1 - P(t, cSing - .05, .4)) });
    if (t < tArc0 || G.vis(SYD) <= 0 || vis <= 0) return s;
    const arc = arcAt(G, t), ko = KO(t), kb = KB(t), kd = KD(t);
    // opacity of the arc over the beats: full, dim behind the bars (beat 5), full again to snap, then gone (beat 6)
    let op = 1 - .55 * P(t, cSo, .4); if (t >= cFront - .05) op = lerp(op, 1, P(t, cFront - .05, .15)); op *= 1 - P(t, cDoor, .5);
    if (t < snapAt) {
      // the grey dashed arc and its ruler: ticks every tenth of the way, each appearing as the spoken distance reaches it
      let l = arc.dashed(0, kd, COL.grey, 6, [18, 14]);
      for (let i = 0; i <= 10; i++) {
        if (i / 10 > kd + .001) break;
        const [x0, y0] = arc.at(Math.max(i / 10 - .01, 0)), [x1, y1] = arc.at(Math.min(i / 10 + .01, 1)), d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d * 17, ny = (x1 - x0) / d * 17, [x, y] = arc.at(i / 10);
        l += path(`M${f2(x - nx)} ${f2(y - ny)}L${f2(x + nx)} ${f2(y + ny)}`, COL.ink2, 4);
      }
      if (t >= tOut0) l += trip(arc, ko, kb);
      s += g(op * ex, l);
    } else {
      // snap (beat 6): the long arc breaks in the middle, a white cross sits in the gap, and the arc dims
      const sn = P(t, snapAt, .35, ease.o3), gap = .035 + .05 * sn, dim = lerp(1, .28, P(t, snapAt + .15, .5, ease.io2));
      s += g(op * dim, arc.dashed(0, .5 - gap, COL.white, 7) + arc.dashed(.5 + gap, 1, COL.white, 7));
      const [cx, cy] = arc.at(.5);
      s += g(clamp(sn * 1.4) * (1 - P(t, cDoor - .1, .5)), cross(cx, cy, 24 * (.7 + .3 * ease.o4(sn)), COL.white, 10));
    }
    return s;
  });
  S.panel('Singapore, arc and ruler', cDC - .1, cLight);
  S.panel('pulse out and back, 63 ms', cLight, cSo);

  // the counters in the top slot: the distance (beat 3), then the trip time (beat 4), then row 1 of the bars (beat 5)
  // Why: big numbers land at 200 px or more and alone in the slot, so one number is read at a time; digits are right-aligned
  // in the width of the final value, so a counting number never shifts sideways.
  const numUnit = (left, base, size, str, wide, fill, unit, ufill) => {
    const w = W(wide, size, { m: 1, w: 600 }), gap = size * .16;
    return T(left + w, base, str, size, fill, { a: 'end', m: 1, w: 600 }) + T(left + w + gap, base, unit, size * .5, ufill, { m: 1, w: 500 });
  };
  const centred = (wide, size, unit) => 540 - (W(wide, size, { m: 1, w: 600 }) + size * .16 + W(unit, size * .5, { m: 1, w: 500 })) / 2;
  const TOP_BASE = 520, BIG = 200;   // Why: 520 keeps the note under the number (base + 62) above the globe's halo, which now starts near y 605
  S.draw(t => {
    if (t < cSix) return '';
    // 6,300 km: counts up with the spoken distance (in steps of 10, as a ruler would read), then leaves as "light" starts the trip
    const kd = KD(t), km = Math.round(6300 * kd / 10) * 10, a = P(t, cSix - .05, .25) * (1 - P(t, cLight - .12, .1));   // gone by "Light", before the ms counter appears
    return a > 0 ? g(a, numUnit(centred('6,300', BIG, 'km'), TOP_BASE, BIG, fmt(km), '6,300', COL.ink, 'km', COL.grey)) : '';
  });
  S.draw((t, G) => {
    if (t < cLight || t >= cFront + .3 || G.vis(SYD) <= 0 || G.vis(SIN) <= 0) return '';
    // Why: the distance stays on the picture as a small label on the arc while the time is the big number
    const [x, y] = arcAt(G, t).at(.5), a = P(t, cLight, .35) * (1 - P(t, cFront, .3));
    return g(a, tag(x, y - 100, '6,300 km', COL.light, COL.dark, 46, { mid: 1 }));
  });

  // the comparison: row 1 is the counter that moved up, row 2 is the 7 ms that appears with "seven"
  // Why: the two bars share one scale (63 ms is 540 px, so 7 ms is 60 px), and 7 ms is the biggest number on screen
  // Why: the two rows are centred as one block (x 165-900) under the docked label, bars start at one x, and 63 ms is 410 px so 7 ms is 46 px.
  const LX = 165, BX = 490, BW = 410, SC = BW / 63, BH = 46;
  const ROW1 = { size: 120, base: 424 }, ROW2 = { size: 190, base: 632 }, LABEL_DROP = 52;   // Why: 48 px labels need the rows 16-18 px higher so row 1's label clears row 2's digits and row 2's label clears the globe halo
  const barY = r => r.base - r.size * .36 - BH / 2;      // the bar's middle sits on the middle of the digits
  // a bar of ms milliseconds grown to fraction k: coral for the way out, white for the way back (a round trip)
  const bar = (y, ms, k) => R(BX, y, Math.min(SC * ms * k, SC * ms / 2), BH, 8, COL.coral) + R(BX + SC * ms / 2, y, Math.max(SC * ms * k - SC * ms / 2, 0), BH, 8, COL.white);
  const lab63 = 'at least, in glass';   // 48 px: short enough to stay large, and it still says the number is a floor
  S.draw(t => {
    if (t < tOut0) return '';
    // the counter climbs in step with both pulses (out, then back): it reaches 63 as the white dot gets home
    const u = (KO(t) + KB(t)) / 2, v = Math.round(63 * u), pa = P(t, tOut0, .1) * (1 - P(t, tRowsOut, .15, ease.o2));
    const k4 = P(t, cSo, .5, ease.io3);                                          // the counter moves up into row 1
    const size = lerp(BIG, ROW1.size, k4), base = lerp(TOP_BASE, ROW1.base, k4), left = lerp(centred('63', BIG, 'ms'), LX, k4);
    const bump = 1 + .06 * Math.max(0, Math.sin(Math.PI * clamp((t - e63 + .1) / .35)));   // lands with a small bump when it reaches 63
    let s = g(pa, numUnit(left, base, size, String(v), '63', COL.ink, 'ms', COL.grey), { s: bump, cx: 540, cy: base - size * .35 });
    // the note under the big number says it is a floor ("at least"); it follows into row 1 as a shorter label
    const lw = W(lab63, 48, { w: 500 }), na = P(t, cLeast - .05, .35) * (1 - P(t, cSo, .15));   // gone before the counter lifts, so no two notes overlap
    s += g(na * (1 - P(t, tRowsOut, .15, ease.o2)), T(540 - lw / 2, TOP_BASE + 62, lab63, 48, COL.ink2, { w: 500 }));
    const la = P(t, cSo + .35, .3) * (1 - P(t, tRowsOut, .15, ease.o2));
    s += g(la, T(LX, ROW1.base + LABEL_DROP, lab63, 48, COL.ink2, { w: 500 }));
    s += g(la, bar(barY(ROW1), 63, P(t, cSo + .4, .55, ease.io2)));
    // row 2: "? ms" first (the question sits where the number will be), then the measured 7 lands on "seven" and a second coral
    // "?" pops at the end of the row: the question is part of the row, not a floating symbol
    const ex = 1 - P(t, tRowsOut, .15, ease.o2), k7 = P(t, cSeven1 - .02, .4, ease.o3), qa = P(t, cReplied - .1, .3) * (1 - P(t, cSeven1 - .05, .15)) * ex, qx = BX + SC * 7 + 36;
    s += g(qa, numUnit(LX, ROW2.base, ROW2.size, '?', '7', COL.coral, 'ms', COL.grey), { s: lerp(.8, 1, pop(t, cReplied - .1, .45)), cx: LX + 60, cy: ROW2.base - 70 });
    s += g(k7 * ex, numUnit(LX, ROW2.base, ROW2.size, '7', '7', COL.ink, 'ms', COL.ink2), { s: lerp(.9, 1, k7), cx: LX + 100, cy: ROW2.base - 70 });
    s += g(P(t, cReplied - .1, .3) * ex, T(LX, ROW2.base + LABEL_DROP, 'our own test', 48, COL.ink2, { w: 500 }));
    s += g(k7 * ex, bar(barY(ROW2), 7, P(t, cSeven1 + .05, .45, ease.o3)));
    s += g(clamp(pop(t, cSeven1 + .15, .45) * 2) * ex, T(qx, ROW2.base, '?', ROW2.size, COL.coral, { w: 700 }), { s: lerp(.5, 1, pop(t, cSeven1 + .15, .45)), cx: qx + 48, cy: ROW2.base - 70 });
    return s;
  });
  S.panel('two bars, 63 ms vs 7 ms, ?', cSo, cFrontW);

  // ================================================================ 6. "A front door: an edge server Google keeps right in Sydney."
  const DOOR_OFF = [-130, -34], DW = 140, DH = 190;   // where the door stands, from the dot, and its size
  // Why: the door is a door in beat 6 and shrinks into one lilac dot of beat 7's ripple, so the idea carries over
  const dm = t => 1 - P(t, cFastest - .05, .5, ease.io2);
  // Why: the first short trip starts on "Google keeps" and its 0 -> 7 ms count ends 0.9 s later, before "Sydney" is done, so the counter never rests on a half value; later loops only repeat the picture
  const LOOP = 1.5, tLoop0 = cKeeps;
  const loopPhase = t => (t - tLoop0) % LOOP;
  S.draw((t, G) => {
    if (t < cFront + .3 || t >= tSave) return '';
    const [sx, sy] = at(G, SYD), [ax, ay] = at(G, ANCHOR), m = dm(t);
    if (m <= .02 && t > cFastest + .6) return '';
    const bx = lerp(ax, sx + DOOR_OFF[0], m), by = lerp(ay, sy + DOOR_OFF[1], m), sc = lerp(.1, 1, m), open = P(t, cDoor + .1, .4, ease.o3);
    let s = '';
    // the question first: a dashed outline of a door with a "?" in it, then the door itself on "door"
    const gh = P(t, cFront + .3, .35) * (1 - P(t, cDoor - .02, .2));
    s += g(gh, door(sx + DOOR_OFF[0], sy + DOOR_OFF[1], DW, DH, 0, true) + T(sx + DOOR_OFF[0], sy + DOOR_OFF[1] - 40, '?', 90, COL.lilac, { a: 'middle', m: 1 }));
    if (t >= cDoor - .05) s += g(clamp((t - cDoor + .05) / .12) * (m < .5 ? m * 2 : 1), door(bx, by, DW * sc, DH * sc, open));
    // the label above the door: "edge server, Sydney" arrives on "edge server" and leaves as the world turns
    const lw = W('edge server, Sydney', 46, { w: 600 }) + 44, lx = clamp(bx, 66 + lw / 2, 924 - lw / 2);
    s += g(P(t, cEdge - .05, .35) * (1 - P(t, cFastest - .05, .25)), tag(lx, by - DH * sc - 96, 'edge server, Sydney', COL.lilac, COL.dark, 46, { mid: 1 }), { dy: 8 * (1 - P(t, cEdge - .05, .35)) });
    // the short trip: coral out to the door, white back (repeats)
    if (t >= tLoop0 && t < cFastest) {
      const doorPt = [sx + DOOR_OFF[0] + DW * .22, sy + DOOR_OFF[1] - 6];
      const p = Path(bez([sx, sy], [sx - 25, sy - 40], [doorPt[0] + 30, doorPt[1] - 10], doorPt, 30)), ph = loopPhase(t);
      s += trip(p, P(ph + tLoop0, tLoop0, .45, ease.io2), P(ph + tLoop0, tLoop0 + .5, .45, ease.io2), 7, [10, 8], 11);
    }
    return s;
  });
  // the counter that shows the short trip's time: 0 to 7 ms in step with the coral out and the white back, in the top slot
  S.draw(t => {
    // Why: hidden until the trip starts, so the viewer never sees a resting "0 ms"; it appears with the coral dot and counts 0 -> 7
    if (t < tLoop0 - .03 || t >= cFastest + .2) return '';
    const v = Math.round(7 * (P(t, tLoop0, .45, ease.io2) + P(t, tLoop0 + .5, .45, ease.io2)) / 2);   // one pass only: it counts to 7 and stays at 7
    const a = P(t, tLoop0 - .03, .15) * (1 - P(t, cFastest, .25)), lw = W('our own test', 48, { w: 500 });
    // Why: the zoomed globe's halo starts near y 574, so this counter sits 30 px higher than the others to clear it
    const base = TOP_BASE - 30;
    return g(a, numUnit(centred('7', BIG, 'ms'), base, BIG, String(t < tLoop0 ? 0 : v), '7', COL.ink, 'ms', COL.grey) + T(540 - lw / 2, base + 58, 'our own test', 48, COL.ink2, { w: 500 }), { s: lerp(.9, 1, a), cx: 540, cy: base - 70 });
  });
  // Why: the question's answer is two words, so they fill the top slot until the label and counter arrive (higher, clear of the zoomed globe)
  S.draw(t => kinetic(t, "FRONT DOOR", cFrontW, cEdge - .05, 140, COL.lilac, 540, 6));
  // a ring at Sydney on "right in Sydney": the edge is right here, not across the ocean
  S.draw((t, G) => {
    const k = clamp((t - cRight) / .8); if (k <= 0 || k >= 1) return '';
    const [sx, sy] = at(G, SYD); return ring(sx, sy, 20 + 90 * ease.o3(k), COL.lilac, 5, (1 - k) * .9);
  });
  S.panel('arc snaps, door opens', cFront, cEdge);
  S.panel('edge server, short loop, 7 ms', cEdge, cFastest);

  // ================================================================ 7. "The fastest trip is the short one.": door dots light up worldwide
  // example places only, no names; they ripple out from Sydney, so the idea (doors near everyone) spreads
  const DOORS = [ANCHOR, [139.7, 35.7], [121, 14.6], [106.8, -6.2], [115.9, -32], [77.2, 28.6], [72.9, 19.1], [55.3, 25.2], [37, -1.3], [28, -26], [31.2, 30], [13.4, 52.5], [2.3, 48.8]];
  // Why: one at a time and nearest first, so the lighting is a ripple from Sydney (computed once, from the doors' own distances)
  const litT = DOORS.map((d, i) => cFastest + .45 + .085 * DOORS.filter(e => d3.geoDistance(e, ANCHOR) < d3.geoDistance(d, ANCHOR)).length);
  S.draw((t, G) => {
    if (t < cFastest + .15 || t >= tSave) return '';
    let s = '';
    DOORS.forEach((d, i) => {
      const a = P(t, litT[i], .3, ease.o3), vis = G.vis(d); if (a <= 0 || vis <= 0 || !G.at(d)) return;
      const [x, y] = G.at(d), k = P(t, litT[i], .7, ease.o3);
      s += g(a * vis, dot(x, y, 14, COL.lilac) + (k < 1 ? ring(x, y, 12 + 44 * k, COL.lilac, 4, (1 - k) * .9) : ''));
    });
    // the label that says these are examples (below the docked chip, centred)
    const la = P(t, cFastest + .2, .35), lw = W('example places', 40, { w: 600 }) + 44 + 38;
    s += g(la, R(540 - lw / 2, 340, lw, 68, 34, COL.indigo, `stroke="${COL.peri}" stroke-width="2"`) + dot(540 - lw / 2 + 40, 374, 9, COL.lilac) + T(540 - lw / 2 + 62, 387, 'example places', 40, COL.ink, { w: 600 }), { dy: 8 * (1 - la) });
    return s;
  });
  S.draw(t => t < tSave ? kinetic(t, 'SHORT TRIP', cShortW - .05, tSave - .05, 140, COL.white, 570, 8) : '');
  S.panel('door dots worldwide, SHORT TRIP', cFastest, tSave);

  // ================================================================ 8. save prompt (a bookmark) and the end card
  // Why: a save is what Instagram ranks, so the ask gets its own full screen with a bookmark that drops in on "Save this"
  S.draw(t => {
    if (t < tSave || t >= cEnd) return '';
    const k = pop(t, cSave, .5), fall = 1 - clamp(k > 1 ? 1 : k);
    // Why: the bookmark drops in hollow and FILLS white on "before your" (the save is made), with a small bump and a ring: a second motion in the beat
    const fill = P(t, cBefore, .2), bm = 1 + .1 * Math.sin(Math.PI * clamp((t - cBefore) / .3));
    let s = g(clamp((t - cSave) / .08), `<path d="M470 360H610V600L540 540L470 600Z" fill="${COL.white}" fill-opacity="${f2(fill)}" stroke="${COL.peri}" stroke-width="10" stroke-linejoin="round"/>`, { dy: 50 - 290 * fall, cx: 540, cy: 500, s: 1.3 * bm * (1 + .04 * Math.sin((t - cSave) * 7) * (1 - fall)) });
    const rk = clamp((t - cBefore) / .6); if (rk > 0 && rk < 1) s += ring(540, 520, 90 + 170 * ease.o3(rk), COL.lilac, 6, (1 - rk) * .8);
    // four lines, each on its spoken words; the last is lilac like the topic
    [['Save this', cSave], ['before your next', cBefore], ['system design', cSystem], ['interview.', cDesign]].forEach(([l, a], i) => {
      const kk = pop(t, a, .4), y = 850 + i * 128, z = Math.min(112, 780 / wpx(l, { w: 600 })); s += g(clamp((t - a) / .07), T(540, y, l, z, i === 3 ? COL.lilac : COL.white, { a: 'middle', w: 600 }), { cx: 540, cy: y - 36, s: .5 + .5 * kk, dy: 30 * (1 - kk) });
    });
    return s;
  });
  S.panel('save prompt', tSave, cEnd);

  // the wordmark: a light square with a K and the name; the same on the end card as everywhere on the channel
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  // the end card sits in the top block where the hook was, and the globe + stopwatch below are in the frame-0 pose, so the loop is a clean cut
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  S.mk(mark(64, 54), 'left:0;width:1080px;top:288px;display:flex;justify-content:center;align-items:center;gap:20px', endG);
  const url = S.mk('<div style="font:600 150px/1 var(--sans);letter-spacing:-.05em;white-space:nowrap">tech.katta.cc</div>', 'left:0;width:1080px;top:352px;text-align:center', endG);
  { const w = url.firstChild.getBoundingClientRect().width; if (w > 800) url.firstChild.style.fontSize = Math.floor(150 * 800 / w) + 'px'; }   // the address always fits 800 px (x 140-940), clear of the right 150 px
  const topic = S.mk('<div style="font:600 70px/1.1 var(--sans);letter-spacing:-.03em;color:#E8D2FF;white-space:nowrap">How a request travels</div>', 'left:0;width:1080px;top:520px;text-align:center', endG);
  const bio = S.mk('<span style="display:inline-flex;align-items:center;padding:14px 44px 16px;border-radius:999px;background:var(--light);color:var(--light-ink);font:700 54px/1 var(--mono)">link in bio</span>', 'left:0;width:1080px;top:612px;text-align:center', endG);
  S.each(t => {
    const a = pop(t, cEnd, .5), o = clamp(a * 2);
    endG.style.opacity = o.toFixed(3); endG.style.visibility = o < .004 ? 'hidden' : 'visible';
    endG.style.transform = `scale(${(.92 + .08 * a).toFixed(4)})`; endG.style.transformOrigin = '540px 450px';
    topic.style.opacity = clamp(pop(t, cEnd + .18, .4)).toFixed(3);
    // Why: a small bounce keeps the end card alive for its 3.5 s hold
    const b = pop(t, cEnd + .35, .4); bio.style.opacity = clamp(b).toFixed(3); bio.style.transform = `translateY(${((1 - b) * 30 + 6 * Math.sin((t - cEnd) * 5) * b).toFixed(1)}px)`;
  });
  S.panel('end card + globe in the frame-0 pose', cEnd, S.TOTAL + 1);
};

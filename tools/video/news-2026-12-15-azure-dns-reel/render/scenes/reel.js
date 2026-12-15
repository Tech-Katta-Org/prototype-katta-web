/* The reel, v3 "attention" news format (PREPRODUCTION.md): Azure DNS, West Europe, 14 Dec 2026 (tracking ID JR7S-M18).
   Every time in it is a word cue from audio/reel.words.json. Frame 0 is the hook, fully on (no fade-in): the NEWS · DNS chip,
   "Azure apps couldn't find each other." (find in coral), a globe turned to Europe with a pulsing coral ring at West Europe, three
   app dots joined by dashed "?" lines, and the source tag. Then: a UTC clock counts 10:55 to 16:00 and lands on "hours"; apps send
   lookups to a resolver and some come back as crosses; a phone-book card turns app.example.com into 203.0.113.7; the address goes
   blank and the call snaps; three service tiles tip one by one; the sick resolver slides out and lookups go to two healthy nearby
   ones; the lesson (DNS = DEPENDENCY) and three chips (cache, retry, backup); the save prompt; an end card whose globe is back in
   the frame-0 pose, so the loop is a clean cut. The globe is the one object that stays from the first frame to the last (it dims
   behind the diagrams). Example names and addresses are documentation ones only (app.example.com, 203.0.113.7). */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE } = S, { C, T, R, dot, ring, path, W, tag, Path, cross, f2 } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt), endOf = (p, o = 0) => S.endOf(p, o);

  // ================================================================ the cues (the narration is the clock; one per beat plus a few inside)
  const cFor = cue('For'), cFive = cue('five'), cHours = cue('hours');                                                                 // beat 1: the clock
  const cSome = cue('some'), cDNS0 = cue('DNS', 0), cLookups0 = cue('lookups', 0), cWest = cue('West'), cFailed = cue('failed'); // beat 2
  const cAnd = cue('And every'), cEvery = cue('every'), cCall0 = cue('call', 0), cOne = cue('one'), cName = cue('name'), cAddr0 = cue('address', 0); // beat 3
  const cNo = cue('No address'), cNo2 = cue('no call'), cCall1 = cue('call', 1);                                   // beat 4
  const cSo = cue('So Microsoft'), cMicrosoft = cue('Microsoft'), cSignin = cue('sign-in'), cFrontDoor = cue('Front Door'), cDatabricks = cue('Databricks'), cStumbled = cue('stumbled'); // beat 5
  const cAzure = cue('Azure', 1), cPulled = cue('pulled'), cSick = cue('sick'), cOut = cue('out'), cSent = cue('sent'), cLookups1 = cue('lookups', 1), cHealthy = cue('healthy'), cNearby = cue('nearby'); // beat 6
  const cThe = cue('The lesson'), cDNS1 = cue('DNS', 1), cIs = cue('is a'), cDependency = cue('dependency'), eDependency = endOf('dependency'); // beat 7
  const cCache = cue('Cache'), cRetry = cue('retry'), cBackup = cue('backup');                                      // beat 8
  const cSave = cue('Save this'), cBefore = cue('before your'), cSystem = cue('system'), cInterview = cue('interview');   // beat 9
  // Why: the whole sentence "Save this before your next system design interview." must be readable, so the end card waits .75 s after the last word
  const cEnd = endOf('interview') + .75;
  const tSave = cSave;                     // the save prompt is a hard cut from the chips ON the voice's cue: the chips stay until that frame, so no frame in between is blank
  const tB3 = cAnd, tB5 = cSo;             // beat 3 and beat 5 start on their first word; beats 3 and 4 share one scene

  S.capFrom = cFor - .05;                  // the hook is the big text, so the pill starts with "For about five hours"
  S.capHide = [[tSave - .05, cEnd]];       // Why: the save prompt is big text that already says the sentence; the pill would repeat it and crowd it

  // ================================================================ palette (the globe's family only, owner 2026-12-14; PREPRODUCTION "Colours")
  // Why: one table so no beat invents a colour: coral is the failure, lilac and periwinkle are healthy and the fix, white is neutral.
  const COL = { peri: '#7E86B8', indigo: '#2C3355', deep: '#181B2C', lilac: C.lb, coral: C.req, white: C.ans, grey: C.ink3, ink: C.ink, ink2: C.ink2, dark: C.lightInk, light: C.light, bg: C.page };

  // ================================================================ small helpers
  // Why: one damped spring (about 13 % overshoot) is how everything pops in; the same feel on every beat.
  const springE = x => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-7 * x) * Math.cos(11 * x));
  const pop = (t, a, d = .45) => springE(clamp((t - a) / d));
  // Why: a text's width scales with its size, so measuring at 100 px once lets any size be fitted to a width.
  const wpx = (s, o) => W(s, 100, o) / 100;
  // a decaying shake burst starting at a: the "short shake" of a word or a mark that lands hard
  const shakeAt = (t, a, A, len = .5) => { const u = t - a; if (u < 0 || u > len) return [0, 0]; const d = Math.exp(-7 * u); return [A * d * Math.sin(u * 95), A * .6 * d * Math.sin(u * 80 + 1.3)]; };
  // Why: a scene is on from a until b and leaves in .1 s (3 frames, under the 4-frame limit), so the next scene never sits on a ghost of this one;
  // it fades in over .1 s from a (3 frames), so the first frame of a beat already shows the cue's change.
  const span = (t, a, b) => P(t, a, .1, ease.o2) * (1 - P(t, b - .1, .1, ease.o2));
  // Why: the position (0 to 1) inside a repeating cycle of length len that starts at a, so loops (packets, ring pulses) are pure functions of t
  const cyc = (t, a, len) => ((((t - a) % len) + len) % len) / len;
  // Why: things drop in from 3 % big (the elements are now up to 780 px wide, so more would swing them into the right 150 px) and settle at exactly 1, never below it, so a 48 px label is never smaller than 48 px while it is on screen (v is a pop value; the spring's overshoot is clamped away)
  const grow = v => lerp(1.03, 1, clamp(v));
  // Why: K.g cannot rotate, and tiles and chain links tip; one group with opacity, offset, scale and rotation about (cx, cy) covers every case
  const G = (op, inner, o = {}) => {
    if (op < .004) return '';
    const { dx = 0, dy = 0, s = 1, rot = 0, cx = 0, cy = 0 } = o;
    return `<g opacity="${op.toFixed(3)}" transform="translate(${f2(dx)} ${f2(dy)}) translate(${f2(cx)} ${f2(cy)}) rotate(${f2(rot)}) scale(${s.toFixed(4)}) translate(${f2(-cx)} ${f2(-cy)})">${inner}</g>`;
  };

  // ================================================================ geometry shared by the diagram beats (v3 phone sizes: every main element at least 600 px wide; every shape ends by y 1295, 36 px above the caption pill at y 1331)
  const BOX = { cx: 540, y: 660, w: 760, h: 180 };                 // the DNS resolver box (760 px wide: the hero, x 160-920), under the kinetic zone (y 262-640)
  const AR = 80, APPS = [[210, 1205], [540, 1205], [845, 1205]];  // three 160 px apps in a row at the bottom of the zone; the right one ends at x 925, inside the edge of the right 150 px
  const bottomOf = BOX.y + BOX.h;                                  // where every app line ends, so lines meet the box edge, not its text

  // ================================================================ the globe: where it is, and how it turns, at each beat
  // Why: one object carries the whole reel, so its poses are fixed here and every beat only chooses the next pose.
  // Every pose is at least 600 px across (r 302) and keeps cy + 1.03 r <= 1305: the caption pill starts at y 1331 and art must clear it by 24 px.
  const HOOK = { cx: 540, cy: 994, r: 302, lam: -8, phi: -40 };   // frame 0 and the end card: Europe in the middle, the loop returns here
  GLOBE.key(0, { ...HOOK, op: 1 }).key(cSome - .1, { lam: -4 })     // the hook and the clock: a slow turn
    .key(cSome + .15, { op: .26 }).key(cDNS1, { lam: 4 })           // behind the diagrams: dim, still drifting
    .key(tSave - .02, { lam: 8 }).key(tSave + .1, { op: 0 }).key(tSave + .11, { ...HOOK, lam: -14, op: 0 })   // the prompt hides it; it jumps to the hook pose unseen
    .key(cEnd, { op: 0 }).key(cEnd + .3, { op: 1 }).key(S.TOTAL, { lam: -8 });   // end card: the hook pose again, turning into frame 0 (the loop)

  // ================================================================ topic chip (REEL-BRIEF lesson d): the viewer knows the topic from frame 0
  // Why: held 2.6 s (the brief asks for at least 2.5 s), then it docks as a 48 px label top-left, so a late viewer still sees the topic.
  const CHIP_HOLD = 2.6, CHIP_MOVE = .4;
  // Why: ONE chip element does the whole move (measured at its big size, then translated and scaled to the corner, 64 px x .75 = 48 px),
  // so the words never double up mid-move the way a cross-fade of two chips would.
  const chipCss = 'z-index:25;white-space:nowrap;color:#E8D2FF;background:#2C3355;border:3px solid #7E86B8;font-weight:700;letter-spacing:.06em;text-align:center;font-size:64px;line-height:1.08;padding:.22em .5em;border-radius:52px;left:0;top:0;transform-origin:0 0';
  const chip = S.mk('NEWS · DNS', chipCss);
  const chipW = chip.getBoundingClientRect().width, DOCK_S = .75, DOCK_X = 60, DOCK_Y = 254, BIG_X = 540 - chipW / 2, BIG_Y = 312;   // Why: the 1080x1350 grid crop of the cover starts at y 285, so the chip's top (312) sits inside it with margin
  S.each(t => {
    const k = ease.io3(clamp((t - CHIP_HOLD) / CHIP_MOVE)), o = 1 - clamp((t - (cEnd - .1)) / .12);
    chip.style.transform = `translate(${lerp(BIG_X, DOCK_X, k).toFixed(1)}px, ${lerp(BIG_Y, DOCK_Y, k).toFixed(1)}px) scale(${lerp(1, DOCK_S, k).toFixed(4)})`;
    // Why: the end card names the topic itself in big type, so the dock label goes (in .12 s) just before the card's wordmark lands
    chip.style.opacity = o.toFixed(3); chip.style.visibility = o < .004 ? 'hidden' : 'visible';
  });

  // ================================================================ 0. frame 0: the hook, the globe at West Europe, the source tag (no fade-in)
  // Why: frame 0 is the cover, so the hook is final from the very first frame; three lines at 90 px keep the widest ("couldn't find") near 640 px,
  // inside x 150-930, and the third line's baseline (y 660) stays above the globe's halo (top at y 679).
  const HZ = 84, HL = [['Some Azure apps', null], ['couldn\u2019t ', 'find'], ['each other.', null]];   // Why: "Some" keeps the claim to what the source says (a subset of customers), and the typographic apostrophe is the house style
  const hookSvg = HL.map(([a, b], i) => {
    const y = 496 + i * 84;   // Why: the chip ends at about y 415 and the globe halo starts at y 679; 84 px pitch fits three 84 px lines between them (last baseline y 664)
    return `<text x="540" y="${y}" font-size="${HZ}" font-weight="600" fill="${COL.ink}" text-anchor="middle" letter-spacing="${f2(-.03 * HZ)}">${a}${b ? `<tspan fill="${COL.coral}">${b}</tspan>` : ''}</text>`;
  }).join('');
  // Why: the source tag is on the cover from frame 0 and leaves with the hook, so a viewer sees where the story comes from before any claim is made
  const sourceSvg = T(540, 1392, 'Source: Azure status, 14 Dec 2026', 48, COL.grey, { a: 'middle', w: 500 });
  S.draw(t => {
    // Why: the hook leaves in .12 s just before the first word of "For about five hours", so the clock takes its place with no overlap
    if (t >= cFor) return '';
    const ex = P(t, cFor - .14, .12, ease.o2);
    return G(1 - ex, hookSvg + sourceSvg, { dy: -30 * ex });
  });

  // the places on the globe (illustrative: "West Europe" is the Netherlands region, the three app dots are just apps in Europe, not named sites)
  // Why: at 600 px a globe shows all of Europe in about 200 px, so real city positions would pile the three dots on one another; the dots sit at fixed
  // offsets (px) around the ring instead, wide enough for the "?" marks to read, and they follow the ring when the globe turns
  const NL = [4.9, 52.3], APP_OFF = [[-150, 75], [150, 45], [-10, 140]];
  // ring, dots and "?" lines on the globe. ti is the clock of the pulse: on the end card it counts back from the last frame, so the loop lands on frame 0's pose
  const globeMarks = (G0, ti, a) => {
    if (a < .004) return '';
    let s = '';
    const [nx, ny] = G0.at(NL), vis = G0.vis(NL);
    // two rings spread from West Europe in turn (period 1.4 s): the failure place is alive from frame 0
    for (let i = 0; i < 2; i++) { const k = cyc(ti, i * .7, 1.4); s += ring(nx, ny, 12 + 66 * ease.o3(k), COL.coral, 6, (1 - k) * .9 * vis); }
    s += dot(nx, ny, 15, COL.coral, vis);
    // Why: three apps whose dashed lines carry "?": they cannot find each other (the hook's story); marching dashes keep them moving
    const off = -((ti * 30) % 26 + 26) % 26;
    const pts = APP_OFF.map(([dx, dy]) => [nx + dx, ny + dy]);
    [[0, 1], [1, 2], [2, 0]].forEach(([i, j]) => {
      s += path(`M${f2(pts[i][0])} ${f2(pts[i][1])}L${f2(pts[j][0])} ${f2(pts[j][1])}`, COL.coral, 6, `stroke-dasharray="14 12" stroke-dashoffset="${f2(off)}" opacity=".85"`);
      const mx = (pts[i][0] + pts[j][0]) / 2, my = (pts[i][1] + pts[j][1]) / 2;
      s += `<circle cx="${f2(mx)}" cy="${f2(my)}" r="25" fill="${COL.bg}"/>` + T(mx, my + 17, '?', 48, COL.coral, { a: 'middle', w: 700 });
    });
    pts.forEach(p => { s += dot(p[0], p[1], 15, COL.white, vis); });
    // the label that names the ring; it sits to the right of the ring, inside x 60-930
    const tx = Math.min(nx + 40, 930 - (W('West Europe', 48, { w: 600 }) + 44));
    s += G(vis, tag(tx, ny - 112, 'West Europe', COL.indigo, COL.lilac, 48, { stroke: COL.coral }));
    return G(a, s);
  };
  S.draw((t, G0) => {
    // Why: the marks are on from t = 0 until "some" (the clock beat too), leave as the diagrams arrive, and return on the end card
    if (t < cSome - .12) return globeMarks(G0, t, 1);
    if (t < cSome) return globeMarks(G0, t, 1 - P(t, cSome - .12, .12, ease.o2));
    if (t >= cEnd) return globeMarks(G0, t - S.TOTAL, P(t, cEnd + .3, .3));
    return '';
  });
  S.panel('hook + chip + globe, ring, ? lines', 0, cFor);

  // ================================================================ 1. "For about five hours,": the UTC clock counts 10:55 to 16:00 and lands on "hours"
  // Why: the count starts on "For" and ends exactly as "hours" starts, so the number lands on its spoken word (owner rule: counters land on their word)
  const M0 = 10 * 60 + 55, M1 = 16 * 60;               // 10:55 to 16:00 UTC, the times of the source
  // Why: the source gives UTC clock times, so the counter shows HH:MM (zero-padded, so the digits don't jump width as it runs)
  const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  S.draw(t => {
    const a = span(t, cFor, cSome);
    if (a < .004) return '';
    const k = P(t, cFor, cHours - cFor, ease.o2), m = Math.round(lerp(M0, M1, k));
    const landed = t >= cHours, bump = 1 + .08 * Math.sin(Math.PI * clamp((t - cHours) / .35)), z = 170, base = 517;
    const w = W('16:00', z, { m: 1, w: 600 });
    // Why: the clock lands lilac, not coral: 16:00 is the time the incident was mitigated (the end of the failure, not the failure)
    // Why: digits are drawn from the left edge of the final value's width so the counting number never shifts sideways
    let s = G(1, T(540 - w / 2, base, hhmm(m), z, landed ? COL.lilac : COL.ink, { m: 1, w: 600 }), { s: bump, cx: 540, cy: base - 70 });
    // Why: the label and the "about 5 hours" tag share one row under the digits (the row ends at y 656, 27 px above the globe's halo): the label starts
    // centred and slides left on "five", so it has made room when the tag lands on "hours", so the row is balanced before and after
    const lw = W('14 Dec · UTC', 48, { w: 500 }), tw = W('about 5 hours', 48, { w: 600 }) + 44, gap = 28, ty = 574, sl = ease.io2(P(t, cFive, cHours - cFive));
    s += T(lerp(540 - lw / 2, 540 - (lw + gap + tw) / 2, sl), ty + 58, '14 Dec · UTC', 48, COL.ink2, { w: 500 });
    // "about 5 hours" lands with the word: the length of the outage, the number the hook promised
    const ta = pop(t, cHours, .4), tx = 540 - (lw + gap + tw) / 2 + lw + gap;
    s += G(clamp(ta * 2), tag(tx, ty, 'about 5 hours', COL.indigo, COL.lilac, 48, { stroke: COL.coral }), { s: grow(ta), cx: tx + tw / 2, cy: ty + 41 });
    return G(a, s);
  });
  S.panel('UTC clock 10:55 to 16:00', cFor, cSome);

  // ================================================================ shared drawing for the diagrams
  // Why: one colour per state (periwinkle idle, lilac healthy, coral sick) is the palette's meaning, so the viewer reads status without a legend
  // the DNS resolver box: st is 'idle' (periwinkle), 'ok' (lilac, healthy) or 'sick' (coral); two lines of text
  const stroke = st => (st === 'sick' ? COL.coral : st === 'ok' ? COL.lilac : COL.peri);
  const resolver = (cx, y, w, h, st, l1, l2) => {
    let s = R(cx - w / 2, y, w, h, 30, COL.deep, `stroke="${stroke(st)}" stroke-width="6"`);
    if (st === 'sick') s += R(cx - w / 2, y, w, h, 30, COL.coral, 'opacity=".16"');
    if (st === 'ok') s += R(cx - w / 2, y, w, h, 30, COL.lilac, 'opacity=".1"');
    const z1 = Math.min(64, (w - 40) / wpx(l1, { w: 700 }));   // Why: the primary label is as big as the box allows (at most 64 px), never under 48
    return s + T(cx, y + h * .46, l1, z1, COL.ink, { a: 'middle', w: 700 }) + T(cx, y + h * .83, l2, 52, COL.ink2, { a: 'middle', w: 500 });
  };
  // Why: a labelled circle keeps the apps generic (the source names no app), and the border colour carries its state
  // an app: a circle with "app" in it, so the viewer needs no legend
  const appDot = (x, y, st = 'idle') => `<circle cx="${x}" cy="${y}" r="${AR}" fill="${COL.indigo}" stroke="${stroke(st)}" stroke-width="7"/>` + T(x, y + 19, 'app', 56, COL.ink, { a: 'middle', w: 600 });
  // Why: arrow heads are drawn by hand so they follow any line direction and their size stays fixed while the line grows
  // an arrow head at the end of a line (a small triangle along the line's direction)
  const head = (x, y, dx, dy, f, z = 17) => { const d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d; return `<path d="M${f2(x)} ${f2(y)}L${f2(x - ux * z - uy * z * .6)} ${f2(y - uy * z + ux * z * .6)}L${f2(x - ux * z + uy * z * .6)} ${f2(y - uy * z - ux * z * .6)}Z" fill="${f}"/>`; };
  // Why: drawing only part of a path is how lines grow on a cue without a stroke-dash trick that would also clip the arrow head
  // a solid line from fraction k0 to k1 of a path
  const solid = (p, k0, k1, f, w = 6) => (k1 - k0 < .004 ? '' : path('M' + p.part(k0, k1).map(q => f2(q[0]) + ' ' + f2(q[1])).join('L'), f, w));
  // Why: a check mark is drawn as a path because the font may not carry the glyph (a missing glyph would show as a box).
  const check = (x, y, z, f, w = 9) => path(`M${f2(x - z)} ${f2(y + z * .05)}L${f2(x - z * .3)} ${f2(y + z * .75)}L${f2(x + z * 1.1)} ${f2(y - z * .8)}`, f, w);
  // a kinetic word: slams in at a (spring from large, fully opaque from its first frame), holds to b, then leaves in .1 s (3 frames) so nothing ghosts under the next word
  // Why: it is fully opaque from its first frame (the slam is the scale, not a fade), so no frame shows a dim half-word, and callers end the previous word .02 s before this cue so two words never overlap.
  // Why: the beat's key word fills the top zone (740 px wide at most keeps it, with its shake and slam, out of the right 150 px).
  const kinetic = (t, txt, a, b, size, fill, base = 560, shk = 0, s0max = 1.35) => {
    if (t < a || t > b + .12) return '';
    const k = pop(t, a, .38), out = P(t, b, .1, ease.io2), z = Math.min(size, 740 / wpx(txt, { w: 700 })), [dx, dy] = shakeAt(t, a, shk);
    const s0 = Math.min(s0max, 740 / (wpx(txt, { w: 700 }) * z));   // Why: the slam starts big, but never so big that the word passes x 930
    return G(1 - out, T(540, base, txt, z, fill, { a: 'middle', w: 700 }), { s: lerp(s0, 1, k) * (1 - .3 * out), cx: 540, cy: base - z * .35, dx, dy });
  };
  // Why: every beat reuses the same app-to-resolver geometry, so lines stay put between beats and nothing seems to jump
  // a line from an app up to a resolver's bottom edge at x tx, as a path object
  const upLine = (i, tx) => Path([[APPS[i][0], APPS[i][1] - AR - 8], [tx, bottomOf + 10]]);

  // ================================================================ 2. "some DNS lookups in West Europe failed.": lookups out, some come back as crosses
  const LX = [380, 540, 700];                                // where each app's line meets the resolver box (its bottom edge)
  const failing = i => i !== 1;                              // Why: the source says "some queries timed out, retried ones may have succeeded": apps 0 and 2 fail, 1 gets through
  S.draw(t => {
    const a = span(t, cDNS0, tB3);
    if (a < .004) return '';
    const sick = t >= cFailed;
    let s = '';
    // the resolver pops on "DNS": idle until "failed", then it turns coral and shakes
    const [dx, dy] = shakeAt(t, cFailed, 9), pb = pop(t, cDNS0, .4);
    s += G(clamp(pb * 2), resolver(BOX.cx, BOX.y, BOX.w, BOX.h, sick ? 'sick' : 'idle', 'DNS resolver', 'West Europe'), { s: grow(pb), cx: BOX.cx, cy: BOX.y + BOX.h / 2, dx, dy });
    // a coral ring pings once when it fails
    // (a rounded outline growing 8 px off the box edge, so it never reaches the kinetic word above or the right 150 px)
    const rk = clamp((t - cFailed) / .7); if (rk > 0 && rk < 1) s += R(BOX.cx - BOX.w / 2 - 8 * ease.o3(rk), BOX.y - 8 * ease.o3(rk), BOX.w + 16 * ease.o3(rk), BOX.h + 16 * ease.o3(rk), 30 + 8 * ease.o3(rk), 'none', `stroke="${COL.coral}" stroke-width="5" opacity="${f2((1 - rk) * .7)}"`);
    APPS.forEach(([x, y], i) => {
      const t0 = cLookups0 + .16 * i, pa = pop(t, cLookups0 - .25 + .12 * i, .4), bad = sick && failing(i), good = sick && !failing(i);
      s += G(clamp(pa * 2), appDot(x, y, 'idle'), { s: grow(pa), cx: x, cy: y });
      const p = upLine(i, LX[i]), kd = P(t, t0, .5, ease.io2);
      if (kd <= 0) return;
      // the lookup arrow: drawn out on "lookups"; after "failed" a failing one turns coral and dashed with a cross in the middle
      const col = good ? COL.lilac : COL.peri;
      s += bad ? p.dashed(0, 1, COL.coral, 6, [14, 12]) : solid(p, 0, kd, col, 6);
      if (kd >= 1 && !bad) s += head(...p.at(1), LX[i] - x, bottomOf + 10 - (y - AR - 8), col);
      // a packet keeps going up the line (a lookup in flight); a failing one dies at the cross
      const ph = cyc(t, t0 + .5, .9);
      if (t >= t0 + .5) { const q = p.at(bad ? ph * .5 : ph); s += dot(q[0], q[1], 12, bad ? COL.coral : COL.white, bad ? 1 - ph : 1); }
      const [mx, my] = p.at(.5), pk = pop(t, cFailed + .08 * i, .3);
      if (bad) s += G(clamp(pk * 2), `<circle cx="${f2(mx)}" cy="${f2(my)}" r="30" fill="${COL.bg}"/>` + cross(mx, my, 18, COL.coral, 9), { s: lerp(.4, 1, pk), cx: mx, cy: my });
      if (good) { const pg = pop(t, cFailed + .3, .3); s += G(clamp(pg * 2), `<circle cx="${f2(mx)}" cy="${f2(my)}" r="30" fill="${COL.bg}"/>` + check(mx, my - 2, 17, COL.lilac, 9), { s: lerp(.4, 1, pg), cx: mx, cy: my }); }
    });
    return G(a, s);
  });
  // Why: the source says the failures were intermittent and hit a subset of customers ("some queries timed out, retried ones may have succeeded"),
  // so the beat says so on screen, above the kinetic word, from its first cue; 48 px like every label
  S.draw(t => {
    const a = span(t, cSome, tB3);
    if (a < .004) return '';
    const lab = 'intermittent \u00b7 some customers', tw = W(lab, 48, { w: 600 }) + 44, pk = pop(t, cSome, .4);
    return G(a, G(clamp(pk * 2), tag(540 - tw / 2, 344, lab, COL.indigo, COL.ink, 48, { stroke: COL.peri }), { s: grow(pk), cx: 540, cy: 385 }));
  });
  // the top zone words: DNS LOOKUPS, WEST EUROPE, SOME FAILED, each on its word (the first reads ahead of "lookups" by .5 s, as on-screen text usually does)
  S.draw(t => kinetic(t, 'DNS LOOKUPS', cDNS0, cWest - .12, 130, COL.white, 560, 6) + kinetic(t, 'WEST EUROPE', cWest, cFailed - .12, 130, COL.white, 560, 6) + kinetic(t, 'SOME FAILED', cFailed, tB3 - .1, 150, COL.coral, 560, 14));
  S.panel('resolver box, lookups out, crosses', cSome, tB3);

  // ================================================================ 3-4. "And every call starts with one: turn a name into an address." / "No address, no call."
  const CARD = { x: 150, y: 650, w: 780, h: 390 }, VX = 400;   // the phone-book card, and the x where both values start
  const ADDR = '203.0.113.7', NAME = 'app.example.com';       // documentation name and address only (RFC 2606 / RFC 5737)
  const CALL = { ax: 235, ay: 1205, sx: 640, sy: 1145, sw: 280, sh: 120 };   // the call row: app at the left, server at the right
  // Why: the call arrow is a path so it can grow on "call" and snap on the second "call"
  const callP = Path([[CALL.ax + AR + 8, CALL.ay], [CALL.sx - 10, CALL.ay]]);
  const dash = (y, c = COL.peri) => path(`M${CARD.x + 30} ${y}H${CARD.x + CARD.w - 30}`, c, 4, 'stroke-dasharray="14 12" opacity=".7"');   // Why: a dashed rule, like a till roll, separates the entries of a phone book
  // the card: the name is known, the address is typed in on "address" and goes blank and coral on "No"
  const bookCard = t => {
    const blank = t >= cNo, ay = CARD.y + 346, nHi = t >= cName ? Math.max(0, 1 - (t - cName) / .9) : 0;
    let s = R(CARD.x, CARD.y, CARD.w, CARD.h, 28, COL.deep, `stroke="${COL.peri}" stroke-width="5"`);
    s += T(CARD.x + 30, CARD.y + 72, 'phone book', 52, COL.lilac, { w: 600 }) + dash(CARD.y + 106);
    s += T(CARD.x + 30, CARD.y + 196, 'name', 48, COL.grey, { w: 500 }) + T(VX, CARD.y + 196, NAME, 56, COL.ink, { m: 1, w: 600 });
    if (nHi > 0) s += R(VX - 14, CARD.y + 130, W(NAME, 56, { m: 1, w: 600 }) + 28, 90, 18, COL.lilac, `opacity="${f2(.18 * nHi)}"`);   // the name lights up on "name"
    s += dash(CARD.y + 244) + T(CARD.x + 30, ay, 'address', 48, blank ? COL.coral : COL.grey, { w: 500 });
    const aw = W(ADDR, 76, { m: 1, w: 600 });
    if (blank) {
      s += R(VX - 14, ay - 72, aw + 28, 104, 18, 'none', `stroke="${COL.coral}" stroke-width="5" stroke-dasharray="14 10" opacity="${f2(P(t, cNo, .15))}"`);   // an empty field, in coral
    } else if (t >= cAddr0) {
      const n = Math.floor(ADDR.length * P(t, cAddr0, .4, ease.lin) + .001);
      s += T(VX, ay, ADDR.slice(0, n), 76, COL.lilac, { m: 1, w: 600 });
      if (n < ADDR.length) s += R(VX + W(ADDR.slice(0, n), 76, { m: 1, w: 600 }) + 4, ay - 60, 8, 68, 2, COL.lilac);   // a text cursor while it types
    } else {
      s += T(VX, ay, '?', 76, COL.grey, { m: 1, w: 700, op: .8 });   // not known yet
    }
    return s;
  };
  S.draw(t => {
    const a = span(t, tB3, tB5);
    if (a < .004) return '';
    const pc = pop(t, tB3, .45), [sx, sy] = shakeAt(t, cNo, 8);
    let s = G(clamp(pc * 2), bookCard(t), { s: lerp(.97, 1, clamp(pc)), cx: CARD.x + CARD.w / 2, cy: CARD.y + CARD.h / 2, dx: sx, dy: sy });
    // the call row appears on "call": an app, a dashed arrow, a server
    const pr = pop(t, cCall0, .4), snapped = t >= cCall1, [kx, ky] = shakeAt(t, cCall1, 10);
    if (pr > .004) {
      const ok = t >= cAddr0 && t < cNo, stuck = t >= cNo && !snapped;
      s += G(clamp(pr * 2), appDot(CALL.ax, CALL.ay, snapped ? 'sick' : 'idle') + R(CALL.sx, CALL.sy, CALL.sw, CALL.sh, 24, COL.deep, `stroke="${snapped ? COL.coral : COL.peri}" stroke-width="6"`) +
        T(CALL.sx + CALL.sw / 2, CALL.sy + 76, 'server', 56, COL.ink, { a: 'middle', w: 600 }), { s: grow(pr), cx: 540, cy: CALL.ay, dx: kx, dy: ky });
      if (!snapped) {
        // waiting (grey, dashed) until the address is there; with the address the call runs through (lilac); a blank address stalls it again
        s += callP.dashed(0, P(t, cCall0 + .1, .5, ease.io2), ok ? COL.lilac : COL.grey, 7, [16, 12]);
        if (ok) { const run = P(t, cAddr0 + .1, .55, ease.io2), q = callP.at(run); s += dot(q[0], q[1], 13, COL.lilac) + (run >= 1 ? check(CALL.sx + CALL.sw / 2, CALL.sy - 34, 16, COL.lilac, 8) : ''); }
        if (stuck) { const q = callP.at(.5); s += `<g opacity="${f2(.55 + .45 * Math.sin(t * 14))}">${dot(q[0], q[1], 12, COL.coral)}</g>`; }   // Why: the call is waiting for an address that is not there
      } else {
        // the snap: the line breaks in the middle, the two halves drop away, and a coral cross sits in the gap
        const sn = P(t, cCall1, .35, ease.o3), gap = .06 + .08 * sn, [mx, my] = callP.at(.5);
        s += `<g transform="translate(0 ${f2(sn * 14)})">${callP.dashed(0, .5 - gap, COL.coral, 7, [16, 12])}</g><g transform="translate(0 ${f2(-sn * 10)})">${callP.dashed(.5 + gap, 1, COL.coral, 7, [16, 12])}</g>`;
        s += G(clamp(sn * 1.4), cross(mx, my, 24 * (.7 + .3 * ease.o4(sn)), COL.coral, 10));
      }
    }
    return G(a, s);
  });
  // Why: a hand-drawn arrow cannot render as a missing-glyph box
  // an arrow drawn as a path, because the font may not carry the arrow glyph
  const arrowGlyph = (x, y, z, f) => path(`M${f2(x - z * .5)} ${f2(y)}H${f2(x + z * .45)}M${f2(x + z * .1)} ${f2(y - z * .32)}L${f2(x + z * .5)} ${f2(y)}L${f2(x + z * .1)} ${f2(y + z * .32)}`, f, z * .09);
  // the top zone words: EVERY CALL, A LOOKUP, NAME -> ADDRESS (beat 3), then NO ADDRESS, = NO CALL (beat 4)
  S.draw(t => {
    let s = kinetic(t, 'EVERY CALL', cEvery, cOne - .12, 130, COL.white, 560, 6) + kinetic(t, 'A LOOKUP', cOne, cName - .12, 140, COL.lilac, 560, 6);
    if (t >= cName && t <= cNo + .12) {
      const k = pop(t, cName, .38), out = P(t, cNo - .1, .1, ease.io2), z = 110, a = 1 - out;
      const wA = W('ADDRESS', z, { w: 700 }), aw = z * .9, x0 = 540 - (aw + wA) / 2;
      s += G(a, T(540, 450, 'NAME', z, COL.white, { a: 'middle', w: 700 }) + arrowGlyph(x0 + aw * .45, 590 - z * .36, z * .8, COL.lilac) + T(x0 + aw, 590, 'ADDRESS', z, COL.lilac, { w: 700 }), { s: lerp(Math.min(1.3, 740 / (aw + wA)), 1, k) * (1 - .3 * out), cx: 540, cy: 500 });
    }
    s += kinetic(t, 'NO ADDRESS', cNo, tB5 - .1, 116, COL.coral, 450, 12, 1.1);
    if (t >= cNo2 && t <= tB5 - .1 + .12) {
      // the second line lands on "no call", under the first: = NO CALL
      const k = pop(t, cNo2, .38), out = P(t, tB5 - .1, .1, ease.io2), z = Math.min(116, 740 / wpx('= NO CALL', { w: 700 })), [dx, dy] = shakeAt(t, cNo2, 8);
      s += G(1 - out, T(540, 594, '= NO CALL', z, COL.coral, { a: 'middle', w: 700 }), { s: lerp(1.1, 1, k) * (1 - .3 * out), cx: 540, cy: 594 - z * .35, dx, dy });   // Why: the second line starts only 10 % big, so its slam never lands on the first line above it
    }
    return s;
  });
  S.panel('phone-book card, the call arrow', tB3, cNo);
  S.panel('address blank, call snaps, NO ADDRESS = NO CALL', cNo, tB5);

  // ================================================================ 5. "So Microsoft sign-in, Front Door and Databricks stumbled too.": three tiles chained to the DNS box
  const TILE = { x: 190, w: 700, h: 116 }, TY = [856, 1000, 1144];   // three 700 px tiles, 28 px apart, the last ends at y 1260 (1275 tilted)
  const TRUNK = 130;                                                   // the line that chains them to the DNS box runs down the left
  // label, the moment it appears, the moment it tips (each tile tips on its own spoken word)
  const TILES = [['Sign-in (Entra ID)', cMicrosoft, cSignin], ['Front Door', cSignin + .45, cFrontDoor], ['Databricks', cFrontDoor + .55, cDatabricks]];
  S.draw(t => {
    const a = span(t, tB5, cAzure);
    if (a < .004) return '';
    const pb = pop(t, tB5, .4), mid = BOX.y + BOX.h / 2;
    // the box is still sick (coral) from beat 2: the cause everything below hangs from
    let s = G(clamp(pb * 2), resolver(BOX.cx, BOX.y, BOX.w, BOX.h, 'sick', 'DNS resolver', 'West Europe'), { s: grow(pb), cx: BOX.cx, cy: mid });
    // the trunk runs from the box's left edge, out to x 160 and down to the last tile; it turns coral as far as the last tile that has tipped
    const tp = Path([[BOX.cx - BOX.w / 2, mid], [TRUNK, mid], [TRUNK, TY[2] + TILE.h / 2]]);
    // Why: the trunk grows down only as far as the tile that has appeared, so it never points at an empty spot
    const fr = [0, 1, 2].map(i => (70 + TY[i] + TILE.h / 2 - mid) / (70 + TY[2] + TILE.h / 2 - mid));
    s += solid(tp, 0, Math.max(...TILES.map(([, tIn], i) => fr[i] * P(t, tIn - .1, .35, ease.io2))), COL.peri, 5);
    const lastTip = TILES.filter(([, , tt]) => t >= tt).length;
    s += solid(tp, 0, lastTip ? fr[lastTip - 1] * P(t, TILES[lastTip - 1][2], .3) : 0, COL.coral, 5);
    TILES.forEach(([label, tIn, tTip], i) => {
      const y = TY[i], pa = pop(t, tIn, .4), tipped = t >= tTip, u = t - tTip, cy = y + TILE.h / 2;
      if (pa <= .004) return;
      // Why: a quick tip with a small wobble, then it rests tilted (2.4 degrees, about 15 px at the ends, about half the 28 px gap between tiles); after "stumbled" all three shake together
      const ang = tipped ? 2.4 * springE(clamp(u / .5)) + (u < 1 ? .9 * Math.exp(-4 * u) * Math.sin(u * 22) : 0) : 0, wob = t >= cStumbled ? shakeAt(t, cStumbled, 7) : [0, 0];
      let tl = R(TILE.x, y, TILE.w, TILE.h, 28, COL.deep, `stroke="${tipped ? COL.coral : COL.lilac}" stroke-width="6"`);
      if (tipped) tl += R(TILE.x, y, TILE.w, TILE.h, 28, COL.coral, `opacity="${f2(.2 * springE(clamp(u / .3)))}"`);
      tl += `<circle cx="${TILE.x + 50}" cy="${cy}" r="16" fill="${tipped ? COL.coral : COL.lilac}"/>` + T(TILE.x + 94, cy + 19, label, 54, tipped ? COL.ink2 : COL.ink, { w: 600 });
      s += path(`M${TRUNK} ${cy}H${TILE.x - 4}`, tipped ? COL.coral : COL.peri, 5);   // the thin line from the trunk to the tile
      s += G(clamp(pa * 2), tl, { s: grow(pa), cx: TILE.x + TILE.w / 2, cy, rot: ang, dx: wob[0], dy: wob[1] });
    });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'MICROSOFT', cMicrosoft, cSignin - .12, 140, COL.white, 560, 6) + kinetic(t, 'SIGN-IN', cSignin, cFrontDoor - .12, 140, COL.white, 560, 6) + kinetic(t, 'FRONT DOOR', cFrontDoor, cDatabricks - .12, 140, COL.white, 560, 6) +
    kinetic(t, 'DATABRICKS', cDatabricks, cStumbled - .12, 130, COL.white, 560, 6) + kinetic(t, 'STUMBLED', cStumbled, cAzure - .1, 150, COL.coral, 560, 12));
  S.panel('three tiles tip, each on its word', tB5, cAzure);

  // ================================================================ 6. "Azure pulled the sick resolvers out and sent lookups to healthy ones nearby."
  const NB = [{ cx: 273, w: 410 }, { cx: 713, w: 410 }];          // two healthy resolvers in nearby regions, side by side with a 30 px gap (x 65-915): the widest pair that keeps the right 150 px clear
  const NB_LINES = [[0, 0, 250], [1, 1, 600], [2, 1, 830]];       // which app goes to which resolver, and where its line meets the box edge
  S.draw(t => {
    const a = span(t, cAzure, cThe);
    if (a < .004) return '';
    const mid = BOX.y + BOX.h / 2, ek = P(t, cOut, .35, ease.io2);   // how far the sick resolver has slid out
    let s = '';
    // the apps carry the whole beat from the first frame; the sick lines (coral, dashed, crossed) run to the sick box until "out"
    APPS.forEach(([x, y]) => { s += appDot(x, y, 'idle'); });
    if (ek < 1) {
      const sa = 1 - ek;
      s += G(clamp(pop(t, cAzure, .4) * 2) * sa, resolver(BOX.cx, BOX.y, BOX.w, BOX.h, 'sick', 'DNS resolver', 'West Europe'), { s: grow(pop(t, cAzure, .4)), cx: BOX.cx, cy: mid, dx: -100 * ek });
      let l = '';
      APPS.forEach(([x, y], i) => {
        const p = upLine(i, LX[i]), ph = cyc(t, cAzure, .9);
        l += failing(i) ? p.dashed(0, 1, COL.coral, 6, [14, 12]) : solid(p, 0, 1, COL.peri, 6);
        if (failing(i)) { const [mx, my] = p.at(.5); l += `<circle cx="${f2(mx)}" cy="${f2(my)}" r="30" fill="${COL.bg}"/>` + cross(mx, my, 18, COL.coral, 9); const q = p.at(ph * .5); l += dot(q[0], q[1], 12, COL.coral, 1 - ph); }
      });
      s += G(sa * clamp(pop(t, cAzure, .3) * 2), l);
    }
    // the two healthy resolvers pop in the row once the sick one has gone, then the lookups re-route to them
    NB.forEach((b, i) => {
      const pk = pop(t, cOut + .3 + .08 * i, .4);
      if (pk > .004) s += G(clamp(pk * 2), resolver(b.cx, BOX.y, b.w, BOX.h, 'ok', 'DNS resolver', 'nearby region'), { s: grow(pk), cx: b.cx, cy: mid });
    });
    NB_LINES.forEach(([i, bi, tx], n) => {
      const t0 = cLookups1 + .14 * n, kd = P(t, t0, .5, ease.io2);
      if (kd <= 0) return;
      const p = upLine(i, tx);
      s += solid(p, 0, kd, COL.lilac, 6);
      if (kd >= 1) s += head(...p.at(1), tx - APPS[i][0], bottomOf + 10 - (APPS[i][1] - AR - 8), COL.lilac);
      const ph = cyc(t, t0 + .5, .9); if (t >= t0 + .5) { const q = p.at(ph); s += dot(q[0], q[1], 12, COL.white); }
      // the checks come back on "healthy": the lookups work again
      const [mx, my] = p.at(.5), pg = pop(t, cHealthy + .1 * n, .3);
      if (pg > .004) s += G(clamp(pg * 2), `<circle cx="${f2(mx)}" cy="${f2(my)}" r="30" fill="${COL.bg}"/>` + check(mx, my - 2, 17, COL.lilac, 9), { s: lerp(.4, 1, pg), cx: mx, cy: my });
    });
    // a lilac ring pings round each healthy box on "nearby"
    NB.forEach((b, i) => { const rk = clamp((t - cNearby) / .7); if (rk > 0 && rk < 1) s += R(b.cx - b.w / 2 - 6 * rk, BOX.y - 6 * rk, b.w + 12 * rk, BOX.h + 12 * rk, 30 + 6 * rk, 'none', `stroke="${COL.lilac}" stroke-width="5" opacity="${f2((1 - rk) * .8)}"`); });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'PULLED', cPulled, cSick - .12, 150, COL.white, 560, 8) + kinetic(t, 'SICK', cSick, cOut - .12, 150, COL.coral, 560, 10) + kinetic(t, 'OUT', cOut, cSent - .12, 150, COL.white, 560, 8) + kinetic(t, 'REROUTED', cSent, cHealthy - .12, 130, COL.lilac, 560, 6) +
    kinetic(t, 'HEALTHY', cHealthy, cNearby - .12, 140, COL.lilac, 560, 6) + kinetic(t, 'NEARBY', cNearby, cThe - .1, 150, COL.lilac, 560, 6));
  S.panel('sick resolver slides out, lookups re-route, checks', cAzure, cThe);

  // ================================================================ 7. "The lesson: DNS is a dependency.": DNS = DEPENDENCY, the app chained to the DNS box
  // Why: the lesson ("a dependency") is shown as a physical chain from the app to DNS: if one end fails, the other is pulled with it
  // a chain of four links from the app up to the box: links alternate face-on and edge-on, as a real chain does
  const chain = (t, a0) => {
    const x = 540, top = bottomOf + 8, bot = APPS[1][1] - AR - 6, n = 4, pitch = (bot - top) / n;
    let s = '';
    for (let i = 0; i < n; i++) {
      const k = pop(t, a0 + .1 * (n - 1 - i), .3), cy = bot - pitch * (i + .5), face = i % 2 === 0, w = face ? 64 : 28;
      if (k <= .004) continue;
      s += G(clamp(k * 2), R(x - w / 2, cy - pitch * .62, w, pitch * 1.24, w / 2, 'none', `stroke="${COL.lilac}" stroke-width="10"`), { s: lerp(.5, 1, k), cx: x, cy });
    }
    return s;
  };
  S.draw(t => {
    const a = span(t, cThe, cCache);
    if (a < .004) return '';
    let s = '';
    const pb = pop(t, cDNS1, .4), pa = pop(t, cIs, .4), lock = clamp((t - cDependency) / .5), [dx, dy] = shakeAt(t, cDependency, 6);
    s += G(clamp(pb * 2), resolver(BOX.cx, BOX.y, BOX.w, BOX.h, 'ok', 'DNS', 'resolver'), { s: grow(pb), cx: BOX.cx, cy: BOX.y + BOX.h / 2, dx, dy });
    s += G(clamp(pa * 2), appDot(APPS[1][0], APPS[1][1], 'ok'), { s: grow(pa), cx: APPS[1][0], cy: APPS[1][1] });
    // the chain links up one by one, the last click lands on "dependency", with a lilac ring
    s += G(1, chain(t, cIs + .2), { dx, dy });
    if (lock > 0 && lock < 1) s += ring(540, (BOX.y + BOX.h + APPS[1][1] - AR) / 2, 40 + 160 * ease.o3(lock), COL.lilac, 6, (1 - lock) * .8);
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'THE LESSON', cThe, cDNS1 - .12, 130, COL.white, 560, 6) + kinetic(t, 'DNS', cDNS1, eDependency, 140, COL.white, 470, 8, 1.1) + kinetic(t, '= DEPENDENCY', cDependency, eDependency, 130, COL.lilac, 600, 10, 1.1));
  S.panel('DNS = DEPENDENCY, the chain', cThe, cCache);

  // ================================================================ 8. "Cache it, retry it, have a backup.": three lilac chips, each on its word
  const CH = [['CACHE', 'respect TTL', cCache, 372], ['RETRY', 'with backoff', cRetry, 672], ['BACKUP', 'resolver', cBackup, 972]];   // word, note, cue, top y (270 tall, 30 apart, 780 px wide; the first starts 60 px under the docked chip, the last ends at y 1242)
  // Why: an icon next to each word lets the chip read at a glance before the voice finishes the word
  // a small icon per chip, drawn in lilac: a stack of storage bars (cache), a circular arrow (retry), two squares (backup)
  const icon = (i, cx, cy) => {
    const L = COL.lilac;
    if (i === 0) return [-50, -13, 24].map(dy => R(cx - 46, cy + dy, 92, 26, 10, L)).join('') + [-50, -13, 24].map(dy => `<circle cx="${cx + 30}" cy="${cy + dy + 13}" r="5" fill="${COL.deep}"/>`).join('');
    if (i === 1) {
      const r = 44, a0 = -40 * Math.PI / 180, a1 = 230 * Math.PI / 180, x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      const ux = -Math.sin(a1), uy = Math.cos(a1);   // the direction the arc is travelling at its end, so the head points along it
      return path(`M${f2(x0)} ${f2(y0)}A${r} ${r} 0 1 1 ${f2(x1)} ${f2(y1)}`, L, 13) + head(x1 + ux * 14, y1 + uy * 14, ux, uy, L, 30);
    }
    return R(cx - 12, cy - 52, 70, 70, 14, 'none', `stroke="${L}" stroke-width="9"`) + R(cx - 52, cy - 16, 70, 70, 14, L);
  };
  S.draw(t => {
    const a = P(t, cCache, .1, ease.o2) * (t < tSave ? 1 : 0);   // Why: a hard hold to the save cut (no fade-out), so the chips are on screen until the very frame the prompt starts
    if (a < .004) return '';
    let s = '';
    CH.forEach(([word, note, tc, y], i) => {
      const k = pop(t, tc, .45);
      if (k <= .004) return;
      const fl = clamp((t - tc) / .5);   // a lilac flash round the chip as it lands
      let c = R(150, y, 780, 270, 36, COL.deep, `stroke="${COL.lilac}" stroke-width="6"`) + R(150, y, 780, 270, 36, COL.lilac, `opacity="${f2(.1 + .2 * (1 - fl))}"`);
      c += G(1, icon(i, 262, y + 135), { s: 1.25, cx: 262, cy: y + 135 }) + T(390, y + 150, word, 112, COL.lilac, { w: 700 }) + T(394, y + 226, note, 54, COL.ink2, { w: 500 });
      s += G(clamp(k * 2), c, { s: lerp(.97, 1, clamp(k)), cx: 540, cy: y + 135, dy: 24 * (1 - k) });
    });
    return G(a, s);
  });
  S.panel('three chips: cache, retry, backup', cCache, tSave);

  // ================================================================ 9. save prompt (a bookmark) and the end card
  // Why: a save is what Instagram ranks, so the ask gets its own full screen with a bookmark that drops in on "Save this"
  S.draw(t => {
    if (t < tSave || t >= cEnd) return '';
    const k = pop(t, cSave, .5), fall = 1 - clamp(k > 1 ? 1 : k);
    // Why: the bookmark drops in hollow and FILLS white on "before your" (the save is made), with a small bump and a ring: a second motion in the beat
    const fill = P(t, cBefore, .2), bm = 1 + .1 * Math.sin(Math.PI * clamp((t - cBefore) / .3));
    let s = G(1, `<path d="M470 360H610V600L540 540L470 600Z" fill="${COL.white}" fill-opacity="${f2(fill)}" stroke="${COL.peri}" stroke-width="10" stroke-linejoin="round"/>`, { dy: 50 - 290 * fall, cx: 540, cy: 500, s: 1.3 * bm * (1 + .04 * Math.sin((t - cSave) * 7) * (1 - fall)) });
    const rk = clamp((t - cBefore) / .6); if (rk > 0 && rk < 1) s += ring(540, 520, 90 + 110 * ease.o3(rk), COL.lilac, 6, (1 - rk) * .8);   // Why: the ring stops at r 200 (top y 320) so it never reaches the docked chip (bottom y 312, right edge x 420)
    // four lines, each on its spoken words; the last is lilac like the topic
    [['Save this', cSave], ['before your next', cBefore], ['system design', cSystem], ['interview.', cInterview]].forEach(([l, a], i) => {
      const kk = pop(t, a, .4), y = 850 + i * 140, z = Math.min(112, 700 / wpx(l, { w: 600 }));   // Why: 700 px leaves room for the pop overshoot inside x 60-930; 140 px between lines keeps their boxes apart
      s += G(clamp((t - a) / .07 + (i === 0 ? 1 : 0)), T(540, y, l, z, i === 3 ? COL.lilac : COL.white, { a: 'middle', w: 600 }), { cx: 540, cy: y - 36, s: .5 + .5 * kk, dy: 30 * (1 - kk) });
    });
    return s;
  });
  S.panel('save prompt', tSave, cEnd);

  // Why: the same wordmark on every reel's end card makes the channel recognisable
  // the wordmark: a light square with a K and the name; the same on the end card as everywhere on the channel
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  // the end card sits in the top block where the hook was, and the globe below is in the frame-0 pose (the ring, dots and ? lines come back), so the loop is a clean cut
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  S.mk(mark(76, 56), 'left:0;width:1080px;top:256px;display:flex;justify-content:center;align-items:center;gap:20px', endG);
  const url = S.mk('<div style="font:600 130px/1 var(--sans);letter-spacing:-.05em;white-space:nowrap">tech.katta.cc</div>', 'left:0;width:1080px;top:346px;text-align:center', endG);
  { const w = url.firstChild.getBoundingClientRect().width; if (w > 800) url.firstChild.style.fontSize = Math.floor(130 * 800 / w) + 'px'; }   // the address always fits 800 px (x 140-940), clear of the right 150 px
  const topic = S.mk('<div style="font:600 70px/1.1 var(--sans);letter-spacing:-.03em;color:#E8D2FF;white-space:nowrap">How a request travels</div>', 'left:0;width:1080px;top:492px;text-align:center', endG);
  const bio = S.mk('<span style="display:inline-flex;align-items:center;padding:12px 44px 14px;border-radius:999px;background:var(--light);color:var(--light-ink);font:700 54px/1 var(--mono)">link in bio</span>', 'left:0;width:1080px;top:586px;text-align:center', endG);
  S.each(t => {
    const a = pop(t, cEnd, .5), o = clamp(a * 2);
    endG.style.opacity = o.toFixed(3); endG.style.visibility = o < .004 ? 'hidden' : 'visible';
    endG.style.transform = `scale(${(.92 + .08 * a).toFixed(4)})`; endG.style.transformOrigin = '540px 450px';
    topic.style.opacity = clamp(pop(t, cEnd + .18, .4)).toFixed(3);
    // Why: a small bounce keeps the end card alive for its hold
    const b = pop(t, cEnd + .35, .4); bio.style.opacity = clamp(b).toFixed(3); bio.style.transform = `translateY(${((1 - b) * 30 + 6 * Math.sin((t - cEnd) * 5) * b).toFixed(1)}px)`;
  });
  S.panel('end card + globe in the frame-0 pose', cEnd, S.TOTAL + 1);
};

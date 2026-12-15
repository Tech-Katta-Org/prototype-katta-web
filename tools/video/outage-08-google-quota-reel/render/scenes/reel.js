/* Reel 8 of "Biggest outages ever": Google's login quota, 14 December 2020 (PREPRODUCTION.md is the spec).
   Every time in it is a word cue from audio/reel.words.json. Frame 0 is the hook, fully on (no fade-in): the series tag, "Google's login ran out of space" ("Google's login"
   coral) and as the hero three app cards (Gmail, YouTube, Docs as plain text) showing "Couldn't sign in", wired by coral lines down to one LOGIN node whose storage
   gauge is pinned at FULL (coral).
   Then: the date card (14 DEC 2020, 03:46 PT); the cards wired to one LOGIN SERVICE box over a database and its quota gauge, which fills to the limit line (QUOTA FULL);
   a NEW QUOTA SYSTEM and a left-behind OLD TOOL whose readout says USAGE: 0 while the real usage bar beside it is high; the quota limit sliding down below the real usage
   and the database refusing writes; a 45-minute timer and a dot world map turning coral; the lesson (a usage chart that drops to 0 at once, with an alert chip and a
   fail-safe chip); the end card.
   Layout rule of this reel (as reel 7): the art fills the band y 520-1357 (the kinetic word lives above it, on one line with its baseline at y 475), and the caption pill
   sits just under it (top y 1380, see common.css), so the lower part of the safe area is used and nothing floats in the middle.
   Facts only from Google's own incident report (see the PREPRODUCTION table). The apps are plain text on generic cards (no logo is drawn); the gauges, the usage bar and the
   chart are drawn to scale against their limit lines but carry no real numbers (the report gives none). */
SCENES.reel = S => {
  const { P, ease, lerp, clamp } = S, { T, R, ring, path, W, tag, f2 } = K;
  const O = OUTAGE(S), { COL, pop, shakeAt, span, cyc, grow, G, check, kinetic, head, rnd } = O;
  // Why: a short alias keeps the long cue list readable; every time in the scene still comes from the voice's word list
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);

  // ================================================================ the cues (the narration is the clock)
  const cGmail = cue('Gmail'), cYouTube = cue('YouTube'), cDocs = cue('Docs'), cFailed = cue('failed', 0), cTogether = cue('together');          // beat 1
  const cDec = cue('December'), c2020 = cue('2020');                                                                                              // beat 2
  const cThe = cue('The cause'), cGoogles = cue("Google's"), cLogin = cue('login', 0), cRan = cue('ran'), cQuota = cue('quota', 0);               // beat 3
  const cA = cue('A migration'), cMigration = cue('migration'), cLeft = cue('left'), cReporting = cue('reporting'), cUsage = cue('usage'), cZero = cue('zero', 0);   // beat 4
  const cSo = cue('So the'), cQuota2 = cue('quota', 1), cShrank = cue('shrank'), cDatabase = cue('database'), cStopped = cue('stopped'), cWrites = cue('writes');   // beat 5
  const cAbout = cue('About'), cMinutes = cue('minutes'), cFailed2 = cue('failed', 1), cWorldwide = cue('worldwide');                              // beat 6
  const cLesson = cue('The lesson'), cNever = cue('Never'), cDrops = cue('drops'), cZero2 = cue('zero', 1);                                       // beat 7
  const cEnd = cue("That's part"), cPart = cue('part', 0), cBiggest = cue('biggest'), cEver = cue('ever'), cFollow = cue('Follow');               // end card

  S.capFrom = cFailed - .05;               // Why: the hook is big text and holds the first 2.4 s with no pill; the pill starts with "failed together"
  S.capHide = [[cEnd - .1, S.TOTAL + 1]];  // Why: the end card is big text that already says the sentence; the pill would repeat it
  O.seriesTag(8, cEnd);                    // Why: "part 8 of 10" from frame 0 to the end card (the PREPRODUCTION series rules)

  // ================================================================ shared geometry and parts
  // Why: the safe area is x 60-930 (the right 150 px are covered by the app), so art is centred on x 530, 750 px wide (x 155-905): a 3 % pop-in scale and a shake never reach x 931.
  const CX = 530, GX = 155, GW = 750;
  // Why: three app cards across the band (244 wide, 18 gap, x 146-914) are the one layout of the apps in every beat, so the eye keeps them; 244 px fits a 50 px name.
  const HC = [CX - 262, CX, CX + 262], HW = 244, NAMES = ['Gmail', 'YouTube', 'Docs'];
  // Why: the one vertical budget: kinetic word above y 505, art in y 520-1357 (24 px above the pill, whose top is y 1381), so the lower safe area is used.
  const KB = 475;
  // Why: a centred label chip in one call, so every label is measured with the real font and padded 22 px each side (never overflows its tile)
  const chip = (cx, y, s, fill, ink, stroke, z = 52) => tag(cx, y, s, fill, ink, z, { mid: true, stroke });
  // Why: the one pop-in used by every element (fade over the first half of the spring, rise 24 px, 3 % scale), so the whole reel has one feel.
  const appear = (t, a, inner, cx, cy, d = .45, rise = 24) => { const k = pop(t, a, d); return G(clamp(k * 2), inner, { s: grow(k), cx, cy, dy: rise * (1 - clamp(k)) }); };
  // Why: a padlock drawn from a path and two shapes (a font may lack a lock glyph): it is the sign of "could not sign in", so every failed card shares it. (cx, cy) is the middle of the body's top edge.
  const lock = (cx, cy, s, f, hole = COL.deep) =>
    path(`M${f2(cx - s * .32)} ${f2(cy)}V${f2(cy - s * .3)}A${f2(s * .32)} ${f2(s * .32)} 0 0 1 ${f2(cx + s * .32)} ${f2(cy - s * .3)}V${f2(cy)}`, f, Math.max(5, s * .15)) +
    R(cx - s * .5, cy, s, s * .8, s * .14, f) + `<circle cx="${f2(cx)}" cy="${f2(cy + s * .36)}" r="${f2(s * .1)}" fill="${hole}"/>`;
  // Why: ONE app card drawing (name as plain text in the header, never a logo) for the hero and the cause beat; always the failed state, because the cards show the outage.
  // A tall card (h >= 250) has an 80 px header, a padlock and "Couldn't sign in" in two 48 px lines; a short card has a 68 px header and a padlock.
  const appCard = (cx, y, w, h, name) => {
    const x0 = cx - w / 2, big = h >= 250, hh = big ? 80 : 68;
    let s = R(x0, y, w, h, 20, COL.deep, `stroke="${COL.coral}" stroke-width="6"`);
    s += R(x0 + 3, y + 3, w - 6, hh, 17, COL.indigo) + R(x0 + 3, y + hh - 14, w - 6, 17, 0, COL.indigo);   // header bar: the lower patch squares its bottom corners
    s += T(cx, y + (big ? 58 : 52), name, big ? 50 : 48, COL.ink2, { a: 'middle', w: 700 });
    if (big) s += lock(cx, y + 124, 44, COL.coral) + T(cx, y + 228, "Couldn't", 48, COL.coral, { a: 'middle', w: 700 }) + T(cx, y + 278, 'sign in', 48, COL.coral, { a: 'middle', w: 700 });
    else s += lock(cx, y + 106, 40, COL.coral);
    return s;
  };
  // Why: ONE node drawing (the LOGIN box) for the hero and the cause beat, so "the one shared thing" is the same object everywhere.
  const node = (cx, y, w, h, label, z, edge, fillc = COL.indigo) => R(cx - w / 2, y, w, h, 22, fillc, `stroke="${edge}" stroke-width="6"`) + T(cx, y + h / 2 + z * .34, label, z, COL.ink, { a: 'middle', w: 700 });
  // Why: a database is a cylinder everywhere (hero-free beats 3 and 5 share it), built from two ellipses and two side lines so the stroke closes cleanly; (cx, y) is the top of the lid.
  const cyl = (cx, y, w, h, edge, label, lz = 52) => {
    const x0 = cx - w / 2, ry = 34, e = `stroke="${edge}" stroke-width="6"`, yb = y + h - ry;
    return `<ellipse cx="${f2(cx)}" cy="${f2(yb)}" rx="${f2(w / 2)}" ry="${ry}" fill="${COL.deep}" ${e}/>` + R(x0 + 3, y + ry, w - 6, h - 2 * ry, 0, COL.deep) +
      path(`M${f2(x0)} ${f2(y + ry)}V${f2(yb)}`, edge, 6) + path(`M${f2(x0 + w)} ${f2(y + ry)}V${f2(yb)}`, edge, 6) +
      `<ellipse cx="${f2(cx)}" cy="${f2(y + ry)}" rx="${f2(w / 2)}" ry="${ry}" fill="${COL.indigo}" ${e}/>` + T(cx, y + h / 2 + ry * .6 + lz * .34, label, lz, COL.ink, { a: 'middle', w: 700 });
  };
  // Why: a quota gauge is a vertical track with a fill and a white limit line, so "full" always means "touching the line" and the limit's move is visible (rule 11: drawn against its limit).
  // (x, y0, w, h) is the track; f is the fill height as a share of the track, lim the limit line as a share (1 = the top); the part of the fill above the limit is coral.
  const gauge = (x, y0, w, h, f, lim, over = false) => {
    const yb = y0 + h, fy = yb - h * f, ly = yb - h * lim;
    let s = R(x, y0, w, h, 16, COL.deep, `stroke="${COL.peri}" stroke-width="5"`);
    const safe = over ? Math.max(fy, ly) : fy;   // the fill that is still inside the limit (all of it when there is no overflow)
    s += R(x + 6, Math.max(safe, y0 + 6), w - 12, Math.max(yb - 6 - Math.max(safe, y0 + 6), 0), 8, over ? COL.lilac : (f >= .995 ? COL.coral : COL.lilac));
    if (over && fy < ly) s += R(x + 6, fy, w - 12, ly - fy, 6, COL.coral);   // the part above the limit: usage the quota no longer allows
    s += R(x - 28, ly - 4, w + 56, 8, 4, COL.white);                          // the limit line, wider than the track so it reads as a line across it
    return s;
  };
  // Why: the same card geometry as the hero, 4 times smaller, so the end card's picture is frame 0 coming back (a clean loop). No text: the 48 px floor.
  const endHero = (() => {
    let s = '';
    [400, 540, 680].forEach(x => { s += path(`M${x} 62L${f2(540 + (x - 540) * .32)} 104`, COL.coral, 4) + R(x - 50, 4, 100, 58, 10, COL.deep, `stroke="${COL.coral}" stroke-width="4"`) + R(x - 34, 20, 68, 12, 6, COL.coral, 'opacity=".85"') + R(x - 34, 40, 40, 10, 5, COL.peri, 'opacity=".5"'); });
    return s + R(430, 104, 220, 42, 12, COL.indigo, `stroke="${COL.coral}" stroke-width="5"`) + R(466, 120, 148, 10, 5, COL.coral, 'opacity=".85"');   // the node's bar is coral: the gauge is full
  })();

  // ================================================================ 1. frame 0 and "Gmail, YouTube and Google Docs failed together."
  // Why: the hook is two lines (y 372-575) so the hero under it is 700 px tall; the size is the largest (up to 140) that fits 800 px, clear of the right 150 px
  // weight 600 (not 700) is narrower, so the two lines fit 822 px at 110 px (the size floor of the hook rule) centred on x 522, which ends at about x 933 (the 150 px right zone starts at 930, the text audit limit is 1020)
  const HK = (() => { let z = 140; while (Math.max(W("Google's login", z, { w: 600 }), W('ran out of space', z, { w: 600 })) > 822) z--; return z; })();
  S.draw(t => {
    const ex = P(t, cFailed - .12, .1, ease.o2);   // Why: the hook is gone by "failed", so the kinetic FAILED can slam in on that word with nothing under it
    if (ex >= 1) return '';
    const y0 = 458, dy = Math.round(HK * .98);
    const s = T(522, y0, "Google's login", HK, COL.coral, { a: 'middle', w: 600 }) + T(522, y0 + dy, 'ran out of space', HK, COL.white, { a: 'middle', w: 600 });
    return G(1 - ex, s, { dy: -30 * ex });
  });
  // the hero (frame 0 = the cover), 700 px tall: three 300 px cards already failed, coral lines to the one LOGIN node, a storage gauge pinned at FULL; a hit on each name, all three on "failed together"
  const HY = 640, HH = 300, NODE = { x: CX, y: 1050, w: 440, h: 120 }, NAT = [CX - 100, CX, CX + 100];
  const HIT = [cGmail, cYouTube, cDocs];
  const GB = { x: CX - 220, y: 1215, w: 440, h: 50 };   // Why: the pinned gauge is a horizontal bar here (440 px wide, under the node) so the hero reads as one column: cards, node, gauge
  S.draw(t => {
    const fade = 1 - P(t, cDec - .08, .1, ease.o2);
    if (fade < .004) return '';
    const hot = .5 + .5 * Math.sin(t * 6.5);
    let s = '';
    // wires: coral lines card to node, and an error dot rides each one up to its card (the failure is returned to the person signing in)
    HC.forEach((x, i) => {
      s += path(`M${f2(x)} ${HY + HH}L${f2(NAT[i])} ${NODE.y}`, COL.coral, 7, 'opacity=".75"');
      for (let j = 0; j < 2; j++) { const k = cyc(t + i * .37 + j * .5, 0, 1.0); s += K.dot(lerp(NAT[i], x, k), lerp(NODE.y, HY + HH, k), 11, COL.coral, Math.sin(Math.PI * k)); }
    });
    // the node: a breathing coral glow around the one thing they all share (glow at most 16 px, so it ends at y 1186)
    const e = 8 + 8 * hot, [nx, ny] = shakeAt(t, cFailed, 8);
    s += G(1, R(NODE.x - NODE.w / 2 - e, NODE.y - e, NODE.w + 2 * e, NODE.h + 2 * e, 22 + e, 'none', `stroke="${COL.coral}" stroke-width="5" opacity="${f2(.3 + .3 * hot)}"`) + node(NODE.x, NODE.y, NODE.w, NODE.h, 'LOGIN', 84, COL.coral), { dx: nx, dy: ny });
    // the storage gauge under the node, pinned at FULL: a coral fill to the white limit line, a light stripe that runs along it so the bar is alive, and the label
    const sx = GB.x + 6 + ((t * 170) % (GB.w - 12 - 70));
    s += path(`M${CX} ${NODE.y + NODE.h}L${CX} ${GB.y}`, COL.peri, 7) + R(GB.x, GB.y, GB.w, GB.h, 25, COL.deep, `stroke="${COL.peri}" stroke-width="5"`) + R(GB.x + 6, GB.y + 6, GB.w - 12, GB.h - 12, 19, COL.coral) +
      R(sx, GB.y + 10, 70, GB.h - 20, 12, '#fff', 'opacity=".28"') + R(GB.x + GB.w - 6, GB.y - 18, 8, GB.h + 36, 4, COL.white);
    s += G(1, T(CX, 1335, 'STORAGE FULL', 56, COL.coral, { a: 'middle', w: 700 }), { dx: nx, dy: ny });
    // the cards: a small hit on each name, a bigger one on "failed together" (all three at once); amplitudes are small so a card never passes x 931
    HC.forEach((x, i) => {
      const a = shakeAt(t, HIT[i], 5), b = shakeAt(t, cFailed, 6), c = shakeAt(t, cTogether, 8), dx = a[0] + b[0] + c[0], dy = a[1] + b[1] + c[1];
      let g = appCard(x, HY, HW, HH, NAMES[i]);
      for (const t0 of [HIT[i], cTogether]) { const u = (t - t0) / .6; if (u >= 0 && u <= 1) g += R(x - HW / 2 - 8 * ease.o3(u), HY - 8 * ease.o3(u), HW + 16 * ease.o3(u), HH + 16 * ease.o3(u), 20 + 8 * ease.o3(u), 'none', `stroke="${COL.coral}" stroke-width="4" opacity="${f2((1 - u) * .6)}"`); }   // Why: the ring grows 8 px, so the cards (x 146-914) stay inside x 138-922
      s += G(1, g, { dx, dy });
    });
    return G(fade, s);
  });
  S.draw(t => kinetic(t, 'FAILED', cFailed, cTogether - .12, 170, COL.coral, KB, 12) + kinetic(t, 'TOGETHER', cTogether, cDec - .1, 150, COL.white, KB, 12));
  S.panel('hook + series tag, three app cards at "Couldn\'t sign in" wired to one coral LOGIN node with a full storage gauge', 0, cDec);

  // ================================================================ 2. "December 2020.": the date card
  // Why: Google's incident report gives 14 Dec 2020, 03:46 US/Pacific. The voice says only "December 2020", so the day 14 slams in mid-"December" (a cue, not a clock time).
  // The shared card is 720 px tall (y 588-1307), already filling the art band.
  S.draw(t => O.dateCard(t, cDec, cThe, { month: 'DECEMBER', year: '2020', day: '14', cMonth: cDec, cDay: cDec + .06, cYear: c2020, tag: '03:46 PT', cTag: c2020 + .7 }));
  S.panel('date card 14 DECEMBER 2020, 03:46 PT', cDec, cThe);

  // ================================================================ 3. "The cause? Google's login system ran out of storage quota."
  // Why: pull back: the three app cards wire to ONE LOGIN SERVICE box, which stores its users in a database with a quota gauge beside it. Everything is on screen from the first word
  // ("The"), so the beat is never bare: cards y 540-720, box y 800-920, cylinder y 1000-1200 (left), gauge y 1010-1330 (right), chip y 1250-1338. The gauge starts about half full,
  // climbs from "ran" to the white limit line on "quota", and turns coral there (QUOTA FULL).
  const DBX = 350, GG = { x: 650, y: 1010, w: 130, h: 320 };
  S.draw(t => {
    const a = span(t, cThe, cA);
    if (a < .004) return '';
    const f = lerp(.5, 1, P(t, cRan, cQuota - cRan, ease.io2)), full = t >= cQuota - .02, [qx, qy] = shakeAt(t, cQuota, 8);
    let s = '';
    // wires: card to box (error dots ride up to the cards), box to database
    HC.forEach((x, i) => {
      const bx = CX + (i - 1) * 170, k = cyc(t + i * .31, 0, 1.0);
      s += path(`M${x} 720L${bx} 800`, COL.coral, 7, 'opacity=".75"') + K.dot(lerp(bx, x, k), lerp(800, 720, k), 11, COL.coral, Math.sin(Math.PI * k));
    });
    s += path(`M${DBX} 920L${DBX} 1000`, full ? COL.coral : COL.peri, 7);
    const kb = pop(t, cThe + .15, .45), kd = pop(t, cThe + .3, .45), kg = pop(t, cThe + .4, .45);
    HC.forEach((x, i) => { s += appear(t, cThe + .08 * i, appCard(x, 540, HW, 180, NAMES[i]), x, 630, .4, 20); });
    // a ring pulses on the LOGIN SERVICE box on "login" (the name lands on the thing it names)
    let b = node(CX, 800, 560, 120, 'LOGIN SERVICE', 60, full ? COL.coral : COL.lilac);
    if (t >= cLogin) { const u = cyc(t, cLogin, 1.2) * (t < cLogin + 1.2 ? 1 : 0); if (u > 0) b += R(CX - 280 - 10 * ease.o3(u), 800 - 10 * ease.o3(u), 560 + 20 * ease.o3(u), 120 + 20 * ease.o3(u), 22 + 10 * ease.o3(u), 'none', `stroke="${COL.lilac}" stroke-width="4" opacity="${f2((1 - u) * .6)}"`); }   // Why: grows 10 px, so the box stays inside x 240-820
    s += G(clamp(kb * 2), b, { s: grow(kb), cx: CX, cy: 860, dy: 20 * (1 - clamp(kb)) });
    s += G(clamp(kd * 2), cyl(DBX, 1000, 380, 200, full ? COL.coral : COL.lilac, 'DATABASE'), { s: grow(kd), cx: DBX, cy: 1100, dy: 20 * (1 - clamp(kd)), dx: qx });
    // the gauge: label LIMIT above the white line, fill to the line
    s += G(clamp(kg * 2), gauge(GG.x, GG.y, GG.w, GG.h, f, 1) + T(GG.x + GG.w / 2, GG.y - 36, 'LIMIT', 48, COL.ink2, { a: 'middle', w: 700 }), { s: grow(kg), cx: GG.x + GG.w / 2, cy: GG.y + GG.h / 2, dy: 20 * (1 - clamp(kg)), dx: qx });
    // QUOTA FULL, coral, lands on "quota" with a hit and a ring from the gauge
    if (t >= cQuota) {
      const kq = pop(t, cQuota, .35), u = (t - cQuota) / .6;
      s += G(clamp(kq * 2), chip(DBX, 1250, 'QUOTA FULL', COL.deep, COL.coral, COL.coral), { s: lerp(1.15, 1, clamp(kq)), cx: DBX, cy: 1294, dx: qx, dy: qy });
      if (u >= 0 && u <= 1) s += R(GG.x - 28 - 10 * ease.o3(u), GG.y - 10 * ease.o3(u), GG.w + 56 + 20 * ease.o3(u), GG.h + 20 * ease.o3(u), 16 + 10 * ease.o3(u), 'none', `stroke="${COL.coral}" stroke-width="4" opacity="${f2((1 - u) * .6)}"`);   // Why: grows 10 px, so the gauge stays inside x 642-818
    }
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'THE CAUSE?', cThe, cGoogles - .12, 150, COL.lilac, KB, 8) + kinetic(t, 'LOGIN', cLogin, cRan - .12, 170, COL.white, KB, 8) + kinetic(t, 'RAN OUT', cRan, cQuota - .12, 170, COL.lilac, KB, 8) + kinetic(t, 'QUOTA', cQuota, cA - .1, 170, COL.coral, KB, 12));
  S.panel('three app cards wire to one LOGIN SERVICE box over a database; its quota gauge climbs to the limit line (QUOTA FULL)', cThe, cA);

  // ================================================================ 4. "A migration left an old tool reporting its usage as zero."
  // Why: two boxes side by side (OLD TOOL, left behind; NEW QUOTA SYSTEM) with an arrow from old to new, and two tall cards under them: what the old tool reports (USAGE, a grey ? until "zero",
  // then a huge coral 0) and the real usage bar (high, against its white limit line). Everything is on from "A", so the beat is never bare; the 0 slams in on "zero".
  const B4 = { by: 540, bh: 150, cy: 760, ch: 570, lx: GX, rx: GX + GW - 320, w: 320 };
  S.draw(t => {
    const a = span(t, cA, cSo);
    if (a < .004) return '';
    const kn = pop(t, cA, .45), ko = pop(t, cA + .1, .45), kr = pop(t, cA + .08, .45), kl = pop(t, cA + .14, .45), kz = pop(t, cZero, .4), [zx, zy] = shakeAt(t, cZero, 10);
    const lx = B4.lx + B4.w / 2, rx = B4.rx + B4.w / 2, left = t >= cLeft, zero = t >= cZero;
    let s = '';
    // the old tool: grey and dashed while it is just "old", coral edge once it is "left behind"; the new system is lilac
    const oldEdge = left ? COL.coral : COL.grey;
    s += appear(t, cA + .1, R(B4.lx, B4.by, B4.w, B4.bh, 22, COL.deep, `stroke="${oldEdge}" stroke-width="6"${left ? '' : ' stroke-dasharray="14 10"'}`) + T(lx, B4.by + 66, 'OLD TOOL', 56, left ? COL.ink : COL.ink2, { a: 'middle', w: 700 }) + T(lx, B4.by + 122, 'left behind', 48, left ? COL.coral : COL.grey, { a: 'middle', w: 700 }), lx, B4.by + 75, .45, 20);
    s += appear(t, cA, R(B4.rx, B4.by, B4.w, B4.bh, 22, COL.indigo, `stroke="${COL.lilac}" stroke-width="6"`) + T(rx, B4.by + 64, 'NEW QUOTA', 48, COL.ink, { a: 'middle', w: 700 }) + T(rx, B4.by + 118, 'SYSTEM', 48, COL.ink, { a: 'middle', w: 700 }), rx, B4.by + 75, .45, 20);
    // the arrow old to new: the report travels from the old tool to the system that sets the quota (it appears with "reporting")
    const ka = P(t, cReporting, .35);
    if (ka > 0) { const x1 = lerp(B4.lx + B4.w, B4.rx - 18, ka); s += path(`M${B4.lx + B4.w} ${B4.by + 75}L${f2(x1)} ${B4.by + 75}`, COL.peri, 8) + (ka >= 1 ? head(B4.rx - 4, B4.by + 75, 1, 0, COL.peri, 20) : ''); }
    // wires from each box down to its card (a dot rides down the old tool's, carrying the report)
    s += path(`M${lx} ${B4.by + B4.bh}L${lx} ${B4.cy}`, left ? COL.coral : COL.peri, 7) + path(`M${rx} ${B4.by + B4.bh}L${rx} ${B4.cy}`, COL.peri, 7);
    if (t >= cReporting) { const k = cyc(t, cReporting, .8); s += K.dot(lx, lerp(B4.by + B4.bh, B4.cy, k), 11, COL.coral, Math.sin(Math.PI * k)); }
    // left card: what the old tool reports. Header USAGE, a grey ? until "zero", then a huge coral 0 in mono
    let c = R(B4.lx, B4.cy, B4.w, B4.ch, 26, COL.deep, `stroke="${zero ? COL.coral : COL.peri}" stroke-width="6"`) + T(lx, B4.cy + 76, 'USAGE', 56, COL.ink2, { a: 'middle', w: 700 });
    c += zero ? G(clamp(kz * 2), T(lx, B4.cy + 440, '0', 340, COL.coral, { a: 'middle', w: 700, m: 1 }), { s: lerp(1.3, 1, clamp(kz)), cx: lx, cy: B4.cy + 330, dx: zx, dy: zy }) + (() => { const u = (t - cZero) / .6; return u <= 1 ? ring(lx, B4.cy + 330, 60 + 100 * ease.o3(u), COL.coral, 5, (1 - u) * .7) : ''; })() : T(lx, B4.cy + 440, '?', 340, COL.grey, { a: 'middle', w: 700, m: 1 });
    s += appear(t, cA + .08, c, lx, B4.cy + B4.ch / 2, .45, 10);
    // right card: the REAL usage, a tall bar filled to 90 % against its white limit line; it fills on "usage"
    const fr = .9 * P(t, cA + .5, .8, ease.o2);   // Why: the real bar rises to 90 % just after the card lands, so it is clearly high long before "zero"
    let d = R(B4.rx, B4.cy, B4.w, B4.ch, 26, COL.deep, `stroke="${COL.peri}" stroke-width="6"`) + T(rx, B4.cy + 76, 'REAL USAGE', 48, COL.ink2, { a: 'middle', w: 700 });
    d += gauge(rx - 80, B4.cy + 150, 160, 400, fr, 1);
    s += appear(t, cA + .14, d, rx, B4.cy + B4.ch / 2, .45, 10);   // Why: a 10 px rise (not 24) keeps the tall cards above y 1357 while they pop in
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'A MIGRATION', cA, cLeft - .12, 150, COL.lilac, KB, 8) + kinetic(t, 'LEFT BEHIND', cLeft, cReporting - .12, 150, COL.white, KB, 8) + kinetic(t, 'ZERO', cZero, cSo - .1, 170, COL.coral, KB, 12));
  S.panel('NEW QUOTA SYSTEM and a left-behind OLD TOOL; the old tool reads USAGE 0 while the real usage bar is high', cA, cSo);

  // ================================================================ 5. "So the quota shrank, and the login database stopped accepting writes."
  // Why: the same database as beat 3 (left, y 1000-1200) with write arrows coming down into it, and a tall usage gauge (right, y 560-1340). The usage sits at 78 % of the scale and the white
  // limit line starts at the top; on "shrank" the line slides down to 45 %, below the usage, and the part above it turns coral. From "stopped" the write dots bounce off the lid (a white
  // cross for half a second) and on "writes" the stamp WRITES + cross lands.
  const G5 = { x: 690, y: 560, w: 100, h: 780 }, USE = .78, LIM1 = 1, LIM2 = .45;
  S.draw(t => {
    const a = span(t, cSo, cAbout);
    if (a < .004) return '';
    const sh = P(t, cShrank, .6, ease.io2), lim = lerp(LIM1, LIM2, sh), bad = t >= cShrank + .6, blocked = t >= cStopped, kd = pop(t, cSo, .45);
    let s = '';
    // the write arrows: three lanes from y 560 to the lid (y 985); dots flow down (lilac, accepted) until "stopped", then they bounce off the lid and go back up coral
    [DBX - 90, DBX, DBX + 90].forEach((x, i) => {
      s += path(`M${x} 560L${x} 960`, COL.peri, 6, 'stroke-dasharray="14 12" opacity=".6"') + head(x, 985, 0, 1, blocked ? COL.coral : COL.lilac, 22);
      const k = cyc(t + i * .27, 0, 1.0);
      if (!blocked) s += K.dot(x, lerp(580, 960, k), 12, COL.lilac, Math.sin(Math.PI * Math.min(k * 1.15, 1)));
      else { const u = k < .55 ? k / .55 : 1 - (k - .55) / .45; s += K.dot(x, lerp(580, 960, u), 12, COL.coral, k < .55 ? 1 : 1 - (k - .55) / .45 * .5); }
    });
    // a short WRITES label for the lanes, so the arrows say what they carry
    s += chip(DBX, 540, 'WRITES', COL.deep, COL.ink2, COL.peri, 48);
    const [sx, sy] = shakeAt(t, cStopped, 8);
    s += G(clamp(kd * 2), cyl(DBX, 1000, 380, 200, blocked ? COL.coral : COL.lilac, 'DATABASE'), { s: grow(kd), cx: DBX, cy: 1100, dy: 20 * (1 - clamp(kd)), dx: sx });
    // the white cross on the lid when the first dots bounce; cleared after half a second (its moment is over)
    if (t >= cStopped && t < cStopped + .5) s += G(1 - clamp((t - cStopped - .36) / .14), K.cross(DBX, 958, 30 * grow(P(t, cStopped, .2)), COL.white, 10), {});
    // the usage gauge: the fill never moves (usage is real), the limit line slides; labels sit to its left
    const g5 = gauge(G5.x, G5.y, G5.w, G5.h, USE, lim, true);
    const lyS = G5.y + G5.h * (1 - lim);
    const uy = G5.y + G5.h * (1 - USE);   // where the real usage tops out
    // Why: USAGE labels the fill's top and LIMIT labels the white line; while the line slides through the fill's top (about 0.3 s) its label is skipped so the two never overprint
    s += g5 + T(G5.x - 40, uy + 16, 'USAGE', 48, COL.lilac, { a: 'end', w: 700 }) + (Math.abs(lyS - uy) < 60 ? '' : T(G5.x - 40, lyS + 16, 'LIMIT', 48, COL.white, { a: 'end', w: 700 }));
    // the stamp on "writes": WRITES + a white cross, coral, with a hit
    if (t >= cWrites) {
      const kw = pop(t, cWrites, .35), [wx, wy] = shakeAt(t, cWrites, 9), cw = W('WRITES', 56, { w: 600 }) + 44;
      const lx0 = DBX - 33 - (cw + 64) / 2 + cw / 2;   // Why: the chip and the cross beside it are centred as one group under the database, 33 px to the left so the cross never touches the USAGE label
      s += G(clamp(kw * 2), chip(lx0, 1250, 'WRITES', COL.deep, COL.coral, COL.coral, 56) + K.cross(lx0 + cw / 2 + 40, 1250 + 48, 22, COL.white, 9), { s: lerp(1.15, 1, clamp(kw)), cx: DBX - 33, cy: 1298, dx: wx, dy: wy });
    }
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'QUOTA SHRANK', cQuota2, cDatabase - .1, 150, COL.lilac, KB, 8) + kinetic(t, 'DATABASE', cDatabase, cStopped - .12, 170, COL.white, KB, 8) + kinetic(t, 'STOPPED', cStopped, cWrites - .12, 170, COL.coral, KB, 10) + kinetic(t, 'WRITES', cWrites, cAbout - .1, 170, COL.coral, KB, 12));
  S.panel('the quota limit line slides below the real usage; the database refuses writes (WRITES + cross)', cSo, cAbout);

  // ================================================================ 6. "About 45 minutes of failed sign-ins worldwide."
  // Why: a timer card (a ring and a counter 0 to 45 minutes that lands on "minutes") over a dot world map. The land is drawn as a grid of dots (hand-drawn continent outlines, no map file
  // needed); the dots turn coral in a ripple from the US west coast on "failed" until the whole map is coral ("worldwide").
  const POLY = [
    [[-168, 66], [-156, 72], [-125, 70], [-95, 72], [-82, 68], [-62, 62], [-56, 52], [-66, 45], [-75, 38], [-81, 31], [-80, 25], [-90, 29], [-97, 26], [-97, 19], [-88, 16], [-84, 10], [-79, 8], [-86, 12], [-95, 16], [-105, 20], [-110, 24], [-117, 32], [-124, 40], [-125, 49], [-135, 58], [-150, 60], [-165, 60]],   // North America
    [[-55, 60], [-45, 60], [-20, 70], [-25, 72], [-55, 72]],                                                                                                                                                                                                                                                    // Greenland
    [[-78, 8], [-72, 12], [-62, 10], [-52, 4], [-50, -1], [-35, -5], [-39, -15], [-48, -26], [-58, -35], [-65, -42], [-68, -52], [-74, -50], [-73, -40], [-71, -30], [-70, -18], [-76, -14], [-81, -5], [-80, 2]],                                                                                  // South America
    [[-10, 37], [-9, 43], [-1, 46], [-4, 48], [2, 51], [8, 54], [10, 58], [5, 62], [14, 68], [26, 71], [40, 68], [40, 60], [30, 56], [30, 46], [40, 45], [28, 41], [22, 37], [16, 38], [12, 44], [3, 43], [-5, 36]],                                                                                 // Europe
    [[-17, 21], [-10, 30], [-5, 36], [10, 37], [20, 32], [32, 31], [35, 24], [43, 12], [51, 12], [42, 0], [40, -15], [35, -24], [28, -34], [19, -35], [12, -18], [9, -1], [9, 5], [-8, 4], [-17, 14]],                                                                                               // Africa
    [[40, 60], [40, 68], [70, 73], [110, 76], [140, 72], [170, 68], [180, 65], [160, 58], [140, 52], [142, 46], [130, 42], [122, 38], [122, 30], [110, 20], [106, 10], [100, 2], [98, 10], [92, 22], [80, 14], [77, 8], [72, 20], [67, 25], [57, 25], [55, 17], [43, 13], [35, 28], [34, 36], [28, 41], [40, 45], [30, 56]],   // Asia
    [[130, 31], [141, 36], [142, 44], [137, 36]],                                                                                                                                                                                                                                                              // Japan
    [[114, -22], [122, -18], [131, -12], [142, -11], [146, -19], [153, -26], [150, -37], [140, -38], [130, -32], [115, -34]],                                                                                                                                                                                  // Australia
    [[-6, 50], [2, 52], [-3, 58], [-6, 56]],                                                                                                                                                                                                                                                                   // Britain
  ];
  const inPoly = (lon, lat, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > lat) !== (p[j][1] > lat) && lon < (p[j][0] - p[i][0]) * (lat - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  // Why: the map is built once (not per frame): each land dot keeps its screen position and its distance from the ripple's source (about Mountain View: lon -122, lat 37), which orders the turn to coral.
  const MAP = { x0: 175, w: 710, y0: 835, sy: 3.2, step: 14 };
  const DOTS = (() => {
    const out = [], px = lon => MAP.x0 + (lon + 168) * MAP.w / 348, py = lat => MAP.y0 + (72 - lat) * MAP.sy, src = [px(-122), py(37)];
    for (let y = MAP.y0; y <= MAP.y0 + 120 * MAP.sy; y += MAP.step) for (let x = MAP.x0; x <= MAP.x0 + MAP.w; x += MAP.step) {
      const lon = (x - MAP.x0) * 348 / MAP.w - 168, lat = 72 - (y - MAP.y0) / MAP.sy;
      if (POLY.some(p => inPoly(lon, lat, p))) out.push({ x, y, d: Math.hypot(x - src[0], y - src[1]) / 760 + (rnd(out.length) - .5) * .12 });
    }
    return out;
  })();
  const TM = { y: 535, h: 270 };   // Why: the timer card (y 535-805) sits above the map (y 850-1198) and the chip (y 1262-1350) so the three fill the band
  S.draw(t => {
    const a = span(t, cAbout, cLesson);
    if (a < .004) return '';
    const p = P(t, cAbout, cMinutes - cAbout, ease.io2), v = Math.round(45 * p), kt = pop(t, cAbout, .45), kd = pop(t, cAbout + .15, .45), done = t >= cMinutes - .02, [dx, dy] = shakeAt(t, cMinutes - .03, 8);
    // timer card: a ring that fills 45 of 60 minutes and the counter; both land together on "minutes"
    const rx = GX + 140, ry = TM.y + TM.h / 2, r = 82, ang = -Math.PI / 2 + 2 * Math.PI * (45 / 60) * p, ex = rx + r * Math.cos(ang), ey = ry + r * Math.sin(ang);
    let c = R(GX, TM.y, GW, TM.h, 26, COL.deep, `stroke="${done ? COL.coral : COL.peri}" stroke-width="6"`) + ring(rx, ry, r, COL.peri, 12, .35);
    if (p > .003) c += path(`M${f2(rx)} ${f2(ry - r)}A${r} ${r} 0 ${p * .75 > .5 ? 1 : 0} 1 ${f2(ex)} ${f2(ey)}`, COL.coral, 14);
    const nw = W('45', 190, { w: 700, m: 1 }), nx = rx + r + 60 + nw;
    c += T(nx, ry + 66, String(v), 190, COL.ink, { a: 'end', w: 700, m: 1 }) + T(nx + 14, ry + 66, 'min', 64, COL.ink2, { w: 600 });
    let s = G(clamp(kt * 2), c, { s: done ? lerp(1.04, 1, clamp(pop(t, cMinutes - .03, .4))) : grow(kt), cx: GX + GW / 2, cy: ry, dy: 24 * (1 - clamp(kt)) + dy, dx });
    // the world: land dots, lilac at first; a coral ripple runs out from the US west coast from "failed" (0.7 s) and the whole map is coral by "worldwide"
    let m = '';
    const flip = P(t, cFailed2, 1.0, ease.lin);
    for (const q of DOTS) {
      const on = flip * 1.12 - q.d, k = clamp(on * 6), r2 = lerp(5, 6.5, k) * (1 + .5 * Math.max(0, Math.sin(clamp(on * 3) * Math.PI)) * (k < 1 ? 1 : 0));
      m += `<circle cx="${f2(q.x)}" cy="${f2(q.y)}" r="${f2(r2)}" fill="${k > .5 ? COL.coral : COL.lilac}" opacity="${f2(k > .5 ? 1 : .75)}"/>`;
    }
    s += G(clamp(kd * 2), m, { s: grow(kd), cx: CX, cy: 1030, dy: 24 * (1 - clamp(kd)) });
    // the chip names what failed: sign-ins; it lands with "failed"
    s += appear(t, cFailed2, chip(CX, 1250, 'FAILED SIGN-INS', COL.deep, COL.coral, COL.coral, 52), CX, 1294, .4, 8);
    return G(a, s);
  });
  S.draw(t => kinetic(t, '45 MINUTES', cAbout, cFailed2 - .06, 170, COL.white, KB, 8) + kinetic(t, 'WORLDWIDE', cWorldwide, cLesson - .1, 170, COL.coral, KB, 12));
  S.panel('a ring and counter run to 45 minutes while a dot world map turns coral (failed sign-ins worldwide)', cAbout, cLesson);

  // ================================================================ 7. "The lesson? Never trust a number that suddenly drops to zero."
  // Why: a usage chart: a steady high line draws from the left, then falls straight to 0 on "drops" (that is the old tool's report). On "zero" a coral alarm marker lands, and the two chips
  // that wait under the chart as grey dashed outlines (ALERT ON SUDDEN ZERO, FAIL SAFE: KEEP OLD QUOTA) light up lilac: the lesson as two guards. The chips are there from the first word,
  // so the lower band is never bare.
  const CH = { y: 540, h: 590, px: 215, pr: 865, pb: 1085, pt: 690 };
  const LN = (() => { const pts = []; for (let x = CH.px, i = 0; x <= 640; x += 10, i++) pts.push([x, 770 + (rnd(i + 3) - .5) * 14]); pts.push([642, 1085], [CH.pr, 1085]); return K.Path(pts); })();
  const kA = LN.pts.slice(0, -2).reduce((s, q, i, arr) => (i ? s + Math.hypot(q[0] - arr[i - 1][0], q[1] - arr[i - 1][1]) : 0), 0) / LN.len;   // share of the line that is the steady part
  const kB = (kA * LN.len + Math.hypot(642 - LN.pts[LN.pts.length - 3][0], 1085 - LN.pts[LN.pts.length - 3][1])) / LN.len;                         // share at the foot of the drop
  const CZ = (() => { let z = 52; while (Math.max(W('ALERT ON SUDDEN ZERO', z, { w: 600 }), W('FAIL SAFE: KEEP OLD QUOTA', z, { w: 600 })) + 44 > 740) z--; return z; })();
  S.draw(t => {
    const a = span(t, cLesson, cEnd);
    if (a < .004) return '';
    const kc = pop(t, cLesson, .45), drop = t >= cDrops, zero = t >= cZero2;
    // where the line has got to: steady (left to the drop's top) until "drops", the fall on "drops", then flat along 0
    // Why: the steady line is fully drawn by "trust" so the chart is never a bare frame while the sentence runs on
    const k = t < cDrops ? kA * P(t, cLesson + .25, cNever + .9 - cLesson - .25, ease.o2) : t < cDrops + .4 ? lerp(kA, kB, P(t, cDrops, .4, ease.o2)) : lerp(kB, 1, P(t, cDrops + .4, cEnd - cDrops - .7, ease.lin));
    const col = drop ? COL.coral : COL.lilac;
    let c = R(GX, CH.y, GW, CH.h, 26, COL.deep, `stroke="${zero ? COL.coral : COL.peri}" stroke-width="6"`) + T(GX + 40, CH.y + 70, 'USAGE REPORTED', 48, COL.ink2, { w: 700 });
    c += path(`M${CH.px} ${CH.pt}L${CH.px} ${CH.pb}L${CH.pr} ${CH.pb}`, COL.peri, 5, 'opacity=".6"');   // the axes
    c += path(`M${CH.px} 770L${CH.pr} 770`, COL.peri, 4, 'stroke-dasharray="10 12" opacity=".3"') + path(`M${CH.px} 928L${CH.pr} 928`, COL.peri, 4, 'stroke-dasharray="10 12" opacity=".3"');   // Why: two faint guides (the normal level and half of it) give the drop a scale to fall against
    c += O.solid(LN, 0, Math.max(k, .003), col, 12);
    const [hx, hy] = LN.at(k); c += K.dot(hx, hy, 13 + (drop ? 0 : 3 * Math.sin(t * 9)), col, 1);
    if (zero) {   // the alarm marker: a coral triangle with a ! and a ring, landing on "zero"
      const ka = pop(t, cZero2, .4), [ax, ay] = shakeAt(t, cZero2, 9), u = cyc(t, cZero2, 1.0);
      c += G(clamp(ka * 2), `<path d="M770 870L830 975H710Z" fill="${COL.coral}" stroke="${COL.coral}" stroke-width="10" stroke-linejoin="round"/>` + T(770, 957, '!', 64, COL.deep, { a: 'middle', w: 700 }), { s: lerp(1.3, 1, clamp(ka)), cx: 770, cy: 930, dx: ax, dy: ay }) + ring(770, 930, 70 + 40 * ease.o3(u), COL.coral, 4, (1 - u) * .6);   // Why: the ring ends at r 110, so x 660-880 and y 820-1040 stay inside the card
    }
    let s = G(clamp(kc * 2), c, { s: grow(kc), cx: GX + GW / 2, cy: CH.y + CH.h / 2, dy: 24 * (1 - clamp(kc)) });
    // the two guards under the chart: grey dashed ghosts until "zero", then lilac chips (the second 0.45 s later)
    [['ALERT ON SUDDEN ZERO', 1170, cZero2], ['FAIL SAFE: KEEP OLD QUOTA', 1263, cZero2 + .45]].forEach(([txt, y, at], i) => {
      const w = W(txt, CZ, { w: 600 }) + 44, h = CZ * 1.7;
      if (t < at) s += appear(t, cLesson + .2 + .1 * i, R(CX - w / 2, y, w, h, h / 2, 'none', `stroke="${COL.grey}" stroke-width="4" stroke-dasharray="12 10"`) + T(CX, y + CZ * 1.2, txt, CZ, COL.grey, { a: 'middle', w: 600 }), CX, y + h / 2, .4, 14);
      else { const kk = pop(t, at, .4); s += G(clamp(kk * 2), chip(CX, y, txt, COL.lilac, COL.dark, COL.white, CZ), { s: lerp(1.12, 1, clamp(kk)), cx: CX, cy: y + h / 2 }); }
    });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'THE LESSON', cLesson, cNever - .12, 150, COL.lilac, KB, 8) + kinetic(t, 'NEVER TRUST', cNever, cDrops - .12, 150, COL.white, KB, 8) + kinetic(t, 'DROPS', cDrops, cZero2 - .12, 170, COL.coral, KB, 10) + kinetic(t, 'ZERO', cZero2, cEnd - .1, 170, COL.coral, KB, 12));
  S.panel('the lesson: a steady usage chart drops straight to 0; an alarm lands; ALERT ON SUDDEN ZERO and FAIL SAFE: KEEP OLD QUOTA light up', cLesson, cEnd);

  // ================================================================ 8. end card (the component of reels 1 to 7: same card, part 8/10, teaser for part 9)
  // Why: frame 0's hero returns small (three coral cards over one node), so the loop from the last frame to frame 0 reads as the same picture coming back.
  O.endCard({ hero: endHero, part: 8, next: ['<span style="color:#E8D2FF">Next:</span> 15 hours of AWS', 'chaos (Oct 2025)'], followText: 'Follow for part 9', cEnd, cPart: cPart - .1, cNext: cBiggest, cUrl: cEver, cFollow });
  S.panel('end card: series, part 8/10, next, follow', cEnd, S.TOTAL + 1);
};

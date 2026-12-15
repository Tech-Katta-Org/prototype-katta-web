/* Reel 9 of "Biggest outages ever": AWS us-east-1, the empty DynamoDB DNS record, October 2025 (PREPRODUCTION.md is the spec).
   Every time in it is a word cue from audio/reel.words.json. Frame 0 is the hook, fully on (no fade-in): the series tag, "1 empty record broke AWS" ("1 empty record" coral)
   and as the hero a DNS lookup card (dynamodb.us-east-1 -> an empty coral slot with a blinking cursor) over a grid of six generic app cards, all showing errors.
   Then: a 15-hour counter; the date card (20 OCT 2025, US-EAST-1); a DNS directory whose row for DynamoDB loses its addresses and reads EMPTY; two enactors racing down two lanes
   (the old plan lands over the new one, the cleanup deletes the live plan); an app whose arrow hits a "?" in front of the DynamoDB cylinder; a dependency stack that goes coral
   bottom-up; the lesson (a lock between the two enactors and a shield on the plan); the end card.
   Layout rule of this reel (as reels 7 and 8): the art fills the band y 520-1357 (the kinetic word lives above it, on one line with its baseline at y 475), and the caption pill
   sits just under it (top y 1380, see common.css). Facts only from AWS's own post-event summary (see the PREPRODUCTION table). AWS, DynamoDB and EC2 are plain text: no logo is drawn.
   The IP addresses on screen come from a documentation range (203.0.113.x) and are not real. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp } = S, { T, R, ring, path, W, tag, f2 } = K;
  const O = OUTAGE(S), { COL, pop, shakeAt, span, cyc, grow, G, head, rnd, shield } = O, kinetic = O.kinetic;
  // Why: a short alias keeps the long cue list readable; every time in the scene still comes from the voice's word list
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);

  // ================================================================ the cues (the narration is the clock)
  const cHours = cue('hours', 0), cApps = cue('apps'), cInternet = cue('internet'), cBreaking = cue('breaking');                                                        // beat 1
  const cOct = cue('October'), c2025 = cue('2025');                                                                                                                    // beat 2
  const cRoot = cue('The root'), cOne = cue('One'), cDyn = cue('DynamoDB'), cAws = cue("AWS's"), cBiggest = cue('biggest', 0), cTurned = cue('turned'), cEmpty = cue('empty');   // beat 3
  const cTwo = cue('Two'), cCopies = cue('copies'), cRaced = cue('raced'), cCleanup = cue('cleanup'), cDeleted = cue('deleted'), cLive = cue('live'), cPlan = cue('plan');       // beat 4
  const cNo = cue('No address'), cAddress = cue('address'), cNo2 = cue('no database'), cDatabase = cue('database');                                                    // beat 5
  const cThen = cue('Then EC2'), cEc2 = cue('EC2'), cServices = cue('services'), cBuilt = cue('built'), cOn = cue('on it'), cStumbled = cue('stumbled'), cHours2 = cue('hours', 1);   // beat 6
  const cLesson = cue('The lesson'), cGuard = cue('Guard'), cAgainst = cue('against'), cItself = cue('itself');                                                         // beat 7
  const cEnd = cue("That's part"), cPart = cue('part', 0), cBiggest2 = cue('biggest', 1), cEver = cue('ever'), cFollow = cue('Follow');                                // end card

  S.capFrom = cHours - .05;                // Why: the hook is big text and holds the first second with no pill; the pill starts with "hours, apps"
  S.capHide = [[cEnd - .1, S.TOTAL + 1]];  // Why: the end card is big text that already says the sentence; the pill would repeat it
  O.seriesTag(9, cEnd);                    // Why: "part 9 of 10" from frame 0 to the end card (the PREPRODUCTION series rules)

  // ================================================================ shared geometry and parts
  // Why: the safe area is x 60-930 (the right 150 px are covered by the app), so art is centred on x 530, 750 px wide (x 155-905): a 3 % pop-in scale and a shake never reach x 931.
  const CX = 530, GX = 155, GW = 750;
  // Why: the one vertical budget: kinetic word above y 505 (baseline 475), art in y 520-1357 (24 px above the pill, whose top is y 1381), so the lower safe area is used.
  const KB = 475;
  // Why: a centred label chip in one call, so every label is measured with the real font and padded 22 px each side (never overflows its tile)
  const chip = (cx, y, s, fill, ink, stroke, z = 52, o = {}) => tag(cx, y, s, fill, ink, z, { mid: true, stroke, m: o.m });
  // Why: the one pop-in used by every element (fade over the first half of the spring, rise 24 px, 3 % scale), so the whole reel has one feel.
  const appear = (t, a, inner, cx, cy, d = .45, rise = 24) => { const k = pop(t, a, d); return G(clamp(k * 2), inner, { s: grow(k), cx, cy, dy: rise * (1 - clamp(k)) }); };
  // Why: a white ring that grows 10 px and fades marks the moment a cue lands on an object (the name lands on the thing it names); grows only 10 px so it stays inside the safe area.
  const pulse = (t, a, x, y, w, h, r, f, len = .6) => { const u = (t - a) / len; return u < 0 || u > 1 ? '' : R(x - 10 * ease.o3(u), y - 10 * ease.o3(u), w + 20 * ease.o3(u), h + 20 * ease.o3(u), r + 10 * ease.o3(u), 'none', `stroke="${f}" stroke-width="4" opacity="${f2((1 - u) * .6)}"`); };
  // Why: a database is a cylinder (two ellipses and two side lines so the stroke closes cleanly); (cx, y) is the top of the lid; used for DynamoDB in beat 5.
  const cyl = (cx, y, w, h, edge, label, lz = 52) => {
    const x0 = cx - w / 2, ry = 34, e = `stroke="${edge}" stroke-width="6"`, yb = y + h - ry;
    return `<ellipse cx="${f2(cx)}" cy="${f2(yb)}" rx="${f2(w / 2)}" ry="${ry}" fill="${COL.deep}" ${e}/>` + R(x0 + 3, y + ry, w - 6, h - 2 * ry, 0, COL.deep) +
      path(`M${f2(x0)} ${f2(y + ry)}V${f2(yb)}`, edge, 6) + path(`M${f2(x0 + w)} ${f2(y + ry)}V${f2(yb)}`, edge, 6) +
      `<ellipse cx="${f2(cx)}" cy="${f2(y + ry)}" rx="${f2(w / 2)}" ry="${ry}" fill="${COL.indigo}" ${e}/>` + T(cx, y + h / 2 + ry * .6 + lz * .34, label, lz, COL.ink, { a: 'middle', w: 700 });
  };
  // Why: a gear (eight teeth on a disc) is the sign of "automation" and it spins, so the two enactors look like running machines without any logo or character.
  const gear = (cx, cy, r, ang, f) => {
    let s = `<g transform="rotate(${f2(ang)} ${f2(cx)} ${f2(cy)})">`;
    for (let i = 0; i < 8; i++) s += `<rect x="${f2(cx - r * .2)}" y="${f2(cy - r)}" width="${f2(r * .4)}" height="${f2(r * .5)}" rx="3" fill="${f}" transform="rotate(${i * 45} ${f2(cx)} ${f2(cy)})"/>`;
    return s + `<circle cx="${f2(cx)}" cy="${f2(cy)}" r="${f2(r * .78)}" fill="${f}"/><circle cx="${f2(cx)}" cy="${f2(cy)}" r="${f2(r * .32)}" fill="${COL.indigo}"/></g>`;
  };
  // Why: a broom is the cleanup job (the thing that deletes old plans); a handle and a head drawn from a path and a rect, scaled by k so the same drawing is a small icon and the big sweep.
  const broom = (cx, cy, k, f) => `<g transform="translate(${f2(cx)} ${f2(cy)}) scale(${k.toFixed(3)})"><path d="M26 -38L-4 10" fill="none" stroke="${f}" stroke-width="7" stroke-linecap="round"/>` +
    `<g transform="rotate(-24 -8 22)"><rect x="-38" y="10" width="60" height="26" rx="6" fill="${f}"/><path d="M-26 16V32M-14 16V32M-2 16V32M10 16V32" stroke="${COL.deep}" stroke-width="3" stroke-linecap="round"/></g></g>`;
  // Why: ONE enactor drawing for the race (beat 4) and the lesson (beat 7): a box with a spinning gear (or the cleanup broom) over its name, so "the two copies" are always the same two objects.
  const ENW = 310, ENH = 190;
  const enactor = (x, y, label, o = {}) => {
    const cx = x + ENW / 2;
    let s = R(x, y, ENW, ENH, 22, COL.indigo, `stroke="${o.edge || COL.lilac}" stroke-width="6"`);
    s += o.broom ? broom(cx, y + 62, 1.25, COL.coral) : gear(cx, y + 62, 40, o.spin || 0, o.gear || COL.lilac);
    return s + T(cx, y + ENH - 26, label, 48, o.ink || COL.ink, { a: 'middle', w: 700 });
  };

  // ================================================================ 1. frame 0 and "For about 15 hours, apps across the internet kept breaking."
  // Why: the hook is two lines (y 372-595) so the hero under it is 695 px tall; the size is the largest (up to 140) that fits 822 px at weight 600, centred on x 522.
  const HK = (() => { let z = 140; while (Math.max(W('1 empty record', z, { w: 600 }), W('broke AWS', z, { w: 600 })) > 822) z--; return z; })();
  S.draw(t => {
    const ex = P(t, cHours - .2, .1, ease.o2);   // Why: the hook is gone by "hours" (1.2 s, a full second on screen), so the kinetic 15 HOURS can slam in with nothing under it
    if (ex >= 1) return '';
    const y0 = 458, dy = Math.round(HK * .98);
    const s = T(522, y0, '1 empty record', HK, COL.coral, { a: 'middle', w: 600 }) + T(522, y0 + dy, 'broke AWS', HK, COL.white, { a: 'middle', w: 600 });
    return G(1 - ex, s, { dy: -30 * ex });
  });
  // the hero (frame 0 = the cover), 695 px tall: a DNS lookup card at y 640-870 and six app cards (two rows of three, y 905-1335) that all show an error
  const DNS1 = { x: GX, y: 640, w: GW, h: 230 };
  const APPS = ['Chat', 'Pay', 'Video', 'Shop', 'Maps', 'Bank'];       // Why: generic categories, never a real product: the outage hit apps of every kind, and no name is claimed from the source
  const CW = 236, CHH = 200, cellX = i => GX + (i % 3) * (CW + 21), cellY = i => (i < 3 ? 905 : 1135);
  // one app card: ok = the healthy flash (periwinkle edge, content bars), otherwise the error state (coral edge, a coral disc with a white cross)
  const miniApp = (i, ok) => {
    const x = cellX(i), y = cellY(i), cx = x + CW / 2, e = ok ? COL.peri : COL.coral;
    let s = R(x, y, CW, CHH, 20, COL.deep, `stroke="${e}" stroke-width="6"`) + R(x + 3, y + 3, CW - 6, 68, 17, COL.indigo) + R(x + 3, y + 57, CW - 6, 17, 0, COL.indigo) + T(cx, y + 52, APPS[i], 48, COL.ink2, { a: 'middle', w: 700 });
    if (ok) s += R(x + 30, y + 100, CW - 60, 18, 9, COL.lilac, 'opacity=".55"') + R(x + 30, y + 138, CW - 110, 18, 9, COL.peri, 'opacity=".5"');
    else s += `<circle cx="${f2(cx)}" cy="${y + 138}" r="38" fill="${COL.coral}"/>` + K.cross(cx, y + 138, 15, COL.white, 8);
    return s;
  };
  // Why: a card shows a brief healthy flash and then breaks again (it "keeps breaking") until the word "breaking", after which every card stays down; each card has its own period so the grid never flashes in step.
  const flash = (i, t) => t > .9 && t < cBreaking && cyc(t, rnd(i + 2) * 1.7, 1.35 + rnd(i + 9) * .9) < .1;
  // the DNS lookup card: the address to look up, an arrow and the empty answer slot (a blinking cursor), the marching dashes keep it moving from frame 0
  const dnsCard = t => {
    const { x, y, w, h } = DNS1, sx = x + 136, sw = w - 36 - 136, sy = y + 118;
    let s = R(x, y, w, h, 24, COL.deep, `stroke="${COL.coral}" stroke-width="6"`) + T(x + 36, y + 80, 'dynamodb.us-east-1', 52, COL.ink, { w: 700, m: 1 });
    s += path(`M${x + 36} ${y + 162}L${x + 100} ${y + 162}`, COL.ink2, 7) + head(x + 112, y + 162, 1, 0, COL.ink2, 18);
    s += R(sx, sy, sw, 88, 20, K.C.sunken, `stroke="${COL.coral}" stroke-width="6" stroke-dasharray="16 12" stroke-dashoffset="${f2(-t * 40)}"`);
    if (Math.floor(t * 2.4) % 2 === 0) s += R(sx + 26, sy + 18, 8, 52, 4, COL.white);   // Why: a blinking cursor in the empty slot reads as "waiting for an answer that never comes"
    return s + T(sx + sw - 26, sy + 60, 'EMPTY', 48, COL.coral, { a: 'end', w: 700 });
  };
  // the timer card that replaces the DNS card on "hours": a ring that fills as the outage runs, and the counter that lands on 15
  const timerCard = (t, k) => {
    const { x, y, w, h } = DNS1, rx = x + 36 + 80, ry = y + h / 2, r = 78, c = 2 * Math.PI * r, p = P(t, cHours, cBreaking + .7 - cHours, ease.lin);
    const v = Math.round(15 * P(t, cHours - .1, .45, ease.o2)), [dx, dy] = shakeAt(t, cHours, 8);
    let s = R(x, y, w, h, 24, COL.deep, `stroke="${COL.coral}" stroke-width="6"`) + ring(rx, ry, r, COL.peri, 14, .35);
    s += `<circle cx="${f2(rx)}" cy="${f2(ry)}" r="${r}" fill="none" stroke="${COL.coral}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${f2(c * Math.max(p, .004))} ${f2(c)}" transform="rotate(-90 ${f2(rx)} ${f2(ry)})"/>`;
    const nw = W('15', 200, { w: 700, m: 1 }), nx = rx + r + 40 + nw;
    s += T(nx, ry + 68, String(v), 200, COL.white, { a: 'end', w: 700, m: 1 }) + T(nx + 24, ry + 68, 'HOURS', 64, COL.ink2, { w: 700 });
    return G(clamp(k * 2), s, { s: grow(k), cx: x + w / 2, cy: ry, dx, dy });
  };
  S.draw(t => {
    const fade = 1 - P(t, cOct - .08, .1, ease.o2);
    if (fade < .004) return '';
    const ex = P(t, cHours - .2, .1, ease.o2);
    let s = '';
    if (ex < 1) s += G(1 - ex, dnsCard(t));
    if (t > cHours - .16) s += timerCard(t, pop(t, cHours - .16, .45));
    for (let i = 0; i < 6; i++) {
      // small hits on the spoken words, a bigger one with a ring on "breaking": the card never moves more than 8 px, so it stays inside the safe area
      const a = shakeAt(t, cApps, 4), b = shakeAt(t, cInternet, 4), c = shakeAt(t, cBreaking, 7), dx = a[0] + b[0] + c[0] * (i % 2 ? -1 : 1), dy = a[1] + b[1] + c[1];
      s += G(1, miniApp(i, flash(i, t)), { dx, dy }) + pulse(t, cBreaking, cellX(i), cellY(i), CW, CHH, 20, COL.coral);
    }
    return G(fade, s);
  });
  S.draw(t => kinetic(t, '15 HOURS', cHours, cApps - .12, 170, COL.coral, KB, 12) + kinetic(t, 'APPS', cApps, cInternet - .12, 170, COL.white, KB, 8) + kinetic(t, 'INTERNET', cInternet, cBreaking - .12, 170, COL.lilac, KB, 8) + kinetic(t, 'BREAKING', cBreaking, cOct - .1, 170, COL.coral, KB, 12));
  S.panel('hook + series tag, DNS lookup card dynamodb.us-east-1 -> EMPTY over six app cards at error, then the 15 HOURS counter', 0, cOct);

  // ================================================================ 2. "October 2025.": the date card
  // Why: the voice says only "October 2025"; AWS's summary puts the start at 11:48 PM PDT on 19 Oct (20 Oct in UTC), and PREPRODUCTION fixes the card at 20 OCT 2025, US-EAST-1. The day slams in mid-"October".
  S.draw(t => O.dateCard(t, cOct, cRoot, { month: 'OCTOBER', year: '2025', day: '20', cMonth: cOct, cDay: cOct + .06, cYear: c2025, tag: 'US-EAST-1', cTag: c2025 + .7 }));
  S.panel('date card 20 OCTOBER 2025, US-EAST-1', cOct, cRoot);

  // ================================================================ 3. "The root? One DNS record for DynamoDB, in AWS's biggest region, turned up empty."
  // Why: a phone-book style directory with ONE row in focus (the others are grey bars, not text, so it is not a table): the hostname (two lines, because the full name does not fit at 48 px),
  // two addresses in a cell, and a region tag. On "turned" the addresses flicker, on "empty" they vanish and the cell reads EMPTY.
  const DR = { x: GX, y: 540, w: GW, h: 660 }, FR = { x: 185, y: 790, w: 690, h: 385 }, CELL = { x: 215, y: 945, w: 620, h: 200 };
  const IPS = ['203.0.113.10', '203.0.113.11'];
  const RZ = (() => { let z = 52; while (W('US-EAST-1 · BIGGEST REGION', z, { w: 600 }) + 44 > 750) z--; return z; })();
  S.draw(t => {
    const a = span(t, cRoot, cTwo);
    if (a < .004) return '';
    const kd = pop(t, cRoot, .45), kf = pop(t, cOne, .4), empty = t >= cEmpty, [ex, ey] = shakeAt(t, cEmpty, 9);
    let c = R(DR.x, DR.y, DR.w, DR.h, 30, COL.deep, `stroke="${empty ? COL.coral : COL.peri}" stroke-width="6"`) + R(DR.x + 3, DR.y + 3, DR.w - 6, 76, 27, COL.lilac) + R(DR.x + 3, DR.y + 40, DR.w - 6, 39, 0, COL.lilac);
    c += T(CX, DR.y + 62, 'DNS', 56, COL.dark, { a: 'middle', w: 700 });
    // the other entries of the book: grey bars only (no text), so the one real row stands out
    for (let i = 0; i < 2; i++) c += R(DR.x + 36, DR.y + 112 + i * 58, 250 - 40 * i, 22, 11, COL.peri, 'opacity=".28"') + R(DR.x + 330, DR.y + 112 + i * 58, 180 + 50 * i, 22, 11, COL.peri, 'opacity=".28"');
    // the focus row: the DynamoDB hostname, shortened in the first line and finished in the second at the 48 px floor
    c += R(FR.x, FR.y, FR.w, FR.h, 24, COL.indigo, `stroke="${empty ? COL.coral : COL.lilac}" stroke-width="5"`);
    c += T(FR.x + 30, FR.y + 74, 'dynamodb.us-east-1', 52, COL.ink, { w: 700, m: 1 }) + T(FR.x + 30, FR.y + 132, '.amazonaws.com', 48, COL.ink2, { w: 600, m: 1 });
    // the address cell: two addresses (documentation range) that flicker from "turned" and vanish on "empty"; then a coral dashed slot with EMPTY
    c += R(CELL.x, CELL.y, CELL.w, CELL.h, 20, COL.deep, `stroke="${empty ? COL.coral : COL.peri}" stroke-width="5"${empty ? ` stroke-dasharray="16 12" stroke-dashoffset="${f2(-t * 40)}"` : ''}`);
    if (!empty) {
      const fl = t >= cTurned ? (Math.sin(t * 38) > -.2 ? 1 : .25) : 1;
      IPS.forEach((ip, i) => { c += G(fl, chip(CELL.x + 36 + W(ip, 48, { w: 600, m: 1 }) / 2 + 22, CELL.y + 14 + i * 94, ip, COL.lilac, COL.dark, COL.lilac, 48, { m: 1 }), {}); });
    } else {
      const u = P(t, cEmpty, .08, ease.o2), kk = pop(t, cEmpty + .08, .4);   // Why: the addresses are gone in 2-3 frames and EMPTY lands right after, so the two texts never overlap
      IPS.forEach((ip, i) => { const wi = W(ip, 48, { w: 600, m: 1 }); c += G(1 - u, chip(CELL.x + 36 + wi / 2 + 22, CELL.y + 14 + i * 94, ip, COL.lilac, COL.dark, COL.lilac, 48, { m: 1 }), { s: 1 - .4 * u, cx: CELL.x + 120, cy: CELL.y + 100 }); });
      c += G(clamp(kk * 2), T(CELL.x + CELL.w / 2, CELL.y + 130, 'EMPTY', 120, COL.coral, { a: 'middle', w: 700, m: 1 }), { s: lerp(1.3, 1, clamp(kk)), cx: CELL.x + CELL.w / 2, cy: CELL.y + 100, dx: ex, dy: ey });
      const ur = (t - cEmpty - .08) / .6; if (ur >= 0 && ur <= 1) c += ring(CELL.x + CELL.w / 2, CELL.y + 100, 60 + 150 * ease.o3(ur), COL.coral, 5, (1 - ur) * .7);   // Why: stops at r 210, so it stays inside the card's x 155-905
    }
    let s = G(clamp(kd * 2), c, { s: grow(kd), cx: CX, cy: 870, dy: 24 * (1 - clamp(kd)), dx: empty ? ex : 0 });
    // the focus pulse on "record" and the region tag on "AWS's"
    s += G(clamp(kf * 2), pulse(t, cOne + .25, FR.x, FR.y, FR.w, FR.h, 24, COL.lilac), {});
    s += appear(t, cAws, chip(CX, 1236, 'US-EAST-1 · BIGGEST REGION', COL.indigo, COL.lilac, COL.peri, RZ), CX, 1236 + RZ * .85, .4, 16);
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'THE ROOT?', cRoot, cOne - .12, 150, COL.lilac, KB, 8) + kinetic(t, 'ONE RECORD', cOne, cDyn - .12, 150, COL.white, KB, 8) + kinetic(t, 'DYNAMODB', cDyn, cAws - .1, 170, COL.white, KB, 8) + kinetic(t, 'AWS', cAws, cBiggest - .12, 170, COL.white, KB, 8) +
    kinetic(t, 'BIGGEST', cBiggest, cTurned - .12, 170, COL.lilac, KB, 8) + kinetic(t, 'TURNED UP', cTurned, cEmpty - .12, 150, COL.white, KB, 8) + kinetic(t, 'EMPTY', cEmpty, cTwo - .1, 170, COL.coral, KB, 12));
  S.panel('a DNS directory: the dynamodb.us-east-1 row loses its addresses and reads EMPTY, region tag US-EAST-1 BIGGEST REGION', cRoot, cTwo);

  // ================================================================ 4. "Two copies of an automation raced each other, and the cleanup deleted the live plan."
  // Why: two lanes run down the band (A left, B right) to a panel at the bottom that holds the live plan. B (the second box, split off A on "copies") reaches the plan first and writes NEW PLAN;
  // A is late and writes OLD PLAN over it (the delayed copy applies an old plan over the newer one); on "cleanup" B turns into the cleanup job and on "deleted" its broom sweeps the panel and the plan shatters.
  const LA = GX, LB = GX + GW - 330, BX = [LA + 10, LB + 10], Y0 = 548, Y1 = 922;
  const SL = { x: 280, y: 1190, w: 500, h: 120 };
  const bArr = cRaced + .45, aArr = cRaced + .86;
  S.draw(t => {
    const a = span(t, cTwo, cNo);
    if (a < .004) return '';
    const kA = pop(t, cTwo, .45), kB = pop(t, cCopies, .45), kp = pop(t, cTwo + .1, .45), spin = t * 150;
    const yB = lerp(Y0, Y1, P(t, cRaced, .45, ease.io2)), yA = lerp(Y0, Y1, P(t, cRaced + .1, .76, ease.io2));
    const cleaning = t >= cCleanup, del = t >= cDeleted;
    let s = '';
    // the two lanes (the race track) and the finish line
    s += R(LA, 530, 330, 600, 24, 'none', `stroke="${COL.peri}" stroke-width="4" opacity=".45"`) + R(LB, 530, 330, 600, 24, 'none', `stroke="${COL.peri}" stroke-width="4" opacity=".45"`);
    // Why: a dashed centre line marches down each lane, so the track itself reads as "racing" and the empty lane is never static
    for (const lx of [LA, LB]) s += path(`M${lx + 165} 560L${lx + 165} 1110`, COL.peri, 6, `stroke-dasharray="26 22" stroke-dashoffset="${f2(-t * 120)}" opacity=".35"`);
    if (t < cCopies) s += R(BX[1], Y0, ENW, ENH, 22, 'none', `stroke="${COL.grey}" stroke-width="4" stroke-dasharray="14 12"`) + T(BX[1] + ENW / 2, Y0 + ENH - 26, 'ENACTOR B', 48, COL.grey, { a: 'middle', w: 700 });   // Why: the copy's place waits as a ghost, so "Two copies" is shown before the second box splits off
    s += path(`M${GX} 1130L${GX + GW} 1130`, COL.white, 6, 'stroke-dasharray="22 16" opacity=".8"');
    // the panel with the plan in use
    s += G(clamp(kp * 2), R(GX, 1160, GW, 180, 26, COL.deep, `stroke="${del ? COL.coral : COL.peri}" stroke-width="6"`), { s: grow(kp), cx: CX, cy: 1250, dy: 20 * (1 - clamp(kp)) });
    // the plan slip: LIVE PLAN (lilac) -> NEW PLAN (white) when B lands -> OLD PLAN (grey, coral edge) when A lands over it -> shattered on "deleted"
    if (!del) {
      const st = t < bArr ? ['LIVE PLAN', COL.lilac, COL.lilac, cTwo] : t < aArr ? ['NEW PLAN', COL.white, COL.white, bArr] : ['OLD PLAN', COL.grey, COL.coral, aArr];
      const [sx, sy] = shakeAt(t, st[3], 7), kk = pop(t, st[3], .35);
      s += G(clamp(kp * 2), G(1, R(SL.x, SL.y, SL.w, SL.h, 20, st[1], `stroke="${st[2]}" stroke-width="6"`) + T(SL.x + SL.w / 2, SL.y + 80, st[0], 64, COL.dark, { a: 'middle', w: 700 }), { s: st[3] === cTwo ? 1 : lerp(1.1, 1, clamp(kk)), cx: SL.x + SL.w / 2, cy: SL.y + 60, dx: sx, dy: sy }), { s: grow(kp), cx: CX, cy: 1250 });
      if (t >= bArr && t < bArr + .6) s += pulse(t, bArr, SL.x, SL.y, SL.w, SL.h, 20, COL.white);
      if (t >= aArr && t < aArr + .6) s += pulse(t, aArr, SL.x, SL.y, SL.w, SL.h, 20, COL.coral);
    } else {
      // six coral shards of the slip fly apart and fade; afterwards a dashed coral slot says LIVE PLAN with a white cross (cleared when "plan" is over)
      for (let i = 0; i < 6; i++) {
        const c = i % 3, r = Math.floor(i / 3), u = clamp((t - cDeleted - .04 * c) / .7), w = SL.w / 3, vx = (c - 1) * 130 + (rnd(i) - .5) * 40, vy = r ? 0 : -60;
        const px = SL.x + c * w + vx * ease.o3(u), py = SL.y + r * 60 + vy * ease.o3(u) + 12 * u * u;
        s += G(1 - u * u, R(px, py, w - 4, 56, 8, COL.coral), { rot: (rnd(i + 5) - .5) * (r ? 30 : 70) * u, cx: px + w / 2, cy: py + 28 });
      }
      const kg = pop(t, cDeleted + .35, .4);
      s += G(clamp(kg * 2), R(SL.x, SL.y, SL.w, SL.h, 20, 'none', `stroke="${COL.coral}" stroke-width="6" stroke-dasharray="16 12" stroke-dashoffset="${f2(-t * 40)}"`) + T(SL.x + SL.w / 2, SL.y + 80, 'LIVE PLAN', 64, COL.coral, { a: 'middle', w: 700 }), { s: lerp(1.1, 1, clamp(kg)), cx: SL.x + SL.w / 2, cy: SL.y + 60 });
      if (t >= cLive && t < cPlan + .5) s += G(1 - clamp((t - cPlan - .36) / .14), K.cross(SL.x + SL.w - 36, SL.y + 60, 20, COL.white, 8), {});
    }
    // the broom: sweeps right to left over the panel on "deleted" and is gone a moment later
    if (t >= cDeleted && t < cDeleted + .9) { const u = P(t, cDeleted, .4, ease.io2); s += G(1 - clamp((t - cDeleted - .6) / .3), broom(lerp(780, 300, u), 1228, 2.0, COL.coral), {}); }
    // the two enactors: boxes of the same size, a spinning gear each; B turns into the cleanup job (coral, a broom) on "cleanup"
    s += G(clamp(kA * 2), enactor(BX[0], yA, 'ENACTOR A', { spin }), { s: grow(kA), cx: BX[0] + ENW / 2, cy: yA + ENH / 2 });
    s += G(clamp(kB * 2), enactor(BX[1], yB, cleaning ? 'CLEANUP' : 'ENACTOR B', { spin: -spin, edge: cleaning ? COL.coral : COL.lilac, broom: cleaning, ink: cleaning ? COL.coral : COL.ink }), { s: grow(kB), cx: BX[1] + ENW / 2, cy: yB + ENH / 2, dy: 24 * (1 - clamp(kB)) });
    s += pulse(t, cCleanup, BX[1], yB, ENW, ENH, 22, COL.coral);
    // a landing beam from each box to the slip when it writes
    [[bArr, BX[1] + ENW / 2, COL.white], [aArr, BX[0] + ENW / 2, COL.coral]].forEach(([at, x, f]) => { const u = (t - at) / .5; if (u >= 0 && u <= 1) s += path(`M${f2(x)} ${f2(Y1 + ENH)}L${f2(x)} 1190`, f, 8, `opacity="${f2(1 - u)}"`); });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'TWO COPIES', cTwo, cRaced - .12, 150, COL.lilac, KB, 8) + kinetic(t, 'RACE', cRaced, cCleanup - .12, 170, COL.white, KB, 12) + kinetic(t, 'CLEANUP', cCleanup, cDeleted - .1, 170, COL.lilac, KB, 8) + kinetic(t, 'DELETED', cDeleted, cNo - .1, 170, COL.coral, KB, 12));
  S.panel('two enactors race down two lanes, the old plan lands over the new one, the cleanup broom deletes the live plan', cTwo, cNo);

  // ================================================================ 5. "No address, no database."
  // Why: the smallest picture of the effect: an app sends a request down an arrow, it hits a "?" (there is no address to go to) and bounces back, and the DynamoDB cylinder sits unreachable behind it.
  S.draw(t => {
    const a = span(t, cNo, cThen);
    if (a < .004) return '';
    const kApp = pop(t, cNo, .45), kCyl = pop(t, cNo + .08, .45), kq = pop(t, cAddress, .4), down = t >= cNo2, [qx, qy] = shakeAt(t, cAddress, 10), [dx, dy] = shakeAt(t, cDatabase, 8);
    let s = appear(t, cNo, R(CX - 275, 545, 550, 150, 26, COL.indigo, `stroke="${COL.lilac}" stroke-width="6"`) + T(CX, 640, 'YOUR APP', 64, COL.ink, { a: 'middle', w: 700 }), CX, 620, .45, 20);
    // the request goes down the arrow, hits the "?" and bounces back (coral): the whole trip repeats every 1.1 s so the beat keeps moving
    const k = cyc(t, cNo, 1.1);
    s += path(`M${CX} 695L${CX} 790`, COL.peri, 8) + head(CX, 806, 0, 1, COL.peri, 22);
    const yy = k < .5 ? lerp(705, 800, k / .5) : lerp(800, 705, (k - .5) / .5);
    s += K.dot(CX, yy, 14, k < .5 ? COL.coral : COL.white, 1);
    s += G(clamp(kq * 2), `<circle cx="${CX}" cy="925" r="115" fill="${COL.deep}" stroke="${COL.coral}" stroke-width="9"/>` + T(CX, 990, '?', 180, COL.coral, { a: 'middle', w: 700, m: 1 }), { s: lerp(1.25, 1, clamp(kq)), cx: CX, cy: 925, dx: qx, dy: qy });
    if (kq < .01) s += `<circle cx="${CX}" cy="925" r="115" fill="none" stroke="${COL.peri}" stroke-width="6" stroke-dasharray="14 12" opacity=".6"/>`;   // Why: before the "?" lands, a dashed ring marks where the address should be, so the arrow never points at nothing
    s += path(`M${CX} 1042L${CX} 1078`, down ? COL.coral : COL.peri, 7, 'stroke-dasharray="12 12"');
    s += G(clamp(kCyl * 2), cyl(CX, 1080, 560, 265, down ? COL.coral : COL.lilac, 'DYNAMODB', 64), { s: grow(kCyl), cx: CX, cy: 1212, dy: 20 * (1 - clamp(kCyl)) + dy, dx });
    if (t >= cDatabase && t < cDatabase + .6) s += G(1 - clamp((t - cDatabase - .46) / .14), K.cross(CX, 1112, 34 * grow(P(t, cDatabase, .2)), COL.white, 10), {});
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'NO ADDRESS', cNo, cNo2 - .12, 150, COL.white, KB, 8) + kinetic(t, 'NO DATABASE', cNo2, cThen - .1, 150, COL.coral, KB, 12));
  S.panel('an app arrow hits a ? in front of the DynamoDB cylinder (no address, no database)', cNo, cThen);

  // ================================================================ 6. "Then EC2 and the services built on it stumbled for hours."
  // Why: a dependency stack, bottom-up: DynamoDB (already coral), EC2, load balancers, Lambda, your app. The upper blocks wait as grey dashed ghosts (named, so the stack reads from the first word) and fill in as the voice says
  // "services built on it"; on "stumbled" they wobble and turn coral one after another, bottom-up, the way the failure climbed.
  const STACK = [['YOUR APP', 548, cOn], ['LAMBDA', 706, cBuilt], ['LOAD BALANCERS', 864, cServices], ['EC2', 1022, cThen], ['DYNAMODB', 1180, cThen - 1]];
  // Why: the failure climbs the stack: DynamoDB is already down, EC2 goes at "stumbled" and each block above it 0.26 s later, so the wobble visibly travels bottom-up.
  const failAt = i => (i === 4 ? -1e9 : cStumbled + .26 * (3 - i));
  S.draw(t => {
    const a = span(t, cThen, cLesson);
    if (a < .004) return '';
    let s = '';
    // the arrows between blocks (each block depends on the one below): periwinkle, coral once the block below has failed
    for (let i = 0; i < 4; i++) {
      const bad = t >= failAt(i + 1), yTop = STACK[i + 1][1];
      s += path(`M${CX} ${yTop}L${CX} ${yTop - 30}`, bad ? COL.coral : COL.peri, 7) + head(CX, yTop - 32, 0, -1, bad ? COL.coral : COL.peri, 15);
    }
    STACK.forEach(([name, y, at], i) => {
      const fails = failAt(i), bad = t >= fails, built = t >= at - .02;
      const kk = pop(t, Math.max(at, cThen), .4), [sx, sy] = shakeAt(t, fails, 10, .8);
      const wob = bad && i < 4 ? Math.sin((t - fails) * 22) * 7 * (1 - clamp((t - fails) / 1.3)) : 0, rot = bad && i < 4 ? Math.sin((t - fails) * 17) * 1.6 * (1 - clamp((t - fails) / 1.3)) : 0;
      let b;
      if (!built) b = R(GX, y, GW, 128, 22, 'none', `stroke="${COL.grey}" stroke-width="4" stroke-dasharray="14 12"`) + T(CX, y + 82, name, 56, COL.grey, { a: 'middle', w: 700 });
      else b = R(GX, y, GW, 128, 22, bad ? COL.deep : COL.indigo, `stroke="${bad ? COL.coral : COL.lilac}" stroke-width="6"`) + T(CX, y + 82, name, 56, bad ? COL.coral : COL.ink, { a: 'middle', w: 700 });
      s += G(i === 4 || !built ? clamp(P(t, cThen, .3)) : clamp(kk * 2), b, { s: built && i < 4 ? grow(kk) : 1, cx: CX, cy: y + 64, dx: wob + sx * .3, dy: sy * .3, rot });
    });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'THEN', cThen, cEc2 - .12, 170, COL.white, KB, 8) + kinetic(t, 'EC2', cEc2, cServices - .12, 170, COL.lilac, KB, 8) + kinetic(t, 'SERVICES', cServices, cStumbled - .12, 170, COL.white, KB, 8) +
    kinetic(t, 'STUMBLED', cStumbled, cHours2 - .12, 170, COL.coral, KB, 12) + kinetic(t, 'FOR HOURS', cHours2, cLesson - .1, 170, COL.coral, KB, 10));
  S.panel('dependency stack DYNAMODB, EC2, LOAD BALANCERS, LAMBDA, YOUR APP goes coral bottom-up', cThen, cLesson);

  // ================================================================ 7. "The lesson? Guard your automation against itself."
  // Why: the two enactors again (small), a lilac lock snaps shut between them on "Guard" (ONE WRITER AT A TIME) and a lilac shield lands on the plan on "against" (NEVER DELETE THE LIVE PLAN).
  // The two guard chips wait as grey dashed ghosts from the first word and light up lilac on their cue, so the lower band is never bare.
  const CZ = (() => { let z = 52; while (Math.max(W('ONE WRITER AT A TIME', z, { w: 600 }), W('NEVER DELETE THE LIVE PLAN', z, { w: 600 })) + 44 > 780) z--; return z; })();
  S.draw(t => {
    const a = span(t, cLesson, cEnd);
    if (a < .004) return '';
    const kE = pop(t, cLesson, .45), kP = pop(t, cLesson + .1, .45), kl = pop(t, cGuard, .4), ks = pop(t, cAgainst, .45), spin = t * 120;
    let s = '';
    const bx = [GX, GX + GW - ENW], by = 540;
    s += G(clamp(kE * 2), enactor(bx[0], by, 'ENACTOR A', { spin }) + enactor(bx[1], by, 'ENACTOR B', { spin: -spin }), { s: grow(kE), cx: CX, cy: by + ENH / 2, dy: 24 * (1 - clamp(kE)) });
    // the lock between the boxes: a dashed link until "Guard", then a lock snaps in with a ring
    const my = by + ENH / 2;
    s += path(`M${bx[0] + ENW} ${my}L${bx[1]} ${my}`, COL.peri, 6, 'stroke-dasharray="10 10" opacity=".7"');
    if (t >= cGuard) { const [lx, ly] = shakeAt(t, cGuard, 6), ur = clamp((t - cGuard) / .6); s += G(clamp(kl * 2), `<circle cx="${CX}" cy="${my}" r="52" fill="${COL.deep}" stroke="${COL.lilac}" stroke-width="5"/>` + lockIcon(CX, my - 14, 52, COL.lilac) + ring(CX, my, 56 + 20 * ease.o3(ur), COL.lilac, 4, (1 - ur) * .6), { s: lerp(1.3, 1, clamp(kl)), cx: CX, cy: my, dx: lx, dy: ly }); }
    // both enactors write down to the plan; the arrows stay (the lock is what limits them)
    for (const x of [bx[0] + ENW / 2, bx[1] + ENW / 2]) s += path(`M${f2(x)} ${by + ENH}L${f2(x)} 790`, COL.peri, 7) + head(x, 808, 0, 1, COL.peri, 18);
    // the plan panel with the live plan; the shield lands on its corner on "against"
    s += G(clamp(kP * 2), R(GX, 820, GW, 270, 26, COL.deep, `stroke="${COL.peri}" stroke-width="6"`) + R(255, 880, 550, 150, 20, COL.lilac) + T(530, 975, 'LIVE PLAN', 72, COL.dark, { a: 'middle', w: 700 }), { s: grow(kP), cx: CX, cy: 955, dy: 24 * (1 - clamp(kP)) });
    if (t >= cAgainst) { const [sx, sy] = shakeAt(t, cAgainst, 7); s += G(clamp(ks * 2), shield(800, 880, 74, COL.white, COL.indigo), { s: lerp(1.35, 1, clamp(ks)), cx: 800, cy: 880, dx: sx, dy: sy }); }
    // the two guards: grey dashed ghosts until their cue, then lilac chips
    [['ONE WRITER AT A TIME', 1140, cGuard], ['NEVER DELETE THE LIVE PLAN', 1245, cAgainst]].forEach(([txt, y, at], i) => {
      const w = W(txt, CZ, { w: 600 }) + 44, h = CZ * 1.7;
      if (t < at) s += appear(t, cLesson + .2 + .1 * i, R(CX - w / 2, y, w, h, h / 2, 'none', `stroke="${COL.grey}" stroke-width="4" stroke-dasharray="12 10"`) + T(CX, y + CZ * 1.2, txt, CZ, COL.grey, { a: 'middle', w: 600 }), CX, y + h / 2, .4, 14);
      else { const kk = pop(t, at, .4); s += G(clamp(kk * 2), chip(CX, y, txt, COL.lilac, COL.dark, COL.white, CZ), { s: lerp(1.12, 1, clamp(kk)), cx: CX, cy: y + h / 2 }); }
    });
    return G(a, s);
  });
  // Why: a padlock drawn from a path and a rect (a font may lack the glyph); (cx, cy) is the middle of the body's top edge, so it can sit on a disc.
  function lockIcon(cx, cy, s, f) {
    return path(`M${f2(cx - s * .32)} ${f2(cy)}V${f2(cy - s * .3)}A${f2(s * .32)} ${f2(s * .32)} 0 0 1 ${f2(cx + s * .32)} ${f2(cy - s * .3)}V${f2(cy)}`, f, Math.max(5, s * .15)) +
      R(cx - s * .5, cy, s, s * .8, s * .14, f) + `<circle cx="${f2(cx)}" cy="${f2(cy + s * .36)}" r="${f2(s * .1)}" fill="${COL.deep}"/>`;
  }
  S.draw(t => kinetic(t, 'THE LESSON', cLesson, cGuard - .12, 150, COL.lilac, KB, 8) + kinetic(t, 'GUARD', cGuard, cAgainst - .12, 170, COL.white, KB, 8) + kinetic(t, 'AGAINST', cAgainst, cItself - .06, 170, COL.white, KB, 8) + kinetic(t, 'ITSELF', cItself, cEnd - .1, 170, COL.lilac, KB, 10));
  S.panel('the lesson: a lock between the two enactors (ONE WRITER AT A TIME) and a shield on the plan (NEVER DELETE THE LIVE PLAN)', cLesson, cEnd);

  // ================================================================ 8. end card (the component of reels 1 to 8: same card, part 9/10, teaser for the finale)
  // Why: frame 0's hero returns small (a DNS card with an empty slot over a row of six error cards), so the loop from the last frame to frame 0 reads as the same picture coming back. No text: the 48 px floor.
  const endHero = (() => {
    let s = R(300, 2, 480, 58, 14, COL.deep, `stroke="${COL.coral}" stroke-width="4"`) + R(320, 22, 150, 18, 9, COL.ink2, 'opacity=".7"') + R(500, 14, 262, 34, 10, 'none', `stroke="${COL.coral}" stroke-width="4" stroke-dasharray="10 8"`);
    for (let i = 0; i < 6; i++) { const x = 298 + i * 82; s += R(x, 84, 74, 62, 10, COL.deep, `stroke="${COL.coral}" stroke-width="4"`) + R(x + 6, 90, 62, 16, 6, COL.indigo) + `<circle cx="${x + 37}" cy="126" r="11" fill="${COL.coral}"/>` + K.cross(x + 37, 126, 5, COL.white, 3); }
    return s;
  })();
  O.endCard({ hero: endHero, part: 9, next: ['<span style="color:#E8D2FF">Finale:</span> Cloudflare, Nov 2025', 'the config file that doubled'], followText: 'Follow for the finale', cEnd, cPart: cPart - .1, cNext: cBiggest2, cUrl: cEver, cFollow });
  S.panel('end card: series, part 9/10, finale teaser, follow', cEnd, S.TOTAL + 1);
};

/* Reel 10 of "Biggest outages ever" (the FINALE): Cloudflare, 18 November 2025, the doubled Bot Management feature file (PREPRODUCTION.md is the spec).
   Every time in it is a word cue from audio/reel.words.json. Frame 0 is the hook, fully on (no fade-in): the series tag, "1 permission change broke the web" ("1 permission change" coral)
   and as the hero one flat cloud (CLOUDFLARE) wired to six browser cards that all show a generic "5xx error" page.
   Then: the date card (18 NOV 2025, 11:20 UTC); a database (CLICKHOUSE) whose permission lock opens; a query result whose rows are doubled; a feature file whose size bar grows past
   the LIMIT 200 line while the proxy beside it crashes; a 5-minute rebuild clock with a network bar that flickers UP / DOWN; the lesson (a VALIDATE gate that lets a good file through
   and stops a bad one); the finale end card (BIGGEST OUTAGES EVER, COMPLETE, a strip of 10 tiny icon tiles, "Which one next? Comment", tech.katta.cc).
   Layout rule of this reel (as reels 7 to 9): the art fills the band y 520-1357 (the kinetic word lives above it, on one line with its baseline at y 475), and the caption pill
   sits just under it (top y 1380, see common.css). Facts only from Cloudflare's own postmortem (see the PREPRODUCTION table). "Cloudflare" is plain text on a generic cloud: no logo is drawn. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp } = S, { T, R, ring, path, W, tag, f2 } = K;
  const O = OUTAGE(S), { COL, pop, shakeAt, span, cyc, grow, G, head, check } = O, kinetic = O.kinetic;
  // Why: a short alias keeps the long cue list readable; every time in the scene still comes from the voice's word list
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);

  // ================================================================ the cues (the narration is the clock)
  const cWeb = cue('web'), cCloud = cue('Cloudflare', 0), cErrors = cue('errors'), cFor = cue('for'), cHours = cue('hours');                                       // beat 1
  const cNov = cue('November'), c2025 = cue('2025');                                                                                                           // beat 2
  const cIt = cue('It'), cStarted = cue('started'), cOne = cue('one'), cDatabase = cue('database'), cPermission = cue('permission'), cChange = cue('change');       // beat 3
  const cQuery = cue('A query'), cReturned = cue('returned'), cEvery = cue('every', 0), cRow = cue('row'), cTwice = cue('twice');                                // beat 4
  const cConfig = cue('A config'), cFile = cue('file', 0), cDoubled = cue('doubled'), cPast = cue('past'), cHard = cue('hard'), cLimit = cue('limit'),            // beat 5
    cCfProxy = cue("Cloudflare's"), cProxy = cue('proxy'), cCrashed = cue('crashed');
  const cWorse = cue('Worse'), cRebuilt = cue('rebuilt'), cEvery2 = cue('every', 1), cFive = cue('five'), cMinutes = cue('minutes'), cSo = cue('so'),             // beat 6
    cNetwork = cue('network'), cFlick = cue('flickered'), cUp = cue('up'), cDown = cue('down');
  const cLesson = cue('The lesson'), cValidate = cue('Validate'), cConfig2 = cue('config', 1), cLike = cue('like'), cCode = cue('code');                          // beat 7
  const cEnd = cue('That was'), cBiggest = cue('biggest'), cEver = cue('ever'), cWhich = cue('Which'), cCover = cue('cover'), cNext = cue('next');                // end card

  S.capFrom = cCloud - .05;                // Why: the hook is big text and holds the first 1.5 s with no pill; the pill starts with "Cloudflare errors"
  S.capHide = [[cEnd - .1, S.TOTAL + 1]];  // Why: the end card is big text that already says the sentence; the pill would repeat it

  // ================================================================ the series tag (two lines, because the finale wording does not fit one line at 48 px)
  // Why: "BIGGEST OUTAGES EVER · 10/10 · FINALE" is 920 px wide at 48 px (the limit is 870 px, x 60-930), so it wraps after "EVER"; the two lines end at y 374, and every kinetic word
  // is capped at 140 px (cap top y 377) so no word ever touches the tag. Same look as outage.js's seriesTag (lilac on a dark pill, 48 px, top-left under the safe zone).
  const finaleTag = hideAt => {
    const el = S.mk('BIGGEST OUTAGES EVER<br>10/10 · <span style="color:#fff">FINALE</span>', 'z-index:25;white-space:nowrap;color:#E8D2FF;background:#181B2C;border:3px solid #7E86B8;font-weight:700;letter-spacing:.03em;font-size:48px;line-height:1.02;padding:.1em .5em .14em;border-radius:40px;left:60px;top:252px');
    S.each(t => { const o = 1 - clamp((t - (hideAt - .1)) / .12); el.style.opacity = o.toFixed(3); el.style.visibility = o < .004 ? 'hidden' : 'visible'; });
    return el;
  };
  finaleTag(cEnd);

  // ================================================================ shared geometry and parts
  // Why: the safe area is x 60-930 (the right 150 px are covered by the app), so art is centred on x 530, 750 px wide (x 155-905): a 3 % pop-in scale and a shake never reach x 931.
  const CX = 530, GX = 155, GW = 750;
  // Why: the one vertical budget: kinetic word above y 505 (baseline 475), art in y 520-1357 (24 px above the pill, whose top is y 1381), so the lower safe area is used.
  const KB = 475;
  // Why: a kinetic word is capped at 140 px and its slam-in at x1.12, so even the slam stays below the two-line series tag (bottom y 374); one helper keeps every beat the same.
  const KIN = (t, txt, a, b, fill, size = 140, shk = 8) => kinetic(t, txt, a, b, Math.min(size, 140), fill, KB, shk, 1.12);
  // Why: a centred label chip in one call, so every label is measured with the real font and padded 22 px each side (never overflows its tile)
  const chip = (cx, y, s, fill, ink, stroke, z = 52, o = {}) => tag(cx, y, s, fill, ink, z, { mid: true, stroke, m: o.m });
  // Why: the one pop-in used by every element (fade over the first half of the spring, rise 24 px, 3 % scale), so the whole reel has one feel.
  const appear = (t, a, inner, cx, cy, d = .45, rise = 24) => { const k = pop(t, a, d); return G(clamp(k * 2), inner, { s: grow(k), cx, cy, dy: rise * (1 - clamp(k)) }); };
  // Why: a ring that grows 10 px and fades marks the moment a cue lands on an object (the name lands on the thing it names); grows only 10 px so it stays inside the safe area.
  const pulse = (t, a, x, y, w, h, r, f, len = .6) => { const u = (t - a) / len; return u < 0 || u > 1 ? '' : R(x - 10 * ease.o3(u), y - 10 * ease.o3(u), w + 20 * ease.o3(u), h + 20 * ease.o3(u), r + 10 * ease.o3(u), 'none', `stroke="${f}" stroke-width="4" opacity="${f2((1 - u) * .6)}"`); };
  // Why: a database is a cylinder (two ellipses and two side lines so the stroke closes cleanly); (cx, y) is the top of the lid.
  const cyl = (cx, y, w, h, edge, label, lz = 52) => {
    const x0 = cx - w / 2, ry = 34, e = `stroke="${edge}" stroke-width="6"`, yb = y + h - ry;
    return `<ellipse cx="${f2(cx)}" cy="${f2(yb)}" rx="${f2(w / 2)}" ry="${ry}" fill="${COL.deep}" ${e}/>` + R(x0 + 3, y + ry, w - 6, h - 2 * ry, 0, COL.deep) +
      path(`M${f2(x0)} ${f2(y + ry)}V${f2(yb)}`, edge, 6) + path(`M${f2(x0 + w)} ${f2(y + ry)}V${f2(yb)}`, edge, 6) +
      `<ellipse cx="${f2(cx)}" cy="${f2(y + ry)}" rx="${f2(w / 2)}" ry="${ry}" fill="${COL.indigo}" ${e}/>` + T(cx, y + h / 2 + ry * .6 + lz * .34, label, lz, COL.ink, { a: 'middle', w: 700 });
  };
  // Why: a gear (eight teeth on a disc) is the sign of "a running process", and it spins, so the proxy looks alive until it crashes; no logo or character needed.
  const gear = (cx, cy, r, ang, f) => {
    let s = `<g transform="rotate(${f2(ang)} ${f2(cx)} ${f2(cy)})">`;
    for (let i = 0; i < 8; i++) s += `<rect x="${f2(cx - r * .2)}" y="${f2(cy - r)}" width="${f2(r * .4)}" height="${f2(r * .5)}" rx="3" fill="${f}" transform="rotate(${i * 45} ${f2(cx)} ${f2(cy)})"/>`;
    return s + `<circle cx="${f2(cx)}" cy="${f2(cy)}" r="${f2(r * .78)}" fill="${f}"/><circle cx="${f2(cx)}" cy="${f2(cy)}" r="${f2(r * .32)}" fill="${COL.indigo}"/></g>`;
  };
  // Why: a document with a folded corner is "a file" in every beat (the feature file, the config); (x, y) is its top-left, h its height; lines are bars, not text (the 48 px floor).
  const doc = (x, y, h, f, lines = 2) => {
    const w = h * .78, c = h * .26;
    let s = `<path d="M${f2(x)} ${f2(y)}H${f2(x + w - c)}L${f2(x + w)} ${f2(y + c)}V${f2(y + h)}H${f2(x)}Z" fill="${COL.deep}" stroke="${f}" stroke-width="5" stroke-linejoin="round"/>` +
      path(`M${f2(x + w - c)} ${f2(y)}V${f2(y + c)}H${f2(x + w)}`, f, 5);
    for (let i = 0; i < lines; i++) s += R(x + w * .18, y + h * (.42 + .2 * i), w * (i % 2 ? .44 : .64), h * .07, h * .035, f, 'opacity=".75"');
    return s;
  };
  // Why: a padlock drawn from paths (a font may lack the glyph); (cx, cy) is the top edge of the body; open 0 = shut, 1 = the shackle lifts and its right leg lets go.
  const lockIcon = (cx, cy, s, f, open = 0) => {
    const r = s * .32, lift = open * s * .3, yt = cy - s * .3 - lift;
    return path(`M${f2(cx - r)} ${f2(cy)}V${f2(yt)}A${f2(r)} ${f2(r)} 0 0 1 ${f2(cx + r)} ${f2(yt)}V${f2(cy - lift * 1.5)}`, f, Math.max(6, s * .15)) +
      R(cx - s * .5, cy, s, s * .8, s * .14, f) + `<circle cx="${f2(cx)}" cy="${f2(cy + s * .36)}" r="${f2(s * .1)}" fill="${COL.deep}"/>`;
  };
  // Why: a flat cloud (a pill body and two bumps) is the provider in this story; it is shallow (170 px) so the hook above and the cards below both keep their room. (cx, y) is the top of the body's bump; e grows it into an outline.
  const flatCloud = (cx, y, w, f, e = 0) =>
    `<g fill="${f}"><rect x="${f2(cx - w / 2 - e)}" y="${f2(y + 60 - e)}" width="${f2(w + 2 * e)}" height="${f2(110 + 2 * e)}" rx="${55 + e}"/><circle cx="${f2(cx - w * .17)}" cy="${f2(y + 66)}" r="${56 + e}"/><circle cx="${f2(cx + w * .1)}" cy="${f2(y + 56)}" r="${68 + e}"/></g>`;

  // ================================================================ 1. frame 0 and "A big part of the web showed Cloudflare errors for hours."
  // Why: three hook lines (y 388-720) because "1 permission change" cannot be 110 px or more on one line; the size is the largest (up to 118, so the cloud under it keeps a gap of about 20 px) that fits 822 px at weight 600,
  // centred on x 522, and the first cap top is at y 388, just under the two-line series tag (bottom y 374).
  const HOOK = ['1 permission', 'change', 'broke the web'];
  const HK = (() => { let z = 118; while (Math.max(...HOOK.map(l => W(l, z, { w: 600 }))) > 822) z--; return z; })();
  S.draw(t => {
    const ex = P(t, cCloud - .2, .1, ease.o2);   // Why: the hook is gone by "Cloudflare" (1.5 s on screen), so the kinetic CLOUDFLARE can slam in with nothing under it
    if (ex >= 1) return '';
    const y0 = 388 + Math.round(HK * .72), dy = Math.round(HK * .98);
    const s = T(522, y0, HOOK[0], HK, COL.coral, { a: 'middle', w: 600 }) + T(522, y0 + dy, HOOK[1], HK, COL.coral, { a: 'middle', w: 600 }) + T(522, y0 + 2 * dy, HOOK[2], HK, COL.white, { a: 'middle', w: 600 });
    return G(1 - ex, s, { dy: -30 * ex });
  });
  // the hero (frame 0 = the cover): the cloud (y 724-920), a bus and six browser cards (two rows of three, y 958-1348), all at error
  const CLOUD = { cx: 520, y: 748, w: 420 }, COLX = [273, 530, 787], BW = 236, BH = 180, ROWY = [958, 1168];
  const cardX = i => COLX[i % 3] - BW / 2, cardY = i => ROWY[i < 3 ? 0 : 1];
  // one browser card: ok = the healthy flash (periwinkle edge, content bars), otherwise the generic error page (coral edge, "5xx" and "error"); a blink keeps "5xx" alive
  const webCard = (i, t) => {
    const x = cardX(i), y = cardY(i), cx = x + BW / 2, blink = .8 + .2 * Math.sin(t * 7 + i * 1.3);
    return R(x, y, BW, BH, 18, COL.deep, `stroke="${COL.coral}" stroke-width="6"`) + R(x + 3, y + 3, BW - 6, 46, 15, COL.indigo) + R(x + 3, y + 36, BW - 6, 13, 0, COL.indigo) +
      `<circle cx="${x + 27}" cy="${y + 27}" r="7" fill="${COL.grey}"/>` + R(x + 48, y + 18, BW - 72, 18, 9, COL.deep) +
      T(cx, y + 118, '5xx', 72, COL.coral, { a: 'middle', w: 700, op: blink }) + T(cx, y + 166, 'error', 48, COL.ink2, { a: 'middle', w: 600 });
  };
  // Why: the wires to each card (from the cloud down to a bus, along it, and down to the card; the second row hangs below the first) carry coral packets all the time, so frame 0 moves.
  const WIRES = [0, 1, 2, 3, 4, 5].map(i => {
    const cx = COLX[i % 3], pts = [[CLOUD.cx, 918], [CLOUD.cx, 940], [cx, 940], [cx, cardY(i)]];
    if (i >= 3) pts.splice(3, 1, [cx, 1138], [cx, cardY(i)]);
    return K.Path(pts);
  });
  const hero = t => {
    // the shock wave on "errors": every card hits in turn, by its distance from the cloud, and a coral ring runs out of the cloud
    let s = '';
    for (let i = 0; i < 6; i++) { s += WIRES[i].dashed(0, 1, COL.peri, 6, [1, 0]); }
    for (let i = 0; i < 6; i++) { const w = WIRES[i]; for (let q = 0; q < 2; q++) { const [px, py] = w.at(cyc(t, q * .5 + i * .13, 1.1)); s += K.dot(px, py, 9, COL.coral, .95); } }
    for (let i = 0; i < 6; i++) {
      const d = .08 * (Math.abs(i % 3 - 1) + (i < 3 ? 0 : 1)), a = shakeAt(t, cErrors + d, 8), b = shakeAt(t, cHours, 6);
      s += G(1, webCard(i, t), { dx: a[0] + b[0] * (i % 2 ? -1 : 1), dy: a[1] + b[1] }) + pulse(t, cErrors + d, cardX(i), cardY(i), BW, BH, 18, COL.coral);
    }
    const [cx, cy] = shakeAt(t, cCloud, 8), wob = 1 + .018 * Math.sin(t * 6);
    const w2 = P(t, cErrors, .7, ease.o3);
    s += G(1, flatCloud(CLOUD.cx, CLOUD.y, CLOUD.w, COL.coral, 8) + flatCloud(CLOUD.cx, CLOUD.y, CLOUD.w, COL.deep) + T(CLOUD.cx, CLOUD.y + 134, 'CLOUDFLARE', 52, COL.ink, { a: 'middle', w: 700 }), { dx: cx, dy: cy, s: wob, cx: CLOUD.cx, cy: CLOUD.y + 100 });
    if (w2 > 0 && w2 < 1) s += ring(CLOUD.cx, CLOUD.y + 100, 120 + 200 * w2, COL.coral, 8, (1 - w2) * .6);
    // the warning triangle beside the cloud pulses (coral, a white exclamation drawn from a bar and a dot, so no glyph is needed)
    const pw = 1 + .1 * Math.sin(t * 8), wx = 812, wy = 816;
    s += G(1, `<path d="M${wx} ${wy - 62}L${wx + 56} ${wy + 38}H${wx - 56}Z" fill="${COL.coral}" stroke="${COL.coral}" stroke-width="10" stroke-linejoin="round"/>` + R(wx - 6, wy - 22, 12, 38, 6, COL.white) + `<circle cx="${wx}" cy="${wy + 26}" r="7" fill="${COL.white}"/>`, { s: pw, cx: wx, cy: wy });
    return s;
  };
  S.draw(t => { const f = 1 - P(t, cNov - .08, .1, ease.o2); return f < .004 ? '' : G(f, hero(t)); });
  S.draw(t => KIN(t, 'CLOUDFLARE', cCloud, cErrors - .12, COL.white) + KIN(t, 'ERRORS', cErrors, cFor - .12, COL.coral, 150, 10) + KIN(t, 'FOR HOURS', cFor, cNov - .1, COL.coral, 150, 12));
  S.panel('hook + series tag, the cloud wired to six browser cards at 5xx error, then CLOUDFLARE, ERRORS, FOR HOURS', 0, cNov);

  // ================================================================ 2. "November 2025.": the date card
  // Why: the voice says only "November 2025"; Cloudflare's postmortem puts the first failures at 11:20 UTC on 18 Nov, so the day and the time come from the source, not the voice.
  S.draw(t => O.dateCard(t, cNov, cIt, { month: 'NOVEMBER', year: '2025', day: '18', cMonth: cNov, cDay: cNov + .06, cYear: c2025, tag: 'STARTED 11:20 UTC', cTag: c2025 + .7 }));
  S.panel('date card 18 NOVEMBER 2025, STARTED 11:20 UTC', cNov, cIt);

  // ================================================================ 3. "It started with one database permission change."
  // Why: one database (CLICKHOUSE) over one permission card; the lock opens on "permission" and the card's line changes on "change" from what the query sees to what it now also sees (the underlying tables, as the postmortem says).
  const DB = { cx: CX, y: 540, w: 520, h: 330 }, PC = { x: GX, y: 925, w: GW, h: 410 };
  S.draw(t => {
    const a = span(t, cIt, cQuery);
    if (a < .004) return '';
    const kd = pop(t, cIt, .45), kp = pop(t, cStarted, .45), open = pop(t, cPermission, .5), chg = t >= cChange, [sx, sy] = shakeAt(t, cChange, 8);
    let s = G(clamp(kd * 2), cyl(DB.cx, DB.y, DB.w, DB.h, chg ? COL.coral : COL.peri, 'CLICKHOUSE', 56), { s: grow(kd), cx: DB.cx, cy: DB.y + DB.h / 2, dy: 24 * (1 - clamp(kd)), dx: sx });
    // the card: the lock (shut, then open and coral on "permission") and one line that says what the query sees
    const lk = t >= cPermission ? COL.coral : COL.lilac;
    let c = R(PC.x, PC.y, PC.w, PC.h, 26, COL.deep, `stroke="${t >= cPermission ? COL.coral : COL.peri}" stroke-width="6"`);
    c += lockIcon(CX, PC.y + 130, 150, lk, clamp(open));
    const txt = chg ? '+ UNDERLYING TABLES' : 'SEES: TABLES', kc = chg ? pop(t, cChange, .4) : 1;
    c += G(clamp(kc * 2), chip(CX, PC.y + 292, txt, chg ? COL.coral : COL.indigo, chg ? COL.dark : COL.lilac, chg ? COL.white : COL.peri, 52), { s: lerp(chg ? 1.1 : 1, 1, clamp(kc)), cx: CX, cy: PC.y + 336 });
    s += G(clamp(kp * 2), c, { s: grow(kp), cx: CX, cy: PC.y + PC.h / 2, dy: 24 * (1 - clamp(kp)) });
    // the link from the card up to the database: dashes march up it, coral once the permission has changed
    s += path(`M${CX} ${PC.y - 4}V${DB.y + DB.h + 12}`, chg ? COL.coral : COL.peri, 7, `stroke-dasharray="18 14" stroke-dashoffset="${f2(t * 50)}" opacity="${f2(clamp(kp))}"`);
    s += pulse(t, cPermission, PC.x, PC.y, PC.w, PC.h, 26, COL.coral);
    return G(a, s);
  });
  S.draw(t => KIN(t, 'ONE', cOne, cDatabase - .12, COL.white) + KIN(t, 'DATABASE', cDatabase, cPermission - .12, COL.white) + KIN(t, 'PERMISSION', cPermission, cChange - .06, COL.coral, 150, 10) + KIN(t, 'CHANGE', cChange, cQuery - .1, COL.coral, 150, 10));
  S.panel('a database (CLICKHOUSE) over a permission card: the lock opens, the query now also sees the underlying tables', cIt, cQuery);

  // ================================================================ 4. "A query returned every row twice."
  // Why: a results panel with five rows (mono names, a generic stand-in for the feature rows); on "twice" a ghost copy of each row slides in beside it and the count goes from 5 to 10.
  const QP = { x: GX, y: 690, w: GW, h: 645 }, ROWX = [185, 545], ROWW = 330, ROWH = 80, ROWS_Y = [800, 900, 1000, 1100, 1200];
  S.draw(t => {
    const a = span(t, cQuery, cConfig);
    if (a < .004) return '';
    const kq = pop(t, cQuery, .45), kp = pop(t, cQuery + .2, .45), two = t >= cTwice, [sx, sy] = shakeAt(t, cTwice, 8);
    // the query chip and the arrow into the panel (packets run down it)
    let s = appear(t, cQuery, chip(CX, 540, 'QUERY', COL.lilac, COL.dark, COL.white, 56), CX, 590);
    s += G(clamp(kq), path(`M${CX} 646V672`, COL.lilac, 7) + head(CX, 686, 0, 1, COL.lilac, 18) + K.dot(CX, 646 + 40 * cyc(t, cQuery, .5), 9, COL.lilac, .95));
    // the panel: header (RESULT, the row count) and five rows
    let c = R(QP.x, QP.y, QP.w, QP.h, 26, COL.deep, `stroke="${two ? COL.coral : COL.peri}" stroke-width="6"`) + T(QP.x + 34, QP.y + 82, 'RESULT', 52, COL.ink2, { w: 700 });
    const cnt = two ? '10 ROWS' : '5 ROWS', kk = two ? pop(t, cTwice, .4) : 1;
    c += G(1, T(QP.x + QP.w - 34, QP.y + 84, cnt, 60, two ? COL.coral : COL.white, { a: 'end', w: 700 }), { s: two ? lerp(1.12, 1, clamp(kk)) : 1, cx: QP.x + QP.w - 150, cy: QP.y + 66 });
    for (let i = 0; i < 5; i++) {
      const ka = pop(t, cReturned + .06 * i, .4), y = ROWS_Y[i];
      if (ka > .004) c += G(clamp(ka * 2), R(ROWX[0], y, ROWW, ROWH, 16, COL.indigo, `stroke="${COL.peri}" stroke-width="3"`) + T(ROWX[0] + 24, y + 56, 'feature_' + (i + 1), 48, COL.lilac, { w: 600, m: 1 }), { s: grow(ka), cx: ROWX[0] + ROWW / 2, cy: y + 40, dy: 14 * (1 - clamp(ka)) });
      // Why: dashed grey slots wait where the copies will land, so the right half is never bare before "twice" (the next beat's picture is already in place)
      if (!two || t < cTwice + .05 * i) c += R(ROWX[1], y, ROWW, ROWH, 16, 'none', `stroke="${COL.grey}" stroke-width="3" stroke-dasharray="10 9" opacity=".35"`);
      const kg = pop(t, cTwice + .05 * i, .45);
      if (kg > .004) c += G(clamp(kg * 2), R(ROWX[1], y, ROWW, ROWH, 16, COL.indigo, `stroke="${COL.coral}" stroke-width="4" stroke-dasharray="12 9"`) + T(ROWX[1] + 24, y + 56, 'feature_' + (i + 1), 48, COL.coral, { w: 600, m: 1 }), { dx: -150 * (1 - clamp(kg)), s: grow(kg), cx: ROWX[1] + ROWW / 2, cy: y + 40 });
    }
    s += G(clamp(kp * 2), c, { s: grow(kp), cx: CX, cy: QP.y + QP.h / 2, dy: 24 * (1 - clamp(kp)), dx: sx });
    return G(a, s);
  });
  S.draw(t => KIN(t, 'EVERY ROW', cEvery, cTwice - .12, COL.white, 150, 8) + KIN(t, 'TWICE', cTwice, cConfig - .1, COL.coral, 140, 12));
  S.panel('a query result: 5 rows, then every row twice (ghost copies, 10 ROWS)', cQuery, cConfig);

  // ================================================================ 5. "A config file doubled in size, past a hard limit, and Cloudflare's proxy crashed."
  // Why: the file panel (FEATURE FILE and a size bar drawn against a LIMIT 200 line) sits over the proxy, joined by an arrow, so the whole chain is on screen from the first word of the beat
  // and only the file grows and the proxy breaks. The bar is drawn to scale: the limit is at 65 % of the track, the normal file at 40 %, the doubled one at 85 %, so "doubled" really does cross the line.
  const FP = { x: GX, y: 540, w: GW, h: 330 }, TR = { x: 195, y: 752, w: 670, h: 70 }, LIM = TR.x + .65 * TR.w;
  const PX = { x: GX, y: 950, w: GW, h: 380 };
  S.draw(t => {
    const a = span(t, cConfig, cWorse);
    if (a < .004) return '';
    const kf = pop(t, cConfig, .45), kt = pop(t, cFile, .45), kx = pop(t, cConfig + .25, .45), kc = pop(t, cDoubled, .4), over = t >= cLimit, crashed = t >= cCrashed;
    const frac = lerp(.4, .85, P(t, cDoubled, 1.9, ease.io2)), fw = TR.w * frac, [sx, sy] = shakeAt(t, cLimit, 7);
    // the file panel: icon, title, the x2 chip, the limit label, the track with its fill (lilac up to the line, coral beyond it)
    let f = R(FP.x, FP.y, FP.w, FP.h, 26, COL.deep, `stroke="${over ? COL.coral : COL.peri}" stroke-width="6"`) + doc(FP.x + 34, FP.y + 28, 92, over ? COL.coral : COL.lilac, 2) + T(FP.x + 160, FP.y + 100, 'FEATURE FILE', 56, COL.ink, { w: 700 });
    if (kc > .004) f += G(clamp(kc * 2), chip(FP.x + FP.w - 100, FP.y + 40, '×2', COL.coral, COL.dark, COL.white, 56), { s: lerp(1.2, 1, clamp(kc)), cx: FP.x + FP.w - 100, cy: FP.y + 86 });
    f += R(TR.x, TR.y, TR.w, TR.h, TR.h / 2, K.C.sunken) + R(TR.x, TR.y, Math.min(fw, LIM - TR.x), TR.h, TR.h / 2, COL.lilac);
    if (fw > LIM - TR.x) f += R(LIM, TR.y, Math.min(fw - (LIM - TR.x), TR.w), TR.h, Math.min(TR.h / 2, (fw - (LIM - TR.x)) / 2), COL.coral);
    // Why: the limit line is drawn last, over the track, so it is always seen; it reaches above the track to its label
    f += T(LIM, FP.y + 176, 'LIMIT 200', 52, over ? COL.coral : COL.white, { a: 'middle', w: 700 }) + R(LIM - 4, FP.y + 192, 8, 116, 4, over ? COL.coral : COL.white);
    f += pulse(t, cLimit, FP.x, FP.y, FP.w, FP.h, 26, COL.coral);
    let s = G(clamp(kf * 2), f, { s: grow(kf), cx: CX, cy: FP.y + FP.h / 2, dy: 24 * (1 - clamp(kf)), dx: sx });
    // the arrow from the file to the proxy: lilac packets while the file is small, coral ones once it is over the limit
    const ap = K.Path([[CX, FP.y + FP.h + 8], [CX, PX.y - 14]]);
    s += G(clamp(kt), path(`M${CX} ${FP.y + FP.h + 8}V${PX.y - 20}`, over ? COL.coral : COL.peri, 7) + head(CX, PX.y - 6, 0, 1, over ? COL.coral : COL.peri, 18));
    for (let q = 0; q < 2; q++) { const [px, py] = ap.at(cyc(t, q * .35, .7)); s += K.dot(px, py, 9, over ? COL.coral : COL.lilac, clamp(kt)); }
    // the proxy: a box with a spinning gear and RUNNING; on "crashed" it shakes, turns coral and shows a white cross and CRASHED
    const [qx, qy] = shakeAt(t, cCrashed, 14, .7), edge = crashed ? COL.coral : COL.lilac;
    let p = R(PX.x, PX.y, PX.w, PX.h, 26, crashed ? COL.deep : COL.indigo, `stroke="${edge}" stroke-width="6"`) + T(CX, PX.y + 80, 'PROXY', 64, COL.ink, { a: 'middle', w: 700 });
    if (!crashed) p += gear(CX, PX.y + 200, 70, t * 40, COL.lilac);
    else p += `<circle cx="${CX}" cy="${PX.y + 200}" r="76" fill="${COL.coral}"/>` + K.cross(CX, PX.y + 200, 30, COL.white, 14);
    p += T(CX, PX.y + 340, crashed ? 'CRASHED' : 'RUNNING', 56, crashed ? COL.coral : COL.lilac, { a: 'middle', w: 700 });
    const kpx = pop(t, cConfig + .2, .45);
    s += G(clamp(kpx * 2), p, { s: grow(kpx), cx: CX, cy: PX.y + PX.h / 2, dy: 24 * (1 - clamp(kpx)) + qy, dx: qx }) + pulse(t, cProxy, PX.x, PX.y, PX.w, PX.h, 26, COL.coral);
    return G(a, s);
  });
  S.draw(t => KIN(t, 'DOUBLED', cDoubled, cPast - .06, COL.white, 150, 8) + KIN(t, 'HARD LIMIT', cHard, cCfProxy - .06, COL.coral, 150, 10) + KIN(t, 'CRASHED', cCrashed, cWorse - .1, COL.coral, 140, 14));
  S.panel('a feature file (FEATURE FILE, x2) whose size bar passes the LIMIT 200 line, and the proxy that crashes', cConfig, cWorse);

  // ================================================================ 6. "Worse, the file was rebuilt every five minutes, so the network flickered up and down."
  // Why: a 5-minute clock, the rebuilt file (GOOD or BAD) and a network bar. The network and the file flip together; the flips are spread so they land on spoken words
  // ("rebuilt", "minutes", "network", "flickered", "up", "down"), and the strip under the status records every flip as a coloured stripe, so the flicker stays visible after it happens.
  const FLIPS = [[cRebuilt, true], [cMinutes, false], [cNetwork, true], [cFlick, false], [cUp, true], [cDown, false]];
  const NP = { x: GX, y: 900, w: GW, h: 430 }, T0 = cWorse, T1 = cLesson - .1, SX0 = 195, SW = 670;
  const upAt = t => { let up = false; for (const [ft, u] of FLIPS) if (t >= ft) up = u; return up; };
  S.draw(t => {
    const a = span(t, cWorse, cLesson);
    if (a < .004) return '';
    const up = upAt(t), ka = pop(t, cWorse, .45), kn = pop(t, cWorse + .15, .45), col = up ? COL.lilac : COL.coral;
    // the clock: the ring fills between one flip and the next, and a white flash marks each rebuild
    let prev = T0, next = FLIPS[0][0];
    for (let i = 0; i < FLIPS.length; i++) if (t >= FLIPS[i][0]) { prev = FLIPS[i][0]; next = i + 1 < FLIPS.length ? FLIPS[i + 1][0] : T1; }
    const prog = clamp((t - prev) / (next - prev)), rx = 290, ry = 690, rr = 100, c = 2 * Math.PI * rr;
    let k = ring(rx, ry, rr, COL.peri, 14, .35) + `<circle cx="${rx}" cy="${ry}" r="${rr}" fill="none" stroke="${col}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${f2(c * Math.max(prog, .004))} ${f2(c)}" transform="rotate(-90 ${rx} ${ry})"/>` + T(rx, ry + 17, '5 MIN', 48, COL.ink, { a: 'middle', w: 700 });
    // the file card (x 450-905): its state is the same as the network's
    const fx = 450, fw = 455, fy = 565, fh = 250, flip = FLIPS.reduce((m, [ft]) => (t >= ft ? ft : m), -9);
    let fc = R(fx, fy, fw, fh, 24, COL.deep, `stroke="${col}" stroke-width="6"`) + doc(fx + 30, fy + 28, 90, col, 2) + T(fx + 140, fy + 92, 'NEW FILE', 52, COL.ink2, { w: 700 });
    const kb = flip > -9 ? pop(t, flip, .35) : 1;
    fc += G(1, chip(fx + fw / 2, fy + 125, up ? 'GOOD' : 'BAD', up ? COL.lilac : COL.coral, COL.dark, COL.white, 64), { s: flip > -9 ? lerp(1.15, 1, clamp(kb)) : 1, cx: fx + fw / 2, cy: fy + 180 });
    let s = G(clamp(ka * 2), k + fc, { s: grow(ka), cx: CX, cy: 690, dy: 24 * (1 - clamp(ka)) });
    s += pulse(t, flip, fx, fy, fw, fh, 24, COL.white, .5);
    // the arrow from the file to the network
    s += G(clamp(ka), path(`M${CX} 832V884`, col, 7) + head(CX, 896, 0, 1, col, 18));
    // the network panel: the big status, and the strip of every state since the beat began
    const [qx, qy] = shakeAt(t, flip, 7, .4);
    let n = R(NP.x, NP.y, NP.w, NP.h, 26, COL.deep, `stroke="${col}" stroke-width="6"`) + T(NP.x + 34, NP.y + 80, 'NETWORK', 52, COL.ink2, { w: 700 });
    n += T(CX, NP.y + 270, up ? 'UP' : 'DOWN', 170, col, { a: 'middle', w: 700 });
    // strip: one stripe per state, from the beat's start to now (x grows with time)
    const tx = tt => SX0 + SW * clamp((tt - T0) / (T1 - T0));
    n += R(SX0, NP.y + 330, SW, 56, 14, K.C.sunken);
    const times = [T0, ...FLIPS.map(f2_ => f2_[0]), T1], states = [false, ...FLIPS.map(f2_ => f2_[1])];
    for (let i = 0; i < states.length; i++) { const x0 = tx(times[i]), x1 = tx(Math.min(times[i + 1], t)); if (x1 - x0 > 1) n += R(x0, NP.y + 330, x1 - x0, 56, 0, states[i] ? COL.lilac : COL.coral); }
    n += R(SX0 - 3, NP.y + 326, 6, 64, 3, COL.white, `opacity="${f2(.9)}"`).replace(/x="[^"]+"/, `x="${f2(tx(t) - 3)}"`);
    s += G(clamp(kn * 2), n, { s: grow(kn), cx: CX, cy: NP.y + NP.h / 2, dy: 24 * (1 - clamp(kn)), dx: qx });
    return G(a, s);
  });
  S.draw(t => KIN(t, 'WORSE', cWorse, cRebuilt - .12, COL.coral, 150, 10) + KIN(t, 'EVERY 5 MIN', cEvery2, cNetwork - .1, COL.white, 150, 8) + KIN(t, 'FLICKERING', cFlick, cLesson - .1, COL.coral, 150, 10));
  S.panel('a 5-minute rebuild clock, the new file GOOD / BAD, and the NETWORK bar flipping UP / DOWN with a stripe history', cWorse, cLesson);

  // ================================================================ 7. "The lesson? Validate config like code."
  // Why: the config file reaches the proxy only through a lilac gate that checks size, duplicates and limits; a good file passes (chips light up one by one), a bad one is stopped by a coral cross,
  // and the chip CONFIG = CODE lands on "code". The file is a small square packet while it travels, so it never covers the gate's text.
  const GT = { x: GX, y: 760, w: GW, h: 265 }, PR = { x: GX + 100, y: 1092, w: GW - 200, h: 140 };
  const CHK = ['SIZE', 'DUPLICATES', 'LIMITS'], CKZ = 48;
  const CKW = CHK.map(s => W(s, CKZ, { w: 700 }) + 36), CKG = 12, CKTOT = CKW.reduce((a, b) => a + b, 0) + CKG * 2;
  S.draw(t => {
    const a = span(t, cLesson, cEnd);
    if (a < .004) return '';
    const kg = pop(t, cLesson, .45), kf = pop(t, cLesson + .1, .45), kp = pop(t, cLesson + .2, .45), bad = t >= cConfig2 - .05;
    // the file card at the top: CONFIG FILE, and BAD FILE (coral) while the bad one is waiting
    const ftxt = bad && t < cCode + .6 ? 'BAD FILE' : 'CONFIG FILE', fcol = bad && t < cCode + .6 ? COL.coral : COL.lilac;
    let s = appear(t, cLesson + .05, R(CX - 230, 540, 460, 110, 26, COL.deep, `stroke="${fcol}" stroke-width="6"`) + doc(CX - 205, 556, 76, fcol, 2) + T(CX - 100, 612, ftxt, 52, COL.ink, { w: 700 }), CX, 595);
    // the good packet (drawn before the gate, so it slides behind the gate's text and never crosses a letter): leaves the file on "Validate", passes the gate and lands in the proxy
    const gp = P(t, cValidate + .05, .85, ease.io2);
    if (gp > 0 && gp < 1) { const y = lerp(655, 1100, gp); s += R(CX - 26, y - 26, 52, 52, 10, COL.lilac) + R(CX - 14, y - 8, 28, 6, 3, COL.dark) + R(CX - 14, y + 6, 20, 6, 3, COL.dark); }
    // the gate: lilac panel, VALIDATE, and the three checks (lit one by one while the good file passes)
    let g = R(GT.x, GT.y, GT.w, GT.h, 26, COL.lilac) + T(CX, GT.y + 90, 'VALIDATE', 76, COL.dark, { a: 'middle', w: 700 });
    let cx0 = CX - CKTOT / 2;
    for (let i = 0; i < 3; i++) {
      const lit = clamp(pop(t, cValidate + .15 + .2 * i, .35)), w = CKW[i], x = cx0 + w / 2;
      g += R(cx0, GT.y + 135, w, 84, 42, lit > .5 ? COL.indigo : COL.light, `stroke="${COL.indigo}" stroke-width="3"`) + T(x, GT.y + 135 + 58, CHK[i], CKZ, lit > .5 ? COL.lilac : COL.dark, { a: 'middle', w: 700 });
      cx0 += w + CKG;
    }
    s += G(clamp(kg * 2), g, { s: grow(kg), cx: CX, cy: GT.y + GT.h / 2, dy: 24 * (1 - clamp(kg)) });
    // the proxy under the gate (healthy: lilac, a small gear), and CONFIG = CODE
    const kpr = clamp(kp), hitP = pulse(t, cValidate + .85, PR.x, PR.y, PR.w, PR.h, 26, COL.white);
    s += G(clamp(kpr * 2), R(PR.x, PR.y, PR.w, PR.h, 26, COL.indigo, `stroke="${COL.lilac}" stroke-width="6"`) + T(CX - 70, PR.y + 90, 'PROXY', 64, COL.ink, { a: 'middle', w: 700 }) + gear(CX + 120, PR.y + 70, 44, t * 40, COL.lilac), { s: grow(kp), cx: CX, cy: PR.y + PR.h / 2, dy: 24 * (1 - clamp(kp)) }) + hitP;
    // arrows: file to gate, gate to proxy
    s += G(clamp(kf), path(`M${CX} 662V738`, COL.peri, 6) + head(CX, 750, 0, 1, COL.peri, 16) + path(`M${CX} 1033V1072`, COL.peri, 6) + head(CX, 1084, 0, 1, COL.peri, 16));
    // the bad packet: leaves on "like", hits the top of the gate on "code" and is stopped by a coral cross
    const bp = P(t, cLike - .15, .5, ease.o2), stop = t >= cCode - .02;
    if (bad && bp > 0 && !stop) { const y = lerp(655, 720, bp); s += R(CX - 26, y - 26, 52, 52, 10, COL.coral) + K.cross(CX, y, 11, COL.white, 6); }
    if (stop) {
      const kx = pop(t, cCode - .02, .4), [dx, dy] = shakeAt(t, cCode, 8);
      s += G(clamp(kx * 2), `<circle cx="800" cy="${GT.y + 70}" r="48" fill="${COL.coral}"/>` + K.cross(800, GT.y + 70, 18, COL.white, 10), { s: lerp(1.4, 1, clamp(kx)), cx: 800, cy: GT.y + 70, dx, dy });
    }
    // CONFIG = CODE: a dashed grey ghost from the start of the beat (the next picture is already in place), lit lilac on "code"
    const kc = pop(t, cCode, .45), ghost = appear(t, cLesson + .3, R(CX - W('CONFIG = CODE', 52, { w: 600 }) / 2 - 22, 1262, W('CONFIG = CODE', 52, { w: 600 }) + 44, 88, 44, 'none', `stroke="${COL.grey}" stroke-width="4" stroke-dasharray="12 10"`) + T(CX, 1262 + 62, 'CONFIG = CODE', 52, COL.grey, { a: 'middle', w: 600 }), CX, 1306);
    s += t < cCode ? ghost : G(clamp(kc * 2), chip(CX, 1262, 'CONFIG = CODE', COL.indigo, COL.lilac, COL.lilac, 52), { s: lerp(1.15, 1, clamp(kc)), cx: CX, cy: 1306 });
    return G(a, s);
  });
  S.draw(t => KIN(t, 'THE LESSON', cLesson, cValidate - .12, COL.lilac, 150, 8) + KIN(t, 'VALIDATE', cValidate, cConfig2 - .06, COL.white, 150, 8) + KIN(t, 'CONFIG', cConfig2, cLike - .06, COL.white, 150, 8) + KIN(t, 'LIKE CODE', cLike, cEnd - .1, COL.lilac, 150, 10));
  S.panel('the lesson: a VALIDATE gate (size, duplicates, limits) lets a good config through and stops a bad one; CONFIG = CODE', cLesson, cEnd);

  // ================================================================ 8. the finale end card
  // Why: the end card of the series closes the loop: BIGGEST OUTAGES EVER, COMPLETE, a strip of the ten heroes as tiny generic icon tiles (no logos), a small copy of frame 0's hero, the question that
  // drives comments, and the address. It is HTML (like the shared end card), landing word by word, and nothing in it is below 48 px.
  const E = S.mk('', 'inset:0'); E.style.willChange = 'opacity';
  const row = (html, top, extra = '') => S.mk(html, `left:0;width:1080px;top:${top}px;text-align:center;${extra}`, E);
  const wm = row(`<div style="width:76px;height:76px;border-radius:23px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 49px/1 var(--sans)">K</div><span style="font:600 56px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`, 256, 'display:flex;justify-content:center;align-items:center;gap:20px');
  const title = row('<div style="font:700 104px/.98 var(--sans);letter-spacing:-.03em;color:#E8D2FF;white-space:nowrap">BIGGEST<br>OUTAGES EVER</div>', 350);
  const pill = row('<span style="display:inline-block;padding:10px 40px 14px;border-radius:999px;background:#2C3355;border:3px solid #7E86B8;color:#fff;font:700 64px/1 var(--sans);letter-spacing:.04em;white-space:nowrap">10/10 · COMPLETE</span>', 585);
  // the strip of ten tiles: tile 74 px, gap 6 px, centred on x 530 (x 133-927), so it stays out of the right 150 px
  const TILE = 74, TG = 6, STRIPX = CX - (10 * TILE + 9 * TG) / 2, STRIPY = 745;
  // Why: ten generic icons, one per part, drawn in a 46 px box about (0, 0): a crashed laptop, a broken network, a bucket, a falling chart, a database with a cross, an asterisk (the regex),
  // a bolt (the edge network), a gauge (the quota), an empty slot (the DNS record) and a file (the config). No logos, no names: the order alone tells the series.
  const icon = (i, f) => {
    const p = (d, w = 4) => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    switch (i) {
      case 0: return `<rect x="-20" y="-16" width="40" height="28" rx="4" fill="none" stroke="${f}" stroke-width="4"/>` + p('M-8 -8L8 4M8 -8L-8 4') + p('M-24 18H24');
      case 1: return `<circle cx="-15" cy="12" r="6" fill="${f}"/><circle cx="15" cy="12" r="6" fill="${f}"/><circle cx="0" cy="-14" r="6" fill="${f}"/>` + p('M-10 8L-4 -8') + p('M-9 12H-3M3 12H9');
      case 2: return `<ellipse cx="0" cy="-14" rx="19" ry="6" fill="none" stroke="${f}" stroke-width="4"/>` + p('M-19 -14L-13 16Q0 22 13 16L19 -14');
      case 3: return p('M-20 -16L-6 0L2 -8L18 14') + p('M8 14H19V3', 4);
      case 4: return `<ellipse cx="0" cy="-14" rx="16" ry="6" fill="none" stroke="${f}" stroke-width="4"/>` + p('M-16 -14V14Q0 22 16 14V-14') + p('M-8 -2L8 10M8 -2L-8 10', 3);
      case 5: return p('M0 -18V18M-16 -9L16 9M-16 9L16 -9', 5);
      case 6: return `<path d="M4 -22L-14 4H-2L-6 22L14 -6H2Z" fill="${f}"/>`;
      case 7: return p('M-20 12A20 20 0 0 1 20 12') + p('M0 12L10 -6', 5) + `<circle cx="0" cy="12" r="4" fill="${f}"/>`;
      case 8: return `<rect x="-20" y="-9" width="40" height="22" rx="5" fill="none" stroke="${f}" stroke-width="4" stroke-dasharray="7 5"/>` + `<rect x="-5" y="-3" width="4" height="10" rx="2" fill="${f}"/>`;
      default: return `<path d="M-14 -20H4L14 -10V20H-14Z" fill="none" stroke="${f}" stroke-width="4" stroke-linejoin="round"/>` + p('M-7 0H7M-7 9H3', 3);
    }
  };
  const tiles = Array.from({ length: 10 }, (_, i) => {
    const last = i === 9, x = STRIPX + i * (TILE + TG);
    return row(`<svg width="${TILE}" height="${TILE}" viewBox="-37 -37 74 74" style="display:block;margin-left:${x}px"><rect x="-35" y="-35" width="70" height="70" rx="16" fill="${last ? '#E8D2FF' : '#181B2C'}" stroke="${last ? '#FFFFFF' : '#7E86B8'}" stroke-width="3"/>${icon(i, last ? '#16151D' : '#E8D2FF')}</svg>`, STRIPY, 'text-align:left');
  });
  // Why: frame 0's hero returns small (one cloud over a row of six error cards, no text: the 48 px floor), so the last frame loops into frame 0 as the same picture coming back.
  const endHero = (() => {
    let s = `<g transform="translate(540 0) scale(.36) translate(-520 -740)">` + flatCloud(520, 740, 420, COL.coral, 8) + flatCloud(520, 740, 420, COL.deep) + `</g>`;
    for (let i = 0; i < 6; i++) { const x = 296 + i * 82; s += R(x, 84, 74, 62, 10, COL.deep, `stroke="${COL.coral}" stroke-width="4"`) + R(x + 6, 90, 62, 16, 6, COL.indigo) + `<circle cx="${x + 37}" cy="126" r="11" fill="${COL.coral}"/>` + K.cross(x + 37, 126, 5, COL.white, 3); }
    return s;
  })();
  const heroEl = row(`<svg width="1080" height="150" viewBox="0 0 1080 150" style="display:block">${endHero}</svg>`, 870);
  const q1 = row('<div style="font:700 84px/1 var(--sans);letter-spacing:-.03em;color:#fff;white-space:nowrap">Which one next?</div>', 1070);
  const q2 = row('<div style="font:700 84px/1 var(--sans);letter-spacing:-.03em;color:#E8D2FF;white-space:nowrap">Comment 👇</div>', 1180);
  const url = row('<div style="font:600 84px/1 var(--sans);letter-spacing:-.04em;white-space:nowrap">tech.katta.cc</div>', 1320);
  S.each(t => {
    const a = pop(t, cEnd, .5), op = clamp(a * 2);
    E.style.opacity = op.toFixed(3); E.style.visibility = op < .004 ? 'hidden' : 'visible';
    E.style.transform = `scale(${(.94 + .06 * a).toFixed(4)})`; E.style.transformOrigin = '540px 700px';
    // Why: each piece lands on its own spoken words, so the card keeps changing while the voice runs (tiles one by one, the tenth on "ever", the question on its words)
    const at = (el, c, rise = 28) => { const k = pop(t, c, .4); el.style.opacity = clamp(k).toFixed(3); el.style.transform = `translateY(${((1 - k) * rise).toFixed(1)}px)`; };
    at(wm, cEnd); at(title, cEnd + .1); at(pill, cBiggest); at(heroEl, cEnd + .3, 20); at(url, cEnd + .5); at(q1, cWhich); at(q2, cCover);
    tiles.forEach((el, i) => { const c = i < 9 ? cEnd + .2 + .14 * i : cEver; const k = pop(t, c, .4); el.style.opacity = clamp(k).toFixed(3); el.style.transform = `translateY(${((1 - k) * 16).toFixed(1)}px) scale(${(i === 9 ? lerp(1.25, 1, clamp(k)) : 1).toFixed(3)})`; });
    q2.style.transform += ` scale(${(1 + .03 * Math.sin((t - cCover) * 6) * clamp(pop(t, cCover, .4))).toFixed(4)})`;
  });
  S.panel('finale end card: BIGGEST OUTAGES EVER, 10/10 COMPLETE, ten icon tiles, which one next, tech.katta.cc', cEnd, S.TOTAL + 1);
};

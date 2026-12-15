/* Reel 5 of "Biggest outages ever": GitLab, 31 January 2017 (PREPRODUCTION.md is the spec).
   Every time in it is a word cue from audio/reel.words.json. Frame 0 is the hook, fully on (no fade-in): the series tag, "GitLab DELETED its own
   database" (the verb coral) and a hero database cylinder, PRODUCTION DB, already draining (the level and its percentage move from the first frame) with
   data blocks hopping into a trash can. Then: "By accident" (the cylinder hits 0 %); the date card; PRIMARY and SECONDARY with a lagging replication
   arrow and a delete command that aims at the wrong box and snaps to the right one on "wrong"; 300 GB counted up and the blocks of PRIMARY vanishing;
   five backup cards, each getting a cross; a 6-hour-old copy refilling the cylinder (with a gap of lost hours) and a LIVE stream window; the lesson
   (a restored backup gets a check, a never-restored one stays a question mark and ends crossed); the end card.
   Facts only from GitLab's own postmortem (see the PREPRODUCTION table). The engineer is never named, the command is generic ("delete data/") and no
   logo is drawn. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp } = S, { C, T, R, ring, path, W, tag, cross, f2 } = K;
  const O = OUTAGE(S), { COL, pop, wpx, shakeAt, span, cyc, grow, G, rnd, head, check, kinetic } = O;
  // Why: a short alias keeps the long cue list readable; every time in the scene still comes from the voice's word list
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);

  // ================================================================ the cues (the narration is the clock)
  const cDeleted = cue('deleted'), cProduction = cue('production'), cDatabase = cue('database'), cBy = cue('By'), cAccident = cue('accident');     // beat 1
  const cJan = cue('January'), c2017 = cue('2017');                                                                                               // beat 2
  const cLate = cue('Late'), cNight = cue('night'), cFixing = cue('fixing'), cReplication = cue('replication'), cRan = cue('ran'), cDelete = cue('delete'), cWrong = cue('wrong'), cServer = cue('server');   // beat 3
  const cAbout = cue('About'), c300 = cue('300'), cGig = cue('gigabytes'), cGone = cue('gone');                                                    // beat 4
  const cThen = cue('Then'), cBackups = cue('backups'), cFive = cue('five'), cMethods = cue('methods'), cNone = cue('none'), cWorked = cue('worked'), cReliably = cue('reliably');   // beat 5
  const cA = cue('A six-hour-old'), cSix = cue('six-hour-old'), cCopy = cue('copy'), cSaved = cue('saved'), cStreamed = cue('streamed'), cRecovery = cue('recovery'), cLive = cue('live');   // beat 6
  const cThe = cue('The lesson'), cBackup0 = cue('backup', 0), cNever = cue('never'), cRestored = cue('restored'), cIsnt = cue("isn't"), cBackup1 = cue('backup', 1);   // beat 7
  const cEnd = cue("That's part"), cPart = cue('part', 0), cBiggest = cue('biggest'), cEver = cue('ever'), cFollow = cue('Follow');               // end card

  S.capFrom = cJan - .05;                  // Why: the hook is big text and says the first two sentences, so the pill starts with "January 2017"
  S.capHide = [[cEnd - .1, S.TOTAL + 1]];  // Why: the end card is big text that already says the sentence; the pill would repeat it
  O.seriesTag(5, cEnd);                    // Why: "part 5 of 10" from frame 0 to the end card (the PREPRODUCTION series rules)

  // ================================================================ shared geometry
  // Why: every full-width element is at most x 165-915 (750 px), so the 3 % pop-in scale never reaches the right 150 px (x 930)
  const GX = 165, GW = 750;
  // Why: a centred label chip in one call, so every label is measured with the real font and padded 22 px each side (never overflows its tile)
  const chip = (cx, y, s, fill, ink, stroke, z = 48) => tag(cx, y, s, fill, ink, z, { mid: true, stroke });

  // Why: ONE cylinder geometry (a database), used by the hook hero, PRIMARY / SECONDARY, the refill beat and the end-card copy, so the picture
  // that opens the reel is the picture that comes back. ry is 8.5 % of the width: flat enough to read as a drum, deep enough to read as a database.
  const cylG = (cx, top, w, h) => { const rx = w / 2, ry = Math.round(w * .085); return { cx, rx, ry, x0: cx - rx, x1: cx + rx, yT: top + ry, yB: top + h - ry, top, bot: top + h, w, h }; };
  // Why: the shell is drawn from path and ellipse (no clip-path), so the audit, which measures every drawn shape, sees the true outline.
  // o.level (0-1) is the fill height measured against the full body (true to scale: the surface sits at level x body height).
  const cylShell = (g, o = {}) => {
    const { edge = COL.peri, ew = 7, level = 0, fill = COL.peri, fillOp = .55, surf = COL.lilac, dash = '' } = o;
    const body = `M${f2(g.x0)} ${f2(g.yT)}V${f2(g.yB)}A${f2(g.rx)} ${f2(g.ry)} 0 0 0 ${f2(g.x1)} ${f2(g.yB)}V${f2(g.yT)}`;
    let s = `<path d="${body}Z" fill="${COL.deep}"/>`;
    if (level > .005) {
      const yf = g.yB - (g.yB - g.yT) * clamp(level);
      s += `<path d="M${f2(g.x0)} ${f2(yf)}V${f2(g.yB)}A${f2(g.rx)} ${f2(g.ry)} 0 0 0 ${f2(g.x1)} ${f2(g.yB)}V${f2(yf)}Z" fill="${fill}" opacity="${fillOp}"/>`;
      s += `<ellipse cx="${f2(g.cx)}" cy="${f2(yf)}" rx="${f2(g.rx)}" ry="${f2(g.ry)}" fill="${surf}" opacity=".55"/>`;
    }
    s += `<ellipse cx="${f2(g.cx)}" cy="${f2(g.yT)}" rx="${f2(g.rx)}" ry="${f2(g.ry)}" fill="${COL.indigo}" fill-opacity="${level > .995 ? 0 : .9}" stroke="${edge}" stroke-width="${ew}"${dash}/>`;
    s += path(body, edge, ew, dash.trim() ? dash : '');
    return s;
  };
  // Why: a trash can is the "delete" in the hook; drawn from rects and paths (no emoji font), coral outline because it is the problem's drain
  const trash = (x, y, w, h, lid = 0) => {
    let s = R(x + w * .08, y + h * .2, w * .84, h * .8, 14, COL.deep, `stroke="${COL.coral}" stroke-width="6"`);
    for (let i = 0; i < 3; i++) s += path(`M${f2(x + w * (.3 + i * .2))} ${f2(y + h * .36)}V${f2(y + h * .86)}`, COL.coral, 5, 'opacity=".7"');
    s += `<g transform="rotate(${f2(-lid)} ${f2(x + w * .05)} ${f2(y + h * .12)})">` + R(x, y + h * .06, w, h * .12, 6, COL.coral) + R(x + w * .34, y, w * .32, h * .09, 5, COL.coral) + '</g>';
    return s;
  };
  // Why: a data block is the unit of "data" in every beat (the hopping blocks of the hook, the grids of PRIMARY and SECONDARY); one drawing so they match
  const block = (x, y, z, f = COL.peri, op = 1) => R(x, y, z, z, z * .22, f, `opacity="${f2(op)}"`);

  // ================================================================ 1. frame 0 and "An engineer deleted GitLab's production database. By accident."
  // Why: the hero cylinder is 620 px wide (the subject is at least 600 px), at x 170-790 with the trash can at its right (x 810-915)
  const HG = cylG(480, 720, 620, 540);
  // Why: the drain is linear from 62 % at frame 0 to 0 % exactly on "accident", so the cover already shows it emptying and the counter lands with the word
  const heroLevel = t => .62 * (1 - clamp(t / cAccident));
  // Why: the hook is three lines so it reaches 110 px or more (two lines would be 99 px): the size is the largest that fits 780 px (clear of the right 150 px)
  const HK = (() => { let z = 130; while (Math.max(W('deleted its', z, { w: 700 }), W('own database', z, { w: 700 })) > 780) z--; return z; })();
  S.draw(t => {
    const ex = P(t, cBy - .2, .12, ease.o2);
    if (ex >= 1) return '';
    const y0 = 438, dy = Math.round(HK * .98);
    const s = T(540, y0, 'GitLab', HK, COL.white, { a: 'middle', w: 700 }) + T(540, y0 + dy, `<tspan fill="${COL.coral}">deleted</tspan> its`, HK, COL.white, { a: 'middle', w: 700 }) + T(540, y0 + 2 * dy, 'own database', HK, COL.white, { a: 'middle', w: 700 });
    return G(1 - ex, s, { dy: -30 * ex });
  });
  const heroCyl = t => {
    const lv = heroLevel(t), land = t >= cAccident;
    const [sx, sy] = shakeAt(t, cDeleted, 9), [sx2, sy2] = shakeAt(t, cDatabase, 6), [sx3, sy3] = shakeAt(t, cAccident, 10);
    let s = cylShell(HG, { edge: COL.coral, ew: 8, level: lv, fillOp: .6 });
    s += T(HG.cx, 880, 'PRODUCTION DB', 48, COL.lilac, { a: 'middle', w: 700 });
    const bump = land ? 1 + .08 * Math.sin(Math.PI * clamp((t - cAccident) / .4)) : 1;
    s += G(1, T(HG.cx, 1150, Math.round(lv * 100) + '%', 200, COL.coral, { a: 'middle', w: 700, m: 1 }), { s: bump, cx: HG.cx, cy: 1080 });
    // the data blocks hop out of the right wall into the trash can, 0.9 s per hop, six in flight at once while there is data left (none once it is empty)
    if (lv > .02) for (let i = 0; i < 6; i++) {
      const u = cyc(t + i * .15, 0, .9), x0 = HG.x1 - 22, y0 = 800 + 55 * i, x1 = 862, y1 = 1085;
      const bx = lerp(x0, x1, u), by = lerp(y0, y1, u * u) - 90 * Math.sin(Math.PI * u), op = Math.min(1, u * 8) * Math.min(1, (1 - u) * 6);
      s += block(bx - 17, by - 17, 34, COL.peri, op);
    }
    // the can's lid pops open every time a block lands (the same 0.9 s cycle), so the can is alive, not a sticker
    const lidK = lv > .02 ? Math.max(0, Math.sin(Math.PI * cyc(t, 0, .45))) : 0;
    s += trash(810, 1100, 105, 150, 22 * lidK);
    if (t >= cDeleted) { const rk = cyc(t, cDeleted, 1.1), e = 12 * ease.o3(rk); s += R(HG.x0 - e, HG.top - e, HG.w + 2 * e, HG.h + 2 * e, 40 + e, 'none', `stroke="${COL.coral}" stroke-width="5" opacity="${f2((1 - rk) * .55)}"`); }   // Why: the ring grows by at most 12 px, so it stays inside x 802 and 24 px above the pill
    return G(1, s, { dx: sx + sx2 + sx3, dy: sy + sy2 + sy3 });
  };
  S.draw(t => { const fade = 1 - P(t, cJan - .08, .1, ease.o2); return fade < .004 ? '' : G(fade, heroCyl(t)); });
  S.draw(t => kinetic(t, 'BY ACCIDENT', cBy, cJan - .1, 150, COL.white, 520, 10));
  S.panel('hook + series tag, PRODUCTION DB draining into a trash can', 0, cJan);

  // ================================================================ 2. "January 2017.": the date card
  // Why: GitLab's postmortem gives 31 January 2017, late at night. The voice says only "January 2017", so the day 31 slams in mid-"January" (a cue, not a clock time).
  const cDay = cJan + .2, cTag = c2017 + .7;
  S.draw(t => O.dateCard(t, cJan, cLate, { month: 'JANUARY', year: '2017', day: '31', cMonth: cJan, cDay, cYear: c2017, tag: 'LATE AT NIGHT', cTag }));
  // Why: a crescent moon (an arc pair, no emoji font) sits left of the "LATE AT NIGHT" tag, so the night reads without text; it lands with the tag
  const moon = (cx, cy, r, f) => `<path d="M${f2(cx)} ${f2(cy - r)}A${f2(r)} ${f2(r)} 0 0 0 ${f2(cx)} ${f2(cy + r)}A${f2(r * 1.7)} ${f2(r * 1.7)} 0 0 1 ${f2(cx)} ${f2(cy - r)}Z" fill="${f}"/>`;
  S.draw(t => { const a = span(t, cJan, cLate), k = pop(t, cTag, .4); return a * k < .004 ? '' : G(a * clamp(k * 2), moon(262, 1257, 36, COL.lilac), { s: grow(k), cx: 262, cy: 1257 }); });
  S.panel('date card 31 JANUARY 2017, late at night', cJan, cLate);

  // ================================================================ 3. "Late at night, fixing replication, they ran a delete on the wrong server."
  // Why: two boxes, PRIMARY (all the data, the one that serves) and SECONDARY (a copy that fell behind: fewer blocks, dashed outlines for the missing ones, the
  // source says it had fallen behind). A command card at the bottom aims at SECONDARY, then snaps to PRIMARY on "wrong": the whole mistake in one picture.
  const PG = cylG(335, 700, 340, 362), SG = cylG(745, 700, 340, 362), BZ = 54;   // Why: 340 px wide so the 48 px label SECONDARY keeps at least 24 px of padding inside its box
  const blockXY = (g, i) => [g.cx - 123 + (i % 4) * (BZ + 10), 818 + Math.floor(i / 4) * (BZ + 10)];
  const dbBox = (g, label, edge, nFull, shake) => {
    let s = cylShell(g, { edge, ew: 7 }) + T(g.cx, 797, label, 48, COL.ink, { a: 'middle', w: 700 });
    for (let i = 0; i < 12; i++) { const [x, y] = blockXY(g, i); s += i < nFull ? block(x, y, BZ, COL.peri, .9) : R(x, y, BZ, BZ, BZ * .22, 'none', `stroke="${COL.grey}" stroke-width="3" stroke-dasharray="7 7" opacity=".7"`); }
    return G(1, s, { dx: shake[0], dy: shake[1] });
  };
  const AIM = { y0: 1150, y1: 1080 };   // Why: the aim arrow runs from the command card's top edge up to just under the boxes' bottom (y 1062)
  S.draw(t => {
    const a = span(t, cLate, cAbout);
    if (a < .004) return '';
    let s = '';
    const kl = pop(t, cLate, .4), kb = pop(t, cLate + .1, .45), kb2 = pop(t, cLate + .25, .45);
    // the moon and the chip row: LATE AT NIGHT, then FIXING REPLICATION, then (coral) WRONG SERVER; each swap is gone 3 frames before the next pops so two chips never overlap
    s += G(clamp(kl * 2), moon(215, 637, 38, COL.lilac), { s: grow(kl), cx: 215, cy: 637 });
    const sw1 = P(t, cFixing - .12, .08, ease.lin), sw2 = P(t, cWrong - .12, .08, ease.lin);
    const kA = pop(t, cLate, .4), kB = pop(t, cFixing, .4), kC = pop(t, cWrong, .4);
    s += G(clamp(kA * 2) * (1 - sw1), chip(585, 596, 'LATE AT NIGHT', COL.indigo, COL.lilac, COL.lilac), { s: grow(kA), cx: 585, cy: 637 });
    s += G(clamp(kB * 2) * (1 - sw2), chip(585, 596, 'FIXING REPLICATION', COL.indigo, COL.lilac, COL.lilac), { s: grow(kB), cx: 585, cy: 637 });
    s += G(clamp(kC * 2), chip(585, 596, 'WRONG SERVER', COL.coral, COL.dark, COL.coral), { s: grow(kC), cx: 585, cy: 637 });
    // the two boxes: PRIMARY lands on "Late", SECONDARY a beat later; on "wrong" PRIMARY's outline turns coral and it shakes
    const wrongK = t >= cWrong, shk = shakeAt(t, cWrong, 9);
    s += G(clamp(kb * 2), dbBox(PG, 'PRIMARY', wrongK ? COL.coral : COL.peri, 12, wrongK ? shk : [0, 0]), { s: grow(kb), cx: PG.cx, cy: 880, dy: 24 * (1 - clamp(kb)) });
    s += G(clamp(kb2 * 2), dbBox(SG, 'SECONDARY', COL.peri, 8, [0, 0]), { s: grow(kb2), cx: SG.cx, cy: 880, dy: 24 * (1 - clamp(kb2)) });
    // replication: a dashed arrow PRIMARY to SECONDARY whose dashes keep moving but never catch up (SECONDARY stays at 8 of 12), grey (waiting), from "replication"
    const kr = pop(t, cReplication, .4);
    if (kr > .01) s += G(clamp(kr * 2), path(`M${PG.x1 + 10} 880H${SG.x0 - 28}`, COL.grey, 7, `stroke-dasharray="16 14" stroke-dashoffset="${f2(-(t - cReplication) * 40)}"`) + head(SG.x0 - 10, 880, 1, 0, COL.grey, 18));
    // the command card (a generic delete, never a real shell command) on "ran", its aim arrow on "delete": it points at SECONDARY, and on "wrong" snaps across to PRIMARY
    const kc = pop(t, cRan, .4), ka = pop(t, cDelete, .3);
    const caret = Math.floor(t * 2.4) % 2 === 0 ? 1 : 0;
    s += G(clamp(kc * 2), R(GX, 1150, GW, 130, 26, COL.deep, `stroke="${COL.peri}" stroke-width="6"`) + T(GX + 36, 1232, '$', 60, COL.coral, { w: 700, m: 1 }) + T(GX + 96, 1232, 'delete data/', 60, COL.ink, { w: 600, m: 1 }) + R(GX + 96 + W('delete data/', 60, { m: 1 }) + 10, 1190, 22, 50, 4, COL.lilac, `opacity="${caret}"`), { s: grow(kc), cx: 540, cy: 1215, dy: 20 * (1 - clamp(kc)) });
    if (ka > .01) {
      const sn = P(t, cWrong, .14, ease.o2), ax = lerp(SG.cx, PG.cx, sn), [dx, dy] = shakeAt(t, cWrong + .14, 7), col = t >= cWrong ? COL.coral : COL.white;
      s += G(clamp(ka * 2), path(`M${f2(ax)} ${AIM.y0 - 2}V${AIM.y1 + 14}`, col, 9) + head(ax, AIM.y1, 0, -1, col, 26), { dx, dy });
    }
    return G(a, s);
  });
  S.draw(t => kinetic(t, ['LATE AT', 'NIGHT'], cLate, cFixing - .1, 115, COL.lilac, 560, 8) + kinetic(t, ['FIXING', 'REPLICATION'], cFixing, cRan - .1, 115, COL.white, 560, 8) +
    kinetic(t, 'DELETE', cDelete, cWrong - .1, 150, COL.white, 520, 10) + kinetic(t, ['WRONG', 'SERVER'], cWrong, cAbout - .1, 115, COL.coral, 560, 14));
  S.panel('PRIMARY and SECONDARY, lagging replication, delete aimed then snapped to PRIMARY', cLate, cAbout);

  // ================================================================ 4. "About 300 gigabytes, gone."
  // Why: PRIMARY, big, with its 32 data blocks; the counter climbs to 300 and lands just after "300" starts; from "gigabytes" the blocks vanish one by one (accelerating),
  // the last few exactly on "gone". The counter stays on screen, coral, so the number is measured against the empty box.
  const BG = cylG(540, 765, 620, 500), B4 = 50, BGAP = 12;   // Why: 50 px blocks in 8 x 4 keep the whole grid inside the body (above the bottom arc) and below the label
  const vanishAt = i => { const order = (i * 11) % 32, u = order / 31; return lerp(cGig, cGone - .02, Math.pow(u, 1.5) * .94) + (u > .9 ? (u - .9) * 1.2 : 0); };   // Why: a fixed permutation (11 is coprime with 32) scatters the vanish order, the power makes it accelerate, the last blocks go on "gone"
  S.draw(t => {
    const a = span(t, cAbout, cThen);
    if (a < .004) return '';
    const k0 = pop(t, cAbout, .4), landed = t >= c300 + .1;
    const val = Math.round(300 * P(t, cAbout, c300 + .1 - cAbout, ease.o2));
    const bump = landed ? 1 + .08 * Math.sin(Math.PI * clamp((t - c300 - .1) / .4)) : 1, [sx, sy] = shakeAt(t, c300 + .1, 8);
    let s = '';
    // the big number: 200 px, counts up from "About", lands as "300" is said; " GB" arrives on "gigabytes"
    const nW = W('300', 200, { w: 700, m: 1 }), gW = W('GB', 110, { w: 700, m: 1 }), tot = nW + 28 + gW, x0 = 540 - tot / 2, kg = pop(t, cGig, .4);
    s += G(clamp(k0 * 2), G(1, T(x0, 700, String(val), 200, landed ? COL.coral : COL.white, { w: 700, m: 1 }) + G(clamp(kg * 2), T(x0 + nW + 28, 700, 'GB', 110, COL.coral, { w: 700, m: 1 }), { s: grow(kg), cx: x0 + nW + 120, cy: 660 }), { s: bump, cx: 540, cy: 620, dx: sx, dy: sy }), { s: grow(k0), cx: 540, cy: 620 });
    // PRIMARY with its blocks
    const [bx, by] = shakeAt(t, cGone, 12);
    let c = cylShell(BG, { edge: COL.coral, ew: 8 }) + T(BG.cx, 932, 'PRIMARY', 48, COL.ink, { a: 'middle', w: 700 });
    const gx = BG.cx - (8 * B4 + 7 * BGAP) / 2;
    for (let i = 0; i < 32; i++) {
      const x = gx + (i % 8) * (B4 + BGAP), y = 962 + Math.floor(i / 8) * (B4 + BGAP), tv = vanishAt(i), u = (t - tv) / .22;
      if (u < 0) c += block(x, y, B4, COL.peri, .9);
      else if (u < 1) c += block(x - 8 * u, y - 8 * u, B4 + 16 * u, COL.coral, 1 - u);                      // Why: a block flashes coral and grows 8 px while it fades, so deleting reads as the data being torn out
      else c += R(x, y, B4, B4, B4 * .22, 'none', `stroke="${COL.grey}" stroke-width="3" stroke-dasharray="7 7" opacity=".55"`);   // the hole it leaves: the empty slot stays visible
    }
    if (t >= cGone) { const rk = cyc(t, cGone, 1.0), e = 12 * ease.o3(rk); c += R(BG.x0 - e, BG.top - e, BG.w + 2 * e, BG.h + 2 * e, 40 + e, 'none', `stroke="${COL.coral}" stroke-width="5" opacity="${f2((1 - rk) * .6)}"`); }   // Why: stays inside x 802 and above y 1307 (the box ends y 1265)
    const kb = pop(t, cAbout + .1, .45);
    s += G(clamp(kb * 2), G(1, c, { dx: bx, dy: by }), { s: grow(kb), cx: 540, cy: 1015, dy: 24 * (1 - clamp(kb)) });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'GONE', cGone, cThen - .1, 165, COL.coral, 520, 14));
  S.panel('PRIMARY: counter 300 GB, the blocks vanish, gone', cAbout, cThen);

  // ================================================================ 5. "Then the backups: five methods, and none worked reliably."
  // Why: five backup cards in a column, one fact per card; empty slots land on "backups", fill one by one from "five", and every card gets a coral disc with a white cross
  // from "reliably" (a failure is a cross, never a green tick that does not exist). The labels are generic method types (dump, snapshot, replica, offsite, archive).
  const BK = [['1', 'DUMP'], ['2', 'SNAPSHOT'], ['3', 'REPLICA'], ['4', 'OFFSITE COPY'], ['5', 'ARCHIVE']], RY = i => 700 + i * 100, RH = 88;
  S.draw(t => {
    const a = span(t, cThen, cA);
    if (a < .004) return '';
    let s = '';
    const k1 = pop(t, cBackups, .4), sw = P(t, cFive - .12, .08, ease.lin), k2 = pop(t, cFive, .4);
    s += G(clamp(k1 * 2) * (1 - sw), chip(540, 596, 'BACKUPS', COL.indigo, COL.lilac, COL.lilac), { s: grow(k1), cx: 540, cy: 637, dy: 16 * (1 - clamp(k1)) });
    s += G(clamp(k2 * 2), chip(540, 596, '5 METHODS', COL.indigo, COL.lilac, COL.lilac), { s: grow(k2), cx: 540, cy: 637, dy: 16 * (1 - clamp(k2)) });
    BK.forEach(([n, name], i) => {
      const ks = pop(t, cBackups + .09 * i, .4), kf = pop(t, cFive + .17 * i, .35), tx = cReliably + .1 * i, kx = pop(t, tx, .3), dead = t >= tx, [dx, dy] = shakeAt(t, tx, 6);
      const y = RY(i);
      // Why: an empty slot already shows its number in grey, so the column is never a bare outline while the voice says "backups"
      let r = (kf > .01 ? '' : T(GX + 34, y + 60, n, 48, COL.ink2, { w: 700 })) + R(GX, y, GW, RH, 22, kf > .01 ? COL.deep : 'none', `stroke="${dead ? COL.coral : kf > .01 ? COL.peri : COL.grey}" stroke-width="${dead ? 7 : kf > .01 ? 6 : 4}"${kf > .01 ? '' : ' stroke-dasharray="12 10"'}`);
      if (kf > .01) r = G(clamp(kf * 2), r + T(GX + 34, y + 60, n, 48, COL.lilac, { w: 700 }) + T(GX + 92, y + 60, name, 48, COL.ink, { w: 700 }) + (dead ? '' : `<circle cx="${GX + GW - 58}" cy="${y + RH / 2}" r="22" fill="none" stroke="${COL.grey}" stroke-width="5" stroke-dasharray="6 7"/>`), { s: grow(kf), cx: 540, cy: y + RH / 2 });
      if (dead) r += G(clamp(kx * 2), `<circle cx="${GX + GW - 58}" cy="${y + RH / 2}" r="30" fill="${COL.coral}"/>` + cross(GX + GW - 58, y + RH / 2, 12, '#fff', 8), { s: grow(kx), cx: GX + GW - 58, cy: y + RH / 2 });
      s += G(clamp(ks * 2), r, { s: grow(ks), cx: 540, cy: y + RH / 2, dy: 18 * (1 - clamp(ks)) + dy, dx });
    });
    const kz = pop(t, cNone, .4);
    s += G(clamp(kz * 2), chip(540, 1215, 'WORKING: 0 OF 5', COL.indigo, COL.coral, COL.coral), { s: grow(kz), cx: 540, cy: 1256, dy: 12 * (1 - clamp(kz)) });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'BACKUPS', cBackups, cFive - .1, 150, COL.white, 520, 8) + kinetic(t, ['FIVE', 'METHODS'], cFive, cNone - .1, 115, COL.lilac, 560, 8) + kinetic(t, '0 OF 5', cNone, cA - .1, 165, COL.coral, 520, 12));
  S.panel('five backup cards, each crossed, 0 of 5 working', cThen, cA);

  // ================================================================ 6. "A six-hour-old copy saved them, and they streamed the recovery live."
  // Why: the empty cylinder (the hook's hero, now empty) is refilled from a lilac COPY card that is 6 h old (a clock sweeps six hours on "six-hour-old"); the fill stops at 76 %, and the
  // hatched gap at the top is the six hours of data that were lost. On "streamed" a LIVE window takes the card's slot at the top.
  const RG = cylG(540, 745, 560, 515), REFILL = .76;
  const cardY = 596, cardH = 110;
  S.draw(t => {
    const a = span(t, cA, cThe);
    if (a < .004) return '';
    const k0 = pop(t, cA, .45);
    const lv = REFILL * P(t, cSaved + .1, 1.0, ease.o2), healed = t >= cSaved + .1;
    let s = cylShell(RG, { edge: healed ? COL.lilac : COL.coral, ew: 8, level: lv, fillOp: .7 });
    s += T(RG.cx, 1110, 'PRODUCTION DB', 48, COL.white, { a: 'middle', w: 700 });
    // the gap of lost hours: hatched coral band between the fill surface and the opening, with its label inside, once the refill is done
    const kg = pop(t, cSaved + 1.0, .4), yf = RG.yB - (RG.yB - RG.yT) * REFILL;
    if (kg > .01) {
      let gp = '';
      for (let i = 0; i < 9; i++) { const hx = RG.x0 + 30 + i * 62; gp += path(`M${f2(hx)} ${f2(yf - 4)}l30 -${f2(yf - RG.yT - 40)}`, COL.coral, 4, 'opacity=".28"'); }
      gp += chip(RG.cx, 804, '6 H LOST', COL.indigo, COL.coral, COL.coral);
      s += G(clamp(kg * 2), gp, { s: grow(kg), cx: RG.cx, cy: 845 });
    }
    if (healed) { const rk = clamp((t - cSaved - 1.1) / .5); if (rk < 1) s += R(RG.x0 - 12 * rk, RG.top - 12 * rk, RG.w + 24 * rk, RG.h + 24 * rk, 40 + 12 * rk, 'none', `stroke="${COL.lilac}" stroke-width="5" opacity="${f2((1 - rk) * .6)}"`); }
    // the 6-hour-old COPY card (its clock sweeps six hours on "six-hour-old"; "COPY" lands on "copy"), then it dives into the cylinder on "saved"
    const kc = pop(t, cSix, .45), kt = pop(t, cCopy, .35), dive = P(t, cSaved, .4, ease.io2);
    const cw = W('COPY · ', 48, { w: 700 }) + W('6 H OLD', 48, { w: 700 }), cx0 = 540 - cw / 2 + 62, ang = Math.PI * P(t, cSix, cCopy - cSix - .08, ease.io2);   // Why: six of twelve hours is half a turn
    let card = R(GX, cardY, GW, cardH, 26, COL.lilac) + `<circle cx="${GX + 82}" cy="${cardY + cardH / 2}" r="44" fill="${COL.dark}" opacity=".12"/>` + ring(GX + 82, cardY + cardH / 2, 44, COL.dark, 6);
    for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2; card += path(`M${f2(GX + 82 + Math.sin(q) * 33)} ${f2(cardY + cardH / 2 - Math.cos(q) * 33)}L${f2(GX + 82 + Math.sin(q) * 40)} ${f2(cardY + cardH / 2 - Math.cos(q) * 40)}`, COL.dark, 4); }
    card += path(`M${GX + 82} ${cardY + cardH / 2}L${f2(GX + 82 + Math.sin(ang) * 30)} ${f2(cardY + cardH / 2 - Math.cos(ang) * 30)}`, COL.dark, 6);
    card += G(clamp(kt * 2), T(cx0, cardY + 72, 'COPY · ', 48, COL.dark, { w: 700 }), { s: grow(kt), cx: cx0 + 60, cy: cardY + 55 }) + T(cx0 + W('COPY · ', 48, { w: 700 }), cardY + 72, '6 H OLD', 48, COL.dark, { w: 700 });
    const cardOp = clamp(kc * 2) * (1 - clamp((dive - .55) / .45));
    s += G(cardOp, card, { s: grow(kc) * lerp(1, .78, dive), cx: 540, cy: cardY + cardH / 2, dy: 18 * (1 - clamp(kc)) + (840 - (cardY + cardH / 2)) * dive });   // Why: the card only shrinks to 78 % (its 48 px text never becomes tiny) and is gone before it reaches the fill
    // the LIVE stream window takes the card's slot on "streamed": a LIVE badge with a dot that blinks, and log lines that scroll (a recovery being watched)
    const kw = pop(t, cStreamed, .45), blink = .55 + .45 * Math.sin((t - cStreamed) * 7), bump = t >= cLive ? 1 + .06 * Math.sin(Math.PI * clamp((t - cLive) / .4)) : 1;
    if (kw > .01) {
      let wv = R(GX, cardY, GW, cardH, 26, COL.deep, `stroke="${COL.peri}" stroke-width="6"`) + G(1, R(GX + 26, cardY + 24, 190, 62, 31, COL.lilac) + `<circle cx="${GX + 64}" cy="${cardY + 55}" r="11" fill="#fff" opacity="${f2(blink)}"/>` + T(GX + 92, cardY + 71, 'LIVE', 48, COL.dark, { w: 700 }), { s: bump, cx: GX + 120, cy: cardY + 55 });
      const q = Math.floor(t * 5);
      for (let i = 0; i < 3; i++) wv += R(GX + 250, cardY + 20 + i * 28, 90 + 400 * rnd(q + i * 7), 14, 7, COL.lilac, `opacity="${i === 0 ? .85 : .5}"`);
      s += G(clamp(kw * 2), wv, { s: grow(kw), cx: 540, cy: cardY + cardH / 2, dy: 18 * (1 - clamp(kw)) });
    }
    return G(a, s, { s: grow(k0), cx: 540, cy: 1000 });
  });
  S.draw(t => kinetic(t, ['6 HOURS', 'OLD'], cSix, cCopy - .05, 115, COL.lilac, 560, 8) + kinetic(t, 'SAVED', cSaved, cStreamed - .1, 165, COL.white, 520, 12) + kinetic(t, 'STREAMED', cStreamed, cLive - .1, 150, COL.white, 520, 8) + kinetic(t, 'LIVE', cLive, cThe - .1, 165, COL.lilac, 520, 10));
  S.panel('a 6-hour-old copy refills the cylinder, gap of 6 h lost, LIVE stream window', cA, cThe);

  // ================================================================ 7. "The lesson? A backup you've never restored isn't a backup."
  // Why: two lanes, one fact each. Both start as a BACKUP card; "never" gives the top lane a grey "?" UNTESTED; "restored" runs a RESTORE TEST and gives the bottom lane a white check;
  // on "isn't" the top lane turns coral and on "backup" its "?" becomes a cross: the sentence, drawn.
  const LN = [{ y: 710, h: 240 }, { y: 990, h: 240 }], LC = { x: GX, w: 300 }, LT = { x: 515, w: 400 };
  const miniDb = (cx, y, f) => { const g = cylG(cx, y, 100, 98); return cylShell(g, { edge: f, ew: 6, level: .5, fillOp: .6 }); };
  S.draw(t => {
    const a = span(t, cThe, cEnd);
    if (a < .004) return '';
    let s = '';
    const kh = pop(t, cRestored, .4);
    s += G(clamp(kh * 2), chip(540, 596, 'RESTORE TEST', COL.indigo, COL.lilac, COL.lilac), { s: grow(kh), cx: 540, cy: 637, dy: 16 * (1 - clamp(kh)) });
    // top lane: never restored. Bottom lane: restored, and it works.
    const bad = t >= cIsnt, [dx, dy] = shakeAt(t, cIsnt, 9), crossed = t >= cBackup1;
    LN.forEach((L, li) => {
      const kc = pop(t, cThe + .15 + .15 * li, .45), top = li === 0;
      const edge = top ? (bad ? COL.coral : COL.grey) : COL.lilac;
      let c = R(LC.x, L.y, LC.w, L.h, 26, COL.deep, `stroke="${edge}" stroke-width="${top && !bad ? 5 : 8}"${top && !bad ? ' stroke-dasharray="14 10"' : ''}`) + miniDb(LC.x + LC.w / 2, L.y + 28, edge) + T(LC.x + LC.w / 2, L.y + 196, 'BACKUP', 48, COL.ink, { a: 'middle', w: 700 });
      let r = G(clamp(kc * 2), c, { s: grow(kc), cx: LC.x + LC.w / 2, cy: L.y + L.h / 2, dy: 24 * (1 - clamp(kc)) + (top ? dy : 0), dx: top ? dx : 0 });
      // the result tile and the arrow into it
      const kT = top ? pop(t, cNever, .4) : pop(t, cRestored + .4, .45), cx = LT.x + LT.w / 2;
      // Why: before its fact lands, each lane already shows an empty dashed tile and its arrow, so the right half is never bare while the voice says "The lesson"
      if (kT <= .01) r += G(clamp(kc * 2), R(LT.x, L.y, LT.w, L.h, 26, 'none', `stroke="${COL.grey}" stroke-width="4" stroke-dasharray="14 10" opacity=".6"`) + path(`M${LC.x + LC.w + 14} ${L.y + L.h / 2}H${LT.x - 12}`, COL.grey, 5, 'opacity=".6"'), { s: grow(kc), cx: 540, cy: L.y + L.h / 2 });
      if (kT > .01) {
        const col = top ? (bad ? COL.coral : COL.grey) : COL.lilac;
        let tl = R(LT.x, L.y, LT.w, L.h, 26, top ? COL.deep : COL.indigo, `stroke="${col}" stroke-width="${top ? (bad ? 8 : 5) : 8}"${top && !bad ? ' stroke-dasharray="14 10"' : ''}`) + path(`M${LC.x + LC.w + 14} ${L.y + L.h / 2}H${LT.x - 12}`, col, 6) + head(LT.x - 8, L.y + L.h / 2, 1, 0, col, 18);
        if (top) {
          tl += crossed ? `<circle cx="${cx}" cy="${L.y + 90}" r="52" fill="${COL.coral}"/>` + cross(cx, L.y + 90, 20, '#fff', 11) + T(cx, L.y + 196, 'NOT A BACKUP', 48, COL.coral, { a: 'middle', w: 700 }) : T(cx, L.y + 130, '?', 150, COL.ink2, { a: 'middle', w: 700 }) + T(cx, L.y + 196, 'UNTESTED', 48, COL.ink2, { a: 'middle', w: 700 });
        } else tl += check(cx, L.y + 90, 50, COL.white, 14) + T(cx, L.y + 196, 'RESTORED', 48, COL.lilac, { a: 'middle', w: 700 });
        r += G(clamp(kT * 2), tl, { s: grow(kT), cx, cy: L.y + L.h / 2, dx: top ? dx : 0, dy: top ? dy : 0 });
      }
      // the restore test runs down the bottom lane: a lilac packet runs along the arrow on "restored"
      if (!top && t >= cRestored && t < cRestored + .45) { const u = (t - cRestored) / .45, px = lerp(LC.x + LC.w + 14, LT.x - 12, ease.io2(u)); r += `<circle cx="${f2(px)}" cy="${L.y + L.h / 2}" r="14" fill="#fff"/>`; }
      s += r;
    });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'THE LESSON', cThe, cBackup0 - .08, 150, COL.lilac, 520, 8) + kinetic(t, ['NEVER', 'RESTORED'], cNever, cIsnt - .05, 115, COL.white, 560, 8) + kinetic(t, ['NOT A', 'BACKUP'], cIsnt, cEnd - .1, 115, COL.coral, 560, 12));
  S.panel('the lesson: a restored backup gets a check, a never-restored one stays untested', cThe, cEnd);

  // ================================================================ 8. end card (the component of reels 1 to 4: same card, part 5/10, teaser for part 6)
  // Why: frame 0's hero returns small (the coral cylinder, part drained, and its trash can), so the loop from the last frame to frame 0 reads as the same picture coming back.
  // It is drawn in the end card's 1080 x 150 box, so the coordinates are local to that box; it has no text (the 48 px floor).
  const endHero = (() => {
    const g = cylG(500, 6, 150, 138);
    return cylShell(g, { edge: COL.coral, ew: 6, level: .32, fillOp: .6 }) + trash(600, 36, 80, 108, 0);
  })();
  O.endCard({ hero: endHero, part: 5, next: ['<span style="color:#E8D2FF">Next:</span> one regex took', 'down Cloudflare'], followText: 'Follow for part 6', cEnd, cPart: cPart - .1, cNext: cBiggest, cUrl: cEver, cFollow });
  S.panel('end card: series, part 5/10, next, follow', cEnd, S.TOTAL + 1);
};

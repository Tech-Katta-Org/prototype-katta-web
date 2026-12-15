/* Reel 7 of "Biggest outages ever": Fastly, 8 June 2021 (PREPRODUCTION.md is the spec).
   Every time in it is a word cue from audio/reel.words.json. Frame 0 is the hook, fully on (no fade-in): the series tag, "1 setting broke the web" ("1 setting"
   coral), and as the hero three browser cards (Reddit, Amazon, GOV.UK as plain text) showing 503 errors, wired by coral lines down to one node, FASTLY, glowing coral.
   Then: the date card (8 JUN 2021, 09:47 UTC); the three sites behind one CDN band with users on the other side; a calendar strip (12 MAY to 8 JUN) and a bug that
   slides into the CDN's code box and sleeps there; one customer's setting flipping, stamped VALID, whose pulse wakes the bug; a grid of 20 edge nodes of which 17 (85 %)
   turn coral; two timers (detected in 1 min, most fixed in 49 min) while the nodes turn healthy again (19 of 20, 95 %); the lesson (one CDN is one point of failure,
   a second CDN beside it is failover); the end card.
   Facts only from Fastly's own summary of the 8 June 2021 outage (see the PREPRODUCTION table). The sites are plain text on generic browser cards (reported, not in
   Fastly's post), no logo is drawn, the 20 edge nodes are a stand-in for the network (17 of 20 = 85 %). */
SCENES.reel = S => {
  const { P, ease, lerp, clamp } = S, { T, R, ring, path, W, tag, f2 } = K;
  const O = OUTAGE(S), { COL, pop, shakeAt, span, cyc, grow, G, check, kinetic, person } = O;
  // Why: a short alias keeps the long cue list readable; every time in the scene still comes from the voice's word list
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);

  // ================================================================ the cues (the narration is the clock)
  const cReddit = cue('Reddit'), cAmazon = cue('Amazon'), cUK = cue('UK'), cWent = cue('went'), cSame = cue('same');                          // beat 1
  const cJune = cue('June'), c2021 = cue('2021');                                                                                          // beat 2
  const cThey = cue('They'), cAll = cue('all'), cBehind = cue('behind'), cCDN = cue('CDN'), cFastly = cue('Fastly', 0);                      // beat 3
  const cAMonth = cue('A month'), cMonth = cue('month'), cHidden = cue('hidden'), cBug = cue('bug'), cShipped = cue('shipped');              // beat 4
  const cThen = cue('Then'), cOneC = cue('one customer'), cChanged = cue('changed'), cSetting = cue('setting'), cPerfectly = cue('perfectly'), cValid = cue('valid');   // beat 5
  const c85 = cue('85%'), cReturning = cue('returning'), cErrors = cue('errors');                                                          // beat 6
  const cSpotted = cue('spotted'), cOneMin = cue('one minute'), cMinute = cue('minute'), cFixed = cue('fixed'), c49 = cue('49');             // beat 7
  const cLesson = cue('The lesson'), cProvider = cue('One provider'), cPoint = cue('point of'), cOf = cue('of failure'), cFailure = cue('failure');   // beat 8
  const cEnd = cue("That's part"), cPart = cue('part', 0), cBiggest = cue('biggest'), cEver = cue('ever'), cFollow = cue('Follow');          // end card

  S.capFrom = cWent - .05;                 // Why: the hook is big text and holds the first 3 s with no pill; the pill starts with "went down"
  S.capHide = [[cEnd - .1, S.TOTAL + 1]];  // Why: the end card is big text that already says the sentence; the pill would repeat it
  O.seriesTag(7, cEnd);                    // Why: "part 7 of 10" from frame 0 to the end card (the PREPRODUCTION series rules)

  // ================================================================ shared geometry and parts
  // Why: every full-width element is at most x 165-915 (750 px), so the 3 % pop-in scale never reaches the right 150 px (x 930)
  const GX = 165, GW = 750;
  // Why: three site cards across the 750 px width (236 wide, 21 gap) are the one layout of the sites in every beat, so the eye keeps them
  const HC = [283, 540, 797], HW = 236;
  // Why: a centred label chip in one call, so every label is measured with the real font and padded 22 px each side (never overflows its tile)
  const chip = (cx, y, s, fill, ink, stroke, z = 48) => tag(cx, y, s, fill, ink, z, { mid: true, stroke });
  // Why: one generic browser card for every site (header with its name as plain text, no logo): err shows the big 503 of the outage, else two placeholder bars.
  // Heights: 214 px for the error card (fits "503" at 84 px and "error" at 48 px), 160 px for the healthy one.
  const siteCard = (cx, y, w, h, name, err) => {
    const x0 = cx - w / 2, hh = 68;
    let s = R(x0, y, w, h, 20, COL.deep, `stroke="${err ? COL.coral : COL.peri}" stroke-width="6"`);
    s += R(x0 + 3, y + 3, w - 6, hh, 17, COL.indigo) + R(x0 + 3, y + hh - 14, w - 6, 17, 0, COL.indigo);   // header bar: the lower patch squares its bottom corners
    s += T(cx, y + 52, name, 48, COL.ink2, { a: 'middle', w: 700 });
    if (err) s += T(cx, y + hh + 70, '503', 84, COL.coral, { a: 'middle', w: 700 }) + T(cx, y + hh + 114, 'error', 48, COL.ink2, { a: 'middle', w: 600 });
    else s += R(x0 + 24, y + hh + 20, w - 48, 16, 8, COL.peri, 'opacity=".55"') + R(x0 + 24, y + hh + 48, (w - 48) * .6, 16, 8, COL.lilac, 'opacity=".5"');
    return s;
  };
  // Why: ONE node drawing (the CDN) for the hero, the lesson and both ends, so "the one shared thing" is the same object everywhere.
  const node = (cx, y, w, h, label, z, edge, fillc = COL.indigo, e = '') => R(cx - w / 2, y, w, h, 22, fillc, `stroke="${edge}" stroke-width="6" ${e}`) + T(cx, y + h / 2 + z * .34, label, z, COL.ink, { a: 'middle', w: 700 });
  // Why: the bug is drawn from a body, a head, six legs and two feelers in ONE colour, so it can be grey while it sleeps and coral when it is triggered.
  const bug = (cx, cy, z, f) => {
    let s = `<ellipse cx="${f2(cx)}" cy="${f2(cy + z * .12)}" rx="${f2(z * .34)}" ry="${f2(z * .44)}" fill="${f}"/><circle cx="${f2(cx)}" cy="${f2(cy - z * .4)}" r="${f2(z * .19)}" fill="${f}"/>`;
    for (const sd of [-1, 1]) {
      for (let i = 0; i < 3; i++) { const y = cy - z * .06 + i * z * .2; s += path(`M${f2(cx + sd * z * .28)} ${f2(y)}L${f2(cx + sd * z * .6)} ${f2(y + (i - 1) * z * .13)}`, f, Math.max(4, z * .07)); }
      s += path(`M${f2(cx + sd * z * .07)} ${f2(cy - z * .54)}L${f2(cx + sd * z * .2)} ${f2(cy - z * .74)}`, f, Math.max(4, z * .06));
    }
    return s;
  };
  // Why: a cursor arrow is how a customer "changes" a setting on screen; a path (not a glyph) because the font may lack the arrow.
  const cursor = (x, y) => `<path d="M${f2(x)} ${f2(y)}L${f2(x)} ${f2(y + 40)}L${f2(x + 10)} ${f2(y + 31)}L${f2(x + 19)} ${f2(y + 50)}L${f2(x + 27)} ${f2(y + 46)}L${f2(x + 18)} ${f2(y + 28)}L${f2(x + 31)} ${f2(y + 27)}Z" fill="${COL.white}" stroke="${COL.deep}" stroke-width="3" stroke-linejoin="round"/>`;
  // Why: the same card geometry as the hero, 4 times smaller, so the end card's picture is frame 0 coming back (a clean loop). No text: the 48 px floor.
  const endHero = (() => {
    let s = '';
    [400, 540, 680].forEach(x => { s += path(`M${x} 62L${f2(540 + (x - 540) * .32)} 104`, COL.coral, 4) + R(x - 50, 4, 100, 58, 10, COL.deep, `stroke="${COL.coral}" stroke-width="4"`) + R(x - 34, 20, 68, 12, 6, COL.coral, 'opacity=".85"') + R(x - 34, 40, 40, 10, 5, COL.peri, 'opacity=".5"'); });
    return s + R(430, 104, 220, 42, 12, COL.indigo, `stroke="${COL.coral}" stroke-width="5"`) + R(466, 120, 148, 10, 5, COL.ink, 'opacity=".85"');
  })();

  // ================================================================ 1. frame 0 and "Reddit, Amazon and the UK government's website went down at the same moment."
  // Why: the hook is three lines so it reaches 110 px or more: the size is the largest (up to 140) that fits 780 px, clear of the right 150 px
  const HK = (() => { let z = 140; while (Math.max(W('1 setting', z, { w: 700 }), W('broke', z, { w: 700 }), W('the web', z, { w: 700 })) > 780) z--; return z; })();
  S.draw(t => {
    const ex = P(t, cWent - .12, .1, ease.o2);   // Why: the hook is gone by "went", so "DOWN" can slam in on that word with nothing under it
    if (ex >= 1) return '';
    const y0 = 452, dy = Math.round(HK * .98);
    const s = T(540, y0, '1 setting', HK, COL.coral, { a: 'middle', w: 700 }) + T(540, y0 + dy, 'broke', HK, COL.white, { a: 'middle', w: 700 }) + T(540, y0 + 2 * dy, 'the web', HK, COL.white, { a: 'middle', w: 700 });
    return G(1 - ex, s, { dy: -30 * ex });
  });
  // the hero (frame 0 = the cover): three cards already at 503, coral lines to the one node, FASTLY, glowing coral; every card gets a hit on its name, all three on "same moment"
  const HY = 790, HH = 214, NODE = { x: 540, y: 1135, w: 420, h: 130 }, NAT = [430, 540, 650];
  const HIT = [cReddit, cAmazon, cUK];
  S.draw(t => {
    const fade = 1 - P(t, cJune - .08, .1, ease.o2);
    if (fade < .004) return '';
    const hot = .5 + .5 * Math.sin(t * 6.5);
    let s = '';
    // wires: coral lines card to node, and an error dot rides each one up to its card (the failure is returned to the visitor)
    HC.forEach((x, i) => {
      s += path(`M${f2(x)} ${HY + HH}L${f2(NAT[i])} ${NODE.y}`, COL.coral, 6, 'opacity=".75"');
      for (let j = 0; j < 2; j++) { const k = cyc(t + i * .37 + j * .5, 0, 1.0); s += K.dot(lerp(NAT[i], x, k), lerp(NODE.y, HY + HH, k), 10, COL.coral, Math.sin(Math.PI * k)); }
    });
    // the node: a breathing coral glow around the one thing they all share
    const e = 8 + 8 * hot, [nx, ny] = shakeAt(t, cSame, 10);
    s += G(1, R(NODE.x - NODE.w / 2 - e, NODE.y - e, NODE.w + 2 * e, NODE.h + 2 * e, 22 + e, 'none', `stroke="${COL.coral}" stroke-width="5" opacity="${f2(.3 + .3 * hot)}"`) + node(NODE.x, NODE.y, NODE.w, NODE.h, 'FASTLY', 64, COL.coral), { dx: nx, dy: ny });
    // the cards: a small hit on each name, a bigger one on "went down" and on "same moment" (all three together)
    HC.forEach((x, i) => {
      const a = shakeAt(t, HIT[i], 7), b = shakeAt(t, cWent, 9), c = shakeAt(t, cSame, 14), dx = a[0] + b[0] + c[0], dy = a[1] + b[1] + c[1];
      let g = siteCard(x, HY, HW, HH, ['Reddit', 'Amazon', 'GOV.UK'][i], true);
      for (const t0 of [HIT[i], cSame]) { const u = (t - t0) / .6; if (u >= 0 && u <= 1) g += R(x - HW / 2 - 12 * ease.o3(u), HY - 12 * ease.o3(u), HW + 24 * ease.o3(u), HH + 24 * ease.o3(u), 20 + 12 * ease.o3(u), 'none', `stroke="${COL.coral}" stroke-width="4" opacity="${f2((1 - u) * .6)}"`); }   // Why: the ring grows 12 px, so the cards (x 165-915) stay inside x 153-927
      s += G(1, g, { dx, dy });
    });
    return G(fade, s);
  });
  S.draw(t => kinetic(t, 'DOWN', cWent, cSame - .08, 190, COL.coral, 540, 12) + kinetic(t, ['SAME', 'MOMENT'], cSame, cJune - .1, 125, COL.white, 620, 12));
  S.panel('hook + series tag, three browser cards at 503 wired to one coral FASTLY node', 0, cJune);

  // ================================================================ 2. "June 2021.": the date card
  // Why: Fastly's summary gives 8 June 2021, disruption from 09:47 UTC. The voice says only "June 2021", so the day 8 slams in mid-"June" (a cue, not a clock time).
  S.draw(t => O.dateCard(t, cJune, cThey, { month: 'JUNE', year: '2021', day: '8', cMonth: cJune, cDay: cJune + .2, cYear: c2021, tag: '09:47 UTC', cTag: c2021 + .7 }));
  S.panel('date card 8 JUNE 2021, 09:47 UTC', cJune, cThey);

  // ================================================================ 3. "They all sat behind one CDN: Fastly."
  // Why: pull back: the three sites hang from ONE shared band (the CDN), and users on the other side reach the sites only through it (the lines run user, band, site).
  // The sublabel sits INSIDE the band so no line crosses it. Heights: sites 620-780, band 850-1060, users to y 1290.
  const S3 = { sy: 620, sh: 160, by: 850, bh: 210, base: 1290, ut: 1185 };
  S.draw(t => {
    const a = span(t, cThey, cAMonth);
    if (a < .004) return '';
    const kl = P(t, cBehind + .05, .45), bandK = pop(t, cBehind, .45);
    let s = '';
    HC.forEach((x, i) => {
      const yTop = S3.sy + S3.sh, yBot = S3.by + S3.bh;
      s += path(`M${x} ${yTop}L${x} ${f2(lerp(yTop, S3.by, kl))}`, COL.peri, 6) + path(`M${x} ${S3.ut}L${x} ${f2(lerp(S3.ut, yBot, kl))}`, COL.peri, 6);
      if (kl >= 1) { const k = cyc(t + i * .31, 0, 1.0); s += K.dot(x, lerp(S3.ut, yBot, k), 10, COL.lilac, Math.sin(Math.PI * k)) + K.dot(x, lerp(S3.by, yTop, k), 10, COL.lilac, Math.sin(Math.PI * k)); }   // packets ride user to band to site
    });
    // the band: the CDN. "CDN ·" lands on "CDN", "FASTLY" on "Fastly"; the line is measured whole first so the first part does not jump when the second arrives
    let b = R(GX, S3.by, GW, S3.bh, 26, COL.indigo, `stroke="${COL.lilac}" stroke-width="6"`);
    const full = W('CDN · FASTLY', 64, { w: 700 }), w1 = W('CDN · ', 64, { w: 700 }), hx = 540 - full / 2, k1 = pop(t, cCDN, .4), k2 = pop(t, cFastly, .4), k3 = pop(t, cCDN + .35, .4);
    b += G(clamp(k1 * 2), T(hx, S3.by + 80, 'CDN ·', 64, COL.lilac, { w: 700 }), { s: grow(k1), cx: 540, cy: S3.by + 55 }) + G(clamp(k2 * 2), T(hx + w1, S3.by + 80, 'FASTLY', 64, COL.white, { w: 700 }), { s: grow(k2), cx: 540, cy: S3.by + 55 });
    b += G(clamp(k3 * 2), T(540, S3.by + 140, 'CDN = servers that deliver', 48, COL.ink2, { a: 'middle', w: 600 }) + T(540, S3.by + 190, 'sites fast, near you', 48, COL.ink2, { a: 'middle', w: 600 }), { dy: 14 * (1 - clamp(k3)) });
    s += G(clamp(bandK * 2), b, { s: grow(bandK), cx: 540, cy: S3.by + S3.bh / 2, dy: 24 * (1 - clamp(bandK)) });
    HC.forEach((x, i) => {
      const ks = pop(t, cThey + .1 * i, .4), ku = pop(t, cAll + .1 * i, .4);
      s += G(clamp(ks * 2), siteCard(x, S3.sy, HW, S3.sh, ['Reddit', 'Amazon', 'GOV.UK'][i], false), { s: grow(ks), cx: x, cy: S3.sy + S3.sh / 2, dy: 20 * (1 - clamp(ks)) });
      s += G(clamp(ku * 2), person(x, S3.base, 56, COL.lilac, 0), { s: grow(ku), cx: x, cy: S3.base - 60 });
    });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'ONE CDN', cBehind + .44, cFastly - .08, 150, COL.lilac, 540, 8) + kinetic(t, 'FASTLY', cFastly, cAMonth - .1, 160, COL.white, 540, 8));
  S.panel('the three sites hang from one CDN band, users reach them only through it', cThey, cAMonth);

  // ================================================================ the CDN code box (beats 4 and 5 share it, so the bug stays where it landed)
  // Why: one box position for the dormant bug (beat 4) and the trigger (beat 5); y 930-1190 leaves the chip below it (y 1210-1292) clear of the pill (y 1331).
  const BOX = { y: 930, h: 260 }, BUG = { x: 770, y: 1085 }, DOT = { x: 262, y: 745 };
  const tLit = cValid + .78;   // Why: the pulse leaves the VALID stamp, so the bug wakes 0.78 s after the word "valid" starts, inside "valid one"
  S.draw(t => {
    const a = span(t, cHidden, c85);
    if (a < .004) return '';
    const k = pop(t, cHidden, .45), lit = t >= tLit, [lx] = shakeAt(t, tLit, 10);
    let s = R(GX, BOX.y, GW, BOX.h, 26, COL.deep, `stroke="${lit ? COL.coral : COL.peri}" stroke-width="6"`) + T(GX + 36, BOX.y + 62, 'CDN CODE', 48, COL.ink2, { w: 700 });
    // three code lines; the middle one is long and holds the bug; it turns coral once the bug wakes
    s += R(GX + 36, BOX.y + 96, 440, 28, 14, COL.peri, 'opacity=".5"') + R(GX + 36, BOX.y + 150, 640, 28, 14, lit ? COL.coral : COL.peri, `opacity="${lit ? .5 : .5}"`) + R(GX + 36, BOX.y + 204, 360, 28, 14, COL.peri, 'opacity=".5"');
    if (lit) { const u = cyc(t, tLit, 1.0); s += R(GX - 10 * ease.o3(u), BOX.y - 10 * ease.o3(u), GW + 20 * ease.o3(u), BOX.h + 20 * ease.o3(u), 26 + 10 * ease.o3(u), 'none', `stroke="${COL.coral}" stroke-width="4" opacity="${f2((1 - u) * .6)}"`); }   // Why: grows 10 px, so the box stays inside x 155-925
    return G(a, G(clamp(k * 2), s, { s: grow(k), cx: 540, cy: BOX.y + BOX.h / 2, dy: 24 * (1 - clamp(k)), dx: lx }));
  });
  // the bug: sits on the 12 MAY dot, slides down into the code line on "bug", lands on "shipped" and turns grey (dormant); wakes coral when the setting triggers it
  S.draw(t => {
    const a = span(t, cHidden, c85);
    if (a < .004) return '';
    const mv = P(t, cBug, cShipped - cBug, ease.io2), lit = t >= tLit, k = pop(t, cHidden, .4);
    const x = lerp(DOT.x, BUG.x, mv), y = lerp(DOT.y, BUG.y, mv), [lx, ly] = shakeAt(t, tLit, 9);
    const f = lit ? COL.coral : t >= cShipped ? COL.grey : COL.lilac, z = 78 * (lit ? 1 + .06 * Math.sin(t * 14) : 1);
    let s = bug(x, y, z, f);
    if (lit) { const u = cyc(t, tLit, .9); s += ring(BUG.x, BUG.y, 50 + 50 * ease.o3(u), COL.coral, 5, (1 - u) * .7); }   // Why: the ring reaches r 100, so x 670-870 and y 985-1185 stay inside the box and the safe areas
    return G(a, G(clamp(k * 2), s, { s: grow(k), cx: x, cy: y }), { dx: lx, dy: ly });
  });
  // the chip under the box: dormant until the setting wakes the bug
  S.draw(t => {
    const a = span(t, cShipped, c85);
    if (a < .004) return '';
    const lit = t >= tLit, k = pop(t, lit ? tLit : cShipped, .4);
    return G(a, G(clamp(k * 2), lit ? chip(540, 1210, 'BUG TRIGGERED', COL.deep, COL.coral, COL.coral) : chip(540, 1210, 'HIDDEN BUG · DORMANT', COL.deep, COL.ink2, COL.grey), { s: grow(k), cx: 540, cy: 1251, dy: 14 * (1 - clamp(k)) }));
  });

  // ================================================================ 4. "A month earlier, a hidden bug had shipped."
  // Why: a calendar strip says "a month earlier" in one picture: 12 MAY (the bug's release, Fastly's summary) to 8 JUN (the outage), with the arrow between them growing on "month".
  S.draw(t => {
    const a = span(t, cAMonth, cThen);
    if (a < .004) return '';
    const kc = pop(t, cAMonth, .45), kl = P(t, cMonth, .9, ease.io2), km = pop(t, cMonth, .4);
    let s = G(clamp(kc * 2), chip(DOT.x, 620, '12 MAY', COL.deep, COL.lilac, COL.lilac), { s: grow(kc), cx: DOT.x, cy: 661, dy: 20 * (1 - clamp(kc)) });
    s += G(clamp(kc * 2), chip(818, 620, '8 JUN', COL.deep, COL.coral, COL.coral), { s: grow(kc), cx: 818, cy: 661, dy: 20 * (1 - clamp(kc)) });
    s += G(clamp(km * 2), T(540, 678, '1 MONTH', 48, COL.ink2, { a: 'middle', w: 700 }), { s: grow(km), cx: 540, cy: 660 });
    s += path(`M${DOT.x} ${DOT.y}L${f2(lerp(DOT.x, 818, kl))} ${DOT.y}`, COL.peri, 7);
    if (kl > .98) s += `<path d="M818 ${DOT.y}L${818 - 22} ${DOT.y - 13}L${818 - 22} ${DOT.y + 13}Z" fill="${COL.peri}"/>`;   // Why: the arrow head appears only when the line has arrived, so it never floats ahead of the line
    s += `<circle cx="${DOT.x}" cy="${DOT.y}" r="14" fill="${COL.lilac}"/>` + `<circle cx="${f2(lerp(DOT.x, 818, kl))}" cy="${DOT.y}" r="${f2(kl > .98 ? 14 : 9)}" fill="${kl > .98 ? COL.coral : COL.white}"/>`;
    return G(a, s);
  });
  S.draw(t => kinetic(t, ['A MONTH', 'EARLIER'], cMonth, cHidden - .08, 120, COL.lilac, 585, 8) + kinetic(t, ['HIDDEN', 'BUG'], cHidden, cThen - .1, 120, COL.white, 585, 8));
  S.panel('calendar 12 MAY to 8 JUN; a bug slides into the CDN code box and sleeps', cAMonth, cThen);

  // ================================================================ 5. "Then one customer changed a setting, a perfectly valid one."
  // Why: ONE customer card with ONE setting row (a generic bar label, the real setting is not in the source) and a toggle: a cursor clicks it on "changed", the toggle flips,
  // a VALID stamp (white check, never green) lands on "valid", and a pulse runs down into the CDN code box, where the bug wakes coral.
  const CU = { y: 620, h: 230 };
  S.draw(t => {
    const a = span(t, cThen, c85);
    if (a < .004) return '';
    const k = pop(t, cThen, .45), flip = P(t, cChanged, .22, ease.io2), kv = pop(t, cValid, .45), kp = P(t, cThen + .3, .5);
    let c = R(GX, CU.y, GW, CU.h, 26, COL.deep, `stroke="${COL.peri}" stroke-width="6"`) + person(222, CU.y + 78, 40, COL.lilac, 0) + T(262, CU.y + 76, 'CUSTOMER', 48, COL.ink, { w: 700 });
    // the setting row and its toggle (grey and left = off, lilac and right = on)
    c += R(GX + 30, CU.y + 110, GW - 60, 96, 20, COL.indigo) + T(GX + 62, CU.y + 172, 'SETTING', 48, COL.ink2, { w: 700 });
    c += R(770, CU.y + 134, 100, 52, 26, flip > .5 ? COL.lilac : COL.grey, `opacity="${f2(lerp(.55, 1, flip))}"`) + `<circle cx="${f2(lerp(796, 844, flip))}" cy="${CU.y + 160}" r="19" fill="${COL.white}"/>`;
    if (t >= cChanged) { const u = (t - cChanged) / .6; if (u <= 1) c += ring(820, CU.y + 160, 40 * ease.o3(u) + 10, COL.lilac, 4, (1 - u) * .7); }   // Why: a click ring on the toggle (r 50 at most, inside the row)
    // the VALID stamp: a white check in a circle, and the word as a chip; both land on "valid" with a hit
    const [sx, sy] = shakeAt(t, cValid, 8);
    c += G(clamp(kv * 2), `<circle cx="618" cy="${CU.y + 55}" r="26" fill="${COL.white}"/>` + check(618, CU.y + 55, 11, COL.dark, 7) + chip(752, CU.y + 14, 'VALID', COL.deep, COL.white, COL.white), { s: lerp(1.3, 1, clamp(kv)), cx: 700, cy: CU.y + 55, dx: sx, dy: sy });
    let s = G(clamp(k * 2), c, { s: grow(k), cx: 540, cy: CU.y + CU.h / 2, dy: 24 * (1 - clamp(k)) });
    // the cursor: moves to the toggle, clicks on "changed", then fades
    const cm = P(t, cThen + .5, cChanged - cThen - .55, ease.io2), cf = 1 - clamp((t - cChanged - .25) / .2);
    if (cf > .004 && t >= cThen + .3) s += G(cf * clamp((t - cThen - .3) / .2), cursor(lerp(700, 810, cm), lerp(830 - 40, 770, cm)), { s: t >= cChanged && t < cChanged + .12 ? .88 : 1, cx: lerp(700, 810, cm), cy: lerp(790, 770, cm) });
    // the wire from the card into the CDN box, and the pulse that runs down it after "valid"
    s += path(`M540 ${CU.y + CU.h}L540 ${f2(lerp(CU.y + CU.h, BOX.y, kp))}`, COL.peri, 6, 'stroke-dasharray="12 10"');
    const pu = P(t, cValid + .4, .38, ease.io2);
    if (pu > 0 && pu < 1) s += K.dot(540, lerp(CU.y + CU.h, BOX.y + 40, pu), 16, COL.lilac, 1);
    return G(a, s);
  });
  S.draw(t => kinetic(t, ['ONE', 'CUSTOMER'], cOneC, cChanged - .06, 120, COL.lilac, 585, 8) + kinetic(t, 'SETTING', cSetting, cPerfectly - .08, 150, COL.white, 540, 8) + kinetic(t, ['PERFECTLY', 'VALID'], cPerfectly, c85 - .1, 120, COL.lilac, 585, 8));
  S.panel('one customer flips a setting, VALID stamp, a pulse into the CDN box wakes the bug', cThen, c85);

  // ================================================================ the edge-node grid (beats 6 and 7 share it, so the nodes that fail are the ones that recover)
  // Why: 20 tiles stand in for Fastly's network: 17 turn coral = 85 %, true to scale; later 16 of those 17 recover, so 19 of 20 are healthy = 95 % (Fastly: 95 % within 49 minutes).
  const GT = { x0: 185, y0: 940, w: 110, h: 72, gx: 40, gy: 18 };
  const tileXY = i => [GT.x0 + (i % 5) * (GT.w + GT.gx), GT.y0 + Math.floor(i / 5) * (GT.h + GT.gy)];
  const KEEP = [2, 9, 16];   // Why: three tiles never fail (3 of 20 = 15 %), spread over the grid so the 85 % is visible as a mostly-coral picture
  // Why: the failure and the recovery both sweep left to right (by column, then row); the last tile of the sweep is the one that stays coral (5 % never recovered by 49 min)
  const ORDER = [...Array(20).keys()].filter(i => !KEEP.includes(i)).sort((a, b) => (a % 5) - (b % 5) || a - b);
  const FAIL = { a: c85 - .1, d: .6 }, FIX = { a: cFixed, d: c49 + .1 - cFixed };
  const pFail = t => P(t, FAIL.a, FAIL.d, ease.o2), pFix = t => P(t, FIX.a, FIX.d, ease.io2);
  // Why: the time a tile flips is the inverse of the easing, so each tile's pop is cued to the same curve as the counter (the counter and the tiles can never disagree)
  const invO2 = p => 1 - Math.sqrt(1 - p), invIO2 = p => (p < .5 ? Math.sqrt(p / 2) : 1 - Math.sqrt((1 - p) / 2));
  const onFail = j => FAIL.a + FAIL.d * invO2((j + 1) / 17), onFix = j => FIX.a + FIX.d * invIO2((j + 1) / 16);
  S.draw(t => {
    const a = span(t, c85, cLesson);
    if (a < .004) return '';
    const nf = Math.floor(17 * pFail(t) + 1e-6), nx = Math.floor(16 * pFix(t) + 1e-6);
    let s = '';
    for (let i = 0; i < 20; i++) {
      const j = ORDER.indexOf(i), [x, y] = tileXY(i);
      const bad = j >= 0 && j < nf && !(j < 16 && j < nx), fixed = j >= 0 && j < 16 && j < nx;
      const on = j < 0 ? -9 : fixed ? onFix(j) : onFail(j), age = t - on, pk = age >= 0 && age < .3 ? Math.sin(Math.PI * age / .3) : 0, sc = 1 + .12 * pk;
      const edge = bad ? COL.coral : fixed ? COL.white : COL.peri;
      let g = R(x, y, GT.w, GT.h, 16, bad ? '#2A1D26' : COL.indigo, `stroke="${edge}" stroke-width="5"`) + R(x + 18, y + 18, GT.w - 36, 12, 6, bad ? COL.coral : COL.lilac, 'opacity=".8"') + R(x + 18, y + 42, GT.w - 64, 12, 6, bad ? COL.coral : COL.peri, 'opacity=".55"');
      if (bad && t >= cReturning) { const u = cyc(t + j * .05, cReturning, .9); g += R(x - 12 * ease.o3(u), y - 12 * ease.o3(u), GT.w + 24 * ease.o3(u), GT.h + 24 * ease.o3(u), 16 + 12 * ease.o3(u), 'none', `stroke="${COL.coral}" stroke-width="3" opacity="${f2((1 - u) * .5)}"`); }   // Why: the rings grow 12 px: the right column ends at x 895 + 12, inside x 931
      s += G(1, g, { s: sc, cx: x + GT.w / 2, cy: y + GT.h / 2 });
    }
    return G(a, s);
  });

  // ================================================================ 6. "85% of Fastly's network started returning errors."
  // Why: the counter and the coral tiles run on the same easing (p), so 17 of 20 coral tiles always read 85 %; it lands inside the word "85%" and shakes once.
  S.draw(t => {
    const a = span(t, c85, cSpotted);
    if (a < .004) return '';
    const p = pFail(t), v = Math.round(85 * p), [dx, dy] = shakeAt(t, FAIL.a + FAIL.d, 10), k = pop(t, c85 - .1, .4);
    const s = T(540, 800, v + '%', 210, COL.coral, { a: 'middle', w: 700, m: 1 }) + T(540, 872, "OF FASTLY'S NETWORK", 48, COL.ink2, { a: 'middle', w: 700 });
    return G(a, G(clamp(k * 2), s, { s: lerp(.95, 1, clamp(k)), cx: 540, cy: 760, dx, dy }));
  });
  S.draw(t => kinetic(t, 'ERRORS', cErrors, cSpotted - .1, 190, COL.coral, 540, 12));
  S.panel('a counter lands on 85 % while 17 of 20 edge nodes turn coral', c85, cSpotted);

  // ================================================================ 7. "Fastly spotted it in one minute and fixed most of it in 49."
  // Why: two timers side by side, one fact each: DETECTED (1 min, a white check on "minute") and FIXED MOST (0 to 49 min, landing on "49", with the 95 % healthy label).
  // The grid below recovers on the same curve as the 49-minute counter, so 19 of 20 tiles are healthy exactly when the counter says 49.
  const TC = { y: 620, h: 290, w: 360 };
  S.draw(t => {
    const a = span(t, cSpotted, cLesson);
    if (a < .004) return '';
    const k1 = pop(t, cSpotted, .45), k2 = pop(t, cFixed - .25, .45), k1n = pop(t, cOneMin, .4), kc = pop(t, cMinute, .45), q = pFix(t), v = Math.round(49 * q), kf = pop(t, c49 + .1, .45);
    const X1 = GX + TC.w / 2, X2 = GX + GW - TC.w / 2, nw = W('49', 130, { w: 700, m: 1 }) + 12 + W('min', 48, { w: 600 });
    // card 1: DETECTED
    let c = R(X1 - TC.w / 2, TC.y, TC.w, TC.h, 26, COL.deep, `stroke="${t >= cMinute ? COL.white : COL.peri}" stroke-width="6"`) + T(X1, TC.y + 62, 'DETECTED', 48, COL.lilac, { a: 'middle', w: 700 });
    const n1 = t >= cOneMin ? '1' : '0', w1 = W('1', 130, { w: 700, m: 1 }) + 12 + W('min', 48, { w: 600 });
    c += G(1, T(X1 - w1 / 2 + W('1', 130, { w: 700, m: 1 }), TC.y + 190, n1, 130, COL.ink, { a: 'end', w: 700, m: 1 }) + T(X1 - w1 / 2 + W('1', 130, { w: 700, m: 1 }) + 12, TC.y + 190, 'min', 48, COL.ink2, { w: 600 }), { s: t >= cOneMin ? lerp(1.12, 1, clamp(k1n)) : 1, cx: X1, cy: TC.y + 150 });
    c += G(clamp(kc * 2), `<circle cx="${X1}" cy="${TC.y + 244}" r="${f2(26 * grow(kc))}" fill="${COL.white}"/>` + check(X1, TC.y + 244, 11, COL.dark, 7), { s: 1, cx: X1, cy: TC.y + 244 });
    let s = G(clamp(k1 * 2), c, { s: grow(k1), cx: X1, cy: TC.y + TC.h / 2, dy: 24 * (1 - clamp(k1)) });
    // card 2: FIXED MOST, a counter 0 to 49 minutes and the 95 % healthy label
    const done = t >= c49 + .1;
    let d = R(X2 - TC.w / 2, TC.y, TC.w, TC.h, 26, COL.deep, `stroke="${done ? COL.white : COL.peri}" stroke-width="6"`) + T(X2, TC.y + 62, 'FIXED MOST', 48, COL.lilac, { a: 'middle', w: 700 });
    d += G(1, T(X2 - nw / 2 + W('49', 130, { w: 700, m: 1 }), TC.y + 190, String(v), 130, COL.ink, { a: 'end', w: 700, m: 1 }) + T(X2 - nw / 2 + W('49', 130, { w: 700, m: 1 }) + 12, TC.y + 190, 'min', 48, COL.ink2, { w: 600 }), { s: done ? lerp(1.12, 1, clamp(kf)) : 1, cx: X2, cy: TC.y + 150 });
    d += G(clamp(kf * 2), chip(X2, TC.y + 212, '95% HEALTHY', COL.deep, COL.white, COL.white), { s: grow(kf), cx: X2, cy: TC.y + 250, dy: 14 * (1 - clamp(kf)) });
    s += G(clamp(k2 * 2), d, { s: grow(k2), cx: X2, cy: TC.y + TC.h / 2, dy: 24 * (1 - clamp(k2)) });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'ONE MINUTE', cOneMin, cFixed - .06, 140, COL.white, 540, 8) + kinetic(t, 'FIXED', cFixed, c49 - .1, 170, COL.lilac, 540, 8));
  S.panel('two timers, detected in 1 min and 0 to 49 min, while 16 of the 17 coral edge nodes recover (95 % healthy)', cSpotted, cLesson);

  // ================================================================ 8. "The lesson? One provider is one point of failure."
  // Why: the same three sites hang from ONE node (FASTLY): that is the single point of failure. Then a second CDN node appears beside it and the sites are wired to both:
  // when the first one fails (snapped lines and a white cross), traffic keeps flowing through the second (failover).
  const L8 = { sy: 665, sh: 160, ny: 985, nh: 130 };   // Why: the sites start at y 665 so the two-line kinetic word (baseline 585) never touches them
  S.draw(t => {
    const a = span(t, cLesson, cEnd);
    if (a < .004) return '';
    const u = P(t, cOf, .3, ease.io2), failed = t >= cFailure, kn2 = pop(t, cOf + .1, .4), kfail = P(t, cFailure, .2);
    const cx1 = lerp(540, 330, u), w1 = lerp(420, 320, u), spr = lerp(110, 80, u), cx2 = 750, w2 = 320, sBot = L8.sy + L8.sh, warn = t >= cPoint;
    // a line from a site to a node's top; snapped (a gap in the middle) when that node has failed
    const wire = (x0, x1, f, w, k, snap, dash = '') => {
      const e = k >= 1 ? 1 : k, X = r => lerp(x0, x1, r), Y = r => lerp(sBot, L8.ny, r);
      if (!snap) return path(`M${f2(x0)} ${sBot}L${f2(X(e))} ${f2(Y(e))}`, f, w, dash);
      return path(`M${f2(x0)} ${sBot}L${f2(X(.4))} ${f2(Y(.4))}`, f, w) + path(`M${f2(X(.6))} ${f2(Y(.6))}L${f2(x1)} ${L8.ny}`, f, w);
    };
    let s = '';
    const k0 = P(t, cLesson + .2, .4);
    HC.forEach((x, i) => {
      const t1 = cx1 + (i - 1) * spr, t2 = cx2 + (i - 1) * 80;
      s += wire(x, t1, failed ? COL.grey : warn ? COL.coral : COL.peri, 6, k0, failed);
      if (!failed && k0 >= 1) { const k = cyc(t + i * .3, 0, 1.0); s += K.dot(lerp(x, t1, k), lerp(sBot, L8.ny, k), 10, warn ? COL.coral : COL.lilac, Math.sin(Math.PI * k)); }
      if (t >= cOf + .1) s += failed ? wire(x, t2, COL.white, 6, 1, false) : wire(x, t2, COL.grey, 5, P(t, cOf + .1, .35), false, 'stroke-dasharray="12 10"');
      if (failed && t >= cFailure + .12) { const k = cyc(t + i * .3, cFailure + .12, .9); s += K.dot(lerp(x, t2, k), lerp(sBot, L8.ny, k), 10, COL.white, Math.sin(Math.PI * k)); }   // Why: traffic now rides the second CDN (white = the good state)
    });
    // the sites
    HC.forEach((x, i) => { const ks = pop(t, cLesson + .08 * i, .4); s += G(clamp(ks * 2), siteCard(x, L8.sy, HW, L8.sh, ['Reddit', 'Amazon', 'GOV.UK'][i], false), { s: grow(ks), cx: x, cy: L8.sy + L8.sh / 2, dy: 20 * (1 - clamp(ks)) }); });
    // node 1: lilac while healthy, coral glow once it is called the single point of failure, grey after it fails
    const kn1 = pop(t, cLesson + .12, .45), [sx, sy] = shakeAt(t, cFailure, 10), hot = .5 + .5 * Math.sin(t * 9);
    let n1 = node(cx1, L8.ny, w1, L8.nh, 'FASTLY', 56, failed ? COL.grey : warn ? COL.coral : COL.lilac);
    if (warn && !failed) n1 = R(cx1 - w1 / 2 - 8 - 6 * hot, L8.ny - 8 - 6 * hot, w1 + 16 + 12 * hot, L8.nh + 16 + 12 * hot, 30, 'none', `stroke="${COL.coral}" stroke-width="4" opacity="${f2(.35 + .3 * hot)}"`) + n1;
    s += G(clamp(kn1 * 2), n1, { s: grow(kn1), cx: cx1, cy: L8.ny + L8.nh / 2, dx: sx, dy: 20 * (1 - clamp(kn1)) + sy });
    // node 2: waits as a grey dashed outline, lights lilac on the failure
    if (t >= cOf + .1) s += G(clamp(kn2 * 2), failed ? node(cx2, L8.ny, w2, L8.nh, 'OTHER CDN', 48, COL.lilac) : R(cx2 - w2 / 2, L8.ny, w2, L8.nh, 22, COL.deep, `stroke="${COL.grey}" stroke-width="5" stroke-dasharray="14 10"`) + T(cx2, L8.ny + 79, 'OTHER CDN', 48, COL.grey, { a: 'middle', w: 700 }), { s: grow(kn2), cx: cx2, cy: L8.ny + L8.nh / 2, dy: 20 * (1 - clamp(kn2)) });
    // the white cross on the snapped lines, cleared after 0.4 s (the moment is over)
    if (failed && t < cFailure + .4) { const cy = lerp(sBot, L8.ny, .5); s += G(1 - clamp((t - cFailure - .28) / .12), K.cross(cx1, cy, 24 * grow(kfail), COL.white, 9), {}); }
    // the chips: SINGLE POINT OF FAILURE on "point", MULTI-CDN / FAILOVER on "failure"
    const kc1 = pop(t, cPoint, .4), kc2 = pop(t, cFailure + .04, .35);
    s += failed ? G(clamp(kc2 * 2), chip(540, 1205, 'MULTI-CDN / FAILOVER', COL.white, COL.dark, COL.white), { s: grow(kc2), cx: 540, cy: 1246, dy: 14 * (1 - clamp(kc2)) })
      : G(clamp(kc1 * 2), chip(540, 1205, 'SINGLE POINT OF FAILURE', COL.lilac, COL.dark, COL.coral), { s: grow(kc1), cx: 540, cy: 1246, dy: 14 * (1 - clamp(kc1)) });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'THE LESSON', cLesson, cProvider - .06, 150, COL.lilac, 540, 8) + kinetic(t, ['ONE', 'PROVIDER'], cProvider, cPoint - .08, 120, COL.coral, 585, 8) + kinetic(t, 'FAILURE', cFailure, cEnd - .1, 150, COL.coral, 540, 10));
  S.panel('the lesson: the sites hang from one node, a single point of failure; a second CDN node takes over', cLesson, cEnd);

  // ================================================================ 9. end card (the component of reels 1 to 6: same card, part 7/10, teaser for part 8)
  // Why: frame 0's hero returns small (three cards at coral over one node), so the loop from the last frame to frame 0 reads as the same picture coming back.
  O.endCard({ hero: endHero, part: 7, next: ['<span style="color:#E8D2FF">Next:</span> Google\'s login ran out', 'of quota (Gmail, YouTube down)'], followText: 'Follow for part 8', cEnd, cPart: cPart - .1, cNext: cBiggest, cUrl: cEver, cFollow });
  S.panel('end card: series, part 7/10, next, follow', cEnd, S.TOTAL + 1);
};

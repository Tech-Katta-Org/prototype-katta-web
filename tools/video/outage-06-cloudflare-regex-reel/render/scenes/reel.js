/* Reel 6 of "Biggest outages ever": Cloudflare, 2 July 2019 (PREPRODUCTION.md is the spec).
   Every time in it is a word cue from audio/reel.words.json. Frame 0 is the hook, fully on (no fade-in): the series tag, "1 line took Cloudflare down"
   ("1 line" coral), a turning globe of server dots (some already coral and pulsing, the rest turning coral in a sweep) and, as the hero, a code card
   with one highlighted coral line, the regex. Then: the date card (2 JUL 2019 13:42 UTC); a FIREWALL RULES card that takes in a NEW RULE row; the regex
   big in mono with a cursor that runs along a sample input and keeps jumping back while a step counter climbs to 1M+; six server gauges swinging to
   100% CPU; a 502 Bad Gateway browser and a 0 to 27 minute stopwatch; one rule fanning out to every server at the same instant; the lesson (the
   regex gets a stopwatch and a check, the rollout lights 1 server, then a few, then all); the end card.
   Facts only from Cloudflare's own postmortem of 2 July 2019 (see the PREPRODUCTION table). The regex is the fragment the postmortem prints, the sample
   input is generic, the servers are dots and no logo is drawn. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp } = S, { C, T, R, ring, path, W, tag, f2 } = K;
  const O = OUTAGE(S), { COL, pop, wpx, shakeAt, span, cyc, grow, G, rnd, head, check, kinetic, shield, person } = O;
  // Why: a short alias keeps the long cue list readable; every time in the scene still comes from the voice's word list
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);

  // ================================================================ the cues (the narration is the clock)
  const cCloudflare = cue('Cloudflare'), cWorldwide = cue('worldwide');                                                                     // beat 1
  const cJuly = cue('July'), c2019 = cue('2019');                                                                                          // beat 2
  const cEngineers = cue('Engineers'), cPushed = cue('pushed'), cNew = cue('new');                                                         // beat 3
  const cInside = cue('Inside'), cRegular = cue('regular'), cThat = cue('that'), cBack = cue('backtracked'), cAgain0 = cue('again', 0), cAgain1 = cue('again', 1);   // beat 4
  const cEvery = cue('Every'), cServer = cue('server'), cHit = cue('hit'), cCPU = cue('CPU');                                               // beat 5
  const cSites = cue('Sites'), cShowed = cue('showed'), cErrors = cue('errors'), c27 = cue('27'), cMinutes = cue('minutes');               // beat 6a
  const cBecause = cue('because'), cRule1 = cue('rule', 1), cWent = cue('went'), cEverywhere = cue('everywhere'), cOnce = cue('once');     // beat 6b
  const cLesson = cue('The lesson'), cTest = cue('Test'), cWorst = cue('worst-case'), cInput = cue('input'), cRoll = cue('roll'), cOut = cue('out'), cSlowly = cue('slowly');   // beat 7
  const cEnd = cue("That's part"), cPart = cue('part', 0), cBiggest = cue('biggest'), cEver = cue('ever'), cFollow = cue('Follow');          // end card

  S.capFrom = cJuly - .05;                 // Why: the hook is big text and says the first sentence, so the pill starts with "July 2019"
  S.capHide = [[cEnd - .1, S.TOTAL + 1]];  // Why: the end card is big text that already says the sentence; the pill would repeat it
  O.seriesTag(6, cEnd);                    // Why: "part 6 of 10" from frame 0 to the end card (the PREPRODUCTION series rules)

  // ================================================================ shared geometry and parts
  // Why: every full-width element is at most x 165-915 (750 px), so the 3 % pop-in scale never reaches the right 150 px (x 930)
  const GX = 165, GW = 750;
  // Why: the regex is the one thing on screen that must be exact and readable; it is the fragment Cloudflare's postmortem prints
  const REGEX = '.*(?:.*=.*)';
  // Why: a centred label chip in one call, so every label is measured with the real font and padded 22 px each side (never overflows its tile)
  const chip = (cx, y, s, fill, ink, stroke, z = 48) => tag(cx, y, s, fill, ink, z, { mid: true, stroke });
  // Why: a drawn stopwatch (not an emoji) shows "time" in two places (the 27 minutes of errors, the worst-case test); frac is the share of the dial
  // (a 60-minute dial for the outage, so 27 minutes is true to scale), col the arc colour; the hand points at the end of the arc.
  const stopwatch = (cx, cy, r, frac, col, w = 10, ticks = true) => {
    const f = clamp(frac, 0, .999), ang = -Math.PI / 2 + 2 * Math.PI * f, ex = cx + r * Math.cos(ang), ey = cy + r * Math.sin(ang);
    let s = ring(cx, cy, r, COL.peri, w, .5) + R(cx - 12, cy - r - w - 18, 24, 16, 5, COL.peri);
    if (ticks) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; s += path(`M${f2(cx + (r - w - 14) * Math.cos(a))} ${f2(cy + (r - w - 14) * Math.sin(a))}L${f2(cx + (r - w - 2) * Math.cos(a))} ${f2(cy + (r - w - 2) * Math.sin(a))}`, COL.grey, 4); }
    if (f > .003) s += path(`M${f2(cx)} ${f2(cy - r)}A${f2(r)} ${f2(r)} 0 ${f > .5 ? 1 : 0} 1 ${f2(ex)} ${f2(ey)}`, col, w);
    return s + path(`M${f2(cx)} ${f2(cy)}L${f2(cx + (r - w - 8) * Math.cos(ang))} ${f2(cy + (r - w - 8) * Math.sin(ang))}`, COL.white, 7) + `<circle cx="${f2(cx)}" cy="${f2(cy)}" r="9" fill="${COL.white}"/>`;
  };
  // Why: ONE code-card drawing for the hero of frame 0 and its small copy on the end card, so the loop from the last frame to frame 0 is the same picture.
  // text: draw the regex (only on the big one, where it is 64 px); hot: 0-1 brightness of the coral highlight row (pulses on the hero).
  const codeCard = (cx, cy, w, h, text, hot = .5) => {
    const x0 = cx - w / 2, y0 = cy - h / 2, u = h / 250;
    let s = R(x0, y0, w, h, 26 * u, COL.deep, `stroke="${COL.peri}" stroke-width="${f2(6 * u)}"`);
    s += R(x0 + 36 * u, y0 + 34 * u, w * .45, 20 * u, 10 * u, COL.peri, 'opacity=".4"');
    s += R(x0 + 18 * u, y0 + 72 * u, w - 36 * u, 100 * u, 16 * u, COL.coral, `fill-opacity="${f2(.14 + .16 * hot)}" stroke="${COL.coral}" stroke-width="${f2(4 * u)}"`);
    if (text) s += T(cx, y0 + 144 * u, REGEX, 64, COL.ink, { a: 'middle', w: 700, m: 1 });
    else s += R(x0 + 40 * u, y0 + 112 * u, w * .55, 20 * u, 10 * u, COL.coral, 'opacity=".85"');
    return s + R(x0 + 36 * u, y0 + 196 * u, w * .6, 20 * u, 10 * u, COL.peri, 'opacity=".4"');
  };

  // ================================================================ 1. frame 0 and "One line of code took Cloudflare down worldwide."
  // Why: the globe is the "worldwide" of the hook and sits behind the hero card; it turns slowly from frame 0 (motion from the first frame) and fades out as the date card arrives.
  // It is 270 px in radius (y 755-1295) so the hook's three lines (ending y 715) and the pill-free hook frame both fit; its dots are drawn only above y 1262.
  S.GLOBE = new S.Track({ cx: 540, cy: 1025, r: 270, lam: 50, phi: -18, op: 1 });
  S.GLOBE.key(-1, { lam: 50 }).key(1.5, { lam: 14 }).key(cJuly - .2, { lam: -22 }).key(cJuly - .04, { op: 0 }).key(S.TOTAL, { op: 0 });
  // Why: generic big-city places (not Cloudflare's real sites, which the postmortem does not list); about thirty dots read as "everywhere" on the near half of the globe
  const SV = [[-74, 40.7], [-122.4, 37.8], [-87.6, 41.9], [-99.1, 19.4], [-46.6, -23.5], [-58.4, -34.6], [-0.1, 51.5], [2.35, 48.9], [13.4, 52.5], [37.6, 55.8], [31.2, 30], [3.4, 6.5], [28, -26], [36.8, -1.3], [55.3, 25.3],
    [72.9, 19], [77.2, 28.6], [103.8, 1.35], [114.2, 22.3], [121.5, 31.2], [139.7, 35.7], [127, 37.5], [151.2, -33.9], [174.8, -36.8], [-79.4, 43.7], [-118.2, 34], [-3.7, 40.4], [18, 59.3], [100.5, 13.7], [-70.6, -33.4], [-77, -12], [-43.2, -22.9], [-3.4, 6.8], [10.2, 36.8], [32.5, 0.3], [90.4, 23.8]];
  // Why: about 40 % of the dots are already coral at frame 0 (the problem is on the cover); the rest turn coral in a sweep from west to east across "took Cloudflare down worldwide"
  const SVT = (() => { const ord = SV.map((p, i) => i).sort((a, b) => SV[a][0] - SV[b][0]), tc = []; ord.forEach((i, r) => { tc[i] = rnd(i) < .4 ? -1 : lerp(cCloudflare - .3, cWorldwide + .5, r / (SV.length - 1)); }); return tc; })();
  // Why: the hook is three lines so it reaches 110 px or more: the size is the largest (up to 130) that fits 780 px, clear of the right 150 px
  const HK = (() => { let z = 130; while (Math.max(W('1 line took', z, { w: 700 }), W('Cloudflare', z, { w: 700 })) > 780) z--; return z; })();
  S.draw(t => {
    const ex = P(t, cWorldwide - .2, .12, ease.o2);
    if (ex >= 1) return '';
    const y0 = 462, dy = Math.round(HK * .98);
    const s = T(540, y0, `<tspan fill="${COL.coral}">1 line</tspan> took`, HK, COL.white, { a: 'middle', w: 700 }) + T(540, y0 + dy, 'Cloudflare', HK, COL.white, { a: 'middle', w: 700 }) + T(540, y0 + 2 * dy, 'down', HK, COL.white, { a: 'middle', w: 700 });
    return G(1 - ex, s, { dy: -30 * ex });
  });
  S.draw((t, GL) => {
    const fade = (1 - P(t, cJuly - .08, .1, ease.o2)) * clamp(GL.op);
    if (fade < .004) return '';
    let s = '', coral = 0;
    SV.forEach((ll, i) => {
      const k = P(t, SVT[i], .25, ease.o2); coral += k;
      const v = GL.vis(ll); if (v < .05) return;
      const [x, y] = GL.at(ll); if (y > 1240) return;   // Why: a dot near the globe's lower rim would end below y 1307 (the pill's safe line), so it is not drawn
      const u = cyc(t + rnd(i), 0, 1.0), r = 16 * (1 + .2 * Math.sin(t * 7 + i));
      s += K.dot(x, y, 16, COL.lilac, v * (1 - k)) + K.dot(x, y, r, COL.coral, v * k) + ring(x, y, 19 + 20 * u, COL.coral, 4, (1 - u) * .6 * v * k);
    });
    // Why: the rim of the globe glows coral in proportion to how many servers are down, so "worldwide" reads before the word is said
    s += ring(540, 1025, 274, COL.coral, 5, .55 * coral / SV.length);
    return G(fade, s);
  });
  // the hero: the code card with the coral highlighted regex line; it pulses from frame 0 and shakes when "worldwide" lands
  const HEROC = { x: 540, y: 1025, w: 640, h: 220 };
  S.draw(t => {
    const fade = 1 - P(t, cJuly - .08, .1, ease.o2);
    if (fade < .004) return '';
    const hot = .5 + .5 * Math.sin(t * 6.5), [sx, sy] = shakeAt(t, cWorldwide, 9), sw = P(t % 1.6, 0, 1.0, ease.io2);
    let s = codeCard(HEROC.x, HEROC.y, HEROC.w, HEROC.h, true, hot);
    // a soft light sweeps along the highlighted line (a regex "running"); it stays inside the row (x 222-858, y 997-1097)
    s += R(lerp(238, 730, sw), 1011, 80, 76, 12, '#fff', `opacity="${f2(.10 * Math.sin(Math.PI * sw))}"`);
    return G(fade, s, { dx: sx, dy: sy });
  });
  S.draw(t => kinetic(t, 'WORLDWIDE', cWorldwide, cJuly - .1, 150, COL.coral, 520, 12));
  S.panel('hook + series tag, code card with the coral regex line over a globe of server dots turning coral', 0, cJuly);

  // ================================================================ 2. "July 2019.": the date card
  // Why: Cloudflare's postmortem gives 2 July 2019, starting 13:42 UTC. The voice says only "July 2019", so the day 2 slams in mid-"July" (a cue, not a clock time).
  S.draw(t => O.dateCard(t, cJuly, cEngineers, { month: 'JULY', year: '2019', day: '2', cMonth: cJuly, cDay: cJuly + .2, cYear: c2019, tag: '13:42 UTC', cTag: c2019 + .7 }));
  S.panel('date card 2 JULY 2019, 13:42 UTC', cJuly, cEngineers);

  // ================================================================ 3. "Engineers pushed a new firewall rule."
  // Why: a FIREWALL RULES card (shield and three existing rules, plain bars because their content is not in the source) takes in one more row: an engineer pushes a
  // NEW RULE chip, it flies up and grows into the card's new row. The coral outline marks the row that will cause the outage.
  const FR = { y: 600, h: 560 }, ROWY = [735, 835, 935], NR = { y: 1040, h: 90 };
  S.draw(t => {
    const a = span(t, cEngineers, cInside);
    if (a < .004) return '';
    const kc = pop(t, cEngineers, .45), cLand = cPushed + .66, landed = t >= cLand, [dx, dy] = shakeAt(t, cLand, 8);
    let c = R(GX, FR.y, GW, FR.h, 30, COL.deep, `stroke="${COL.peri}" stroke-width="6"`) + shield(GX + 80, 672, 38, COL.lilac, COL.indigo) + T(GX + 150, 690, 'FIREWALL RULES', 56, COL.ink, { w: 700 });
    ROWY.forEach((y, i) => {
      const kr = pop(t, cEngineers + .12 + .1 * i, .4), bw = [300, 380, 240][i];
      c += G(clamp(kr * 2), R(GX + 30, y, GW - 60, 76, 18, COL.indigo) + `<circle cx="${GX + 76}" cy="${y + 36}" r="19" fill="${COL.peri}" opacity=".85"/>` + check(GX + 76, y + 36, 9, COL.deep, 5) + R(GX + 122, y + 26, bw, 20, 10, COL.peri, 'opacity=".5"'), { dy: 14 * (1 - clamp(kr)) });
    });
    // the new row: an empty dashed slot waits at the bottom of the card until the chip lands in it
    if (!landed) c += R(GX + 30, NR.y, GW - 60, NR.h, 20, 'none', `stroke="${COL.grey}" stroke-width="4" stroke-dasharray="14 10" opacity=".6"`);
    let s = G(clamp(kc * 2), c, { s: grow(kc), cx: 540, cy: FR.y + FR.h / 2, dy: 24 * (1 - clamp(kc)) });
    // the engineer, bottom left (head top y 1164, below the card)
    const kp = pop(t, cEngineers, .45);
    s += G(clamp(kp * 2), person(255, 1292, 78, COL.lilac, 0), { s: grow(kp), cx: 255, cy: 1230 });
    // the NEW RULE chip: leaves the engineer on "pushed", grows from chip to row width while rising into the slot, lands (a hit) 0.66 s later
    if (t >= cPushed) {
      const k = P(t, cPushed, .66, ease.io2), w0 = W('NEW RULE', 48, { w: 700 }) + 64, w = lerp(w0, GW - 60, k), h = lerp(82, NR.h, k), cy = lerp(1232, NR.y + NR.h / 2, k), op = clamp((t - cPushed) / .08);
      let r = R(540 - w / 2, cy - h / 2, w, h, 20, COL.deep, `stroke="${COL.coral}" stroke-width="${landed ? 7 : 5}"`) + T(540, cy + 17, 'NEW RULE', 48, COL.coral, { a: 'middle', w: 700 });
      if (landed) { const rk = cyc(t, cLand, 1.0), e = 10 * ease.o3(rk); r += R(GX + 30 - e, NR.y - e, GW - 60 + 2 * e, NR.h + 2 * e, 20 + e, 'none', `stroke="${COL.coral}" stroke-width="4" opacity="${f2((1 - rk) * .6)}"`); }   // Why: grows 10 px, so it stays inside the card (25 px of padding under the row)
      s += G(op, r, { dx, dy });
    }
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'ENGINEERS', cEngineers, cNew - .1, 140, COL.lilac, 520, 8) + kinetic(t, 'NEW RULE', cNew, cInside - .1, 150, COL.coral, 520, 12));
  S.panel('FIREWALL RULES card takes in a NEW RULE row pushed by an engineer', cEngineers, cInside);

  // ================================================================ 4. "Inside it, a regular expression that backtracked, again and again."
  // Why: the regex big in mono (88 px) on a card, a sample input under it, and a cursor that runs along the input and keeps jumping back (each cycle faster); a step
  // counter climbs from 1 to 1M+ and lands on the second "again". The input is generic (`x=xxxxxxxxxx`), the postmortem's point is only that the matching explodes.
  const IN = 'x=xxxxxxxxxx', BXW = 56, BXG = 6, BX0 = 540 - (12 * BXW + 11 * BXG) / 2, bxc = i => BX0 + i * (BXW + BXG) + BXW / 2, BXY = 885, BXH = 90;
  // cycles of the cursor: a forward run (78 % of the cycle) to the last box, then a jump back (22 %) to the next cycle's start; each cycle is 20 % shorter, so it speeds up
  const CUR = (() => { const durs = [], starts = [], sIdx = [0, 1, 0, 2, 1, 0, 3, 1, 2, 0, 1, 0]; let a = cBack; for (let k = 0; k < 12; k++) { const d = Math.max(.2, .9 * Math.pow(.8, k)); durs.push(d); starts.push(a); a += d; } return { durs, starts, sIdx }; })();
  // Why: before "backtracked" the cursor makes one calm scan along the input (what a regex normally does: 1 step per character), so the input and the counter are on screen
  // and moving from "Inside" and the lower half is never bare while the voice introduces the regex; it reaches the last box just as the backtracking starts
  const cScan = cInside + .5;
  const curAt = t => {
    if (t < cBack) return { idx: 11 * P(t, cScan, cBack - .05 - cScan, ease.io2), k: -1, u: 0 };
    let k = 0; while (k < 10 && t >= CUR.starts[k] + CUR.durs[k]) k++;
    const u = clamp((t - CUR.starts[k]) / CUR.durs[k]), s0 = CUR.sIdx[k];
    return { idx: u < .78 ? lerp(s0, 11, u / .78) : lerp(11, CUR.sIdx[k + 1], ease.io2((u - .78) / .22)), k, u };
  };
  // Why: 10 to the power of 6 s: the count grows by a constant factor per frame, so it is slow at first and then explodes, like the real matching; it lands on the second "again"
  const cLandSteps = cAgain1 + .2;
  // (it starts at 12, the steps of the calm scan, and reaches just over a million, so it shows 1M+ when it lands)
  const stepsAt = t => (t < cBack ? 1 + Math.round(curAt(t).idx) : Math.round(12 * Math.pow(10, 4.93 * P(t, cBack, cLandSteps - cBack, ease.lin))));
  const fmtSteps = v => (v < 1000 ? String(v) : v < 1e6 ? Math.floor(v / 1000) + 'K' : '1M+');
  S.draw(t => {
    const a = span(t, cInside, cEvery);
    if (a < .004) return '';
    let s = '';
    const kc = pop(t, cInside, .45), kt = pop(t, cInside + .2, .4), swap = P(t, cRegular - .12, .08, ease.lin), cu = curAt(t), hot = t >= cBack;
    // the regex card: its label swaps from INSIDE THE RULE to REGULAR EXPRESSION on "regular"; the border turns coral when the backtracking starts
    let c = R(GX, 590, GW, 210, 26, COL.deep, `stroke="${hot ? COL.coral : COL.peri}" stroke-width="${hot ? 8 : 6}"`);
    c += T(540, 650, 'INSIDE THE RULE', 48, COL.lilac, { a: 'middle', w: 700, op: 1 - swap }) + T(540, 650, 'REGULAR EXPRESSION', 48, COL.lilac, { a: 'middle', w: 700, op: swap });
    c += T(540, 758, REGEX, 88, COL.ink, { a: 'middle', w: 700, m: 1 });
    s += G(clamp(kc * 2), c, { s: grow(kc), cx: 540, cy: 695, dy: 24 * (1 - clamp(kc)) });
    // the sample input: twelve boxes; boxes the cursor has crossed keep a coral heat (more visits, more heat)
    let b = T(GX, 862, 'SAMPLE INPUT', 48, COL.lilac, { w: 700 });
    for (let i = 0; i < 12; i++) {
      let visits = 0; for (let k = 0; k < cu.k; k++) if (CUR.sIdx[k] <= i) visits++;
      if (cu.k >= 0 && cu.u < .78 && CUR.sIdx[cu.k] <= i && cu.idx >= i) visits++;
      b += R(BX0 + i * (BXW + BXG), BXY, BXW, BXH, 12, COL.indigo, `stroke="${COL.peri}" stroke-width="3"`) + R(BX0 + i * (BXW + BXG), BXY, BXW, BXH, 12, COL.coral, `opacity="${f2(Math.min(.5, visits * .07))}"`) + T(bxc(i), BXY + 63, IN[i], 52, COL.ink, { a: 'middle', w: 700, m: 1 });
    }
    // the cursor: a lilac frame that follows the run (a calm scan before "backtracked")
    const cx = bxc(cu.idx), blink = 1;
    b += R(cx - 33, BXY - 6, 66, BXH + 12, 14, COL.lilac, `fill-opacity=".22" stroke="${COL.lilac}" stroke-width="7" opacity="${f2(blink)}"`);
    // the loop arrows: after each run, a coral arc below the input from the last box back to the next start, with a head; it fades in 0.4 s
    for (let k = 0; k <= Math.max(cu.k, 0) && cu.k >= 0; k++) {
      const tj = CUR.starts[k] + .78 * CUR.durs[k], age = t - tj; if (age < 0 || age > CUR.durs[k] * .22 + .45) continue;
      const op = clamp(age / .06) * (1 - clamp((age - CUR.durs[k] * .22) / .45)), xa = bxc(11), xb = bxc(CUR.sIdx[k + 1]), ym = BXY + BXH + 6;
      b += G(op, path(`M${f2(xa)} ${ym}Q${f2((xa + xb) / 2)} ${ym + 78} ${f2(xb)} ${ym + 8}`, COL.coral, 7) + head(xb, ym + 2, 0, -1, COL.coral, 20));
    }
    s += G(clamp(kt * 2), b, { s: grow(kt), cx: 540, cy: 930 });
    // the step counter: STEPS at the left, the number (mono, 200 px) at the right; white while small, coral once it explodes, a hit when it lands
    const v = stepsAt(t), landed = t >= cLandSteps, [sx, sy] = shakeAt(t, cLandSteps, 9), bump = landed ? 1 + .07 * Math.sin(Math.PI * clamp((t - cLandSteps) / .4)) : 1;
    const ks = pop(t, cInside + .3, .4);
    s += G(clamp(ks * 2), T(GX, 1262, 'STEPS', 64, COL.ink2, { w: 700 }) + G(1, T(905, 1270, fmtSteps(v), 200, v >= 1000 ? COL.coral : COL.white, { a: 'end', w: 700, m: 1 }), { s: bump, cx: 700, cy: 1190, dx: sx, dy: sy }), { s: grow(ks), cx: 540, cy: 1190 });
    return G(a, s, { dy: 22 });   // Why: 22 px lower leaves a gap between the two-line kinetic words and the regex card
  });
  S.draw(t => kinetic(t, 'INSIDE', cInside, cRegular - .1, 150, COL.white, 520, 8) + kinetic(t, ['REGULAR', 'EXPRESSION'], cRegular, cThat - .05, 115, COL.lilac, 560, 8) +
    kinetic(t, ['BACK', 'TRACKING'], cBack, cAgain0 - .05, 115, COL.coral, 560, 12) + kinetic(t, 'AGAIN', cAgain0, cAgain1 - .05, 150, COL.white, 520, 10) + kinetic(t, 'AGAIN', cAgain1, cEvery - .1, 165, COL.coral, 520, 14));
  S.panel('the regex in mono, a cursor running along the sample input and jumping back, the step counter climbing to 1M+', cInside, cEvery);

  // ================================================================ 5. "Every server handling web traffic hit 100% CPU."
  // Why: six server tiles (3 x 2, full width), each a half-dial gauge drawn to scale (the arc is the load, the needle points at its end, the dial's end is 100 %); on
  // "hit" every needle swings to the stop, and a big mono number climbs to 100% and lands inside the word "100%". The CPU chip names what the dial measures.
  const TW = 230, TH = 220, TG = 30, tileX = i => GX + (i % 3) * (TW + TG), tileY = i => 600 + Math.floor(i / 3) * (TH + TG);
  const idleLoad = (t, i) => .3 + .07 * (i % 3) + .06 * Math.sin(t * 2.3 + i * 1.7);   // Why: a calm 30-50 % wobble, so before "hit" the servers are visibly healthy and alive
  const cNum = cHit + .62;                                                                // the swing lasts .55 s; the number lands just after
  const loadAt = (t, i) => { const k = P(t, cHit + .04 * i, .55, ease.o3); return k < 1 ? lerp(idleLoad(t, i), 1, k) : 1 - .02 * Math.abs(Math.sin(t * 9 + i * 2)); };
  S.draw(t => {
    const a = span(t, cEvery, cSites);
    if (a < .004) return '';
    let s = '';
    for (let i = 0; i < 6; i++) {
      const k = pop(t, cEvery + .1 * i, .4), v = loadAt(t, i), x = tileX(i), y = tileY(i), cx = x + TW / 2, cy = y + 170, r = 78, hotT = v > .96;
      const th = Math.PI * (1 - v), ex = cx + r * Math.cos(th), ey = cy - r * Math.sin(th), [sx, sy] = shakeAt(t, cCPU, 7, .6);
      let c = R(x, y, TW, TH, 22, COL.deep, `stroke="${hotT ? COL.coral : COL.peri}" stroke-width="${hotT ? 7 : 5}"`);
      c += R(x + 30, y + 24, TW - 60, 22, 8, COL.peri, 'opacity=".55"') + `<circle cx="${x + 46}" cy="${y + 35}" r="5" fill="${hotT ? COL.coral : COL.lilac}"/>`;
      c += path(`M${f2(cx - r)} ${cy}A${r} ${r} 0 0 1 ${f2(cx + r)} ${cy}`, COL.grey, 16, 'opacity=".4"');
      if (v > .01) c += path(`M${f2(cx - r)} ${cy}A${r} ${r} 0 0 1 ${f2(ex)} ${f2(ey)}`, hotT ? COL.coral : COL.lilac, 16);
      c += path(`M${f2(cx)} ${cy}L${f2(cx + (r - 14) * Math.cos(th))} ${f2(cy - (r - 14) * Math.sin(th))}`, COL.white, 8) + `<circle cx="${cx}" cy="${cy}" r="11" fill="${COL.white}"/>`;
      s += G(clamp(k * 2), c, { s: grow(k), cx, cy: y + TH / 2, dy: 20 * (1 - clamp(k)) + (t >= cCPU ? sy : 0), dx: t >= cCPU ? sx : 0 });
    }
    // the big number: idles at about 40 %, then climbs to 100 and lands inside the word "100%"; the CPU chip names it and turns coral on "CPU"
    const kn = pop(t, cServer, .45), val = t < cHit ? Math.round(38 + 6 * Math.sin(t * 3)) : Math.round(lerp(40, 100, P(t, cHit, cNum - cHit, ease.o2))), full = t >= cNum;
    const nW = W('100%', 210, { w: 700, m: 1 }), cw = W('CPU', 48, { w: 600 }) + 44, x0 = 540 - (cw + 28 + nW) / 2, [nx, ny] = shakeAt(t, cNum, 9), bump = full ? 1 + .07 * Math.sin(Math.PI * clamp((t - cNum) / .4)) : 1;
    const hotC = t >= cCPU;
    s += G(clamp(kn * 2), chip(x0 + cw / 2, 1150, 'CPU', hotC ? COL.coral : COL.indigo, hotC ? COL.dark : COL.lilac, hotC ? COL.coral : COL.lilac) + G(1, T(x0 + cw + 28 + nW, 1268, val + '%', 210, full ? COL.coral : COL.white, { a: 'end', w: 700, m: 1 }), { s: bump, cx: x0 + cw + 28 + nW / 2, cy: 1190, dx: nx, dy: ny }), { s: grow(kn), cx: 540, cy: 1190 });
    return G(a, s);
  });
  S.draw(t => kinetic(t, ['EVERY', 'SERVER'], cEvery, cHit - .1, 125, COL.lilac, 560, 8) + kinetic(t, '100% CPU', cCPU, cSites - .1, 150, COL.coral, 520, 14));
  S.panel('six server gauges swing to 100% CPU, the big number lands', cEvery, cSites);

  // ================================================================ 6a. "Sites showed errors for 27 minutes,"
  // Why: one browser window (a loading ring, then 502 Bad Gateway in coral on the dark card, never red) with two more behind it (many sites), and a 60-minute stopwatch
  // whose arc and number count from 0 to 27 and land inside the word "27" (27 of 60 minutes, true to scale).
  const BW = { y: 600, h: 430 };
  S.draw(t => {
    const a = span(t, cSites, cBecause);
    if (a < .004) return '';
    let s = '';
    const kb = pop(t, cSites, .45), ke = pop(t, cShowed, .4), kx = pop(t, cErrors, .45), [bx, by] = shakeAt(t, cShowed, 8);
    // two more windows behind, tilted, on "errors": the same page in many places
    [-3, 3].forEach((rot, i) => { const kk = pop(t, cErrors + .1 * i, .45); s += G(clamp(kk * 1.6) * .9, R(GX + 20, BW.y + 16, GW - 40, BW.h - 20, 28, COL.indigo, `stroke="${COL.peri}" stroke-width="5"`), { rot: rot * kk, cx: 540, cy: BW.y + BW.h / 2, s: lerp(.9, .96, clamp(kk)) }); });
    // the front window: title bar with three dots and an address bar (shapes, no text), then the body
    let w = R(GX, BW.y, GW, BW.h, 28, COL.deep, `stroke="${COL.peri}" stroke-width="6"`) + R(GX, BW.y, GW, 76, 28, COL.indigo) + R(GX, BW.y + 40, GW, 36, 0, COL.indigo);
    for (let i = 0; i < 3; i++) w += `<circle cx="${GX + 44 + i * 36}" cy="${BW.y + 38}" r="9" fill="${COL.peri}"/>`;
    w += R(GX + 190, BW.y + 16, 460, 44, 22, COL.lilac, 'opacity=".22"');
    if (t < cShowed) {   // the page is loading: a spinner (an open arc turning)
      const ang = t * 7;
      w += path(`M${f2(540 + 46 * Math.cos(ang))} ${f2(850 + 46 * Math.sin(ang))}A46 46 0 1 1 ${f2(540 + 46 * Math.cos(ang + 4.2))} ${f2(850 + 46 * Math.sin(ang + 4.2))}`, COL.grey, 9);
    } else {
      w += G(clamp(ke * 2), T(540, 885, '502', 220, COL.coral, { a: 'middle', w: 700, m: 1 }) + T(540, 975, 'Bad Gateway', 64, COL.ink2, { a: 'middle', w: 600 }), { s: grow(ke), cx: 540, cy: 840 });
    }
    s += G(clamp(kb * 2), w, { s: grow(kb), cx: 540, cy: BW.y + BW.h / 2, dy: 24 * (1 - clamp(kb)) + by, dx: bx });
    // the stopwatch (60-minute dial) and the minutes number, below the window
    const cn = c27 + .15, m = Math.round(27 * P(t, cShowed + .15, cn - cShowed - .15, ease.lin)), landed = t >= cn, kw = pop(t, cShowed, .4), kmin = pop(t, cMinutes, .4), [nx, ny] = shakeAt(t, cn, 8);
    const bump = landed ? 1 + .07 * Math.sin(Math.PI * clamp((t - cn) / .4)) : 1;
    s += G(clamp(kw * 2), stopwatch(290, 1180, 98, m / 60, COL.coral, 12), { s: grow(kw), cx: 290, cy: 1180 });
    const numW = W('27', 220, { w: 700, m: 1 });
    s += G(clamp(kw * 2), G(1, T(440, 1258, String(m), 220, landed ? COL.coral : COL.white, { w: 700, m: 1 }), { s: bump, cx: 440 + numW / 2, cy: 1180, dx: nx, dy: ny }) + G(clamp(kmin * 2), T(440 + numW + 22, 1258, 'MIN', 64, COL.ink2, { w: 700 }), { s: grow(kmin), cx: 440 + numW + 70, cy: 1230 }), { s: grow(kw), cx: 620, cy: 1180 });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'ERRORS', cErrors, c27 - .1, 150, COL.coral, 520, 12) + kinetic(t, '27 MINUTES', c27, cBecause - .1, 135, COL.white, 520, 14));
  S.panel('502 Bad Gateway browser windows and the 0 to 27 minute stopwatch', cSites, cBecause);

  // ================================================================ 6b. "because the rule went everywhere at once."
  // Why: one NEW RULE chip at the top and thirteen server dots in an arc below it (one fact: the rule reaches ALL of them). On "went" a line grows from the chip to every
  // dot at the same instant (one shared progress, so none is first), and on "once" every dot turns coral together with a shake.
  const FAN = Array.from({ length: 13 }, (_, i) => { const a = (-75 + 150 * i / 12) * Math.PI / 180; return [540 + 345 * Math.sin(a), 710 + 520 * Math.cos(a)]; });
  const fanOrigin = [540, 700], DOTR = 26;
  // Why: the same drawing serves the failure (all dots coral, from "once") and the lesson's staged rollout in the small panel; here: dots grey until "once"
  const fanLine = (i, k) => { const [x1, y1] = FAN[i], dx = x1 - fanOrigin[0], dy = y1 - fanOrigin[1], d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d, tipD = d - DOTR - 14, e = tipD * k; return { x: fanOrigin[0] + ux * e, y: fanOrigin[1] + uy * e, ux, uy }; };
  S.draw(t => {
    const a = span(t, cBecause, cTest);
    if (a < .004) return '';
    let s = '';
    const kd = pop(t, cBecause, .4), kr = pop(t, cRule1, .4), kl = P(t, cWent, cEverywhere + .2 - cWent, ease.io2), ko = pop(t, cOnce, .3), [sx, sy] = shakeAt(t, cOnce, 7, .5);
    // lines first (under the dots): one shared progress kl for all of them, coral with a head
    for (let i = 0; i < FAN.length; i++) {
      if (kl < .01) break;
      const L = fanLine(i, kl);
      s += path(`M${fanOrigin[0]} ${fanOrigin[1]}L${f2(L.x)} ${f2(L.y)}`, COL.coral, 5, 'opacity=".9"') + head(L.x, L.y, L.ux, L.uy, COL.coral, 14);
    }
    // the dots: grey and waiting until "once", then coral all together, with a halo that pulses
    FAN.forEach(([x, y], i) => {
      const k = pop(t, cBecause + .02 * i, .4), failed = ko > .01;
      let d = `<circle cx="${f2(x)}" cy="${f2(y)}" r="${DOTR}" fill="${failed ? COL.coral : COL.deep}" stroke="${failed ? COL.coral : COL.grey}" stroke-width="5"/>`;
      if (failed) { const u = cyc(t, cOnce, .9); d += ring(x, y, DOTR + 4 + 16 * u, COL.coral, 4, (1 - u) * .6); }
      s += G(clamp(k * 2), d, { s: failed ? 1 + .3 * Math.sin(Math.PI * clamp((t - cOnce) / .3)) : grow(k), cx: x, cy: y, dx: failed ? sx : 0, dy: failed ? sy : 0 });
    });
    s += G(clamp(kr * 2), chip(540, 598, 'NEW RULE', COL.deep, COL.coral, COL.coral), { s: grow(kr), cx: 540, cy: 639, dy: 18 * (1 - clamp(kr)) });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'EVERYWHERE', cEverywhere, cOnce - .1, 135, COL.white, 520, 10) + kinetic(t, ['ALL AT', 'ONCE'], cOnce, cLesson - .08, 125, COL.coral, 560, 14));
  S.panel('one NEW RULE chip fans a line to every server dot at the same instant, all turn coral', cBecause, cTest);

  // ================================================================ 7. "The lesson? Test the worst-case input, and roll out slowly."
  // Why: two stacked cards, one fact each. TOP: the same regex gets a stopwatch that runs on "worst-case" and a white check on "input" (the test passes before the
  // rule ships). BOTTOM: the same servers, now lit one by one (1, then a few, then all) with checks: the rollout is staged. On "The lesson" the failure fan from beat 6b still stands.
  S.draw(t => {
    const a = span(t, cTest, cEnd);
    if (a < .004) return '';
    let s = '';
    // top card: WORST-CASE INPUT TEST
    const k1 = pop(t, cTest, .45), tCheck = cInput + .3, ok = t >= tCheck, swK = clamp((t - cWorst) / (tCheck - cWorst)), kk = pop(t, tCheck, .4);
    let c = R(GX, 590, GW, 290, 26, COL.deep, `stroke="${ok ? COL.white : COL.peri}" stroke-width="${ok ? 8 : 6}"`) + chip(540, 610, 'WORST-CASE INPUT TEST', COL.indigo, COL.lilac, COL.lilac);
    c += T(GX + 44, 810, REGEX, 72, COL.ink, { w: 700, m: 1 });
    if (!ok) c += stopwatch(830, 775, 46, t >= cWorst ? swK * .9 : 0, COL.lilac, 9, false);
    else c += `<circle cx="830" cy="775" r="${f2(46 * grow(kk))}" fill="${COL.white}"/>` + check(830, 775, 20, COL.dark, 9);
    s += G(clamp(k1 * 2), c, { s: grow(k1), cx: 540, cy: 735, dy: 24 * (1 - clamp(k1)) });
    // bottom card: STAGED ROLLOUT, eight servers lit one by one, and a progress bar measured against the eight
    const k2 = pop(t, cTest + .15, .45), kc = pop(t, cRoll, .4);
    const litAt = [cRoll, cOut, cOut + .18, cSlowly, cSlowly + .2, cSlowly + .4, cSlowly + .6, cSlowly + .8];
    let b = R(GX, 930, GW, 360, 26, COL.deep, `stroke="${COL.peri}" stroke-width="6"`);
    b += G(clamp(kc * 2), chip(540, 950, 'STAGED ROLLOUT', COL.indigo, COL.lilac, COL.lilac), { s: grow(kc), cx: 540, cy: 991, dy: 14 * (1 - clamp(kc)) });
    let lit = 0;
    litAt.forEach((tl, i) => {
      const x = 540 + (i - 3.5) * 88, kl = pop(t, tl, .35); lit += clamp(kl);
      b += `<circle cx="${f2(x)}" cy="1128" r="30" fill="${kl > .02 ? COL.white : COL.deep}" stroke="${kl > .02 ? COL.white : COL.grey}" stroke-width="5"${kl > .02 ? '' : ' stroke-dasharray="9 8"'}/>`;
      if (kl > .02) b += G(clamp(kl * 2), check(x, 1128, 12, COL.dark, 7), { s: grow(kl), cx: x, cy: 1128 });
    });
    b += R(GX + 40, 1208, GW - 80, 28, 14, COL.grey, 'opacity=".3"') + R(GX + 40, 1208, Math.max(0, (GW - 80) * lit / 8), 28, 14, COL.lilac);
    s += G(clamp(k2 * 2), b, { s: grow(k2), cx: 540, cy: 1110, dy: 24 * (1 - clamp(k2)) });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'THE LESSON', cLesson, cTest - .05, 150, COL.lilac, 520, 8) + kinetic(t, ['WORST-CASE', 'INPUT'], cWorst, cRoll - .08, 115, COL.white, 560, 8) + kinetic(t, ['ROLL OUT', 'SLOWLY'], cRoll, cEnd - .1, 125, COL.lilac, 560, 8));
  S.panel('the lesson: the regex gets a stopwatch and a check, the rollout lights 1, a few, then all', cTest, cEnd);

  // ================================================================ 8. end card (the component of reels 1 to 5: same card, part 6/10, teaser for part 7)
  // Why: frame 0's hero returns small (the code card with its coral line over a ring of coral server dots), so the loop from the last frame to frame 0 reads as the same
  // picture coming back. It is drawn in the end card's 1080 x 150 box, so the coordinates are local to that box; it has no text (the 48 px floor).
  const endHero = (() => {
    let s = ring(540, 75, 66, COL.peri, 5);
    for (let i = 0; i < 9; i++) { const a = i * 0.698 + .3; s += `<circle cx="${f2(540 + 52 * Math.cos(a))}" cy="${f2(75 + 52 * Math.sin(a))}" r="7" fill="${COL.coral}"/>`; }
    return s + codeCard(540, 75, 200, 74, false, .6);
  })();
  O.endCard({ hero: endHero, part: 6, next: ['<span style="color:#E8D2FF">Next:</span> one setting broke', 'Reddit, Amazon and gov.uk'], followText: 'Follow for part 7', cEnd, cPart: cPart - .1, cNext: cBiggest, cUrl: cEver, cFollow });
  S.panel('end card: series, part 6/10, next, follow', cEnd, S.TOTAL + 1);
};

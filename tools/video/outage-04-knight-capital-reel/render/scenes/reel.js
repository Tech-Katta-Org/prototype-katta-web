/* Reel 4 of "Biggest outages ever": Knight Capital, 1 August 2012 (PREPRODUCTION.md is the spec).
   Every time in it is a word cue from audio/reel.words.json. Frame 0 is the hook, fully on (no fade-in): the series tag, "$460 MILLION in 45
   minutes" (the number coral), and a hero card with the loss counter at its final value over a live falling chart. Then: the counter lands on
   "million" and a stopwatch counts to 45; the date card; eight servers get the new code one by one and one is missed; zoom into the missed
   server (old dead code, a reused flag flips on and wakes it); order chips pour out faster and faster while a counter lands on "million";
   the lesson (automated deploy ticks all eight together, the dead code is deleted); the end card.
   Facts only from the SEC order against Knight Capital (see the PREPRODUCTION table); no stock tickers, no logos (generic BUY / SELL chips);
   the "NEW" / "OLD" labels, the flag toggle and the code panel are generic drawings, not Knight's real systems. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp } = S, { C, T, R, ring, path, W, tag, cross, f2 } = K;
  const O = OUTAGE(S), { COL, pop, wpx, shakeAt, span, cyc, grow, G, rnd, head, check, kinetic } = O;
  // Why: a short alias keeps the long cue list readable; every time in the scene still comes from the voice's word list
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);

  // ================================================================ the cues (the narration is the clock)
  const cLost = cue('lost'), c460 = cue('460'), cMillion0 = cue('million', 0), cDollars = cue('dollars'), c45 = cue('45'), cMinutes = cue('minutes');   // beat 1
  const cAug = cue('August'), cDay = cue('1'), c2012 = cue('2012');                                                                                     // beat 2
  const cKnight = cue('Knight'), cCapital = cue('Capital'), cPut = cue('put'), cNew = cue('new'), cCode0 = cue('code', 0), cEight = cue('eight'), cServers = cue('servers');   // beat 3
  const cOne = cue('One'), cServer = cue('server'), cMissed = cue('missed');                                                                            // beat 4
  const cIt = cue('It still'), cStill = cue('still'), cOld = cue('old'), cDead0 = cue('dead', 0), cReused = cue('reused'), cFlag = cue('flag'), cWoke = cue('woke'), cUp = cue('up');   // beat 5
  const cSent = cue('sent'), cAbout = cue('about'), cMillion1 = cue('million', 1), cTrades = cue('trades'), cNobody = cue('nobody');                  // beat 6
  const cThe = cue('The lesson'), cAutomate = cue('Automate'), cDeploys = cue('deploys'), cDelete = cue('delete'), cCode2 = cue('code', 2);            // beat 7
  const cEnd = cue("That's part"), cPart5 = cue('part', 0), cBiggest = cue('biggest'), cEver = cue('ever'), cFollow = cue('Follow');                  // end card

  S.capFrom = cAug - .05;                  // Why: the hook is big text and says the first sentence, so the pill starts with "August 1, 2012"
  S.capHide = [[cEnd - .1, S.TOTAL + 1]];  // Why: the end card is big text that already says the sentence; the pill would repeat it
  O.seriesTag(4, cEnd);                    // Why: "part 4 of 10" from frame 0 to the end card (the PREPRODUCTION series rules)

  // ================================================================ shared geometry
  // Why: every hero is at most x 165-915 (750 px), so the 3 % pop-in scale never reaches the right 150 px (x 930) or the left safe edge
  const GX = 165, GW = 750;
  // Why: a centred label chip in one call, so every label is measured with the real font and padded 22 px each side (never overflows its tile)
  const chip = (cx, y, s, fill, ink, stroke, z = 48) => tag(cx, y, s, fill, ink, z, { mid: true, stroke });

  // Why: the server rack is two rows of four (2 x 4), because eight in one row would be 94 px wide each and could not hold a 48 px label
  const SW = 165, SH = 210, SGAP = 30, sx = c => GX + c * (SW + SGAP), sy = r => [715, 955][r];   // 4 x 165 + 3 x 30 = 750 px (x 165-915)

  // Why: one server drawing for every beat, in four states: 'wait' (periwinkle, no label), 'new' (lilac, "NEW" + white check: the deploy landed),
  // 'alert' (coral outline, no label: the eye is sent to the server before the word "missed"), 'old' (coral outline, "OLD": the missed one). The state is the story, so it is the only thing that changes between beats.
  const srv = (x, y, w, h, st) => {
    const col = st === 'new' ? COL.lilac : (st === 'old' || st === 'alert') ? COL.coral : COL.peri, lw = st === 'wait' ? 5 : 8;
    let s = R(x, y, w, h, 20, st === 'new' ? COL.indigo : COL.deep, `stroke="${col}" stroke-width="${lw}"`);
    for (let i = 0; i < 3; i++) s += R(x + 24, y + 26 + i * 18, w - 48, 10, 5, col, 'opacity=".55"');
    s += `<circle cx="${f2(x + w - 30)}" cy="${f2(y + 28)}" r="7" fill="${st === 'old' ? COL.coral : st === 'new' ? '#fff' : COL.lilac}" opacity=".9"/>`;
    if (st === 'new') s += T(x + w / 2, y + 138, 'NEW', 48, COL.lilac, { a: 'middle', w: 700 }) + check(x + w / 2, y + 170, 18, COL.white, 8);
    if (st === 'old') s += T(x + w / 2, y + 138, 'OLD', 48, COL.coral, { a: 'middle', w: 700 });
    return s;
  };

  // ================================================================ 1. frame 0 and "A trading firm lost 460 million dollars in 45 minutes."
  // Why: the hook is final from frame 0 (the cover IS frame 0): the number the whole reel is about, in coral, 124 px or the largest size that fits
  const HK = (() => { let z = 130; while (Math.max(W('$460 MILLION', z, { w: 700 }), W('in 45 minutes', z, { w: 700 })) > 780) z--; return z; })();
  S.draw(t => {
    const ex = P(t, cAug - .2, .12, ease.o2);
    if (ex >= 1) return '';
    const s = G(1, T(540, 462, '$460 MILLION', HK, COL.coral, { a: 'middle', w: 700 })) + G(1, T(540, 462 + Math.round(HK * .97), 'in 45 minutes', HK, COL.white, { a: 'middle', w: 700 }));
    return G(1 - ex, s, { dy: -30 * ex });
  });

  // the hero card: loss counter over a live falling chart and a stopwatch. Card x 165-915, y 650-1260 (750 x 610).
  const HC = { x: GX, y: 650, w: GW, h: 610 };
  const CZ = Math.min(210, 690 / wpx('-$460M', { w: 700 }));   // Why: the counter is as big as 690 px allows (200 px or more, the number rule)
  // Why: the chart's overall fall is fixed (high left, low right) and the wiggle scrolls left, so it reads as a live price ticking down
  // from the very first frame, while the final loss number on the counter stays true (no counting up that frame 0 would have to hide).
  const CH0 = { x: 195, y: 960, w: 440, h: 270 };
  const wig = u => 24 * Math.sin(u * 2.1) + 16 * Math.sin(u * 4.7 + 1.1) + 9 * Math.sin(u * 9.3 + 2.2);   // Why: three sines make an irregular but repeatable tick pattern
  const fallPts = (t, n = 44) => Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n, y = CH0.y + CH0.h * (.12 + .74 * u) + wig(i * .55 + t * 5.5);
    return [CH0.x + CH0.w * u, clamp(y, CH0.y + 8, CH0.y + CH0.h - 8)];
  });
  const heroCard = t => {
    const lostK = pop(t, cLost, .4), kN = pop(t, c460, .4), kM = pop(t, cMillion0, .5), [sx0, sy0] = shakeAt(t, cMillion0, 9);
    // the card turns coral on "lost" (the pain starts) and the counter is white for a blink on "460" then coral again on "million" (it lands)
    const edge = COL.coral, op = lostK > .01 ? 1 : .85;
    let s = R(HC.x, HC.y, HC.w, HC.h, 30, COL.deep, `stroke="${edge}" stroke-width="${f2(6 + 3 * Math.sin(Math.PI * clamp((t - cLost) / .5)))}" opacity="${op}"`);
    s += T(HC.x + 36, HC.y + 66, 'TRADING LOSS', 48, COL.lilac, { w: 600 });
    const flash = t >= c460 && t < c460 + .18;
    const bump = t >= cMillion0 ? 1 + .07 * Math.sin(Math.PI * clamp((t - cMillion0) / .4)) : 1;
    s += G(1, T(540, HC.y + 270, '-$460M', CZ, flash ? '#fff' : COL.coral, { a: 'middle', w: 700 }), { s: bump, cx: 540, cy: HC.y + 200, dx: sx0, dy: sy0 });
    if (t >= cMillion0) { const rk = cyc(t, cMillion0, 1.1); s += R(HC.x - 12 * ease.o3(rk), HC.y - 12 * ease.o3(rk), HC.w + 24 * ease.o3(rk), HC.h + 24 * ease.o3(rk), 30 + 12 * ease.o3(rk), 'none', `stroke="${COL.coral}" stroke-width="5" opacity="${f2((1 - rk) * .6)}"`); }   // Why: the ring grows by at most 12 px, so it stays inside x 927 and 24 px above the pill
    // the chart: area + line + a head dot at the lowest point (the price right now)
    const pts = fallPts(t), d = 'M' + pts.map(p => f2(p[0]) + ' ' + f2(p[1])).join('L');
    s += R(CH0.x - 10, CH0.y - 10, CH0.w + 20, CH0.h + 20, 20, '#14141C', 'opacity=".9"');
    s += path(`M${CH0.x} ${f2(CH0.y + CH0.h * .12)}H${CH0.x + CH0.w}`, COL.grey, 3, 'stroke-dasharray="8 10" opacity=".6"');   // the opening level, so the fall is measured against something
    s += `<path d="${d}L${f2(CH0.x + CH0.w)} ${CH0.y + CH0.h}L${CH0.x} ${CH0.y + CH0.h}Z" fill="${COL.coral}" opacity=".16"/>` + path(d, COL.coral, 7);
    const hp = pts[pts.length - 1]; s += `<circle cx="${f2(hp[0])}" cy="${f2(hp[1])}" r="${f2(10 + 3 * Math.sin(t * 9))}" fill="#fff"/>`;
    // the stopwatch (right of the chart): the hand sweeps 0 to 45 minutes from "dollars" and lands on "45"; the unit arrives on "minutes"
    const D0 = { x: 775, y: 1070, r: 88 }, sw = P(t, cDollars, c45 - cDollars, ease.io2), land = t >= c45, kw = pop(t, c45, .4);
    s += R(D0.x - 16, D0.y - D0.r - 26, 32, 18, 6, COL.peri) + ring(D0.x, D0.y, D0.r, COL.peri, 8, 1) + `<circle cx="${D0.x}" cy="${D0.y}" r="${D0.r - 4}" fill="${COL.indigo}"/>`;
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; s += path(`M${f2(D0.x + Math.sin(a) * (D0.r - 18))} ${f2(D0.y - Math.cos(a) * (D0.r - 18))}L${f2(D0.x + Math.sin(a) * (D0.r - 8))} ${f2(D0.y - Math.cos(a) * (D0.r - 8))}`, COL.peri, 4); }
    const ang = sw * 1.5 * Math.PI;   // Why: 45 of 60 minutes is three quarters of a full turn, so the hand ends at 9 o'clock
    s += path(`M${D0.x} ${D0.y}L${f2(D0.x + Math.sin(ang) * 62)} ${f2(D0.y - Math.cos(ang) * 62)}`, land ? COL.coral : COL.white, 8) + `<circle cx="${D0.x}" cy="${D0.y}" r="9" fill="#fff"/>`;
    const num = String(Math.round(45 * sw)), nb = land ? 1 + .1 * Math.sin(Math.PI * clamp((t - c45) / .35)) : 1;
    s += G(1, T(D0.x + 10, 1218, num, 80, land ? COL.coral : COL.ink2, { a: 'end', w: 700 }), { s: nb, cx: D0.x - 30, cy: 1190 });
    s += G(clamp(pop(t, cMinutes, .35) * 2), T(D0.x + 22, 1218, 'min', 56, COL.ink2, { w: 600 }), { s: grow(pop(t, cMinutes, .35)), cx: D0.x + 70, cy: 1195 });
    return G(1, s);
  };
  S.draw(t => { const fade = 1 - P(t, cAug - .08, .1, ease.o2); return fade < .004 ? '' : G(fade, heroCard(t)); });
  S.panel('hook + series tag, loss counter over a falling chart, stopwatch to 45', 0, cAug);

  // ================================================================ 2. "August 1, 2012.": the date card
  // Why: the SEC order gives 1 August 2012 and the open of trading; 9:30 AM is the market's opening time. The day slams in on its spoken "1".
  S.draw(t => O.dateCard(t, cAug, cKnight, { month: 'AUGUST', year: '2012', day: '1', cMonth: cAug, cDay, cYear: c2012, tag: '9:30 AM · market open', cTag: c2012 + .7 }));
  S.panel('date card 1 AUGUST 2012, 9:30 AM market open', cAug, cKnight);

  // ================================================================ 3 + 4. "Knight Capital put new code on eight servers. One server was missed."
  // Why: the rack stays on screen through both sentences, so "missed" visibly changes the same picture (server 8 never gets its NEW check) instead of a new one.
  const dT = k => cCode0 + .1 + k * .2;                         // Why: the new code lands on servers 1-7 one after another, 0.2 s apart, starting on "code"; server 8 gets none
  S.draw(t => {
    const a = P(t, cKnight - .08, .1, ease.o2) * (1 - P(t, cIt - .05, .18, ease.o2));
    if (a < .004) return '';
    let s = '';
    // the firm, as a label chip above the rack
    const kk = pop(t, cKnight, .4);
    s += G(clamp(kk * 2), chip(540, 600, 'KNIGHT CAPITAL', COL.indigo, COL.lilac, COL.lilac), { s: grow(kk), cx: 540, cy: 641, dy: 16 * (1 - clamp(kk)) });
    for (let k = 0; k < 8; k++) {
      const x = sx(k % 4), y = sy(Math.floor(k / 4)), pk = pop(t, cCapital + .04 * k, .4), cx = x + SW / 2, cy = y + SH / 2;
      const missed = k === 7, st = missed ? (t >= cMissed ? 'old' : t >= cOne ? 'alert' : 'wait') : (t >= dT(k) ? 'new' : 'wait');
      let pu = 1, [dx, dy] = [0, 0];
      if (!missed && t >= dT(k)) {
        pu = 1 + .07 * Math.sin(Math.PI * clamp((t - dT(k)) / .3));
        const rk = clamp((t - dT(k)) / .4);   // Why: a lilac ring from the tile's own edge (at most 10 px) is the "landed" tick, and it stays inside x 925
        if (rk < 1) s += R(x - 10 * rk, y - 10 * rk, SW + 20 * rk, SH + 20 * rk, 20 + 10 * rk, 'none', `stroke="${COL.lilac}" stroke-width="4" opacity="${f2((1 - rk) * .7)}"`);
      }
      if (missed) {
        // Why: from "One" the eighth tile's outline turns coral and pulses (the viewer's eye is sent to it before the word "missed"); on "missed" it shakes and says OLD
        if (t >= cOne) { const rk = cyc(t, cOne, .8), e = 12 * ease.o3(rk); s += R(x - e, y - e, SW + 2 * e, SH + 2 * e, 20 + e, 'none', `stroke="${COL.coral}" stroke-width="5" opacity="${f2((1 - rk) * .75)}"`); }
        [dx, dy] = shakeAt(t, cMissed, 8);
      }
      const tile = srv(x, y, SW, SH, st);
      s += G(clamp(pk * 2), tile, { s: grow(pk) * pu, cx, cy, dy: 24 * (1 - clamp(pk)) + dy, dx });
    }
    // the label under the rack: "NEW CODE ON 8 SERVERS" on "new", then "NEW CODE ON 7 OF 8" in coral on "missed" (the claim, measured against the picture)
    const kl = pop(t, cNew, .4), sw = pop(t, cMissed, .4), gone = P(t, cMissed - .12, .08, ease.lin);   // Why: the old label is gone 3 frames before the new one pops, so the two never overlap
    s += G(clamp(kl * 2) * (1 - gone), chip(540, 1195, 'NEW CODE ON 8 SERVERS', COL.indigo, COL.lilac, COL.lilac), { s: grow(kl), cx: 540, cy: 1236, dy: 12 * (1 - clamp(kl)) });
    s += G(clamp(sw * 2), chip(540, 1195, 'NEW CODE ON 7 OF 8', COL.indigo, COL.coral, COL.coral), { s: grow(sw), cx: 540, cy: 1236, dy: 12 * (1 - clamp(sw)) });
    return G(a, s);
  });
  S.draw(t => kinetic(t, ['KNIGHT', 'CAPITAL'], cKnight, cNew - .3, 115, COL.lilac, 560, 8) + kinetic(t, 'NEW CODE', cNew, cEight - .1, 150, COL.lilac, 520, 8) + kinetic(t, '8 SERVERS', cEight, cOne - .1, 150, COL.white, 520, 8) +
    kinetic(t, ['ONE', 'SERVER'], cOne, cMissed - .1, 115, COL.white, 560, 8) + kinetic(t, '1 MISSED', cMissed, cIt - .1, 150, COL.coral, 520, 14));
  S.panel('Knight Capital: new code lands on servers 1 to 7, server 8 is missed', cKnight, cIt);

  // ================================================================ 5. "It still had old, dead code, and a reused flag woke it up.": zoom into server 8
  // Why: a big server with an "OLD, DEAD CODE" panel (dusty: cobweb, grey bars, dashed edge) and a toggle called REUSED FLAG; the flag flips on at "woke", the dead code lights
  // coral. The picture is the SEC's account: new code reused a flag that once switched on the old code, so orders with the flag set woke it on the one server that still had it.
  const CHS = { x: 180, y: 610, w: 720, h: 640 }, PN = { x: 215, y: 710, w: 650, h: 300 }, TG = { x: 235, y: 1075, w: 250, h: 100 };
  const T8 = [sx(3) + SW / 2, sy(1) + SH / 2], CC = [540, 930];   // Why: the zoom starts exactly on tile 8 of the rack and ends centred, so the eye follows the missed server in
  S.draw(t => {
    const a = P(t, cIt - .05, .08, ease.o2) * (1 - P(t, cSent - .08, .1, ease.o2));
    if (a < .004) return '';
    const kz = P(t, cIt - .05, .6, ease.o3), woke = t >= cWoke, kw = P(t, cWoke, .25, ease.o3), [shx, shy] = shakeAt(t, cWoke, 10);
    let s = R(CHS.x, CHS.y, CHS.w, CHS.h, 36, COL.deep, `stroke="${COL.coral}" stroke-width="8"`) + R(CHS.x, CHS.y, CHS.w, 76, 36, COL.indigo) + R(CHS.x, CHS.y + 40, CHS.w, 36, 0, COL.indigo);
    const kh = pop(t, cStill + .2, .35);   // Why: the header text waits for the zoom to finish, so no text is ever smaller than 48 px on screen
    s += G(clamp(kh * 2), `<circle cx="${CHS.x + 40}" cy="${CHS.y + 38}" r="10" fill="${COL.coral}"/>` + T(CHS.x + 72, CHS.y + 54, 'SERVER 8', 48, COL.ink, { w: 700 }));
    // the code panel: appears on "old", dusty and grey; on "woke" it lights coral
    const ko = pop(t, cOld, .45), pc = woke ? COL.coral : COL.grey;
    let p = R(PN.x, PN.y, PN.w, PN.h, 22, '#1B1B26', `stroke="${pc}" stroke-width="${woke ? 8 : 5}"${woke ? '' : ' stroke-dasharray="14 10"'}`);
    p += T(PN.x + 28, PN.y + 64, 'OLD, DEAD CODE', 48, woke ? COL.coral : COL.ink2, { w: 700 });
    [[.92, 0], [.62, 1], [.78, 2], [.4, 3]].forEach(([f, i]) => { p += R(PN.x + 28, PN.y + 112 + i * 44, (PN.w - 56) * f, 16, 8, pc, `opacity="${woke ? .85 : .5}"`); });
    // dust: a cobweb in the top right corner (no label near it) and a few specks, so it reads as old and forgotten
    if (!woke) {
      const wx = PN.x + PN.w, wy = PN.y;
      p += path(`M${wx - 90} ${wy + 6}Q${wx - 40} ${wy + 40} ${wx - 6} ${wy + 90}`, COL.grey, 3, 'opacity=".6"') + path(`M${wx - 60} ${wy + 6}Q${wx - 30} ${wy + 20} ${wx - 6} ${wy + 58}`, COL.grey, 3, 'opacity=".6"') + path(`M${wx - 84} ${wy + 30}L${wx - 30} ${wy + 30}`, COL.grey, 2, 'opacity=".45"');
      [[520, 150], [330, 255], [620, 236], [240, 190]].forEach(([dx, dy]) => { p += `<circle cx="${PN.x + dx}" cy="${PN.y + dy}" r="4" fill="${COL.grey}" opacity=".45"/>`; });
    }
    s += G(clamp(ko * 2), p, { s: grow(ko) * (woke ? 1 + .035 * Math.sin(Math.PI * clamp((t - cWoke) / .4)) : 1), cx: 540, cy: PN.y + PN.h / 2, dy: 20 * (1 - clamp(ko)), dx: shx * .6 });
    // the flag toggle: appears on "reused", flips on at "woke" (the knob slides, the track turns coral), a short coral arrow shows it driving the old code
    const kf = pop(t, cDead0, .4), kr = pop(t, cReused, .35), kx = lerp(TG.x + 50, TG.x + TG.w - 50, kw);
    let g = R(TG.x, TG.y, TG.w, TG.h, 50, woke ? COL.coral : '#1B1B26', `stroke="${woke ? COL.coral : COL.peri}" stroke-width="6"`);
    g += woke ? T(TG.x + 26, TG.y + 66, 'ON', 48, COL.dark, { w: 700 }) : T(TG.x + TG.w - 26, TG.y + 66, 'OFF', 48, COL.ink2, { a: 'end', w: 700 });
    g += `<circle cx="${f2(kx)}" cy="${TG.y + TG.h / 2}" r="38" fill="${woke ? '#fff' : COL.peri}"/>`;
    // Why: the toggle sits there from "dead" with the plain label FLAG (the lower half of the server is never empty); on "reused" the label becomes REUSED FLAG with a small pulse
    g += G(1, T(TG.x + TG.w + 36, TG.y + 66, t >= cReused ? 'REUSED FLAG' : 'FLAG', 48, woke ? COL.coral : COL.lilac, { w: 700 }), { s: t >= cReused ? 1 + .05 * Math.sin(Math.PI * clamp((t - cReused) / .35)) : 1, cx: TG.x + TG.w + 36, cy: TG.y + 50 });
    if (woke) g += path(`M${TG.x + 125} ${TG.y - 8}V${PN.y + PN.h + 14}`, COL.coral, 7) + head(TG.x + 125, PN.y + PN.h + 10, 0, -1, COL.coral, 22);
    s += G(clamp(kf * 2), g, { s: grow(kf), cx: 540, cy: TG.y + TG.h / 2, dy: 18 * (1 - clamp(kf)) });
    // rings out of the chassis on "woke" and "up": the alarm
    if (woke) for (let i = 0; i < 2; i++) { const rk = cyc(t, cWoke + i * .5, 1), e = 12 * ease.o3(rk); s += R(CHS.x - e, CHS.y - e, CHS.w + 2 * e, CHS.h + 2 * e, 36 + e, 'none', `stroke="${COL.coral}" stroke-width="5" opacity="${f2((1 - rk) * .6)}"`); }
    return G(a, s, { s: lerp(.23, 1, kz), cx: CC[0], cy: CC[1], dx: (T8[0] - CC[0]) * (1 - kz), dy: (T8[1] - CC[1]) * (1 - kz) });
  });
  S.draw(t => kinetic(t, ['OLD,', 'DEAD CODE'], cOld, cReused - .15, 115, COL.lilac, 560, 8) + kinetic(t, ['REUSED', 'FLAG'], cReused, cWoke - .1, 115, COL.white, 560, 8) + kinetic(t, 'WOKE UP', cWoke, cSent - .1, 165, COL.coral, 520, 14));
  S.panel('zoom into server 8: old dead code, the reused flag flips on and wakes it', cIt, cSent);

  // ================================================================ 6. "It sent about 4 million trades nobody wanted.": order chips pour out of server 8
  // Why: server 8 returns small at the top with a feed bar under it; BUY / SELL chips (generic, no tickers) fall from the bar in five lanes, faster and faster, and the counter
  // underneath lands "4M+" on "million". Chips fade out before the counter, so no chip text ever overlaps the number.
  const LANES = [240, 390, 540, 690, 840], CHW = 144, CHT0 = 815, CHT1 = 950, CHL = .36, BAR = 790;
  // Why: the spawn gaps shrink geometrically (0.34 s down to 0.06 s), which is the "faster and faster"; the floor of 0.06 s keeps chips in the same lane (every 5th) at least 100 px apart
  const SPAWN = (() => { const a = []; let t = cSent + .25, gap = .34; while (t < cThe - .2) { a.push(t); t += gap; gap = Math.max(.06, gap * .87); } return a; })();
  const orderChip = (cx, y, buy, op) => R(cx - CHW / 2, y, CHW, 82, 41, buy ? COL.coral : COL.indigo, `stroke="${COL.coral}" stroke-width="3" opacity="${f2(op)}"`) + T(cx, y + 58, buy ? 'BUY' : 'SELL', 48, buy ? COL.dark : '#fff', { a: 'middle', w: 700, op });
  S.draw(t => {
    const a = span(t, cSent, cThe);
    if (a < .004) return '';
    const k0 = pop(t, cSent, .45);
    let s = R(360, 600, 360, 140, 28, COL.deep, `stroke="${COL.coral}" stroke-width="7"`) + T(540, 686, 'SERVER 8', 48, COL.ink, { a: 'middle', w: 700 }) + `<circle cx="690" cy="628" r="8" fill="${COL.coral}"/>`;
    s += G(clamp(k0 * 2), path(`M540 742V${BAR}`, COL.coral, 6) + path(`M${LANES[0] - 60} ${BAR}H${LANES[4] + 60}`, COL.coral, 6) + LANES.map(x => path(`M${x} ${BAR}V${BAR + 18}`, COL.coral, 5)).join(''), { s: 1 });
    SPAWN.forEach((st, i) => {
      const u = (t - st) / CHL; if (u < 0 || u > 1) return;
      const y = lerp(CHT0, CHT1, u), op = Math.min(1, u * 8) * Math.min(1, (1 - u) * 5);   // Why: a chip fades in right under the bar and out well above the counter
      s += orderChip(LANES[(i * 3) % 5], y, rnd(i + 3) > .5, op);
    });
    // the counter: counts up from "sent" and lands "4M+" on "million"; mono, so the changing digits do not jitter
    const v = 4 * P(t, cSent + .1, cMillion1 - cSent - .1, ease.o2), landed = t >= cMillion1, bump = landed ? 1 + .08 * Math.sin(Math.PI * clamp((t - cMillion1) / .35)) : 1;
    const [dx, dy] = shakeAt(t, cMillion1, 8), kc = pop(t, cAbout, .4);
    s += G(clamp(kc * 2), G(1, T(540, 1190, landed ? '4M+' : v.toFixed(1) + 'M', 200, landed ? COL.coral : COL.white, { a: 'middle', w: 700, m: 1 }), { s: bump, cx: 540, cy: 1120, dx, dy }), { s: grow(kc), cx: 540, cy: 1120 });
    const kt = pop(t, cTrades, .4);
    s += G(clamp(kt * 2), chip(540, 1215, 'TRADES NOBODY WANTED', COL.indigo, COL.coral, COL.coral), { s: grow(kt), cx: 540, cy: 1256, dy: 12 * (1 - clamp(kt)) });
    return G(a, s);
  });
  S.draw(t => kinetic(t, ['4 MILLION', 'TRADES'], cSent + .2, cNobody - .12, 115, COL.white, 560, 10) + kinetic(t, ['NOBODY', 'WANTED'], cNobody, cThe - .1, 115, COL.coral, 560, 12));
  S.panel('server 8 pours out BUY / SELL chips, counter lands 4M+', cSent, cThe);

  // ================================================================ 7. "The lesson? Automate deploys, and delete dead code."
  // Why: the same eight servers, now as a compact grid: on "deploys" all eight tick together (an automated deploy is all-or-nothing and verified), and on "delete" / "code" the dead
  // code block (the thing that was missed) is removed for good. The old block is on screen from "The", so the lower half is never empty.
  const MW = SW, MH = 105, mY = [700, 825];
  const BK = { x: GX, y: 1175, w: GW, h: 105 };
  S.draw(t => {
    const a = span(t, cThe, cEnd);
    if (a < .004) return '';
    let s = '';
    // the automated deploy chip, then the eight tiles all ticked at once on "deploys", then the 8/8 badge
    const kc = pop(t, cAutomate, .4), ticked = t >= cDeploys, kd = pop(t, cDeploys, .45);
    s += G(clamp(kc * 2), chip(540, 600, 'AUTOMATED DEPLOY', COL.indigo, COL.lilac, COL.lilac), { s: grow(kc), cx: 540, cy: 641, dy: 16 * (1 - clamp(kc)) });
    for (let k = 0; k < 8; k++) {
      const x = sx(k % 4), y = mY[Math.floor(k / 4)], pk = pop(t, cThe + .03 * k, .4), cx = x + MW / 2, cy = y + MH / 2;
      let tile = R(x, y, MW, MH, 18, ticked ? COL.indigo : COL.deep, `stroke="${ticked ? COL.lilac : COL.peri}" stroke-width="${ticked ? 8 : 5}"`);
      for (let i = 0; i < 2; i++) tile += R(x + 22, y + 18 + i * 16, MW - 44, 8, 4, ticked ? COL.lilac : COL.peri, 'opacity=".55"');
      if (ticked) tile += check(cx, y + 74, 14, COL.white, 8);
      s += G(clamp(pk * 2), tile, { s: grow(pk) * (ticked ? 1 + .07 * Math.sin(Math.PI * clamp((t - cDeploys) / .3)) : 1), cx, cy, dy: 24 * (1 - clamp(pk)) });
    }
    if (ticked) { const rk = clamp((t - cDeploys) / .5); if (rk < 1) s += R(GX - 10 * rk, mY[0] - 10 * rk, GW + 20 * rk, mY[1] + MH - mY[0] + 20 * rk, 22, 'none', `stroke="${COL.lilac}" stroke-width="4" opacity="${f2((1 - rk) * .7)}"`); }   // Why: one ring around the whole grid says "together"; it stays inside x 925
    const [dx, dy] = shakeAt(t, cDeploys, 7);
    s += G(clamp(kd * 2), check(445, 995, 34, COL.white, 11) + T(500, 1030, '8/8', 110, COL.white, { w: 700 }), { s: grow(kd), cx: 540, cy: 990, dx, dy });
    // the delete chip and the dead code block: the block dims, gets struck on "delete", and goes on "code"
    const kx = pop(t, cDelete, .4), dv = P(t, cCode2, .35, ease.o2), kb = pop(t, cThe + .25, .45);
    s += G(clamp(kx * 2), chip(540, 1062, 'DELETE DEAD CODE', COL.indigo, COL.lilac, COL.lilac), { s: grow(kx), cx: 540, cy: 1103, dy: 14 * (1 - clamp(kx)) });
    // Why: on "delete" the block's edge turns solid lilac (selected for removal) instead of a strike-through line, because a line across the label would break "lines never cross labels"
    const sel = t >= cDelete;
    let blk = R(BK.x, BK.y, BK.w, BK.h, 20, '#1B1B26', `stroke="${sel ? COL.lilac : COL.grey}" stroke-width="${sel ? 8 : 5}"${sel ? '' : ' stroke-dasharray="14 10"'}`) + T(BK.x + 28, BK.y + 66, 'OLD, DEAD CODE', 48, COL.ink2, { w: 700 });
    [[.9, 0], [.6, 1]].forEach(([f, i]) => { blk += R(BK.x + 470, BK.y + 28 + i * 28, 260 * f, 12, 6, COL.grey, 'opacity=".5"'); });
    s += G(clamp(kb * 2) * (1 - dv), blk, { s: grow(kb) * (1 - .05 * dv), cx: 540, cy: BK.y + BK.h / 2, dy: 20 * (1 - clamp(kb)) + 22 * dv });
    if (t >= cCode2 + .3) s += G(clamp((t - cCode2 - .3) / .1), R(BK.x, BK.y, BK.w, BK.h, 20, 'none', `stroke="${COL.grey}" stroke-width="4" stroke-dasharray="10 12" opacity=".6"`) + check(540, BK.y + 58, 30, COL.white, 11));   // the empty slot left behind, with a white check: gone for good (the check waits until the block has fully dissolved, so its label never overlaps the check)
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'THE LESSON', cThe, cAutomate - .1, 150, COL.lilac, 520, 8) + kinetic(t, ['AUTOMATE', 'DEPLOYS'], cAutomate, cDelete - .1, 115, COL.white, 560, 8) + kinetic(t, ['DELETE', 'DEAD CODE'], cDelete, cEnd - .1, 115, COL.lilac, 560, 8));
  S.panel('the lesson: automated deploy ticks 8/8, dead code deleted', cThe, cEnd);

  // ================================================================ 8. end card (the component of reels 1 to 3: same card, part 4/10, teaser for part 5)
  // Why: frame 0's hero returns small (the counter "-$460M" in coral and a falling line, in a coral-outlined card), so the loop from the last frame to frame 0 reads as the same picture
  // coming back. The text in it is 64 px, above the 48 px floor.
  const endHero = (() => {
    let s = R(300, 6, 480, 138, 24, COL.deep, `stroke="${COL.coral}" stroke-width="5"`) + T(322, 96, '-$460M', 64, COL.coral, { w: 700 });
    const pts = Array.from({ length: 15 }, (_, i) => [575 + i * 14, 30 + i * 6.2 + 9 * Math.sin(i * 1.9)]);
    s += `<path d="M${pts.map(p => f2(p[0]) + ' ' + f2(p[1])).join('L')}" fill="none" stroke="${COL.coral}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` + `<circle cx="${f2(pts[14][0])}" cy="${f2(pts[14][1])}" r="8" fill="#fff"/>`;
    return s;
  })();
  O.endCard({ hero: endHero, part: 4, next: ['<span style="color:#E8D2FF">Next:</span> GitLab deleted', 'its own database'], followText: 'Follow for part 5', cEnd, cPart: cPart5 - .1, cNext: cBiggest, cUrl: cEver, cFollow });
  S.panel('end card: series, part 4/10, next, follow', cEnd, S.TOTAL + 1);
};

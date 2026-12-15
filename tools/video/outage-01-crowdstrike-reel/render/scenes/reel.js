/* Reel 1 of "Biggest outages ever": the CrowdStrike channel-file crash of 19 July 2024 (PREPRODUCTION.md is the spec).
   Every time in it is a word cue from audio/reel.words.json. Frame 0 is the hook, fully on (no fade-in): the series tag, "8.5 MILLION
   blue screens" (8.5 MILLION in coral) and one blue-screen laptop that flickers. Then: the one file `C-00000291.sys` lands, the laptop
   becomes a grid that flips blue in a wave while the number runs to 8.5 and lands on "million"; the date card; the update flies from a
   cloud to many laptops; 21 slots, 20 filled, slot 21 empty; the read of slot 21 crashes a laptop that boots into the crash again; a
   timeline of 78 minutes; one person fixing laptops one by one; the lesson (a staged rollout: 1, 100, everyone); the end card.
   Facts only from the PREPRODUCTION source table; no real logos (the crash screen is generic, no brand). */
SCENES.reel = S => {
  const { P, ease, lerp, clamp } = S, { C, T, R, ring, path, W, tag, Path, f2 } = K;
  const O = OUTAGE(S), { COL, pop, wpx, shakeAt, span, cyc, grow, G, rnd, head, solid, check, cloud, shield, person, laptop, kinetic } = O;
  // Why: short aliases keep the long cue list readable; every time in the scene still comes from the voice's word list
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt), endOf = (p, o = 0) => S.endOf(p, o);

  // ================================================================ the cues (the narration is the clock)
  const cCrashed0 = cue('crashed', 0), cFile = cue('file'), cMillion = cue('million'), cWindows0 = cue('Windows', 0), cComputers = cue('computers');   // beat 1
  const cJuly = cue('July'), c19 = cue('19'), c2024 = cue('2024');                                                                                       // beat 2
  const cCS0 = cue('CrowdStrike', 0), cPushed = cue('pushed'), cTiny = cue('tiny'), cUpdate0 = cue('update', 0), cSecurity = cue('security'), cSoftware0 = cue('software', 0);   // beat 3
  const cThe0 = cue('The update'), cUpdate1 = cue('update', 1), cAsked = cue('asked'), c21 = cue('21'), cInputs = cue('inputs');                          // beat 4
  const cThe1 = cue('The software'), cOnly = cue('only'), cPassed = cue('passed'), c20 = cue('20');                                                      // beat 5
  const cReading = cue('Reading'), cMissing = cue('missing'), c21st = cue('twenty-first'), cCrashed1 = cue('crashed', 1), cWindows1 = cue('Windows', 1), cBoot = cue('boot');   // beat 6
  const cCS1 = cue('CrowdStrike', 1), cPulled = cue('pulled'), cMinutes = cue('minutes'), cLater = cue('later');                                          // beat 7
  const cBut = cue('But'), cEvery = cue('every'), cMachine = cue('machine'), cHad = cue('had'), cFixed = cue('fixed'), cBy = cue('by'), cHand = cue('hand'); // beat 8
  const cThe2 = cue('The lesson'), cRoll = cue('Roll'), cFew = cue('few'), cMachines = cue('machines'), cFirst = cue('first');                           // beat 9
  const cEnd = cue("That's"), cPart2 = cue('part', 0), cEver = cue('ever'), cFollow = cue('Follow');                                                     // end card

  S.capFrom = cJuly - .05;                 // Why: the hook is the big text and says the first sentence, so the pill starts with "July 19, 2024"
  S.capHide = [[cEnd - .1, S.TOTAL + 1]];  // Why: the end card is big text that already says the sentence; the pill would repeat it and crowd it

  O.seriesTag(1, cEnd);                    // Why: the viewer sees "part 1 of 10" from frame 0 to the end card (the PREPRODUCTION series rules)

  // ================================================================ 1. frame 0 and "One file crashed 8.5 million Windows computers."
  // Why: the hook is final from frame 0 (the cover IS frame 0); two lines fitted to 780 px keep both inside x 150-930, and the
  // number is its own drawing so the same code that shows it at frame 0 also counts it up on "crashed ... million".
  // Why: the hook font is fitted to 780 px (x 150-930) by measuring with the real font, so it never reaches the right 150 px
  const HK = (() => { let z = 128; const tot = z => W('8.5', z, { w: 700 }) + .28 * z + W('MILLION', z, { w: 700 }); while (tot(z) > 780 || W('blue screens', z, { w: 700 }) > 780) z--; return z; })();
  // Why: the number and the two baselines are constants so frame 0 (the cover) and the counting frames use the very same layout
  const NUM = 8.5, HY1 = 486, HY2 = 486 + Math.round(HK * .98);
  // Why: the number resets to 0 on "crashed" and runs to 8.5, landing as "million" starts (owner rule: counters land on their word)
  const numAt = t => (t < cCrashed0 ? NUM : NUM * P(t, cCrashed0, cMillion - cCrashed0, ease.io2));
  S.draw(t => {
    if (t >= cJuly) return '';
    const ex = P(t, cJuly - .2, .12, ease.o2), landed = t >= cMillion;
    const bump = 1 + .07 * Math.sin(Math.PI * clamp((t - cMillion) / .35)) * (landed ? 1 : 0);
    const wn = W('8.5', HK, { w: 700 }), wm = W('MILLION', HK, { w: 700 }), gap = .28 * HK, x0 = 540 - (wn + gap + wm) / 2;
    // the number is right-aligned against the word so the digits never shift the word while they run
    let s = G(1, T(x0 + wn, HY1, numAt(t).toFixed(1), HK, COL.coral, { a: 'end', w: 700 }) + T(x0 + wn + gap, HY1, 'MILLION', HK, COL.coral, { w: 700 }), { s: bump, cx: 540, cy: HY1 - HK * .35 });
    s += T(540, HY2, 'blue screens', HK, COL.white, { a: 'middle', w: 700 });
    return G(1 - ex, s, { dy: -30 * ex });
  });
  // the tag that says how big "8.5 million" is, from Microsoft's blog (under 1 % of all Windows machines); on "computers"
  S.draw(t => {
    const a = span(t, cComputers, cJuly - .05);
    if (a < .004) return '';
    const lab = 'under 1% of all Windows PCs', tw = W(lab, 48, { w: 600 }) + 44, pk = pop(t, cComputers, .4);
    return G(a, G(clamp(pk * 2), tag(540 - tw / 2, 640, lab, COL.indigo, COL.lilac, 48, { stroke: COL.peri }), { s: grow(pk), cx: 540, cy: 681 }));
  });

  // the hero laptop: crashed from frame 0, flickering a little, shaking on "crashed", then it becomes the grid
  const HERO = { cx: 540, top: 736, w: 680 }, tGrid = cCrashed0 + .18;   // Why: the hero is gone in 3 frames by the time the first grid laptop pops, so the two never overlap
  S.draw(t => {
    if (t >= tGrid + .1) return '';
    const ex = P(t, tGrid, .1, ease.o2), [dx, dy] = shakeAt(t, cCrashed0, 12);
    const gl = .5 + .5 * Math.sin(t * 40) * Math.sin(t * 13);   // Why: a small flicker so frame 0 already moves
    // Why: the rule says a 600 px hero while it is the subject; it shrinks and fades as the grid takes over on "crashed"
    return G(1 - ex, laptop(HERO.cx, HERO.top, HERO.w, 'crash', { text: true, glitch: gl }), { dx, dy, s: lerp(1, .6, ex), cx: 540, cy: 960 });
  });
  // the one file that did it: lands under the laptop on "file", stays under the grid until the date card
  S.draw(t => {
    const a = span(t, cFile, cJuly - .05) * (t < cFile - .02 ? 0 : 1);
    if (a < .004) return '';
    const k = pop(t, cFile, .4), fl = clamp((t - cFile) / .5);
    let s = tag(540, 1222, 'C-00000291.sys', COL.deep, COL.coral, 48, { m: 1, mid: 1, stroke: COL.coral });
    if (fl < 1) { const fw = W('C-00000291.sys', 48, { m: 1, w: 600 }) + 44; s += R(540 - fw / 2, 1222, fw, 82, 41, COL.coral, `opacity="${f2(.3 * (1 - fl))}"`); }   // a coral flash as it lands
    return G(clamp(a * 3), G(clamp(k * 2), s, { dy: 50 * (1 - k), s: lerp(.9, 1, clamp(k)), cx: 540, cy: 1263 }));
  });
  // the grid: 20 laptops pop in from the middle outwards and flip blue in a wave that ends as the counter lands on "million"
  // Why: 5 x 4 laptops of 128 px in a 752 px block (a little bigger and lower than before, so the grid fills the space down to the file tag): enough to feel like "millions" while the whole grid stays at least 600 px wide and inside x 930
  const GR = { cols: 5, rows: 4, px: 156, py: 118, w: 128, top: 762 };
  const gridCells = [];
  for (let r = 0; r < GR.rows; r++) for (let c = 0; c < GR.cols; c++) gridCells.push({ cx: 540 + (c - 2) * GR.px, top: GR.top + r * GR.py, d: Math.hypot(c - 2, (r - 1.5) * 1.25), i: r * GR.cols + c });
  const dMax = Math.max(...gridCells.map(c => c.d)), tF0 = cCrashed0 + .36;
  S.draw(t => {
    const a = span(t, tGrid + .06, cJuly - .05) * (t < tGrid + .06 - .08 ? 0 : 1);
    if (a < .004) return '';
    let s = '';
    for (const c of gridCells) {
      const tf = tF0 + (c.d / dMax) * (cMillion - tF0 - .08), pk = pop(t, tf - .2, .25);
      if (pk < .01) continue;
      let st = t >= tf ? 'crash' : 'ok';
      // Why: a second ripple on "Windows" (the beat would otherwise sit still for 1.3 s): each laptop blinks off and back, middle first
      const tr = cWindows0 + c.d * .07; if (t >= tr && t < tr + .22) st = 'dead';
      // a slow per-laptop flicker keeps the crashed grid alive between cues (the fixed offsets make every render identical)
      const gl = st === 'crash' ? .5 + .5 * Math.sin(t * 9 + rnd(c.i) * 20) : 0;
      const bump = t >= tf ? 1 + .1 * Math.sin(Math.PI * clamp((t - tf) / .22)) : 1;
      s += G(clamp(pk * 2), laptop(c.cx, c.top, GR.w, st, { glitch: gl }), { s: lerp(.6, 1, clamp(pk)) * bump, cx: c.cx, cy: c.top + 40 });
    }
    return G(a, s);
  });
  S.panel('hook + series tag + blue-screen laptop, grid flips blue, 8.5 MILLION', 0, cJuly);

  // ================================================================ 2. "July 19, 2024.": the date card (04:09 UTC is when the update went out, CrowdStrike's technical details)
  S.draw(t => O.dateCard(t, cJuly, cCS0, { month: 'JULY', year: '2024', day: '19', cMonth: cJuly, cDay: c19, cYear: c2024, tag: 'update goes out \u00b7 04:09 UTC', cTag: c2024 + .6 }));
  S.panel('date card 19 JULY 2024 04:09 UTC', cJuly, cCS0);

  // ================================================================ 3. "CrowdStrike pushed a tiny update to its security software.": the update fans out
  // Why: four 160 px laptops (770 px in all) and a 600 px cloud, set low so the picture fills the space between the headline and the label; the fan-out ends by y 1175, clear of the caption pill
  const LAP3 = [255, 445, 635, 825].map(x => ({ cx: x, top: 1062, w: 160 })), CLD = { cx: 540, cy: 762, w: 600 };
  S.draw(t => {
    const a = span(t, cCS0, cThe0);
    if (a < .004) return '';
    const kc = pop(t, cCS0, .45), kd = pop(t, cCS0 + .2, .4);
    let s = G(clamp(kc * 2), cloud(CLD.cx, CLD.cy, CLD.w, 'CrowdStrike'), { s: grow(kc), cx: CLD.cx, cy: CLD.cy });
    LAP3.forEach((L, i) => {
      const pk = pop(t, cCS0 + .15 + .1 * i, .4), p = Path([[CLD.cx + (i - 1.5) * 40, CLD.cy + 185], [L.cx, L.top - 12]]);
      const t0 = cPushed + .1 * i, kk = P(t, t0, .5, ease.io2);
      s += G(clamp(pk * 2), laptop(L.cx, L.top, L.w, 'ok'), { s: grow(pk), cx: L.cx, cy: L.top + 53 });
      if (kk > 0) {
        s += p.dashed(0, kk, COL.peri, 6, [14, 12]);
        // Why: packets keep flowing after the first push, so the fan-out stays alive until the next cue
        const ph = cyc(t, t0 + .3, .8);
        if (t >= t0 + .3) { const q = p.at(ph); s += R(q[0] - 14, q[1] - 14, 28, 28, 7, COL.coral); }
        if (kk >= 1) s += head(...p.at(1), L.cx - p.pts[0][0], (L.top - 12) - p.pts[0][1], COL.peri, 17);
      }
      // on "security software" each laptop gets a shield: this is the software that was updated
      const ps = pop(t, cSecurity + .06 * i, .35);
      if (ps > .01) s += G(clamp(ps * 2), shield(L.cx, L.top + 50, 28, COL.lilac, 'none'), { s: lerp(.5, 1, clamp(ps)), cx: L.cx, cy: L.top + 50 });
    });
    const ps = pop(t, cSecurity, .4), lab = 'security software', tw = W(lab, 48, { w: 600 }) + 44;
    s += G(clamp(ps * 2), tag(540 - tw / 2, 1210, lab, COL.indigo, COL.lilac, 48, { stroke: COL.peri }), { s: grow(ps), cx: 540, cy: 1251, dy: 20 * (1 - clamp(ps)) });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'TINY', cTiny, cUpdate0 - .12, 150, COL.white, 500, 8) + kinetic(t, 'UPDATE', cUpdate0, cSecurity - .12, 150, COL.white, 500, 8) +
    kinetic(t, 'SECURITY', cSecurity, cSoftware0 - .12, 140, COL.lilac, 500, 6) + kinetic(t, 'SOFTWARE', cSoftware0, cThe0 - .1, 140, COL.lilac, 500, 6));
  S.panel('cloud pushes the update to laptops', cCS0, cThe0);

  // ================================================================ 4-6. 21 slots: "asked for 21", "only passed 20", "reading that missing twenty-first crashed Windows"
  // Why: one grid of 21 slots carries three beats (the ask, the 20, the read of the 21st), so the viewer sees one object change, not three diagrams.
  // Why: 7 x 3 slots of 98 px (x 148-912, leaving room for the pop and the shake inside x 930) is the smallest grid that keeps a 48 px number readable in every slot and ends inside x 930
  const SL = { cols: 7, sz: 98, step: 111, x0: 148, y0: 800 };
  const slotXY = i => [SL.x0 + (i % SL.cols) * SL.step, SL.y0 + Math.floor(i / SL.cols) * SL.step];
  const slotC = i => { const [x, y] = slotXY(i); return [x + SL.sz / 2, y + SL.sz / 2]; };
  // Why: the grid leaves on the cue of the crash, so the slots and the blue laptop never share the frame
  const SLOT_OUT = cCrashed1;
  S.draw(t => {
    const a = span(t, cThe0 + .2, SLOT_OUT);
    if (a < .004) return '';
    let s = '';
    const [gx, gy] = shakeAt(t, c21st, 9, .6);
    for (let i = 0; i < 21; i++) {
      const [x, y] = slotXY(i), [cx, cy] = slotC(i), ta = cAsked + (i / 21) * (c21 - cAsked), pk = pop(t, ta, .3);
      if (pk < .01) continue;
      const last = i === 20, filled = !last && t >= cOnly + (i / 20) * (c20 - cOnly), hit = last && t >= c21st;
      let fill = COL.deep, stroke = COL.peri, ink = COL.grey, sw = 5, extra = '';
      if (filled) { fill = COL.lilac; stroke = COL.lilac; ink = COL.dark; }
      if (last && t >= c20) { stroke = COL.coral; ink = COL.coral; sw = 6; extra = `stroke-dasharray="12 9" `; }   // Why: the empty 21st slot is the whole story, so it turns coral and dashed the moment the 20 are done
      if (hit) { fill = COL.coral; stroke = COL.coral; ink = COL.white; extra = ''; }
      const pulse = last && t >= c20 && !hit ? 1 + .05 * Math.sin((t - c20) * 9) : 1;
      s += G(clamp(pk * 2), R(x, y, SL.sz, SL.sz, 20, fill, `stroke="${stroke}" stroke-width="${sw}" ${extra}`) + T(cx, cy + 17, String(i + 1), 48, ink, { a: 'middle', w: 700 }),
        { s: lerp(.6, 1, clamp(pk)) * pulse, cx, cy });
    }
    // the burst when slot 21 is read
    // Why: the burst is an outline that grows only 6 px off the slot (a ring would reach the right 150 px, where the slot already sits near the edge)
    const rk = clamp((t - c21st) / .7); if (rk > 0 && rk < 1) { const [x, y] = slotXY(20), e = 6 * ease.o3(rk); s += R(x - e, y - e, SL.sz + 2 * e, SL.sz + 2 * e, 20 + e, 'none', `stroke="${COL.coral}" stroke-width="5" opacity="${f2((1 - rk) * .9)}"`); }
    return G(a, s, { dx: gx, dy: gy });
  });
  // the numbers on top: the chip with the file name and the count "21 inputs" (beat 4); "needs 21" and the count "20 passed" (beat 5)
  // the big counting number with its word to the right ("21 inputs", "20 passed"); Why: the digits are right-aligned against the word so the word does not move while the number counts
  const bigNum = (txt, word, y, z, fill, wordFill, kw) => {
    const wn = W('00', z, { w: 700 }), ww = word ? W(word, 96, { w: 600 }) : 0, gap = word ? 30 : 0, x0 = 540 - (wn + gap + ww) / 2;
    return T(x0 + wn, y, txt, z, fill, { a: 'end', w: 700 }) + (kw > .01 ? G(clamp(kw * 2), T(x0 + wn + gap, y, word, 96, wordFill, { w: 600 }), { dy: 20 * (1 - clamp(kw)) }) : '');
  };
  S.draw(t => {   // beat 4
    const a = span(t, cThe0, cThe1);
    if (a < .004) return '';
    const kchip = pop(t, cUpdate1, .4), n = Math.round(21 * P(t, cAsked, c21 - cAsked, ease.lin)), kw = pop(t, cInputs, .4), landed = t >= c21;
    let s = G(clamp(kchip * 2), tag(540, 392, 'C-00000291.sys', COL.deep, COL.coral, 48, { m: 1, mid: 1, stroke: COL.coral }), { s: grow(kchip), cx: 540, cy: 433, dy: 24 * (1 - clamp(kchip)) });
    // Why: the number is fully visible only from "asked" (it counts from 0), and lands on its word "21"
    if (t >= cAsked - .05) s += G(1, bigNum(String(n), 'inputs', 700, 190, landed ? COL.lilac : COL.white, COL.ink2, kw), { s: 1 + (landed ? .07 * Math.sin(Math.PI * clamp((t - c21) / .35)) : 0), cx: 540, cy: 610 });
    return G(a, s);
  });
  S.draw(t => {   // beat 5
    const a = span(t, cThe1, cReading);
    if (a < .004) return '';
    const k1 = pop(t, cThe1, .4), n = Math.round(20 * P(t, cOnly, c20 - cOnly, ease.lin)), kw = pop(t, cPassed, .4), landed = t >= c20;
    let s = G(clamp(k1 * 2), tag(540 - (W('needs 21', 48, { w: 600 }) + 44) / 2, 392, 'needs 21', COL.indigo, COL.ink2, 48, { stroke: COL.peri }), { s: grow(k1), cx: 540, cy: 433, dy: 24 * (1 - clamp(k1)) });
    s += G(1, bigNum(String(n), 'passed', 700, 190, landed ? COL.lilac : COL.white, COL.ink2, kw), { s: 1 + (landed ? .07 * Math.sin(Math.PI * clamp((t - c20) / .35)) : 0), cx: 540, cy: 610 });
    // the empty slot 21 gets its label as the 20 land (under the grid, clear of the caption pill)
    const ke = pop(t, c20 + .2, .4), lab = 'nothing for slot 21', tw = W(lab, 48, { w: 600 }) + 44;
    s += G(clamp(ke * 2), tag(540 - tw / 2, 1204, lab, COL.indigo, COL.coral, 48, { stroke: COL.coral }), { s: grow(ke), cx: 540, cy: 1245, dy: 20 * (1 - clamp(ke)) });
    return G(a, s);
  });
  S.draw(t => {   // beat 6: the read of slot 21
    const a = span(t, cReading, cCrashed1);
    if (a < .004) return '';
    const kt = pop(t, cReading, .4), [tx, ty] = slotC(20), ak = P(t, cReading + .1, c21st - cReading - .1, ease.io2);
    const lab = 'reads input 21', tw = W(lab, 48, { w: 600 }) + 44, lx = 150;
    let s = G(clamp(kt * 2), tag(lx, 1204, lab, COL.indigo, COL.coral, 48, { stroke: COL.coral }), { s: grow(kt), cx: lx + tw / 2, cy: 1245 });
    // the coral arrow from the label to slot 21: it reaches into the slot that is not there
    const p = Path(K.bez([lx + tw, 1245], [lx + tw + 130, 1245], [tx, 1215], [tx, ty + SL.sz / 2 + 6], 30));
    s += solid(p, 0, ak, COL.coral, 9);
    if (ak > .98) s += head(tx, ty + SL.sz / 2 + 4, 0, -1, COL.coral, 26);
    return G(a, s);
  });
  S.draw(t => kinetic(t, ['OUT OF', 'BOUNDS'], cMissing, cCrashed1 - .1, 125, COL.coral, 660, 10));
  S.panel('21 slots: asked 21, passed 20, read the 21st', cThe0, cCrashed1);

  // ================================================================ 6b. "crashed Windows at boot": the laptop crashes, reboots, crashes again
  // Why: the crashing laptop is a 664 px hero (the 600 px rule, small enough that the pop and the shake stay inside x 930) placed low, under the kinetic words and clear of the caption pill
  const L6 = { cx: 540, top: 780, w: 664 };
  S.draw(t => {
    const a = span(t, cCrashed1, cCS1);
    if (a < .004) return '';
    let st = 'crash', o = {}, [dx, dy] = shakeAt(t, cCrashed1, 14);
    if (t >= cWindows1 && t < cWindows1 + .15) st = 'dead';                        // the screen goes black as the machine restarts
    else if (t >= cWindows1 + .15 && t < cBoot) { st = 'boot'; o.k = (t - cWindows1) * 1.6; }   // Why: the spinner is the reboot; the second crash lands on "boot"
    else { o.text = true; o.glitch = .5 + .5 * Math.sin(t * 40); const [bx, by] = shakeAt(t, cBoot, 14); if (t >= cBoot) { dx = bx; dy = by; } }
    const kp = pop(t, cCrashed1, .35);
    return G(a, G(1, laptop(L6.cx, L6.top, L6.w, st, o), { dx, dy, s: lerp(.92, 1, clamp(kp)), cx: 540, cy: 1000 }));
  });
  S.draw(t => kinetic(t, 'CRASHED', cCrashed1, cBoot - .12, 150, COL.coral, 560, 12) + kinetic(t, 'AT BOOT', cBoot, cCS1 - .1, 150, COL.coral, 560, 12));
  S.panel('laptop crashes at boot and again', cCrashed1, cCS1);

  // ================================================================ 7. "CrowdStrike pulled the update 78 minutes later.": the timeline, 04:09 to 05:27
  // Why: the bar is 730 px so its moving head (r 22) still ends before x 930
  const BAR = { x: 160, w: 730, y: 800, h: 36 };
  S.draw(t => {
    const a = span(t, cCS1, cBut);
    if (a < .004) return '';
    const k = P(t, cCS1, cMinutes - cCS1, ease.io2), n = Math.round(78 * k), landed = t >= cMinutes, done = t >= cLater;
    let s = '';
    // the counter: counts from the first word and lands on "minutes" (the table's cue), then turns lilac (the update is out of the way)
    const z = 210, wn = W('00', z, { w: 700 }), ww = W('MIN', 96, { w: 700 }), x0 = 540 - (wn + 30 + ww) / 2;
    s += G(1, T(x0 + wn, 700, String(n), z, landed ? COL.lilac : COL.white, { a: 'end', w: 700 }) + T(x0 + wn + 30, 700, 'MIN', 96, landed ? COL.lilac : COL.ink2, { w: 700 }), { s: 1 + (landed ? .07 * Math.sin(Math.PI * clamp((t - cMinutes) / .35)) : 0), cx: 540, cy: 620 });
    // the bar: coral while the bad update is out, with its head moving along the 78 minutes
    s += R(BAR.x, BAR.y, BAR.w, BAR.h, 18, COL.deep, `stroke="${COL.peri}" stroke-width="5"`);
    s += R(BAR.x, BAR.y, Math.max(BAR.w * k, 8), BAR.h, 18, done ? COL.lilac : COL.coral);
    s += `<circle cx="${f2(BAR.x + BAR.w * k)}" cy="${BAR.y + BAR.h / 2}" r="${landed ? 22 : 18}" fill="${done ? COL.lilac : COL.white}"/>`;
    // the clock times under the bar (UTC, from CrowdStrike's technical details)
    s += G(clamp(pop(t, cCS1, .4) * 2), T(BAR.x, 910, '04:09', 56, COL.ink, { m: 1, w: 600 }), { dy: 16 * (1 - clamp(pop(t, cCS1, .4))) });
    const kr = pop(t, cMinutes, .4);
    s += G(clamp(kr * 2), T(BAR.x + BAR.w, 910, '05:27', 56, COL.ink, { a: 'end', m: 1, w: 600 }), { s: lerp(.9, 1, clamp(kr)), cx: BAR.x + BAR.w - 60, cy: 890 });
    s += T(540, 910, 'UTC', 48, COL.grey, { a: 'middle', w: 500 });
    // the pull-back: an arrow from the laptops back to the cloud (the packet returns), drawn on "pulled"
    const CL = { cx: 300, cy: 1135, w: 400 }, ap = Path([[620, 1135], [CL.cx + CL.w * .43 + 22, 1135]]), ak = P(t, cPulled, .6, ease.io2);
    s += G(clamp(pop(t, cCS1 + .2, .4) * 2), cloud(CL.cx, CL.cy, CL.w, 'CrowdStrike', 'idle', 48), { s: grow(pop(t, cCS1 + .2, .4)), cx: CL.cx, cy: CL.cy });
    [680, 830].forEach((x, i) => { s += G(clamp(pop(t, cCS1 + .3 + .1 * i, .4) * 2), laptop(x, 1060, 130, done ? 'ok' : 'crash'), { cx: x, cy: 1100 }); });
    s += solid(ap, 0, ak, COL.lilac, 8);
    if (ak > .98) s += head(...ap.at(1), -1, 0, COL.lilac, 24);
    if (t >= cPulled) { const ph = cyc(t, cPulled + .5, .7), q = ap.at(clamp(ph)); s += R(q[0] - 14, q[1] - 14, 28, 28, 7, COL.coral, `opacity="${f2(1 - ph * .4)}"`); }   // the packet travels back to the cloud
    // the check: the update is out of the way
    if (done) { const kd = pop(t, cLater, .4); s += G(clamp(kd * 2), check(BAR.x + BAR.w * .5, 975, 26, COL.lilac, 11), { s: lerp(.5, 1, clamp(kd)), cx: 540, cy: 975 }); }
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'PULLED', cPulled, cMinutes - .05, 150, COL.lilac, 500, 8));
  S.panel('timeline 04:09 to 05:27, 78 MIN', cCS1, cBut);

  // ================================================================ 8. "But every crashed machine had to be fixed by hand.": one person, one laptop at a time
  const L8 = [215, 415, 615, 815].map(cx => ({ cx, top: 840, w: 170 })), FIXT = [cHad + .22, cHad + .72, cHad + 1.22, cHad + 1.72];   // fix times, one every .5 s across "had to be fixed by hand" (the voice runs fast, so each job is short but visibly separate)
  const WALK_GAP = .12, WALK_T = .35;                                    // Why: after a fix he waits .12 s, then walks .35 s to the next laptop, so he is seen to move between jobs
  // Why: the step animation runs only while he moves, so he stands still while he fixes a laptop
  const walkingAt = t => FIXT.slice(0, 3).some(f => t > f + WALK_GAP && t < f + WALK_GAP + WALK_T);
  const personX = t => {
    // Why: he walks to each laptop and stays for its fix, so each fix reads as a separate manual job
    let x = 100 + 150 * ease.o3(clamp((t - cMachine) / .6));          // arrives at laptop 1 from the left edge of the picture
    for (let i = 1; i < 4; i++) x += (L8[i].cx - L8[i - 1].cx) * ease.io2(clamp((t - (FIXT[i - 1] + WALK_GAP)) / WALK_T));
    return x;
  };
  S.draw(t => {
    const a = span(t, cBut, cThe2);
    if (a < .004) return '';
    let s = '';
    L8.forEach((L, i) => {
      const pk = pop(t, cBut + .1 * i + .1, .35), fixed = t >= FIXT[i], [dx, dy] = shakeAt(t, cBut + .1 * i + .1, 8);
      s += G(clamp(pk * 2), laptop(L.cx, L.top, L.w, fixed ? 'ok' : 'crash', { glitch: fixed ? 0 : .5 + .5 * Math.sin(t * 9 + i) }), { s: grow(pk), cx: L.cx, cy: L.top + 55, dx, dy });
      if (fixed) { const kf = pop(t, FIXT[i], .4); s += G(clamp(kf * 2), check(L.cx, L.top - 34, 20, COL.lilac, 9), { s: lerp(.4, 1, clamp(kf)), cx: L.cx, cy: L.top - 34 }); }
    });
    const kp = pop(t, cMachine, .4), moving = t < FIXT[3] + .1 ? 1 : 0, px = personX(t);
    // the walking step only runs while he moves between laptops, so he stands still while he fixes one
    const stepping = ((t > cMachine && t < cMachine + .6) || walkingAt(t)) ? t * 14 : 0;
    s += G(clamp(kp * 2), person(px, 1170, 130, COL.lilac, stepping), { dx: 0, dy: 20 * (1 - clamp(kp)), cx: px, cy: 1100 });
    const kl = pop(t, cHad, .4), lab = 'Safe Mode · delete 1 file', tw = W(lab, 48, { w: 600 }) + 44;
    s += G(clamp(kl * 2), tag(540 - tw / 2, 1200, lab, COL.indigo, COL.lilac, 48, { stroke: COL.peri }), { s: grow(kl), cx: 540, cy: 1241, dy: 20 * (1 - clamp(kl)) });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'EVERY', cEvery, cMachine - .12, 150, COL.coral, 560, 8) + kinetic(t, 'MACHINE', cMachine, cBy - .12, 150, COL.coral, 560, 8) + kinetic(t, 'BY HAND', cBy, cThe2 - .1, 150, COL.white, 560, 8));
  S.panel('one person fixes laptops by hand', cBut, cThe2);

  // ================================================================ 9. "The lesson? Roll out to a few machines first.": staged rollout, three rings
  // Why: radii 70, 180 and 300 make the outer ring 600 px across (the hero rule) and keep its bottom label above y 1295
  const RG = { cx: 540, cy: 928, r: [70, 180, 300] };
  S.draw(t => {
    const a = span(t, cThe2, cEnd);
    if (a < .004) return '';
    let s = '';
    // Why: all three rings are on screen from the first word (dim), so the viewer sees the whole staged plan and then watches it light up ring by ring
    const kk = pop(t, cThe2 + .1, .5);
    const l1 = pop(t, cRoll, .45), c1 = t >= cRoll, c2 = t >= cMachines, c3 = t >= cFirst + .75;   // Why: a ring lights only after the one inside it has passed its check (the point of staging)
    const ringAt = (i, lit, label, lz) => {
      const r = RG.r[i], pl = lit ? pop(t, [cRoll, cMachines, cFirst + .75][i], .45) : 0;
      let o = `<circle cx="${RG.cx}" cy="${RG.cy}" r="${r}" fill="${COL.lilac}" fill-opacity="${lit ? .13 : .03}" stroke="${lit ? COL.lilac : COL.peri}" stroke-width="${i === 0 ? 10 : 7}" stroke-opacity="${lit ? 1 : .6}"${lit ? '' : ' stroke-dasharray="14 12"'}/>`;
      if (label) { const w = W(label, lz, { w: 700 }) + 36; o += R(RG.cx - w / 2, RG.cy + r - lz * .85, w, lz * 1.7, lz * .85, COL.deep, `stroke="${lit ? COL.lilac : COL.peri}" stroke-width="3"`) + T(RG.cx, RG.cy + r + lz * .33, label, lz, lit ? COL.lilac : COL.grey, { a: 'middle', w: 700 }); }
      return G(clamp(kk * 2), o, { s: lerp(.8, 1, clamp(kk)) * (1 + .04 * Math.sin(Math.PI * clamp(pl))), cx: RG.cx, cy: RG.cy });
    };
    // ring 3 first (the biggest), so the smaller ones draw over it
    s += ringAt(2, c3, 'everyone', 48) + ringAt(1, c2, '100', 48) + ringAt(0, c1, '', 48);
    s += G(clamp(kk * 2), T(RG.cx, RG.cy + 22, '1', 64, c1 ? COL.lilac : COL.grey, { a: 'middle', w: 700 }), { s: lerp(.6, 1, clamp(kk)), cx: RG.cx, cy: RG.cy });
    // the checks on the ring that has passed: small, on its upper right, so the labels stay clear
    const chk = (i, on, tk) => { if (!on) return ''; const r = RG.r[i], ang = -.72, x = RG.cx + r * Math.cos(ang), y = RG.cy + r * Math.sin(ang), kk = pop(t, tk, .4); return G(clamp(kk * 2), `<circle cx="${f2(x)}" cy="${f2(y)}" r="${i === 0 ? 20 : 30}" fill="${COL.deep}"/>` + check(x, y, i === 0 ? 10 : 15, COL.lilac, i === 0 ? 6 : 9), { s: lerp(.4, 1, clamp(kk)), cx: x, cy: y }); };
    s += chk(0, t >= cFew, cFew) + chk(1, t >= cFirst + .3, cFirst + .3) + chk(2, t >= cFirst + .9, cFirst + .9);
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'THE LESSON', cThe2, cRoll - .12, 140, COL.white, 520, 8) + kinetic(t, 'ROLL OUT', cRoll, cFew - .12, 150, COL.lilac, 520, 8) + kinetic(t, 'A FEW', cFew, cFirst - .12, 150, COL.white, 520, 8) + kinetic(t, 'STAGED ROLLOUT', cFirst, cEnd - .1, 150, COL.lilac, 520, 8));
  S.panel('staged rollout, 1 then 100 then everyone', cThe2, cEnd);

  // ================================================================ 10. end card
  // Why: the blue-screen laptop of frame 0, small, so the loop back to frame 0 reads as the same picture (no text: it is under 48 px)
  const endHero = laptop(540, 14, 170, 'crash', {});
  O.endCard({ hero: endHero, part: 1, next: ['<span style="color:#E8D2FF">Next:</span> Facebook vanished', 'for 6 hours'], followText: 'Follow for part 2', cEnd, cPart: cPart2 - .1, cNext: cue('biggest'), cUrl: cEver, cFollow });
  S.panel('end card: series, part 1/10, next, follow', cEnd, S.TOTAL + 1);
};

/* Reel 3 of "Biggest outages ever": the AWS S3 outage of 28 February 2017 (PREPRODUCTION.md is the spec).
   Every time in it is a word cue from audio/reel.words.json. Frame 0 is the hook, fully on (no fade-in): the series tag, "One typo.
   Thousands of sites down." (typo in coral), a grid of generic site tiles that flicker and a terminal whose argument is coral. Then: the
   terminal card turns into a counter that lands on "websites" while the tiles grey out in a wave; the date card; the terminal types a generic
   command and a rack of S3 server blocks shows "a few" highlighted; the input is wrong and most blocks drop out; a map pin and a clock
   (US-EAST-1, 4 hours); the status page whose rows freeze because it depends on S3; the fix (blocks leave one at a time, a safe-minimum
   line stops the removal and a block bounces back); the end card.
   Facts only from AWS's "Summary of the Amazon S3 Service Disruption" (see the PREPRODUCTION table); no real logos (plain generic site
   tiles, a generic bucket labelled "S3"); the command is generic (remove-capacity --servers <n>), not real AWS syntax. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp } = S, { C, T, R, ring, path, W, tag, Path, cross, f2 } = K;
  const O = OUTAGE(S), { COL, pop, wpx, shakeAt, span, cyc, grow, G, rnd, head, solid, check, kinetic } = O;
  // Why: a short alias keeps the long cue list readable; every time in the scene still comes from the voice's word list
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);

  // ================================================================ the cues (the narration is the clock)
  const cTypo = cue('typo'), cThousands = cue('thousands'), cWebsites = cue('websites');                                                           // beat 1
  const cFeb = cue('February'), c2017 = cue('2017');                                                                                               // beat 2
  const cAn = cue('An'), cAWS = cue('AWS', 0), cRan = cue('ran'), cCommand = cue('command'), cRemove0 = cue('remove', 0), cFew = cue('few'), cS3a = cue('S3', 0), cServers = cue('servers');   // beat 3
  const cOne1 = cue('One', 1), cInput = cue('input'), cWrong = cue('wrong'), cRemoved = cue('removed'), cFar = cue('far'), cMore = cue('more');     // beat 4
  const cS3b = cue('S3', 1), cVirginia = cue('Virginia'), cWent = cue('went'), cDown = cue('down'), cFour = cue('four'), cHours = cue('hours');       // beat 5
  const cEven = cue('Even'), cAWSs = cue("AWS's"), cOwn = cue('own'), cStatus = cue('status'), cPage = cue('page'), cCouldnt = cue("couldn't"), cIt = cue('it', 1), cDepended = cue('depended'), cS3c = cue('S3', 2);   // beat 6
  const cThe = cue('The'), cTools = cue('Tools'), cRemove1 = cue('remove', 1), cSlowly = cue('slowly'), cNever = cue('never'), cBelow = cue('below'), cSafe = cue('safe');                                // beat 7
  const cEnd = cue("That's part"), cPart4 = cue('part', 0), cBiggest = cue('biggest'), cEver = cue('ever'), cFollow = cue('Follow');                // end card

  S.capFrom = cFeb - .05;                  // Why: the hook is big text and says the first sentence, so the pill starts with "February 2017"
  S.capHide = [[cEnd - .1, S.TOTAL + 1]];  // Why: the end card is big text that already says the sentence; the pill would repeat it
  O.seriesTag(3, cEnd);                    // Why: "part 3 of 10" from frame 0 to the end card (the PREPRODUCTION series rules)

  // ================================================================ shared geometry
  // Why: every hero is at most x 165-915 (750 px), so the 3 % pop-in scale never reaches the right 150 px (x 930) or the left safe edge
  const GX = 165, GW = 750;
  // Why: the command is written as plain text parts so the typing, the highlight of the argument and the end-card copy all read one source
  const CMD1 = 'remove-capacity', CMD2A = '--servers ', CMD2B = '<n>';
  const esc = s => s.replace(/</g, '&lt;').replace(/>/g, '&gt;');   // Why: the argument is "<n>" and an SVG text would read it as a tag
  const CW = W('0', 48, { m: 1, w: 600 });                           // Why: a mono character's width, measured once with the real font, places the cursor and the highlight

  // Why: one terminal drawing for frame 0 and for beat 3 so the "same command" is visibly the same object.
  // k1 / k2 are how many characters of line 1 / line 2 are typed; hot is the argument's colour (null = plain) and pulse a 0-1 glow on it.
  const terminal = (x, y, w, h, k1, k2, hot, pulse, t, stroke = COL.peri) => {
    let s = R(x, y, w, h, 30, COL.deep, `stroke="${stroke}" stroke-width="6"`) + R(x, y, w, 62, 30, COL.indigo) + R(x, y + 32, w, 30, 0, COL.indigo);
    [0, 1, 2].forEach(i => { s += `<circle cx="${x + 40 + i * 32}" cy="${y + 31}" r="10" fill="${[COL.coral, COL.lilac, COL.peri][i]}" opacity=".85"/>`; });   // three window dots read as a terminal without a word
    const px = x + 36, tx = px + CW * 1.6, y1 = y + 128, y2 = y + 192, v2 = (CMD2A + CMD2B).slice(0, k2);
    s += T(px, y1, '$', 48, COL.lilac, { m: 1, w: 700 }) + T(tx, y1, CMD1.slice(0, k1), 48, COL.ink, { m: 1, w: 600 });
    const a = v2.slice(0, CMD2A.length), b = v2.slice(CMD2A.length), bx = tx + CW * CMD2A.length;
    if (a) s += T(tx, y2, a, 48, COL.ink, { m: 1, w: 600 });
    if (b) {
      // Why: a rounded box behind the argument is what makes the eye land on the one input that matters (it is the "typo" of the story)
      if (hot) s += R(bx - 8, y2 - 46, CW * b.length + 16, 64, 14, hot, `opacity="${f2(.16 + .14 * pulse)}"`) + R(bx - 8, y2 - 46, CW * b.length + 16, 64, 14, 'none', `stroke="${hot}" stroke-width="4" stroke-dasharray="${hot === COL.coral ? '' : '10 8'}"`);
      s += T(bx, y2, esc(b), 48, hot || COL.ink, { m: 1, w: 700 });
    }
    // Why: a blinking block cursor says "a human is typing here"; it blinks on a fixed clock so every render is identical
    if (Math.floor(t * 2.4) % 2 === 0) {
      const onL2 = k1 >= CMD1.length && k2 > 0 || k2 > 0, cxp = onL2 ? tx + CW * v2.length + 4 : tx + CW * k1 + 4, cyp = onL2 ? y2 : y1;
      s += R(cxp, cyp - 42, 24, 54, 4, COL.lilac);
    }
    return s;
  };

  // Why: a generic site tile is a mini browser window (title bar with dots, two content bars) and has no text or logo, so no brand is implied
  // and no label can break the 48 px rule. grey = the site is down (dark tile, grey outline, coral cross); fl is the flicker 0-1 for live tiles.
  const tile = (x, y, w, h, grey, fl) => {
    const st = grey ? COL.grey : COL.lilac, bar = grey ? COL.grey : COL.peri;
    let s = R(x, y, w, h, 16, grey ? '#1B1B26' : COL.indigo, `stroke="${st}" stroke-width="${grey ? 4 : 5}" opacity="${f2(grey ? .9 : fl)}"`);
    s += R(x + 2, y + 2, w - 4, 22, 14, st, `opacity="${grey ? .22 : .3 * fl}"`);
    [0, 1, 2].forEach(i => { s += `<circle cx="${x + 20 + i * 15}" cy="${y + 13}" r="4" fill="${st}" opacity="${grey ? .5 : .9 * fl}"/>`; });
    s += R(x + 16, y + 38, w - 32, 10, 5, bar, `opacity="${grey ? .35 : .6 * fl}"`) + R(x + 16, y + 58, (w - 32) * .6, 10, 5, bar, `opacity="${grey ? .3 : .45 * fl}"`);
    if (grey) s += cross(x + w / 2, y + h / 2 + 10, 13, COL.coral, 6);
    return s;
  };

  // Why: a server block (a tower with three vents and an LED) is the unit of S3 capacity; st: 'ok' (periwinkle), 'few' (lilac, picked), 'gone' (dashed ghost)
  const BW = 104, BH0 = 140;
  const block = (x, y, h, st, o = {}) => {
    if (st === 'gone') {
      // Why: a dashed grey ghost keeps the empty slot visible, so "far more" reads as a hole in the rack, not as a smaller rack
      let g = R(x, y, BW, h, 16, 'none', `stroke="${COL.grey}" stroke-width="4" stroke-dasharray="10 10" opacity=".6"`);
      if (o.cross) g += cross(x + BW / 2, y + h / 2, 17, COL.coral, 8);
      return g;
    }
    const few = st === 'few', stroke = few ? COL.lilac : COL.peri;
    let s = R(x, y, BW, h, 16, few ? COL.indigo : COL.deep, `stroke="${stroke}" stroke-width="${few ? 8 : 5}"`);
    for (let i = 0; i < 3; i++) s += R(x + 18, y + h * .2 + i * h * .17, BW - 36, 10, 5, stroke, 'opacity=".55"');
    s += `<circle cx="${x + BW / 2}" cy="${y + h - 28}" r="8" fill="${few ? '#fff' : COL.lilac}" opacity=".95"/>`;
    return s;
  };
  const bx = c => GX + c * (BW + 25);   // Why: 6 blocks of 104 with 25 gaps are exactly 749 px (x 165-914)

  // ================================================================ 1. frame 0 and "One typo broke thousands of websites."
  // Why: the hook is final from frame 0 (the cover IS frame 0); three short lines so a claim of five words reads at a glance, "typo" in coral
  const HLINES = [['One typo.', '<tspan fill="#fff">One </tspan><tspan fill="' + COL.coral + '">typo.</tspan>'], ['Thousands of', null], ['sites down.', null]];
  // Why: the hook font is fitted to 780 px by measuring with the real font, so it never reaches the right 150 px
  const HK = (() => { let z = 124; while (Math.max(...HLINES.map(l => W(l[0], z, { w: 700 }))) > 780) z--; return z; })();
  S.draw(t => {
    const ex = P(t, cFeb - .2, .12, ease.o2);
    if (ex >= 1) return '';
    // "typo" shakes once on its word so the word and the argument's pulse land together
    const [dx, dy] = shakeAt(t, cTypo, 8);
    const s = HLINES.map(([l, rich], i) => G(1, T(540, 462 + i * Math.round(HK * .97), rich || l, HK, COL.white, { a: 'middle', w: 700 }), i === 0 ? { dx, dy } : {})).join('');
    return G(1 - ex, s, { dy: -30 * ex });
  });
  // the hero: 12 generic site tiles behind a terminal card. The card turns into the counter on "thousands" and lands "1,000s" on "websites".
  const TCOL = 4, TW = 172, TH = 92, TGX = 20, TGY = 14, TY0 = 770, CARD = { x: GX, y: 1040, w: GW, h: 250 };
  // Why: the tiles grey out in a diagonal wave (top-left to bottom-right, a little jitter), so "spreading" reads without a word; 3 are already down at frame 0
  const DOWN0 = [2, 7, 10];
  const ORDER = Array.from({ length: 12 }, (_, k) => k).filter(k => !DOWN0.includes(k)).sort((a, b) => ((a % TCOL) + Math.floor(a / TCOL) + rnd(a) * 1.4) - ((b % TCOL) + Math.floor(b / TCOL) + rnd(b) * 1.4));
  const tGrey = k => (DOWN0.includes(k) ? -1 : .85 + ORDER.indexOf(k) * .115);   // Why: the last tile greys by 1.9 s, before "websites" (2.16), so the counter lands on a fully grey grid
  const WFIN = W('1,000s', 200, { w: 700 });
  S.draw(t => {
    const fade = 1 - P(t, cFeb - .08, .1, ease.o2);
    if (fade < .004) return '';
    const [sx, sy] = shakeAt(t, cWebsites, 7);
    let s = '';
    for (let k = 0; k < 12; k++) {
      const c = k % TCOL, r = Math.floor(k / TCOL), x = GX + c * (TW + TGX), y = TY0 + r * (TH + TGY), tg = tGrey(k), grey = t >= tg;
      // Why: a fixed pseudo-random flicker (changes every 1/14 s) shows "something is wrong" before any word; tiles are steady once grey
      const fl = grey ? 1 : .55 + .45 * rnd(Math.floor(t * 14) + k * 7);
      s += G(1, tile(x, y, TW, TH, grey, fl), { s: grey && tg > 0 ? 1 - .04 * Math.sin(Math.PI * clamp((t - tg) / .3)) : 1, cx: x + TW / 2, cy: y + TH / 2, dx: sx, dy: sy });
    }
    // the card: a terminal until "thousands", then the counter (the same footprint, so the card morphs instead of a new thing appearing)
    const tm = P(t, cThousands - .14, .22, ease.io2), landed = t >= cWebsites;
    const [kx, ky] = shakeAt(t, cWebsites, 9);
    let cs = R(CARD.x, CARD.y, CARD.w, CARD.h, 30, COL.deep, `stroke="${landed ? COL.coral : COL.peri}" stroke-width="6"`);
    // terminal content fades out as the counter fades in
    const term = terminal(CARD.x, CARD.y, CARD.w, CARD.h, CMD1.length, (CMD2A + CMD2B).length, COL.coral, .5 + .5 * Math.sin(t * 7), t);
    const n = Math.round(1000 * P(t, cThousands, cWebsites - cThousands, ease.lin)), txt = landed ? '1,000s' : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    // Why: the number is anchored by its left edge at the final width, so it does not jitter while the digits change; it lands on the word with a bump
    const bump = landed ? 1 + .07 * Math.sin(Math.PI * clamp((t - cWebsites) / .35)) : 1;
    const num = G(tm, G(1, T(540 - WFIN / 2, CARD.y + 190, txt, 200, landed ? COL.coral : COL.white, { w: 700 }), { s: bump, cx: 540, cy: CARD.y + 120 }));
    const termG = tm < .996 ? G(1 - tm, term.slice(term.indexOf('<circle'))) : '';   // Why: the frame (first rect) is drawn once above; only the content crossfades
    // cover rect + band of the terminal exist only while it shows
    s += G(1, cs, { dx: kx, dy: ky }) + G(1 - tm, R(CARD.x, CARD.y, CARD.w, 62, 30, COL.indigo) + R(CARD.x, CARD.y + 32, CARD.w, 30, 0, COL.indigo)) + termG + num;
    // Why: the landing pulse is an outline that grows from the card's own edge by at most 14 px, so it stays inside x 930 and 24 px above the caption pill
    if (landed) { const rk = cyc(t, cWebsites, 1.1), e = 14 * ease.o3(rk); s += R(CARD.x - e, CARD.y - e, CARD.w + 2 * e, CARD.h + 2 * e, 30 + e, 'none', `stroke="${COL.coral}" stroke-width="5" opacity="${f2((1 - rk) * .6)}"`); }
    return G(fade, s);
  });
  S.panel('hook + series tag + site tiles go grey, terminal becomes 1,000s counter', 0, cFeb);

  // ================================================================ 2. "February 2017.": the date card
  // Why: AWS's summary gives 28 Feb 2017, 9:37 AM PST; the day slams in between the two spoken words and the time is the small tag
  S.draw(t => O.dateCard(t, cFeb, cAn, { month: 'FEBRUARY', year: '2017', day: '28', cMonth: cFeb, cDay: c2017 + .3, cYear: c2017, tag: '9:37 AM PST', cTag: c2017 + .7 }));
  S.panel('date card 28 FEBRUARY 2017', cFeb, cAn);

  // ================================================================ 3 + 4. "An AWS engineer ran a command to remove a few S3 servers. One input was wrong, and it removed far more."
  // Why: the terminal and the rack stay on screen through both sentences, so "the wrong input" visibly changes the same picture instead of a new one
  const TERM3 = { x: GX, y: 590, w: GW, h: 230 }, RY = [945, 1105];
  const FEW = [2, 3], DROP = [2, 3, 8, 4, 9, 1, 6, 10, 5];   // Why: "a few" are 2 blocks; the wrong input takes 9 of 12 (the two picked ones first), so most of the rack is gone
  const dropAt = k => cRemoved + DROP.indexOf(k) * .13;
  S.draw(t => {
    const a = span(t, cAn, cS3b);
    if (a < .004) return '';
    const kt = pop(t, cAn, .45);
    // Why: typing runs on the spoken words: line 1 from "ran" to just after "remove", line 2 from "few" to just after "servers"
    const k1 = Math.floor((CMD1.length + 1) * P(t, cRan + .1, cRemove0 + .3 - cRan - .1, ease.lin)), k2 = Math.floor(((CMD2A + CMD2B).length + 1) * P(t, cFew + .05, cServers + .25 - cFew - .05, ease.lin));
    const typed = Math.min(k1, CMD1.length), typed2 = Math.min(k2, (CMD2A + CMD2B).length);
    // the argument: plain while typed, boxed lilac on "input" (it is the one to look at), coral on "wrong"
    const hot = t >= cWrong ? COL.coral : t >= cInput ? COL.lilac : null, [dx, dy] = shakeAt(t, cWrong, 10);
    let s = G(clamp(kt * 2), G(1, terminal(TERM3.x, TERM3.y, TERM3.w, TERM3.h, typed, typed2, hot, .5 + .5 * Math.sin(t * 7), t, t >= cWrong ? COL.coral : COL.peri), { dx, dy }), { s: grow(kt), cx: 540, cy: TERM3.y + TERM3.h / 2, dy: 20 * (1 - clamp(kt)) });
    // the rack: 12 blocks (2 rows of 6) pop in on "AWS" (so the lower half is never empty while the command is typed), "a few" lilac on "few", then the wrong input drops 9 of them
    let rack = '';
    for (let k = 0; k < 12; k++) {
      const c = k % 6, r = Math.floor(k / 6), x = bx(c), y = RY[r], pk = pop(t, cAWS + .025 * k, .4), td = DROP.includes(k) ? dropAt(k) : 1e9, u = P(t, td, .35, ease.o2);
      const few = FEW.includes(k) && t >= cFew, st = few ? 'few' : 'ok';
      if (t >= td) {
        // Why: the block falls 30 px and fades while its ghost and a coral cross fade in, so each loss is a visible event on its own beat
        rack += G(1 - u, block(x, y, BH0, st), { dy: 30 * u }) + G(u, block(x, y, BH0, 'gone', { cross: true }), { s: lerp(.85, 1, clamp(pop(t, td, .3))), cx: x + BW / 2, cy: y + BH0 / 2 });
      } else {
        const pu = few ? 1 + .07 * Math.sin(Math.PI * clamp((t - cFew) / .4)) : 1;
        rack += G(clamp(pk * 2), block(x, y, BH0, st), { s: grow(pk) * pu, cx: x + BW / 2, cy: y + BH0 / 2, dy: 24 * (1 - clamp(pk)) });
      }
    }
    s += rack;
    const lab = 'S3 servers', tw = W(lab, 48, { w: 600 }) + 44, kl = pop(t, cS3a, .4);
    s += G(clamp(kl * 2), tag(540 - tw / 2, 838, lab, COL.indigo, COL.lilac, 48, { stroke: COL.lilac }), { s: grow(kl), cx: 540, cy: 879, dy: 16 * (1 - clamp(kl)) });
    return G(a, s);
  });
  S.draw(t => kinetic(t, ['AWS', 'ENGINEER'], cAWS, cRan - .12, 115, COL.white, 560, 8) + kinetic(t, 'COMMAND', cCommand, cRemove0 - .12, 150, COL.lilac, 520, 8) + kinetic(t, 'A FEW', cFew, cOne1 - .1, 150, COL.lilac, 520, 8) +
    kinetic(t, 'ONE INPUT', cOne1, cWrong - .12, 150, COL.white, 520, 8) + kinetic(t, 'WRONG', cWrong, cFar - .12, 170, COL.coral, 520, 14) + kinetic(t, 'FAR MORE', cFar, cS3b - .1, 150, COL.coral, 520, 12));
  S.panel('terminal types the command, 2 of 12 S3 servers picked', cAn, cOne1);
  S.panel('input wrong: the terminal turns coral, 9 of 12 servers drop out', cOne1, cS3b);

  // ================================================================ 5. "S3 in Virginia went down for about four hours.": the pin and the clock
  // Why: US-EAST-1 is the region AWS names; a pin (generic, no map outline) is the place, a clock sweeping to 4 is the time. The pin sits above, the clock fills the lower third.
  const PIN = { x: 540, hy: 690, hr: 85, tip: 830 };
  S.draw(t => {
    const a = span(t, cS3b, cEven);
    if (a < .004) return '';
    const kp = pop(t, cS3b, .45), kl = pop(t, cVirginia, .4), down = t >= cDown, kd = pop(t, cDown, .4);
    let s = '';
    const col = down ? COL.coral : COL.lilac;
    // the pin: a teardrop with a hole; it turns coral on "down" and shakes
    const [dx, dy] = shakeAt(t, cDown, 10);
    const d = `M${PIN.x} ${PIN.tip}C${PIN.x - 40} ${PIN.tip - 55} ${PIN.x - PIN.hr} ${PIN.hy + 45} ${PIN.x - PIN.hr} ${PIN.hy}A${PIN.hr} ${PIN.hr} 0 1 1 ${PIN.x + PIN.hr} ${PIN.hy}C${PIN.x + PIN.hr} ${PIN.hy + 45} ${PIN.x + 40} ${PIN.tip - 55} ${PIN.x} ${PIN.tip}Z`;
    s += G(clamp(kp * 2), `<path d="${d}" fill="${col}"/><circle cx="${PIN.x}" cy="${PIN.hy}" r="34" fill="${COL.deep}"/>` + (down ? cross(PIN.x, PIN.hy, 15, COL.coral, 8) : ''), { s: lerp(.5, 1, clamp(kp)), cx: PIN.x, cy: PIN.tip, dx, dy });
    // rings on the ground under the pin: lilac ripples while healthy (a live region), coral ripples once it is down
    for (let i = 0; i < 2; i++) { const rk = cyc(t, cS3b + i * .6, 1.2); if (t >= cS3b + .2) s += `<ellipse cx="${PIN.x}" cy="${PIN.tip + 6}" rx="${f2(30 + 110 * ease.o3(rk))}" ry="${f2((30 + 110 * ease.o3(rk)) * .26)}" fill="none" stroke="${col}" stroke-width="5" opacity="${f2((1 - rk) * .8 * clamp(kp))}"/>`; }
    const lab = 'US-EAST-1 · N. Virginia', tw = W(lab, 48, { w: 600 }) + 44;
    s += G(clamp(kl * 2), tag(540 - tw / 2, 900, lab, COL.indigo, COL.lilac, 48, { stroke: down ? COL.coral : COL.lilac }), { s: grow(kl), cx: 540, cy: 941, dy: 16 * (1 - clamp(kl)) });
    // the clock + the hours counter: the hand sweeps from "went" to "four", the number steps 0 to 4 and lands on "four", "hours" lands on "hours"
    const CK = { x: 330, y: 1155, r: 110 }, sweep = P(t, cWent, cFour - cWent, ease.lin), kc = pop(t, cVirginia + .15, .4);   // Why: the clock appears with the pin's label (0 hours), so the lower third is filled before the counter runs
    let ck = `<circle cx="${CK.x}" cy="${CK.y}" r="${CK.r}" fill="${COL.deep}" stroke="${COL.peri}" stroke-width="8"/>`;
    for (let i = 0; i < 12; i++) { const ang = i * Math.PI / 6; ck += path(`M${f2(CK.x + Math.sin(ang) * (CK.r - 22))} ${f2(CK.y - Math.cos(ang) * (CK.r - 22))}L${f2(CK.x + Math.sin(ang) * (CK.r - 10))} ${f2(CK.y - Math.cos(ang) * (CK.r - 10))}`, COL.peri, 4); }
    const ha = sweep * 4 * Math.PI / 6, ma = sweep * 4 * 2 * Math.PI;   // 4 hours = 120 degrees for the hour hand, 4 turns for the minute hand
    ck += path(`M${CK.x} ${CK.y}L${f2(CK.x + Math.sin(ha) * 62)} ${f2(CK.y - Math.cos(ha) * 62)}`, COL.coral, 10) + path(`M${CK.x} ${CK.y}L${f2(CK.x + Math.sin(ma) * 86)} ${f2(CK.y - Math.cos(ma) * 86)}`, COL.white, 6) + `<circle cx="${CK.x}" cy="${CK.y}" r="9" fill="${COL.white}"/>`;
    s += G(clamp(kc * 2), ck, { s: grow(kc), cx: CK.x, cy: CK.y });
    const n = Math.min(4, Math.floor(5 * P(t, cWent, cFour - cWent, ease.lin))), landed = t >= cFour, ku = pop(t, cVirginia + .15, .4), lz = 200;
    const bump = landed ? 1 + .07 * Math.sin(Math.PI * clamp((t - cFour) / .35)) : 1, nx = 480;
    s += G(clamp(kc * 2), G(1, T(nx, 1230, String(n), lz, landed ? COL.coral : COL.white, { w: 700 }), { s: bump, cx: nx + 60, cy: 1160 }));
    s += G(clamp(ku * 2), T(nx + W('4', lz, { w: 700 }) + 24, 1230, 'hours', 96, t >= cHours ? COL.coral : COL.ink2, { w: 600 }), { s: grow(ku) * (t >= cHours ? 1 + .06 * Math.sin(Math.PI * clamp((t - cHours) / .35)) : 1), cx: nx + 280, cy: 1200 });   // Why: the unit is grey until it is spoken, then turns coral with a small bump
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'VIRGINIA', cVirginia, cWent - .12, 150, COL.lilac, 520, 8) + kinetic(t, 'DOWN', cDown, cFour - .12, 170, COL.coral, 520, 14));
  S.panel('pin US-EAST-1 N. Virginia + clock 0 to 4 hours', cS3b, cEven);

  // ================================================================ 6. "Even AWS's own status page couldn't update: it depended on S3.": the status page frozen on S3
  // Why: the status page is a card of white-check rows (palette rule 23: no green); its refresh spinner stops with a cross on "couldn't", then a line drops to the S3 bucket that is down
  const SP = { x: GX, y: 610, w: GW, h: 360 };
  const bucket = (cx, top, w, h, col, label, lc = COL.ink) => {
    const rx = w / 2, ry = h * .13;
    // Why: a generic bucket (an ellipse rim on a tapered body) with the plain label "S3" is the icon, so no AWS logo is used
    return `<path d="M${cx - rx} ${top + ry}L${cx - rx * .8} ${top + h - ry}Q${cx} ${top + h + ry * .6} ${cx + rx * .8} ${top + h - ry}L${cx + rx} ${top + ry}Z" fill="${COL.deep}" stroke="${col}" stroke-width="7" stroke-linejoin="round"/>` +
      `<ellipse cx="${cx}" cy="${top + ry}" rx="${rx}" ry="${ry}" fill="${COL.indigo}" stroke="${col}" stroke-width="7"/>` + T(cx, top + h * .66, label, 64, lc, { a: 'middle', w: 700 });
  };
  S.draw(t => {
    const a = span(t, cEven, cThe);
    if (a < .004) return '';
    const kc = pop(t, cEven, .45), kb = pop(t, cDepended, .45), s3dead = t >= cS3c, kd = pop(t, cS3c, .4), stop = t >= cCouldnt, kx = pop(t, cCouldnt, .35);
    let s = R(SP.x, SP.y, SP.w, SP.h, 28, COL.deep, `stroke="${COL.peri}" stroke-width="6"`) + R(SP.x, SP.y, SP.w, 92, 28, COL.indigo) + R(SP.x, SP.y + 50, SP.w, 42, 0, COL.indigo);
    s += T(SP.x + 36, SP.y + 66, 'status page', 52, COL.lilac, { w: 600 });
    // the refresh spinner (top right of the card): it turns while the page tries to update, then stops with a coral cross on "couldn't"
    const sx = SP.x + SP.w - 62, sy = SP.y + 46, ang = stop ? 2.2 : (t - cStatus) * 7;
    s += ring(sx, sy, 24, COL.peri, 5, .5) + path(`M${f2(sx + 24 * Math.cos(ang))} ${f2(sy + 24 * Math.sin(ang))}A24 24 0 0 1 ${f2(sx + 24 * Math.cos(ang + 2.2))} ${f2(sy + 24 * Math.sin(ang + 2.2))}`, stop ? COL.grey : COL.lilac, 6);
    if (stop) s += G(clamp(kx * 2), `<circle cx="${sx}" cy="${sy}" r="19" fill="${COL.indigo}"/>` + cross(sx, sy, 10, COL.coral, 6), { s: lerp(.4, 1, clamp(kx)), cx: sx, cy: sy });
    // three rows with a white check each (a generic "all fine" state, frozen): the checks land on the words of the sentence
    [cAWSs, cOwn, cStatus].forEach((c, i) => {
      const ry = SP.y + 112 + i * 80, k = pop(t, c, .35);
      s += G(clamp(k * 2), R(SP.x + 30, ry, SP.w - 60, 64, 16, COL.indigo) + check(SP.x + 70, ry + 32, 15, COL.white, 7) + R(SP.x + 116, ry + 25, 330 - i * 50, 14, 7, COL.peri, 'opacity=".6"'), { s: lerp(.92, 1, clamp(k)), cx: 540, cy: ry + 32, dx: 18 * (1 - clamp(k)) });
    });
    s = G(clamp(kc * 2), s, { s: grow(kc), cx: 540, cy: SP.y + SP.h / 2, dy: 20 * (1 - clamp(kc)) });
    // the dependency line: from the card down to the bucket, drawn on "depended"; the arrow head and a travelling dot show "relies on"
    const ly0 = SP.y + SP.h + 6, ly1 = 1036, lk = P(t, cDepended, .5, ease.io2);
    const lc = s3dead ? COL.coral : COL.lilac;
    // Why: before "depended" the two are shown unconnected (a faint dotted line, a grey bucket), so the lower half is never empty and the link then lights up as the claim
    if (lk < .98) s += path(`M540 ${ly0}V${ly1}`, COL.grey, 5, 'stroke-dasharray="4 12" opacity=".45"');
    if (lk > .02) s += path(`M540 ${ly0}V${f2(lerp(ly0, ly1, lk))}`, lc, 8, 'stroke-dasharray="16 12"') + (lk > .98 ? head(540, ly1, 0, 1, lc, 24) : '');
    // the bucket: appears on "depended", goes coral with a cross on "S3" (it is down)
    const [dx, dy] = shakeAt(t, cS3c, 10);
    const bcol = s3dead ? COL.coral : t >= cDepended ? COL.lilac : COL.grey;
    s += G(clamp(kc * 2), bucket(540, 1046, 220, 150, bcol, 'S3', t >= cDepended ? COL.ink : COL.grey), { s: grow(kc), cx: 540, cy: 1120, dx, dy });
    if (s3dead) s += G(clamp(kd * 2), `<circle cx="750" cy="1085" r="34" fill="${COL.bg}"/>` + cross(750, 1085, 17, COL.coral, 9), { s: lerp(.4, 1, clamp(kd)), cx: 750, cy: 1085 });
    const lab = 'status page depends on S3', tw = W(lab, 48, { w: 600 }) + 44, kl = pop(t, cIt, .4);
    s += G(clamp(kl * 2), tag(540 - tw / 2, 1208, lab, COL.indigo, COL.lilac, 48, { stroke: s3dead ? COL.coral : COL.lilac }), { s: grow(kl), cx: 540, cy: 1249, dy: 10 * (1 - clamp(kl)) });
    return G(a, s);
  });
  S.draw(t => kinetic(t, ['STATUS', 'PAGE'], cStatus, cCouldnt - .12, 115, COL.lilac, 560, 8) + kinetic(t, ['COULDN’T', 'UPDATE'], cCouldnt, cDepended - .12, 115, COL.coral, 560, 12) + kinetic(t, ['DEPENDED', 'ON S3'], cDepended, cThe - .1, 115, COL.coral, 560, 12));
  S.panel('status page rows frozen, the line to the S3 bucket that is down', cEven, cThe);

  // ================================================================ 7. "The fix? Tools now remove capacity slowly, never below a safe minimum.": the rack with a limit line
  // Why: the rack again, bigger, as two rows: the top row is spare capacity, the bottom row is the minimum. The blocks leave one at a time (about 2.5 times slower than the 0.13 s
  // of the wrong input), the SAFE MINIMUM line is drawn between the rows and a bottom block that tries to leave bounces back (the safeguard, shown).
  const BH7 = 210, R7 = [615, 1030], DIV = 925, LEAVE = .34;
  S.draw(t => {
    const a = span(t, cThe, cEnd);
    if (a < .004) return '';
    const kp = pop(t, cThe + .05, .45), ln = P(t, cNever, .5, ease.io2), kl = pop(t, cSafe, .4), u = t - cBelow, tryK = 4;   // Why: the 4th block of the bottom row is the one that tries to leave
    let s = '';
    for (let k = 0; k < 12; k++) {
      const c = k % 6, r = Math.floor(k / 6), x = bx(c), y = R7[r];
      if (r === 0) {
        const tl = cRemove1 + c * LEAVE, v = P(t, tl, .3, ease.o2);
        // Why: a leaving block slides up 34 px and fades while its dashed ghost stays, with a small lilac ring as the "tick" of each careful removal
        if (t >= tl) { s += G(1 - v, block(x, y, BH7, 'ok'), { dy: -34 * v }) + G(v, block(x, y, BH7, 'gone'), { s: lerp(.9, 1, clamp(v)), cx: x + BW / 2, cy: y + BH7 / 2 }); if (t < tl + .5) s += ring(x + BW / 2, y + BH7 / 2, 20 + 70 * (t - tl) / .5, COL.lilac, 4, (1 - (t - tl) / .5) * .7); }
        else s += G(clamp(pop(t, cThe + .05 + .03 * k, .4) * 2), block(x, y, BH7, 'ok'), { s: grow(pop(t, cThe + .05 + .03 * k, .4)), cx: x + BW / 2, cy: y + BH7 / 2 });
      } else {
        // the bottom row never leaves; block tryK tries on "below": lifts 48 px, then the safeguard snaps it back with a damped bounce
        let oy = 0; if (c === tryK - 1 && u >= 0) { const up = P(t, cBelow, .2, ease.o2); oy = u < .2 ? -48 * up : -48 * Math.exp(-9 * (u - .2)) * Math.cos(14 * (u - .2)); }
        s += G(clamp(pop(t, cThe + .05 + .03 * k, .4) * 2), block(x, y, BH7, 'ok'), { s: grow(pop(t, cThe + .05 + .03 * k, .4)), cx: x + BW / 2, cy: y + BH7 / 2, dy: oy });
      }
    }
    // the limit line: two segments that grow in from the rack's edges and stop short of the label (a line never crosses a label)
    const lab = 'SAFE MINIMUM', tw = W(lab, 48, { w: 700 }) + 44, tl = 540 - tw / 2 - 16, trr = 540 + tw / 2 + 16, flash = u >= .2 && u < .7 ? 1 - (u - .2) / .5 : 0;
    const lc = flash > 0 ? COL.white : COL.lilac;
    if (ln > .01) s += path(`M${GX} ${DIV}H${f2(lerp(GX, tl, ln))}`, lc, 8) + path(`M${GX + GW} ${DIV}H${f2(lerp(GX + GW, trr, ln))}`, lc, 8);
    s += G(clamp(kl * 2), tag(540 - tw / 2, DIV - 41, lab, COL.indigo, flash > 0 ? COL.white : COL.lilac, 48, { stroke: lc }), { s: grow(kl), cx: 540, cy: DIV, dy: 16 * (1 - clamp(kl)) });
    return G(a, G(clamp(kp * 2), s));
  });
  S.draw(t => kinetic(t, 'THE FIX', cThe, cTools - .1, 150, COL.lilac, 520, 8) + kinetic(t, 'SLOWLY', cSlowly, cNever - .1, 160, COL.white, 520, 8) + kinetic(t, ['NEVER', 'BELOW'], cNever, cSafe - .12, 115, COL.white, 560, 8) + kinetic(t, ['SAFE', 'MINIMUM'], cSafe, cEnd - .1, 115, COL.lilac, 560, 8));
  S.panel('the fix: blocks leave slowly, SAFE MINIMUM line holds, a block bounces back', cThe, cEnd);

  // ================================================================ 8. end card (the component of reels 1 and 2: same card, part 3/10, teaser for part 4)
  // Why: frame 0's terminal returns small (a scale-0.4 copy: three window dots, the command as bars because text under 48 px is banned, the argument bar in coral)
  // with two rows of greyed site tiles behind it, so the loop from the last frame to frame 0 reads as the same picture coming back
  const endHero = (() => {
    let s = '';
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { const x = 384 + c * 80, y = 4 + r * 44; s += R(x, y, 72, 38, 9, '#1B1B26', `stroke="${COL.grey}" stroke-width="3"`) + cross(x + 36, y + 21, 7, COL.coral, 4); }
    s += R(384, 62, 312, 84, 14, COL.deep, `stroke="${COL.peri}" stroke-width="4"`) + R(386, 64, 308, 20, 12, COL.indigo);
    [0, 1, 2].forEach(i => { s += `<circle cx="${402 + i * 14}" cy="74" r="4" fill="${[COL.coral, COL.lilac, COL.peri][i]}" opacity=".85"/>`; });
    s += R(402, 96, 150, 9, 4, COL.ink, 'opacity=".7"') + R(402, 116, 100, 9, 4, COL.ink, 'opacity=".7"') + R(512, 114, 60, 13, 5, COL.coral);
    return s;
  })();
  O.endCard({ hero: endHero, part: 3, next: ['<span style="color:#E8D2FF">Next:</span> $460 million lost', 'in 45 minutes (Knight Capital)'], followText: 'Follow for part 4', cEnd, cPart: cPart4 - .1, cNext: cBiggest, cUrl: cEver, cFollow });
  S.panel('end card: series, part 3/10, next, follow', cEnd, S.TOTAL + 1);
};

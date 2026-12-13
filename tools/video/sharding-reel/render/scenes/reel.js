/* The reel, one scene (PREPRODUCTION.md section 4). Every time in it is a word cue from audio/reel.words.json, so the
   picture follows the voice. One picture stays from the first frame to the end card: four shards (cylinders S1-S4,
   each with a load bar and a dashed limit line at 10,000/s), a card above them that is the shard key card (shard = f(key))
   for the writes tests and Sofia's phone for the read tests, a top line with the current number or verdict, and a
   scorecard at the bottom that keeps the result of each key. The globe of the template engine is not used. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE, COVER } = S, { C, T, R, g, path, W, Path, cross, dot } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt), endOf = (p, o = 0) => S.endOf(p, o);

  // ================================================================ the cues (all from spoken words)
  const cUber = cue('Uber'), cWr0 = cue('writes', 0), c30 = cue('thirty thousand'), e30 = endOf('thirty thousand');
  const cTen = cue('ten thousand');
  const cSplit = cue('split orders'), cFour = cue('four shards'), eFour = endOf('four shards');
  const cKey = cue('the key decides'), cDecides = cue('decides'), cEach = cue('each order');
  const cCity = cue('Try city'), cForty = cue('forty percent'), cTwelve = cue('twelve thousand');
  const cFalls = cue('falls over'), cOrderId = cue('Try order id'), cHashed1 = cue('hashed', 0), c75 = cue('seventy-five hundred');
  const cEven = cue('Even');
  const cSofia = cue('Sofia opens'), cOpens = cue('opens'), cPast = cue('past orders'), cScat = cue('scattered');
  const cAllFour = cue('all four shards'), cWaits = cue('waits'), cSlow = cue('slowest');
  const cCust = cue('Try customer id'), cEvenly = cue('evenly', 0), cSofiaS = cue("Sofia's orders"), cLive = cue('orders live');
  const cOneShard = cue('one shard', 0), cOneQ = cue('One query');
  const cPick = cue('Pick a key'), cSpreads = cue('spreads writes evenly'), cBusiest = cue('busiest query');
  const cFull = cue('The full lesson'), cTech = cue('tech'), cKatta = cue('katta'), cCC = cue('cc');
  const tHookOut = cUber - .2;

  // Why: the engine's globe is part of the template; this reel has none, so it is switched off for the whole timeline.
  GLOBE.key(0, { op: 0 });
  // Why: the hook is its own caption, so the pill starts with the first word after it.
  S.capFrom = cUber;

  // ================================================================ colours (PREPRODUCTION.md section 5: the globe's family only)
  const COL = { peri: '#7E86B8', indigo: '#2C3355', deep: '#181B2C', label: '#D9D5E6', grey: '#ABA6BC', lilac: '#E8D2FF', line: '#3B4472', coral: C.req, white: '#FFFFFF', card: C.card };
  // Why: the key chips and the dimming blend between states, so one hex mixer keeps every blend in one place.
  const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(k))).toString(16).padStart(2, '0')).join(''); };
  const seg = (t, a, d, f = ease.io2) => P(t, a, d, f);
  // Why: most things are "on from a to b"; a soft in and out avoids pops.
  const win = (t, a, b, d = .25) => seg(t, a, d, ease.o3) * (1 - seg(t, b, d, ease.o3));
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');   // 12000 -> "12,000", the same figures as the captions

  // ================================================================ numbers and geometry (one place, so every part of the picture agrees)
  const DY = COVER ? 60 : 0;                       // the cover is cropped from y 285, so the whole picture sits 60 px lower there
  const CAP = 30000, LIMIT = 10000;                // writes per second: the order stream and one database's limit (our own estimates)
  const SHARE = [.40, .25, .20, .15];              // New York / Chicago / LA / Miami: an imagined split, our own estimates
  const CITY = ['New York', 'Chicago', 'LA', 'Miami'], RANGE = ['0–24', '25–49', '50–74', '75–99'];
  const COLX = [152, 342, 532, 722], SW = 160, STW = 92;     // the four shard columns packed left so the limit tag has its own column on the right
  const ONE = { cx: 437, w: 280, tw: 150 };       // the single database: centred over the four shards
  const Y_TOP = 708 + DY, Y_BOT = 1038 + DY, RY = 26;        // the cylinder: top ellipse centre, bottom ellipse centre, ellipse half-height
  const TR_TOP = 788 + DY, TR_BOT = 1010 + DY, TR_H = TR_BOT - TR_TOP;   // the load-bar track inside the face of the cylinder
  const CARD = { x: 60, y: 428 + DY, w: 960, h: 140 };       // the key card / Sofia's phone card
  const FEED0 = CARD.y + CARD.h + 8, FEED1 = Y_TOP - RY - 6; // the dashed feed lines run from under the card to the top of each shard
  const NAME_Y = 1166 + DY, VAL_Y = 1118 + DY;               // the shard's name and its number, under the cylinder
  const SC_Y = 1236 + DY, SC_PITCH = 54;                     // scorecard rows (baselines); the caption pill sits below them from y 1375
  const TOPY = 385 + DY;                                     // baseline of the top line (the number or verdict)

  // ---- Sofia's five orders: which shard each lives in while the key is order id, and where they gather for customer id
  const DOT_SHARD = [0, 1, 2, 3, 1], DOT_Y = 826 + DY;
  const DOT_OFF = [[0, 0], [-20, 0], [0, 0], [0, 0], [20, 0]];             // two dots share S2, so they sit side by side
  const DOT_GATHER = [[-26, -10], [-13, 14], [0, -10], [26, -10], [13, 14]];  // the five dots packed inside S2's track
  const dotAt = (k, t) => {
    const g0 = seg(t, cLive, .9), sh = DOT_SHARD[k];
    const sx = COLX[sh] + DOT_OFF[k][0], sy = DOT_Y + DOT_OFF[k][1], gx = COLX[1] + DOT_GATHER[k][0], gy = DOT_Y + DOT_GATHER[k][1];
    return [lerp(sx, gx, g0), lerp(sy, gy, g0)];
  };

  // ---- the lines between the card and the shards (curved fans, so the packets can follow them)
  const FAN_Y = CARD.y + CARD.h + 6;
  const FAN = COLX.map(cx => Path(K.bez([540, FAN_Y], [540, FAN_Y + 55], [cx, FEED1 - 60], [cx, FEED1], 30)));
  // Why: a solid partial line draws the reply on top of the dashed request without the dash patterns fighting.
  const solid = (p, k0, k1, f, w) => k1 - k0 < .004 ? '' : path('M' + p.part(k0, k1).map(q => K.f2(q[0]) + ' ' + K.f2(q[1])).join('L'), f, w);

  // ---- progress of each stage, as pure functions of t
  // Why: every drawn part reads these, so the bar, the labels and the limit line cannot disagree about where the story is.
  const stage = t => ({
    enter: seg(t, cUber, .5),                                             // the one database replaces the four dim shards
    count: seg(t, cWr0, e30 - cWr0, ease.io2),                            // 0 -> 30,000 while "thirty thousand" is spoken
    split: seg(t, cSplit - .1, eFour + .3 - (cSplit - .1), ease.io3),     // one database becomes four, ending just after "four shards"
    drain: seg(t, cSplit - .1, .55),                                      // the single bar empties as the load is shared out
    city: seg(t, cForty - .05, 1.1, ease.o3),                             // the bars rise to the city shares
    hash: seg(t, cHashed1 - .1, .9, ease.o3),                             // the bars even out under the hash
    end: P(t, cFull - .1, .45, ease.o4),
  });

  // ================================================================ 1. the hook (frame 1 already shows it, no caption)
  const hookG = S.mk('', 'inset:0');
  const hookT = S.mk('<div style="display:inline-block;font:600 100px/1.05 var(--sans);letter-spacing:-.04em;white-space:nowrap">Sharding is easy.<br>The shard key is<br>the hard part.</div>', `left:0;width:1080px;top:${280 + DY}px;text-align:center`, hookG);
  { // Why: the widest line must fit with its glyph overhang inside x 60-1020, so the font shrinks only when the words would not fit.
    const inner = hookT.firstChild, w = inner.getBoundingClientRect().width; if (w > 900) inner.style.fontSize = Math.floor(100 * 900 / w) + 'px';
  }
  S.each(t => {
    // Why: frame 1 is already readable at full size; the slow settle only keeps it alive until the story starts.
    const k = P(t, 0, 1.5, ease.o3), ex = P(t, tHookOut, .4, ease.io2);
    hookT.style.transform = `scale(${lerp(1.03, 1, k)})`;
    hookG.style.opacity = (1 - ex).toFixed(3); hookG.style.visibility = ex > .995 ? 'hidden' : 'visible';
    hookG.style.transform = `translateY(${(-ex * 24).toFixed(1)}px)`;
  });
  S.panel('hook text + key icon + dim shards', 0, tHookOut + .4);

  // ================================================================ 2. small drawn pieces (all paths: no glyph is needed from the fonts)
  // Why: a cylinder with a flat lighter top reads as "a database" at once; one function draws it at any width, so the
  // single database and the four shards are the same object at two sizes.
  const cylinder = (cx, w, op = 1) => {
    const x0 = cx - w / 2, x1 = cx + w / 2, rx = w / 2;
    return `<g opacity="${op.toFixed(3)}"><path d="M${x0.toFixed(1)} ${Y_TOP}V${Y_BOT}A${rx.toFixed(1)} ${RY} 0 0 0 ${x1.toFixed(1)} ${Y_BOT}V${Y_TOP}Z" fill="${COL.peri}"/>` +
      `<ellipse cx="${cx.toFixed(1)}" cy="${Y_TOP}" rx="${rx.toFixed(1)}" ry="${RY}" fill="${COL.peri}"/><ellipse cx="${cx.toFixed(1)}" cy="${Y_TOP}" rx="${rx.toFixed(1)}" ry="${RY}" fill="#fff" opacity=".22"/></g>`;
  };
  // Why: the bar is white while it is within the limit and coral only for the part above it, so the problem is the only coral on the bar.
  const loadBar = (cx, tw, px, limPx) => {
    const x = cx - tw / 2, h = clamp(px, 0, TR_H), lim = Math.min(limPx, TR_H);
    let s = R(x, TR_TOP, tw, TR_H, 12, COL.deep);
    if (h > 1) s += R(x, TR_BOT - h, tw, h, 8, '#fff');
    if (h > lim + 1) s += R(x, TR_BOT - h, tw, h - lim, 8, COL.coral) + R(x, TR_BOT - lim - 8, tw, 12, 0, COL.coral);   // the square joint hides the white rounding under the coral
    return s;
  };
  // Why: writes pour into each shard along a dashed line that moves; the line is as thick as its share, so a big share looks big.
  const feed = (t, cx, wd, f, y0, y1) => path(`M${cx.toFixed(1)} ${y0}V${y1}`, f, wd, `stroke-dasharray="16 14" stroke-dashoffset="${(-t * 150).toFixed(1)}" stroke-linecap="butt"`);
  // Why: a key is the natural picture of "the shard key"; drawn from paths so it needs no icon font.
  const keyIcon = (cx, cy, s, f, op) => g(op, `<circle cx="${cx - 38 * s}" cy="${cy}" r="${20 * s}" fill="none" stroke="${f}" stroke-width="${8 * s}"/>` +
    path(`M${cx - 18 * s} ${cy}H${cx + 52 * s}M${cx + 34 * s} ${cy}V${cy + 22 * s}M${cx + 52 * s} ${cy}V${cy + 16 * s}`, f, 8 * s));
  // Why: a clock on the late reply says "this one is slow" without a word.
  const clock = (x, y, r, t) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${COL.deep}" stroke="#fff" stroke-width="4"/>` +
    path(`M${x.toFixed(1)} ${y.toFixed(1)}V${(y - r * .62).toFixed(1)}`, '#fff', 4) + path(`M${x.toFixed(1)} ${y.toFixed(1)}L${(x + Math.sin(t * 6) * r * .5).toFixed(1)} ${(y - Math.cos(t * 6) * r * .5).toFixed(1)}`, '#fff', 4);
  // Why: a text line with several sizes (a big mono number and a smaller word) must be centred as one, so each part is measured.
  const duo = (y, parts) => {
    const GAP = 16;   // SVG drops a leading space, so the gap between the number and its word is explicit
    const ps = parts.map(p => ({ ...p, s: p.s.trim() })), ws = ps.map(p => W(p.s, p.z, { w: p.w || 600, m: p.m }));
    let x = 540 - (ws.reduce((a, b) => a + b, 0) + GAP * (ps.length - 1)) / 2, s = '';
    ps.forEach((p, i) => { s += T(x, y, p.s, p.z, p.f || '#fff', { w: p.w || 600, m: p.m }); x += ws[i] + GAP; });
    return s;
  };

  // ================================================================ 3. the top line: the current number or verdict
  // Why: one list of (start cue, markup) so the top line changes only on a spoken word; each entry ends where the next begins.
  const TOP_LINES = [
    { a: cUber + .1, b: cFour, f: t => { const v = CAP * stage(t).count; return duo(TOPY, [{ s: fmt(v), z: 104, m: 1, w: 600, f: v > LIMIT ? COL.coral : '#fff' }, { s: ' writes/s', z: 56, f: COL.grey, w: 500 }]); } },
    { a: cFour, b: cCity, f: () => duo(TOPY, [{ s: '4', z: 104 }, { s: ' shards', z: 84 }]) },
    { a: cCity, b: cForty, f: () => duo(TOPY, [{ s: 'key = ', z: 72, f: COL.grey, w: 500 }, { s: 'city', z: 80, m: 1, w: 700 }]) },
    { a: cForty, b: cTwelve, f: () => duo(TOPY, [{ s: '40%', z: 104, f: COL.coral }, { s: ' of 30,000', z: 56, f: COL.grey, w: 500 }]) },
    { a: cTwelve, b: cOrderId, f: () => duo(TOPY, [{ s: '12,000', z: 104, f: COL.coral }, { s: ' on New York', z: 56, f: COL.grey, w: 500 }]) },
    { a: cOrderId, b: cEven, f: () => duo(TOPY, [{ s: 'key = ', z: 64, f: COL.grey, w: 500 }, { s: 'hash(order_id)', z: 64, m: 1, w: 700 }]) },
    { a: cEven, b: cOpens, f: () => duo(TOPY, [{ s: '7,500', z: 104 }, { s: ' each', z: 72 }]) },
    { a: cOpens, b: cAllFour, f: () => duo(TOPY, [{ s: 'My orders', z: 96 }]) },
    { a: cAllFour, b: cWaits, f: () => duo(TOPY, [{ s: '4', z: 104, f: COL.coral }, { s: ' shards asked', z: 84 }]) },
    { a: cWaits, b: cCust, f: () => duo(TOPY, [{ s: 'waits for the slowest', z: 80 }]) },
    { a: cCust, b: cOneShard, f: () => duo(TOPY, [{ s: 'key = ', z: 64, f: COL.grey, w: 500 }, { s: 'hash(customer_id)', z: 64, m: 1, w: 700 }]) },
    { a: cOneShard, b: cPick, f: () => duo(TOPY, [{ s: '1', z: 104 }, { s: ' shard asked', z: 84 }]) },
  ];

  // ================================================================ 4. the cards under the top line
  // the key card: "shard = f(key)" and the three fields of an order as chips; the key in use lights white
  const KEYS = [{ s: 'city', a: cCity, b: cOrderId }, { s: 'order_id', a: cOrderId, b: cSofia }, { s: 'customer_id', a: cCust, b: cSofiaS }];
  const keyCard = (t, op) => {
    if (op < .004) return '';
    const ws = KEYS.map(k => W(k.s, 40, { m: 1, w: 600 }) + 40), gap = 18, tot = ws.reduce((a, b) => a + b, 0) + gap * 2;
    let x = 540 - tot / 2, s = T(540, CARD.y + 52, 'shard = f(key)', 46, '#fff', { a: 'middle', m: 1, w: 600 });
    KEYS.forEach((k, i) => {
      const lit = win(t, k.a, k.b, .25), cy = CARD.y + 72;
      s += R(x, cy, ws[i], 56, 28, mix(COL.card, COL.white, lit), `stroke="${mix(COL.grey, COL.white, lit)}" stroke-width="2.5"`) +
        T(x + ws[i] / 2, cy + 40, k.s, 40, mix(COL.grey, COL.deep, lit), { a: 'middle', m: 1, w: 700 });
      x += ws[i] + gap;
    });
    return g(op, s);
  };
  // Sofia's phone card: a phone, her name, the "Past orders" button and the five order dots as a legend
  const phoneCard = (t, op) => {
    if (op < .004) return '';
    let s = R(96, CARD.y + 9, 70, 122, 16, COL.peri) + R(104, CARD.y + 21, 54, 98, 8, COL.deep) +
      R(112, CARD.y + 35, 38, 8, 4, COL.indigo) + R(112, CARD.y + 53, 38, 8, 4, COL.indigo) + R(112, CARD.y + 71, 38, 8, 4, COL.indigo);
    s += T(200, CARD.y + 52, 'Sofia', 52, '#fff', { w: 700 });
    s += R(200, CARD.y + 72, 262, 58, 29, '#fff') + T(331, CARD.y + 113, 'Past orders', 42, COL.deep, { a: 'middle', w: 700 });
    s += T(640, CARD.y + 52, "Sofia's orders", 42, COL.label, { w: 600 });
    for (let k = 0; k < 5; k++) s += dot(666 + k * 52, CARD.y + 100, 13, COL.lilac);
    return g(op, s);
  };
  // the rule card: the answer, lit line by line as it is spoken
  const ruleCard = (t, op) => {
    if (op < .004) return '';
    const l1 = seg(t, cSpreads - .05, .3, ease.o3), l2 = seg(t, cBusiest - .15, .3, ease.o3), y0 = 320 + DY;
    return g(op, R(60, y0, 960, 240, 34, COL.card, `stroke="${COL.line}" stroke-width="3"`) +
      T(540, y0 + 100, 'Spreads writes evenly', 64, mix(COL.grey, COL.white, l1), { a: 'middle', w: 700 }) +
      T(540, y0 + 190, '+ your busiest query has it', 64, mix(COL.grey, COL.white, l2), { a: 'middle', w: 700 }));
  };

  // ================================================================ 5. the scorecard: one row per key tried
  const ROWS = [{ a: cFalls + .3, k: 'city', v: 'hot shard', ok: false }, { a: cSlow, k: 'order id', v: 'scatter reads', ok: false }, { a: cOneQ, k: 'customer id', v: 'even + one shard', ok: true }];
  const scoreRows = t => ROWS.map((r, i) => {
    const a = seg(t, r.a, .22, ease.o3); if (a < .01) return '';
    const y = SC_Y + i * SC_PITCH, cx = 96, cy = y - 12;
    // Why: the mark is a filled disc (coral with a white cross, or white with a dark tick), so it reads from arm's length on a phone.
    const mark = r.ok ? `<circle cx="${cx}" cy="${cy}" r="22" fill="#fff"/>` + path(`M${cx - 10} ${cy}L${cx - 3} ${cy + 8}L${cx + 11} ${cy - 8}`, COL.deep, 6)
      : `<circle cx="${cx}" cy="${cy}" r="22" fill="${COL.coral}"/>` + cross(cx, cy, 9, '#fff', 5.5);
    return g(a, R(60, y - 40, 960, 54, 18, COL.card) + mark + T(138, y, r.k, 44, '#fff', { m: 1, w: 700 }) + T(480, y, r.v, 44, r.ok ? '#fff' : COL.coral, { w: 700 }), { dx: (1 - a) * -30 });
  }).join('');

  // ================================================================ 6. the central picture (SVG, redrawn each frame from the stage functions)
  S.draw(t => {
    const st = stage(t), ex = 1 - st.end * .8;         // the whole picture dims behind the end card
    // Why: one scale for the bars, doubled when the database splits, so the 10,000 line is as readable on a shard as on the whole.
    const scale = lerp(TR_H / CAP, TR_H / 15000, st.split), limPx = LIMIT * scale, limY = TR_BOT - limPx;
    const v1 = CAP * st.count, split = st.split > .002, n = split ? 4 : 1;
    const keyA = Math.max(win(t, cKey, cSofia, .3), win(t, cCust, cSofiaS, .3));          // the key card is up for the writes tests
    const phoneA = Math.max(win(t, cSofia, cCust, .3), win(t, cSofiaS, cPick, .3));       // Sofia's phone is up for the read tests
    const cardA = win(t, cKey, cPick, .3);                                                // the card's frame stays while its content swaps
    const hashed = st.hash;
    let out = '';

    // ---- the hook picture: a key above four dim shards (they hand over to the one database at "Uber")
    if (t < cUber + .8) {
      const dimA = .34 * (1 - st.enter), hA = 1 - P(t, tHookOut, .4, ease.io2);
      out += g(hA, keyIcon(540, 636 + DY, 1.2, '#fff', 1));
      COLX.forEach((c0, i) => { const cx = c0 + 103; out += cylinder(cx, SW, dimA) + (dimA > .05 ? T(cx, TR_TOP - 20, 'S' + (i + 1), 44, COL.deep, { a: 'middle', w: 700, op: dimA }) : ''); });
    }

    // ---- the feed lines (writes pouring in), then the percent pills over them
    const shakeRamp = P(t, cTwelve, cFalls - cTwelve, ease.lin) * (1 - hashed);
    const meltOn = P(t, cFalls, .3, ease.o4) * (1 - P(t, cHashed1, .3));                    // the snap and the cross: from "falls over" until the hash
    const bars = [], nY = [];
    const vOf = i => { let v = v1 * (1 - st.drain); v = v * (1 - st.city) + SHARE[i] * CAP * st.city; return v * (1 - hashed) + .25 * CAP * hashed; };
    const fracOf = i => lerp(lerp(.25, SHARE[i], st.city), .25, hashed);
    let fs = '';
    if (!split) {
      if (st.enter > .01) fs += g(st.enter * P(t, cWr0, .3), feed(t, ONE.cx, 4 + 14 * st.count, v1 > LIMIT ? COL.coral : COL.grey, 446 + DY, FEED1));
    } else {
      fs += g(clamp(1 - st.split * 3), feed(t, ONE.cx, 18, COL.grey, 446 + DY, FEED1));
      for (let i = 0; i < 4; i++) {
        const v = vOf(i), wd = 4 + 14 * fracOf(i) * 1.6, over = v > LIMIT * 1.001 && hashed < .5, cx = COLX[i];
        if (i === 0 && meltOn > .01) {
          // a snapped line: a stub on top, a gap, then a tilted stub below, so the feed visibly breaks (the white cross is drawn on the shard)
          const gap = 24 * meltOn;
          fs += path(`M${(cx - 3 * meltOn).toFixed(1)} ${FEED0}V${FEED0 + 22}`, COL.coral, wd, 'stroke-linecap="round"');
          fs += path(`M${(cx + 12 * meltOn).toFixed(1)} ${(FEED0 + 32 + gap).toFixed(1)}L${(cx + 4 * meltOn).toFixed(1)} ${FEED1}`, COL.coral, wd, 'stroke-linecap="round"');
        } else fs += feed(t, cx, wd, over ? COL.coral : COL.grey, FEED0, FEED1);
      }
    }
    // Why: after the split the four feeds belong to the key card and fade with it; the single feed is its own thing
    out += g(1 - st.end, split ? g(keyA, fs) : fs);

    // ---- the cylinders and their bars
    for (let i = 0; i < n; i++) {
      const cx = split ? lerp(ONE.cx, COLX[i], st.split) : ONE.cx, w = split ? lerp(ONE.w, SW, st.split) : ONE.w, tw = split ? lerp(ONE.tw, STW, st.split) : ONE.tw;
      const v = split ? vOf(i) : v1;
      const dimOthers = i === 1 ? 0 : P(t, cOneShard, .4) * (1 - P(t, cPick, .4)) * .5;      // the three shards that are not asked fade back at "one shard"
      const dim = (i === 0 ? 1 - .45 * meltOn : 1) * (1 - dimOthers) * (split ? 1 : st.enter);
      const dx = split && i === 0 && st.split > .99 ? Math.sin(t * 70) * 3.2 * shakeRamp : 0;   // New York shudders while it is over the limit
      let s = cylinder(cx, w, dim) + g(dim, loadBar(cx, tw, v * scale, limPx));
      // the name inside the face of the cylinder: "Database" on the one, S1-S4 on the shards
      const lblOne = split ? clamp(1 - st.split * 4) : 1, lblS = clamp((st.split - .7) / .3);
      if (lblOne > .01) s += T(cx, TR_TOP - 22, 'Database', 44, COL.deep, { a: 'middle', w: 700, op: lblOne * dim });
      if (split && lblS > .01) s += T(cx, TR_TOP - 22, 'S' + (i + 1), 46, COL.deep, { a: 'middle', w: 700, op: lblS * dim });
      bars.push({ cx, v, s: `<g transform="translate(${dx.toFixed(2)} 0)">${s}</g>`, dim });
    }
    out += bars.map(b => b.s).join('');

    // ---- the limit line: dark under-stroke so it reads on the periwinkle and on the dark page, then the dashes
    const lit = P(t, cTen - .05, .25), pulse = Math.max(0, Math.sin(clamp((t - cTen) / .6) * Math.PI)) * (t < cSplit ? 1 : 0), limA = st.enter;
    const limMarkup = path(`M60 ${limY.toFixed(1)}H1020`, C.page, 11, 'opacity=".85"') +
      path(`M60 ${limY.toFixed(1)}H1020`, lit > .5 ? '#fff' : COL.grey, 5 + 3 * pulse, 'stroke-dasharray="20 14" stroke-linecap="butt"');
    // Why: the tag has its own column right of the shards (x 826-1020), so it never covers a shard, a bar or a number.
    const on = lit > .5, tx = 826, tw2 = 194, th = 112, ty = limY - th - 10;
    out += g(limA, limMarkup + R(tx, ty, tw2, th, 30, on ? '#fff' : COL.card, `stroke="${on ? '#fff' : COL.grey}" stroke-width="2"`) +
      T(tx + tw2 / 2, ty + 48, 'limit', 40, on ? COL.deep : COL.label, { a: 'middle', w: 600 }) + T(tx + tw2 / 2, ty + 94, '10,000/s', 40, on ? COL.deep : COL.label, { a: 'middle', w: 700, m: 1 }));

    if (split) {
      // ---- ticks on the white bars (EVEN), twice: for the order id and again for the customer id
      const tickA = Math.max(win(t, cEven, cOpens, .3), win(t, cEvenly, cEvenly + 1.6, .3));
      if (tickA > .01) bars.forEach(b => { const y = TR_BOT - 60 * 1.0; out += g(tickA * b.dim, path(`M${b.cx - 18} ${y}L${b.cx - 5} ${y + 14}L${b.cx + 20} ${y - 14}`, COL.deep, 9)); });

      // ---- the white cross on New York's shard: a failure is a snapped line plus a white cross, on a dark disc so it reads on the periwinkle
      if (meltOn > .01) {
        const cx = COLX[0], cy = TR_BOT - 62, sc = lerp(.5, 1, meltOn);
        out += g(meltOn, `<circle cx="${cx}" cy="${cy}" r="${(48 * sc).toFixed(1)}" fill="${C.page}" opacity=".9"/>` + cross(cx, cy, 22 * sc, '#fff', 10));
      }

      // ---- the numbers under the shards (the true figure of each) and the names: cities, then hash ranges
      const numA = seg(t, cForty - .1, .3, ease.o3), cityA = seg(t, cCity, .35) * (1 - seg(t, cHashed1 - .15, .25)), rangeA = seg(t, cHashed1 + .05, .35, ease.o3);
      const flash = t > cCust ? 1 - seg(t, cCust + .1, .9) : 0;                                // the labels flash white when the key changes to customer id
      for (let i = 0; i < 4; i++) {
        const b = bars[i], over = b.v > LIMIT * 1.001 && hashed < .5;
        if (numA > .01) out += T(b.cx, VAL_Y, fmt(b.v), 44, over ? COL.coral : '#fff', { a: 'middle', w: 700, m: 1, op: numA * b.dim });
        out += T(b.cx, NAME_Y, CITY[i], 40, COL.label, { a: 'middle', w: 600, op: cityA });
        out += T(b.cx, NAME_Y, RANGE[i], 40, mix(COL.label, COL.white, flash), { a: 'middle', w: 600, m: 1, op: rangeA });
      }
      // ---- percent pills on the feed lines (the city shares, then 25% each under the hash)
      const pA = seg(t, cForty, .3) * (1 - seg(t, cHashed1 - .1, .25)), hA = seg(t, cHashed1 + .1, .3) * (1 - seg(t, cOpens - .1, .3));
      for (let i = 0; i < 4; i++) {
        const ny = i === 0, py = (FEED0 + FEED1) / 2, cx = COLX[i];
        const draw = (s, f, a) => a > .01 ? g(a, R(cx - 56, py - 31, 112, 62, 20, C.page) + T(cx, py + 16, s, 46, f, { a: 'middle', w: 700, m: 1 })) : '';
        out += draw(Math.round(SHARE[i] * 100) + '%', ny && t > cForty ? COL.coral : '#fff', pA * keyA * (ny ? 1 - meltOn : 1));
        out += draw('25%', '#fff', hA * keyA);
      }

      // ---- Sofia's five orders: lilac dots inside the shards that hold them
      for (let k = 0; k < 5; k++) {
        const a = seg(t, cPast + k * .14, .3, ease.o3); if (a < .01) continue;
        const [x, y] = dotAt(k, t), sh = DOT_SHARD[k], dimK = sh === 1 ? 1 : 1 - P(t, cOneShard, .4) * .5;
        out += g(a * dimK, dot(x, y, lerp(5, 13, a), COL.lilac));
      }

      // ---- the read tests: requests fan out from Sofia's card to the shards
      // all four shards (scatter): coral request lines, white replies one by one, S3 last with a clock
      const rq = i => seg(t, cAllFour - .25 + i * .09, .5, ease.io2);
      const replyAt = [cWaits - .35, cWaits + .35, cWaits + 1.25, cWaits + .85], replyDur = [.5, .5, .85, .5];   // S1, S2, S3 (slowest), S4
      const rp = i => seg(t, replyAt[i], replyDur[i], ease.io2);
      const scatterA = 1 - seg(t, cCust - .05, .3);
      if (t >= cAllFour - .3 && scatterA > .01) {
        let sc = '';
        for (let i = 0; i < 4; i++) {
          const p = FAN[i], k = rq(i), r = rp(i);
          sc += p.dashed(0, k, COL.coral, 7, [16, 12]);
          if (r > .002) { sc += solid(p, 1 - r, 1, '#fff', 8); sc += K.dot(...p.at(1 - r), 13, '#fff', 1); }
          else if (k > .01 && k < .99) sc += K.dot(...p.at(k), 13, COL.coral, 1);
        }
        // the clock on S3's line while its reply is still on the way
        const waitingS3 = seg(t, cAllFour + .8, .3) * (1 - seg(t, replyAt[2] + replyDur[2] - .1, .25));
        if (waitingS3 > .01) { const [cx3, cy3] = FAN[2].at(.5); sc += g(waitingS3, clock(cx3, cy3, 32, t)); }
        out += g(scatterA, sc);
      }
      // one shard (customer id): a single white request line to S2 and one reply
      if (t >= cOneShard - .3) {
        const p = FAN[1], k = seg(t, cOneShard - .1, .45, ease.io2), r = seg(t, cOneShard + .55, .45, ease.io2), a = 1 - seg(t, cPick - .05, .3);
        let s = p.dashed(0, k, '#fff', 6, [16, 12], 'opacity=".9"');
        if (r > .002) { s += solid(p, 1 - r, 1, '#fff', 9); s += K.dot(...p.at(1 - r), 14, '#fff', 1); }
        else if (k > .01 && k < .99) s += K.dot(...p.at(k), 14, '#fff', 1);
        out += g(a, s);
      }
      // the white ring round S2 when it is the only one asked
      const ringA = seg(t, cOneShard, .3) * (1 - seg(t, cPick, .3));
      if (ringA > .01) out += g(ringA, `<rect x="${COLX[1] - SW / 2 - 8}" y="${Y_TOP - RY - 8}" width="${SW + 16}" height="${Y_BOT - Y_TOP + 2 * RY + 16}" rx="40" fill="none" stroke="#fff" stroke-width="4"/>`);

      // ---- the order dot that drops through the key card into a shard ("the key decides which shard gets each order")
      const kd = seg(t, cDecides, cEach + .5 - cDecides, ease.io2);
      if (t >= cDecides && t < cEach + 1.2) {
        const x = COLX[2], y = lerp(CARD.y + 6, Y_TOP - 4, kd), fade = 1 - seg(t, cEach + .5, .5);
        out += g(fade, dot(x, y, 15, COL.coral));
      }
    }

    // ---- the cards (key card / Sofia's phone / rule card) and the scorecard
    out += g(cardA * (1 - seg(t, cPick - .05, .3)), R(CARD.x, CARD.y, CARD.w, CARD.h, 30, COL.card, `stroke="${COL.line}" stroke-width="3"`));
    out += keyCard(t, keyA) + phoneCard(t, phoneA) + ruleCard(t, seg(t, cPick, .3, ease.o3) * (1 - seg(t, cFull - .2, .25)));   // Why: the rule card leaves before the end card, whose address sits where its text is
    out += scoreRows(t);

    // ---- the top line (the number or verdict), then the honesty line
    TOP_LINES.forEach(L => {
      const a = seg(t, L.a, .2, ease.o3) * (1 - seg(t, L.b - .15, .15, ease.lin)); if (a < .01) return;
      out += g(a, L.f(t));
    });
    const noteA = seg(t, cWr0, .4) * (1 - seg(t, cPick - .2, .25));
    out += g(noteA, T(540, 292 + DY, "Our own estimates, not Uber's.", 40, COL.grey, { a: 'middle', w: 500 }));

    // everything above is dimmed together behind the end card
    return g(ex, out);
  });
  S.panel('one database + load bar', cUber - .3, cSplit);
  S.panel('four shards + key card', cSplit, cSofia);
  S.panel('four shards + Sofia\'s phone', cSofia, cCust);
  S.panel('four shards by customer id', cCust, cPick);
  S.panel('rule card + scorecard', cPick, cFull);

  // ================================================================ 7. the end card: wordmark, address, topic, link in bio, the picture dimmed behind
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  S.mk(mark(64, 56), 'left:0;width:1080px;top:262px;display:flex;justify-content:center;align-items:center;gap:20px', endG);
  const url = S.mk('<span class="u">tech</span><span class="u">.katta</span><span class="u">.cc</span>', 'left:0;width:1080px;top:332px;text-align:center;white-space:nowrap;font:600 150px/1 var(--sans);letter-spacing:-.05em', endG);
  const uparts = [...url.querySelectorAll('.u')], uat = [cTech, cKatta, cCC];
  { const fullW = uparts.reduce((a, p) => a + p.getBoundingClientRect().width, 0); if (fullW > 940) url.style.fontSize = Math.floor(150 * 940 / fullW) + 'px'; }   // the address always fits 940 px
  const topic = S.mk('<div style="font:600 84px/1.1 var(--sans);letter-spacing:-.03em">Sharding</div>', 'left:0;width:1080px;top:500px;text-align:center', endG);
  const bio = S.mk(`<span style="display:inline-flex;align-items:center;padding:16px 46px 18px;border-radius:999px;background:var(--light);color:var(--light-ink);font:700 54px/1 var(--mono)">link in bio</span>`, 'left:0;width:1080px;top:624px;text-align:center', endG);
  S.each(t => {
    const a = P(t, cFull - .1, .45, ease.o4);
    endG.style.opacity = a.toFixed(3); endG.style.visibility = a < .004 ? 'hidden' : 'visible';
    endG.style.transform = `translateY(${((1 - a) * 30).toFixed(1)}px)`;
    uparts.forEach((p, i) => { const k = P(t, uat[i] - .08, .25, ease.o3); p.style.color = `rgba(255,255,255,${lerp(.3, 1, k).toFixed(3)})`; });
    const s1 = P(t, cFull + .35, .4, ease.o4), s2 = P(t, cCC - .1, .4, ease.o4);
    topic.style.opacity = s1; bio.style.opacity = s2; bio.style.transform = `translateY(${((1 - s2) * 20).toFixed(1)}px)`;
  });
  S.panel('end card + picture', cFull - .1, S.TOTAL + 1);
};

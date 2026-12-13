/* The reel, one scene. Every time in it is a word cue from audio/reel.words.json, so the picture follows the voice.
   One picture stays from the first frame to the last: a periwinkle database with a load bar and a dashed limit line. It
   overshoots (30,000 writes/s), splits into four shards, melts when the split is by city, and holds when the split is
   by a hash. The globe of the template engine is not used (its opacity is 0 for the whole reel). */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE, COVER } = S, { C, T, R, g, path, tag, cross } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt), endOf = (p, o = 0) => S.endOf(p, o);

  // ================================================================ the cues (one per beat, plus a few inside a beat)
  const cUber = cue('Uber'), cTakes = cue('takes'), c30 = cue('thirty thousand'), e30 = endOf('thirty thousand');
  const cHandles = cue('handles'), cTen = cue('ten thousand'), eTen = endOf('ten thousand');
  const cSplit = cue('split orders'), cAcross = cue('across'), cFour = cue('four shards'), eFour = endOf('four shards');
  const cCity = cue('city'), cNY = cue("New York's"), cForty = cue('forty percent'), cTwelve = cue('twelve thousand');
  const cMelts = cue('melts'), cHash = cue('Split by a hash'), cHashW = cue('hash'), c75 = cue('seventy-five hundred');
  const cBefore = cue('Before you shard'), cAsk = cue('ask where'), cWhere = cue('where'), cThe = cue('the writes land'), cWrites = cue('writes land'), cLand = cue('land');
  const cFull = cue('The full lesson'), cTech = cue('tech'), cKatta = cue('katta'), cCC = cue('cc');
  const tHookOut = cUber - .2;

  // Why: the engine's globe is part of the template; this reel has none, so it is switched off for the whole timeline.
  GLOBE.key(0, { op: 0 });
  // Why: the hook is its own caption, so the pill starts with the first word after it.
  S.capFrom = cUber;

  // ================================================================ numbers and geometry (one place, so every part of the picture agrees)
  const DY = COVER ? 60 : 0;                        // the cover is cropped from y 285, so the whole picture sits 60 px lower there
  const CAP = 30000, LIMIT = 10000;                 // writes per second: the order stream and one database's limit (our own estimates)
  const SHARE = [.40, .25, .20, .15];               // New York / Chicago / LA / Miami: an imagined split, our own estimates
  const CITY = ['New York', 'Chicago', 'LA', 'Miami'], HASH = ['hash 0', 'hash 1', 'hash 2', 'hash 3'];
  const COLX = [152, 350, 548, 746];                // the four shard columns, packed left so the limit tag has its own column on the right
  const Y_TOP = 730 + DY, Y_BOT = 1240 + DY, RY = 24;   // the cylinder: top ellipse centre, bottom ellipse centre, ellipse height
  const TR_TOP = 765 + DY, TR_BOT = 1175 + DY, TR_H = TR_BOT - TR_TOP;   // the load-bar track inside the face of the cylinder
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');   // 12000 -> "12,000", the same figures as the captions
  const BODY = K.C.land, DEEP = K.C.sea2;           // the globe palette: periwinkle shapes (#7E86B8) on deep indigo (#181B2C), no pastel part colours
  const seg = (t, a, d, f = ease.io2) => P(t, a, d, f);

  // ---- progress of each stage, as pure functions of t
  // Why: every drawn part reads these, so the bar, the labels and the limit line cannot disagree about where the story is.
  const stage = t => ({
    count: seg(t, cTakes, e30 - cTakes),                       // 0 -> 30,000 while "takes thirty thousand" is spoken
    split: seg(t, cSplit - .1, eFour + .3 - (cSplit - .1), ease.io3),   // one database becomes four, ending just after "four shards"
    drain: seg(t, cSplit - .1, .55),                           // the single bar empties as the load is shared out
    city: seg(t, cCity - .05, 1.1, ease.o3),                   // the bars rise to the city shares
    hash: seg(t, cHashW - .1, .9, ease.o3),                    // the bars even out under the hash
    end: P(t, cFull - .1, .45, ease.o4),
  });

  // ================================================================ 1. the hook (frame 1 already shows it, no caption)
  // the wordmark: a light square with a K and the name; the same on the hook and on the end card
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  const hookG = S.mk('', 'inset:0');
  S.mk(mark(66, 50), `left:0;width:1080px;top:${270 + DY}px;display:flex;justify-content:center;align-items:center;gap:20px`, hookG);
  const hookT = S.mk('<div style="font:600 100px/1.06 var(--sans);letter-spacing:-.04em">Split a database<br>four ways, and one<br>shard can still melt.</div>', `left:0;width:1080px;top:${375 + DY}px;text-align:center`, hookG);
  S.each(t => {
    // Why: frame 1 is already readable at full size; the slow settle only keeps it alive until the story starts.
    const k = P(t, 0, 1.5, ease.o3), ex = P(t, tHookOut, .4, ease.io2);
    hookT.style.transform = `scale(${lerp(1.04, 1, k)})`;
    hookG.style.opacity = (1 - ex).toFixed(3); hookG.style.visibility = ex > .995 ? 'hidden' : 'visible';
    hookG.style.transform = `translateY(${(-ex * 40).toFixed(1)}px)`;
  });
  S.panel('hook text + database', 0, tHookOut + .4);

  // ================================================================ 2. the central picture (SVG, redrawn each frame from the stage functions)
  // Why: a cylinder with a flat lighter top reads as "a database" at once; one function draws it at any width, so the
  // single database and the four shards are the same object at two sizes.
  const cylinder = (cx, w, op = 1) => {
    const x0 = cx - w / 2, x1 = cx + w / 2, rx = w / 2;
    return `<g opacity="${op.toFixed(3)}"><path d="M${x0.toFixed(1)} ${Y_TOP}V${Y_BOT}A${rx.toFixed(1)} ${RY} 0 0 0 ${x1.toFixed(1)} ${Y_BOT}V${Y_TOP}Z" fill="${BODY}"/>` +
      `<ellipse cx="${cx.toFixed(1)}" cy="${Y_TOP}" rx="${rx.toFixed(1)}" ry="${RY}" fill="${BODY}"/><ellipse cx="${cx.toFixed(1)}" cy="${Y_TOP}" rx="${rx.toFixed(1)}" ry="${RY}" fill="#fff" opacity=".22"/></g>`;
  };
  // Why: the bar is white while it is within the limit and coral only for the part above it, so the problem is the only coral on the bar.
  const loadBar = (cx, tw, px, limPx) => {
    const x = cx - tw / 2, h = clamp(px, 0, TR_H), lim = Math.min(limPx, TR_H);
    let s = R(x, TR_TOP, tw, TR_H, 12, DEEP);
    if (h > 1) s += R(x, TR_BOT - h, tw, h, 8, '#fff');
    if (h > lim + 1) s += R(x, TR_BOT - h, tw, h - lim, 8, C.req) + R(x, TR_BOT - lim - 8, tw, 12, 0, C.req);   // the square joint hides the white rounding under the coral
    return s;
  };
  // Why: writes pour into each database along a dashed line that moves; the line is as thick as its share, so a big share looks big.
  const feed = (t, cx, wd, f, y0, y1) => path(`M${cx.toFixed(1)} ${y0}V${y1}`, f, wd, `stroke-dasharray="16 14" stroke-dashoffset="${(-t * 150).toFixed(1)}" stroke-linecap="butt"`);
  const FEED0 = 640 + DY, FEED1 = Y_TOP - RY - 4;

  S.draw((t, G) => {
    const st = stage(t), ex = 1 - st.end * .7;       // the whole picture dims behind the end card
    // Why: one scale for the bars, doubled when the database splits, so the 10,000 line is as readable on a shard as on the whole.
    const scale = lerp(TR_H / CAP, TR_H / 15000, st.split), limPx = LIMIT * scale, limY = TR_BOT - limPx;
    const v1 = CAP * st.count;                       // what the one database is asked to take
    const flowOn = P(t, cTakes - .1, .3);
    let out = '';

    // ---- the databases: one before the split, four after (they start on top of each other, so the join is invisible)
    const n = st.split < .002 ? 1 : 4, shakeRamp = P(t, cTwelve, cMelts - cTwelve, ease.lin) * (1 - P(t, cHashW - .1, .3));
    const meltOn = P(t, cMelts, .3, ease.o4) * (1 - P(t, cHashW + .1, .5));   // the snap and the cross: from "melts" until the hash split
    const bars = [];
    for (let i = 0; i < n; i++) {
      const cx = lerp(540, COLX[i], st.split), w = lerp(300, 150, st.split), tw = lerp(140, 90, st.split);
      // the load each shard carries: the single bar, drained at the split, then the city shares, then the hash's even share
      let v = v1 * (1 - st.drain);
      v = v * (1 - st.city) + SHARE[i] * CAP * st.city;
      v = v * (1 - st.hash) + .25 * CAP * st.hash;
      const dx = i === 0 && st.split > .99 ? Math.sin(t * 70) * 3.2 * shakeRamp : 0;   // New York shudders while it is over the limit
      const dim = i === 0 ? 1 - .45 * meltOn : 1;
      let s = cylinder(cx, w, dim) + loadBar(cx, tw, v * scale, limPx);
      const over = v > LIMIT * 1.001;
      // the number inside the face of each shard (not on the single database: the big number above is its number)
      const numA = P(t, cCity, .4) * (n === 4 ? 1 : 0);
      if (numA > .01) s += T(cx, TR_BOT + 45, fmt(v), 40, DEEP, { a: 'middle', w: 700, m: 1, op: numA });
      // New York's shard: its number turns white-on-coral in spirit by staying dark on periwinkle, the bar does the colouring
      s = `<g transform="translate(${dx.toFixed(2)} 0)">${s}</g>`;
      bars.push({ cx, over, s, v });
    }

    // ---- the feed lines, with the percent labels over them
    let fs = '';   // the feed lines and percent labels: they leave before the end card, whose button sits where they are
    const fracCity = i => lerp(.25, SHARE[i], st.city), frac = i => lerp(fracCity(i), .25, st.hash);
    if (n === 1) {
      const over = v1 > LIMIT;
      fs += g(flowOn, feed(t, 540, 4 + 14 * st.count, over ? C.req : C.wait, FEED0, FEED1));
    } else {
      for (let i = 0; i < 4; i++) {
        const b = bars[i], wd = 4 + 14 * frac(i) * 1.6, over = b.v > LIMIT * 1.001 && st.hash < .5;
        if (i === 0 && meltOn > .01) {
          // a snapped line: a short stub on top, a gap, then a tilted stub below, so the feed visibly breaks (the white cross is drawn below)
          const gap = 22 * meltOn;
          fs += path(`M${(b.cx - 3 * meltOn).toFixed(1)} ${FEED0}V${FEED0 + 22}`, C.req, wd, 'stroke-linecap="round"');
          fs += path(`M${(b.cx + 12 * meltOn).toFixed(1)} ${(FEED0 + 30 + gap).toFixed(1)}L${(b.cx + 4 * meltOn).toFixed(1)} ${FEED1}`, C.req, wd, 'stroke-linecap="round"');
        } else fs += feed(t, b.cx, wd, over ? C.req : C.wait, FEED0, FEED1);
      }
    }
    // percent labels: the city shares, then 25% each under the hash (cross-fade at the hash cue)
    if (n === 4) {
      const lA = P(t, cCity, .35) * (1 - P(t, cHashW - .15, .25)), hA = P(t, cHashW + .05, .35);
      for (let i = 0; i < 4; i++) {
        const cx = bars[i].cx, ny = i === 0;
        fs += T(cx, FEED0 - 18, Math.round(SHARE[i] * 100) + '%', 46, ny && st.hash < .5 && t > cForty - .1 ? C.req : '#fff', { a: 'middle', w: 700, m: 1, op: lA });
        fs += T(cx, FEED0 - 18, '25%', 46, '#fff', { a: 'middle', w: 700, m: 1, op: hA });
      }
    }
    out += g(1 - st.end, fs);
    out += bars.map(b => b.s).join('');

    // ---- the limit line: dark under-stroke so it reads on the periwinkle and on the dark page, then the dashes
    const limA = 1, hi = P(t, cHandles - .05, .25) * (1 - P(t, cSplit - .3, .3)), pulse = Math.max(0, Math.sin(clamp((t - cTen) / .6) * Math.PI)) * (t < cSplit ? 1 : 0);
    out += path(`M60 ${limY.toFixed(1)}H1020`, C.page, 11, 'opacity=".85"');
    out += path(`M60 ${limY.toFixed(1)}H1020`, hi > .5 ? '#fff' : C.ink2, 5 + 3 * pulse, 'stroke-dasharray="20 14" stroke-linecap="butt"');
    // the limit tag: grey until "ten thousand" is spoken, then lit white (it is the number the story turns on)
    // Why: the tag has its own column right of the shards (x 826-1020), so it never covers a shard, a bar or a number.
    const lit = hi > .5, tagFill = lit ? '#fff' : C.card, tagInk = lit ? C.lightInk : C.ink2, tx = 826, tw2 = 194, th = 112, ty = limY - th - 10;
    out += R(tx, ty, tw2, th, 30, tagFill, `stroke="${lit ? '#fff' : C.wait}" stroke-width="2"`) +
      T(tx + tw2 / 2, ty + 48, 'limit', 40, tagInk, { a: 'middle', w: 600 }) + T(tx + tw2 / 2, ty + 94, '10,000/s', 40, tagInk, { a: 'middle', w: 700, m: 1 });
    out = g(limA, out) ;

    // ---- the white cross on New York's shard: a failure is a snapped line plus a white cross, on a dark disc so it reads on the periwinkle
    if (meltOn > .01 && n === 4) {
      const cx = bars[0].cx, cy = TR_BOT - 120,   // low on the shard, so the coral overshoot above the line stays visible
         s = lerp(.5, 1, meltOn);
      out += g(meltOn, `<circle cx="${cx.toFixed(1)}" cy="${cy}" r="${(66 * s).toFixed(1)}" fill="${C.page}" opacity=".9"/>` + cross(cx, cy, 30 * s, '#fff', 12));
    }

    // ---- the city / hash names under the shards (they change at the hash cue)
    if (n === 4) {
      const cA = P(t, cCity, .35) * (1 - P(t, cHashW - .15, .25)), hA = P(t, cHashW + .05, .35);
      for (let i = 0; i < 4; i++) {
        out += T(bars[i].cx, Y_BOT + RY + 42, CITY[i], 40, C.ink2, { a: 'middle', w: 600, op: cA });
        out += T(bars[i].cx, Y_BOT + RY + 42, HASH[i], 40, C.ink2, { a: 'middle', w: 600, m: 1, op: hA });
      }
    }

    // ---- the big number: writes per second, counting up to 30,000 (coral while over one database's limit, white once shared)
    const nOut = 1 - P(t, cAsk - .55, .35);   // the number is gone before the payoff line appears in its place, so the two never overlap
    const nA = P(t, cUber, .3) * nOut * (1 - st.end);
    if (nA > .01) {
      const col = v1 > LIMIT && st.split < .02 ? C.req : '#fff';
      out += g(nA, T(540, 482 + DY, fmt(v1), 190, col, { a: 'middle', w: 600, m: 1 }) + T(540, 548 + DY, 'writes per second', 46, C.ink3, { a: 'middle', w: 500 }));
    }
    // ---- the honesty line: the numbers are imagined, so say so once they appear
    const noteA = P(t, cTakes - .1, .4) * (1 - P(t, cFull - .15, .3));
    out += g(noteA, T(540, 1466 + DY, "Our own estimates, not Uber's.", 40, C.ink3, { a: 'middle', w: 500 }));

    // everything above is dimmed together behind the end card
    return g(ex, out);
  });
  S.panel('one database + load bar', 0, cSplit);
  S.panel('four shards by city', cSplit, cHash);
  S.panel('four shards by hash', cHash, cFull);

  // ================================================================ 3. the payoff line, lit word by word
  const lineEl = S.mk(`<div style="font:600 100px/1.06 var(--sans);letter-spacing:-.04em;text-align:center"><span class="w">Where</span> <span class="w">do</span> <span class="w">the</span><br><span class="w">writes</span> <span class="w">land?</span></div>`, `left:0;width:1080px;top:${300 + DY}px`);
  const ws = [...lineEl.querySelectorAll('.w')], wAt = [cWhere, cWhere + .14, cThe, cWrites, cLand];
  S.each(t => {
    const a = P(t, cAsk - .05, .4), ex = 1 - P(t, cFull - .15, .35);
    lineEl.style.opacity = (a * ex).toFixed(3); lineEl.style.visibility = a * ex < .004 ? 'hidden' : 'visible';
    lineEl.style.transform = `translateY(${((1 - a) * 24).toFixed(1)}px)`;
    ws.forEach((w, i) => { const k = P(t, wAt[i] - .05, .2, ease.o3); w.style.color = `rgba(255,255,255,${lerp(.3, 1, k).toFixed(3)})`; });
  });
  S.panel('payoff line + four shards', cAsk, cFull);

  // ================================================================ 4. the end card: wordmark, address, topic, link in bio, the shards dimmed behind
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  S.mk(mark(64, 56), 'left:0;width:1080px;top:252px;display:flex;justify-content:center;align-items:center;gap:20px', endG);
  const url = S.mk('<span class="u">tech</span><span class="u">.katta</span><span class="u">.cc</span>', 'left:0;width:1080px;top:318px;text-align:center;white-space:nowrap;font:600 150px/1 var(--sans);letter-spacing:-.05em', endG);
  const uparts = [...url.querySelectorAll('.u')], uat = [cTech, cKatta, cCC];
  { const fullW = uparts.reduce((a, p) => a + p.getBoundingClientRect().width, 0); if (fullW > 940) url.style.fontSize = Math.floor(150 * 940 / fullW) + 'px'; }   // the address always fits 940 px
  const topic = S.mk('<div style="font:600 84px/1.1 var(--sans);letter-spacing:-.03em">Sharding</div>', 'left:0;width:1080px;top:490px;text-align:center', endG);
  const bio = S.mk(`<span style="display:inline-flex;align-items:center;padding:16px 46px 18px;border-radius:999px;background:var(--light);color:var(--light-ink);font:700 54px/1 var(--mono)">link in bio</span>`, 'left:0;width:1080px;top:620px;text-align:center', endG);
  const endIn = cFull - .1;
  S.each(t => {
    const a = P(t, endIn, .45, ease.o4);
    endG.style.opacity = a.toFixed(3); endG.style.visibility = a < .004 ? 'hidden' : 'visible';
    endG.style.transform = `translateY(${((1 - a) * 30).toFixed(1)}px)`;
    uparts.forEach((p, i) => { const k = P(t, uat[i] - .08, .25, ease.o3); p.style.color = `rgba(255,255,255,${lerp(.3, 1, k).toFixed(3)})`; });
    const s1 = P(t, cFull + .35, .4, ease.o4), s2 = P(t, cCC - .1, .4, ease.o4);
    topic.style.opacity = s1; bio.style.opacity = s2; bio.style.transform = `translateY(${((1 - s2) * 20).toFixed(1)}px)`;
  });
  S.panel('end card + shards', cFull - .1, S.TOTAL + 1);
};

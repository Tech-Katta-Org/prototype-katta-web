/* The reel, one scene. Every time in it is a word cue from audio/reel.words.json, so the picture follows the voice.
   The central picture is one stack that stays from the first frame to the last: phones at the top, the cache in the
   middle, the database at the bottom (all periwinkle shapes of the globe palette, told apart by shape and label), and a
   big number above it: the requests per second that reach the database. The story only changes what flows through the stack and what the number says. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE, COVER } = S, { C, T, R, g, dot, ring, path, W, tag, bez, Path, cross } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt), endOf = (p, o = 0) => S.endOf(p, o);

  // ================================================================ the cues (one per beat, plus a few inside a beat)
  const cSeven = cue('Seven'), cNY = cue('New York');
  const cFifty = cue('Fifty thousand'), eFifty = endOf('Fifty thousand'), cSofia = cue('Sofia among');
  const cTen = cue('ten thousand');
  const cSo = cue('So a cache'), cCache = cue('cache'), cMem = cue('memory'), cOne = cue('one millisecond'), cMs = cue('millisecond'), cTwenty = cue('twenty');
  const cWith = cue('With ninety-five'), cPct = cue('percent'), cSees = cue('database sees'), cFive = cue('five hundred', 0, .1);
  const cCatch = cue('The catch'), cCached = cue('cached price'), cStale = cue('stale');
  const cDelete = cue('delete the key'), cKey = cue('key'), cWhen = cue('when the restaurant');
  const cFast = cue('Fast reads'), cReads = cue('reads', 1), cFresh = cue('fresh prices'), cPrices = cue('prices');
  const cFull = cue('The full lesson'), cTech = cue('tech'), cKatta = cue('katta'), cCC = cue('cc');
  S.capFrom = cSeven;   // the hook is its own caption, so captions start with the first word after it

  // the globe of the template is not used here: its opacity stays at 0, so no frame pays for it
  GLOBE.key(0, { op: 0 }).key(S.TOTAL, { op: 0 });

  // ================================================================ geometry of the stack (one place, so every part lines up)
  const HS = 190 + (COVER ? 60 : 0);                  // the stack sits this much lower while the hook is on, to leave room for the hook text
  const PX = 540;                                     // x of the pipe: every long trip to the database converges here
  const PH = { x: 95, y: 520, w: 120, h: 180 };       // Sofia's phone
  const BAND = 690;                                   // y where requests leave the crowd
  const CACHE = { x: 100, y: 790, w: 880, h: 190 }, CT = CACHE.y, CB = CACHE.y + CACHE.h;   // two rows: the label and chips above, the menu card below
  const CCX = 540, CCY = 925;                         // the cached menu card's centre (second row of the cache)
  const DB = { x: 160, w: 760, top: 1110, bot: 1280, ry: 28 }, DT = DB.top - 12;   // DT: where a request is taken in at the database's lid
  const GATE = 1042;                                  // y of the pipe's weak point, where it snaps at the limit
  const LIMIT = 10000, MAX = 50000, CALM = 2500;      // the figures of the story (requests per second)
  const BODY = C.land, DEEP = C.sea2;                 // the globe palette: periwinkle shapes (#7E86B8) on the deep indigo of the sea (#181B2C); no pastel part colours
  const INK = DEEP;
  const hash = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };   // fixed pseudo-random numbers: the frame is a pure function of t
  const fmt = n => n.toLocaleString('en-US');

  // ================================================================ the number: requests per second reaching the database
  // Why one function: the big number, the database's load bar, its overload glow and the dots that die at the limit all read
  // the same value, so they cannot disagree.
  const tHealed = cPct + .8;                          // the pipe mends a moment after "percent": the first misses are through by then
  const rate = t => {
    if (t < cFifty) return 0;
    const up = P(t, cFifty, eFifty + .15 - cFifty, ease.o2) * MAX;         // 0 to 50,000 while "fifty thousand" is said
    const down = P(t, cPct, cFive - cPct, ease.io2);                         // 50,000 to 2,500 across "ninety-five percent hits ... two thousand five hundred"
    const v = lerp(up, CALM, down);
    return down >= 1 ? CALM : Math.round(v / 50) * 50;                       // tidy numbers while it moves, exactly 2,500 at the end
  };

  // ================================================================ the requests: one coral dot per read, fixed in advance
  // Why precomputed: a dot's whole path follows from the time it left the crowd, so any frame can be drawn alone (the
  // render runs frames in separate browsers). Before "ninety-five percent" every read goes to the database; after it (and in
  // the hook) 19 of 20 stop at the cache and 1 of 20 goes down.
  const DOTS = [];
  const spawn = (t0, t1, perSec, kind) => { for (let n = 0; ; n++) { const ts = t0 + n / perSec; if (ts >= t1) break; const i = DOTS.length; DOTS.push({ ts, n, kind, x0: 450 + 540 * hash(i, 1), h: hash(i, 2) }); } };
  spawn(-1.3, cSeven - .2, 30, 'hook');               // frame 1 already has dots in flight
  spawn(cFifty, S.TOTAL, 40, 'story');
  const FALL = .72, UG = FALL * (GATE - BAND) / (DT - BAND);   // seconds for the uncached fall, and when a dot reaches the weak point
  const missOf = d => d.n % 20 === 7;                 // the 1 dot in 20 that is not in the cache
  const filtered = d => d.kind === 'hook' || d.ts >= cWith;
  // a dot is lost at the weak point while the database is over its limit and the cache is not yet in use: all but one in five
  const lostAtGate = d => !filtered(d) && d.ts + UG >= cTen + .3 && d.ts + UG < tHealed && d.n % 5 !== 0;
  // where a dot is at time t, and how large (s) and how visible (o) it is; null when it is gone
  const dotAt = (d, t) => {
    const u = t - d.ts; if (u < 0 || u > 1.5) return null;
    const o = clamp(u / .08); let x = d.x0, y = BAND, s = 1;
    if (filtered(d)) {
      if (u < .2) y = lerp(BAND, CT, u / .2);                                                 // down to the cache
      else if (!missOf(d)) { y = CT; s = 1 - clamp((u - .2) / .12); }                         // a hit: taken in by the cache
      else if (u < .45) y = lerp(CT, CB, (u - .2) / .25);                                     // a miss goes through the cache
      else {                                                                                  // ...and on to the database, slower
        const k = clamp((u - .45) / .35); y = lerp(CB, DT, k); x = lerp(d.x0, PX + (d.h - .5) * 30, ease.io2(k));
        if (u > .8) s = 1 - clamp((u - .8) / .1);
      }
    } else {
      y = lerp(BAND, DT, clamp(u / FALL));
      x = lerp(d.x0, PX + (d.h - .5) * 30, ease.io2(clamp((y - BAND) / (CB - BAND))));       // the crowd funnels into one pipe
      if (lostAtGate(d) && u > UG) { y = GATE; s = 1 - clamp((u - UG) / .1); }                // lost at the limit
      else if (u > FALL) s = 1 - clamp((u - FALL) / .1);
    }
    return s <= .02 ? null : { x, y, s, o };
  };

  // ================================================================ the hook (frame 1 already shows it, no caption)
  // the wordmark: a light square with a K and the name; the same on the hook and on the end card
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  const hookG = S.mk('', 'inset:0');
  const hookDy = COVER ? 60 : 0;
  S.mk(mark(66, 50), `left:0;width:1080px;top:${284 + hookDy}px;display:flex;justify-content:center;align-items:center;gap:20px`, hookG);
  const hookT = S.mk('<div style="font:600 98px/1.06 var(--sans);letter-spacing:-.04em">95 of every 100<br>menu reads never<br>reach the database.</div>', `left:0;width:1080px;top:${364 + hookDy}px;text-align:center`, hookG);
  const tHookOut = cSeven - .3;
  S.each(t => {
    const k = P(t, 0, 1.5, ease.o3), ex = P(t, tHookOut, .3, ease.io2);
    hookT.style.transform = `scale(${lerp(1.04, 1, k)})`;   // frame 1 is already readable; the slow settle keeps it alive
    hookG.style.opacity = (1 - ex).toFixed(3); hookG.style.visibility = ex > .995 ? 'hidden' : 'visible';
    hookG.style.transform = `translateY(${(-ex * 40).toFixed(1)}px)`;
  });
  S.panel('hook + stack', 0, tHookOut + .3);
  const shiftAt = t => HS * (1 - P(t, tHookOut, .9, ease.io2));   // the stack rises into place as the hook leaves

  // ================================================================ pieces of the stack
  // a small price card: the key (grey) and the value (big), as the cache and the database both keep it
  const card = (cx, cy, price, fill, key = 'menu') =>
    R(cx - 135, cy - 38, 270, 76, 18, C.card) + T(cx - 135 + 24, cy + 13, key, 40, C.ink3, { m: 1, w: 500 }) + T(cx + 135 - 24, cy + 18, price, 52, fill, { a: 'end', m: 1, w: 700 });
  // a deep-indigo chip on a periwinkle part (a figure or label stuck to it: "1 ms", "95%", "database"); its text is the palette's label colour.
  // Why a chip: text straight on periwinkle is low contrast, on the sea colour it reads at once. o.x0 right-aligns / o.mono picks the font.
  // x is the chip's left edge, or its right edge with o.right (so a row of chips can be packed against the box's edge).
  const chip = (x, cy, s, z = 40, o = {}) => { const m = o.mono !== false, w = W(s, z, { m, w: 600 }) + 40, x0 = o.right ? x - w : x; return R(x0, cy - 32, w, 64, 32, DEEP) + T(x0 + w / 2, cy + z * .34, s, z, o.ink || C.ink2, { a: 'middle', m, w: 600 }); };
  const pulse = (t, t0, x, y, col, r0 = 20, r1 = 90) => { const k = (t - t0) / .6; return k > 0 && k < 1 ? ring(x, y, lerp(r0, r1, ease.o3(k)), col, 5, (1 - k) * .8) : ''; };

  // ---- the phones: Sofia's phone (with a menu on its screen) and the crowd of small phones
  const phoneAt = { cx: PH.x + PH.w / 2, cy: PH.y + PH.h / 2 };
  const phone = () => R(PH.x, PH.y, PH.w, PH.h, 26, BODY) + R(PH.x + 10, PH.y + 22, PH.w - 20, PH.h - 44, 12, '#121218') +
    [0, 1, 2].map(i => R(PH.x + 22, PH.y + 40 + i * 38, PH.w - 44 - i * 12, 14, 7, i === 0 ? BODY : C.ink3)).join('') + R(PH.x + PH.w / 2 - 18, PH.y + 9, 36, 6, 3, '#121218');
  const CROWD = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) CROWD.push({ x: 455 + c * 40 + (hash(r * 14 + c, 3) - .5) * 14, y: 545 + r * 34 + (hash(r * 14 + c, 4) - .5) * 10, ph: hash(r * 14 + c, 5) * 6.28 });
  const crowd = (t, a) => CROWD.map((p, i) => {
    const pop = P(t, cFifty + (i % 14) * .02, .25, ease.o3);   // the crowd appears with "fifty thousand people" (frame 1 already has it)
    const pre = t < cSeven ? 1 : pop;
    return g(a * pre * (.62 + .38 * Math.sin(t * 5 + p.ph)), R(p.x - 7, p.y - 11, 14, 22, 4, BODY));
  }).join('');

  // ---- the pipe between the phones and the database, with its weak point at the gate (it snaps at the limit)
  const pipe = (t, a) => {
    const sn = P(t, cTen + .25, .3, ease.o3) * (1 - P(t, tHealed, .4)), gap = 6 + 30 * sn;
    const seg = (y0, y1) => y1 - y0 > 2 ? path(`M${PX} ${y0}V${y1}`, C.ink3, 5, 'stroke-dasharray="10 12" opacity=".55"') : '';
    let s = g(a, seg(BAND + 10, GATE - gap) + seg(GATE + gap, DT));
    s += g(sn * a, cross(PX, GATE, 22 * (.7 + .3 * ease.o4(sn)), C.ans, 9));   // the failure sign: a snapped line and a white cross
    return s;
  };

  // ---- the cache: a periwinkle box labelled "cache · memory", with the menu card, a chip for the speed and one for the hit rate
  const cacheCard = t => {
    // the card lives until "the key" is said, then is empty until the next read brings $16 back (white)
    const gone = P(t, cKey, .3, ease.io2), refill = P(t, tRefill, .3, ease.o3);
    const stale = t >= cStale, popS = 1 + .08 * Math.sin(Math.PI * clamp((t - cStale) / .4));
    const fresh = refill > 0 && t >= tRefill;
    const a = fresh ? refill : (1 - gone), price = fresh ? '$16' : '$14', fill = fresh ? C.ans : (stale ? C.req : C.ans);   // coral only on the stale price, white on a fresh one
    let s = g(a, card(CCX, CCY, price, fill), { s: fresh ? lerp(.9, 1, refill) : popS, cx: CCX, cy: CCY });
    // "delete": a white cross over the key, just before the card goes
    const dx = P(t, cDelete, .2, ease.o3) * (1 - gone);
    s += g(dx, cross(CCX - 135 + 24 + 48, CCY, 20, C.ans, 8), { s: 1 });
    // the empty slot while the key is gone
    s += g(gone * (1 - refill), R(CCX - 135, CCY - 38, 270, 76, 18, 'none', `stroke="${C.ink2}" stroke-opacity=".6" stroke-width="4" stroke-dasharray="12 10"`));
    return s;
  };
  const cacheBox = (t, a, hookA) => {
    if (a < .004) return '';
    const cardA = Math.max(hookA, P(t, cMem - .05, .3)), msA = P(t, cMs + .06, .25, ease.o3), pctA = Math.max(hookA, P(t, cPct - .05, .3));
    let s = R(CACHE.x, CACHE.y, CACHE.w, CACHE.h, 32, BODY) + chip(CACHE.x + 24, CT + 50, 'cache · memory', 40, { mono: false });
    s += g(cardA, cacheCard(t));
    s += g(pctA, chip(CACHE.x + CACHE.w - 24, CT + 50, '95%', 40, { right: 1 })) + g(msA, chip(CACHE.x + CACHE.w - 24 - 160, CT + 50, '1 ms', 40, { right: 1 }));
    return g(a, s, { s: lerp(.94, 1, a), cx: 540, cy: CT + CACHE.h / 2 });
  };

  // ---- the database: a periwinkle cylinder (the shape says "database"), its label chip, a card, the 20 ms chip and a load bar with the limit marked
  const BAR = { x: 215, y: 1238, w: 650, h: 28 }, DBY = 1190;   // DBY: the row of label, card and chip inside the cylinder
  const dbCard = t => {
    const flip = P(t, cCatch + .15, .35, ease.o3), v = flip > .5 ? '$16' : '$14';
    return g(1, card(575, DBY, v, C.ans), { s: 1 + .1 * Math.sin(Math.PI * flip), cx: 575, cy: DBY });
  };
  const database = (t, v) => {
    const over = clamp((v - LIMIT) / 10000), sh = over * 3.5 * Math.sin(t * 42);   // over its limit it shakes
    // calm: a white outline once the cache has taken the load, the "good state" of the story (coral = problem, white = good)
    const calm = v > 0 ? P(t, tHealed, .5) * (1 - over) : 0;
    const body = `M${DB.x} ${DB.top}A${DB.w / 2} ${DB.ry} 0 0 1 ${DB.x + DB.w} ${DB.top}V${DB.bot}A${DB.w / 2} ${DB.ry} 0 0 1 ${DB.x} ${DB.bot}Z`;
    let s = `<path d="${body}" fill="${BODY}"${over > 0 ? ` stroke="${C.req}" stroke-width="${(8 * over).toFixed(1)}"` : calm > .01 ? ` stroke="${C.ans}" stroke-opacity="${calm.toFixed(3)}" stroke-width="7"` : ''}/>`;
    s += `<ellipse cx="${DB.x + DB.w / 2}" cy="${DB.top}" rx="${DB.w / 2}" ry="${DB.ry}" fill="${BODY}"/><ellipse cx="${DB.x + DB.w / 2}" cy="${DB.top}" rx="${DB.w / 2}" ry="${DB.ry}" fill="#fff" opacity=".22"/>`;   // the lighter lid makes the can read as a can
    if (over > 0) s += g(over * (.5 + .5 * Math.sin(t * 12)), path(body, C.req, 16, 'opacity=".35"'));
    s += chip(DB.x + 25, DBY, 'database', 40, { mono: false }) + dbCard(t);
    s += g(P(t, cTwenty + .35, .25, ease.o3), chip(DB.x + DB.w - 25, DBY, '20 ms', 40, { right: 1 }));
    // the load bar: the same number as the one above, against the limit; coral beyond the limit, white otherwise
    s += R(BAR.x, BAR.y, BAR.w, BAR.h, 14, DEEP) + R(BAR.x, BAR.y, Math.max(BAR.w * v / MAX, v > 0 ? 8 : 0), BAR.h, 14, v > LIMIT ? C.req : C.ans);
    s += g(P(t, cDB0, .3), R(BAR.x + BAR.w * LIMIT / MAX - 2, BAR.y - 10, 4, BAR.h + 20, 2, C.ink2));
    return `<g transform="translate(${sh.toFixed(1)} 0)">${s}</g>`;
  };

  // ================================================================ the moving parts: Sofia's read, the 1 ms and 20 ms trips, the refetch
  const cDB0 = cue('The database takes');
  const tRefill = cWhen + 1.35;                       // the refetched $16 reaches the cache (the white dot is back from the database)
  // a coral dot out along a path, a white dot back: the kit's request/answer pair, drawn bigger than the crowd's dots
  const trip = (p, t, t0, dOut, t1, dBack) => {
    const ko = P(t, t0, dOut, ease.io2), kb = P(t, t1, dBack, ease.io2);
    const [x, y] = ko < 1 ? p.at(ko) : p.at(1 - kb);
    if (t < t0 || kb >= 1 || (t1 > 50 && ko >= 1)) return '';   // t1 > 50 means a one-way trip (no answer drawn)
    return ko < 1 ? dot(x, y, 14, C.req) + ring(x, y, 19, C.ans, 3, .9) : dot(x, y, 14, C.ans);
  };
  const pSofia = Path(bez([phoneAt.cx + 10, PH.y + PH.h], [155, 820], [PX, 860], [PX, DT], 40));   // Sofia's read goes straight to the database (no cache yet)
  const pOne = Path([[phoneAt.cx, PH.y + PH.h], [phoneAt.cx, CT]]);                              // the 1 ms trip: phone to cache and back
  const pTwenty = Path(bez([phoneAt.cx - 20, PH.y + PH.h], [60, 780], [60, 1100], [DB.x + 10, DBY - 5], 40));   // the 20 ms trip: out and around the cache to the database
  const pRefetch = Path(bez([phoneAt.cx + 20, PH.y + PH.h], [phoneAt.cx + 40, 900], [PX, 900], [PX, DT], 40));   // the next read after the delete: through the empty cache to the database
  const tOne = cOne, tTw = cTwenty, tRe = cWhen + .1;

  // ================================================================ the stack, as one drawing
  S.draw((t, G) => {
    const shift = shiftAt(t), v = rate(t);
    const hookA = 1 - P(t, tHookOut, .5), storyA = P(t, cCache - .25, .55, ease.o3);
    const cacheA = Math.max(hookA, storyA);
    const endA = 1 - .78 * P(t, cFull - .1, .45);   // the end card sits over the stack, which dims
    const crowdA = t < tHookOut + .3 ? 1 : lerp(.35, 1, P(t, cFifty - .05, .4));
    const pipeA = Math.max(hookA, P(t, cFifty - .2, .4));
    const streamO = (1 - .72 * P(t, cOne - .12, .3) * (1 - P(t, cWith - .25, .35))) * endA;   // the stream dims while the 1 ms / 20 ms trips are shown
    // The phones and the reads leave the picture for the end card (they would sit under its text); the cache and the database stay, dimmed.
    const topA = 1 - P(t, cFull - .1, .4);
    let s = '', top = '';
    s += pipe(t, pipeA);
    top += phone() + crowd(t, crowdA);
    top += pulse(t, cSeven, phoneAt.cx, phoneAt.cy, C.ans) + pulse(t, cSofia, phoneAt.cx, phoneAt.cy, C.req);
    s += cacheBox(t, cacheA, hookA);
    s += database(t, v);
    // the stream of reads
    let st = '';
    for (const d of DOTS) { if (d.ts > t) break; const q = dotAt(d, t); if (q) st += g(q.o * q.s, dot(q.x, q.y, 10 * q.s, C.req), { s: 1 }); }
    s += g(streamO * topA, st);
    // Sofia's own read, at "Sofia among them"
    s += trip(pSofia, t, cSofia, 1.0, 99, 1);
    s += pulse(t, cSofia + 1.0, PX, DT, C.req, 30, 110);
    // the 1 ms trip and the 20 ms trip
    s += trip(pOne, t, tOne, .3, tOne + .32, .3) + trip(pTwenty, t, tTw, .9, tTw + .95, .9);
    // the refetch after the delete
    s += trip(pRefetch, t, tRe, .85, tRe + .95, .85);
    s += pulse(t, tRefill, CCX, CCY, C.ans, 40, 130);
    // the limit and the edit, next to the pipe's weak point
    s += g(P(t, cTen - .1, .3) * (1 - P(t, tHealed, .3)), tag(590, CB + 8, 'limit 10,000/s', C.sunken, C.ink, 40, { stroke: 'rgba(237,234,245,.22)' }));
    s += g(P(t, cCatch + .15, .3) * (1 - P(t, cDelete, .3)), tag(590, CB + 8, 'menu edited', C.sunken, C.ink, 40, { stroke: 'rgba(237,234,245,.22)' }));
    s += g(P(t, cStale - .1, .25, ease.o3) * (1 - P(t, cKey, .3)), T(PX - 70, GATE + 28, '≠', 96, C.ans, { a: 'middle', w: 700 }));
    // Sofia's name, beside her phone
    s += g(P(t, cSofia, .3) * (1 - P(t, cSofia + 1.7, .3)), tag(PH.x + PH.w + 20, phoneAt.cy - 34, 'Sofia', BODY, DEEP, 40));
    return `<g transform="translate(0 ${shift.toFixed(1)})">${g(topA, top)}${g(endA, s)}</g>`;
  });
  S.panel('stack: phones, cache, database', 0, S.TOTAL + 1);

  // The big figure, drawn one character per cell. Why: a counting number in a proportional font shifts sideways every
  // frame; a mono font fixes that but spaces the comma too wide. Fixed digit cells and a narrow comma cell keep it still and tight.
  const bigNum = (str, cx, base, size, fill) => {
    const cw = ch => (ch === ',' ? .3 : ch === ' ' ? .3 : .6) * size, total = [...str].reduce((a, ch) => a + cw(ch), 0);
    let x = cx - total / 2, out = '';
    for (const ch of str) { out += T(x + cw(ch) / 2, base, ch, size, fill, { a: 'middle', w: 700 }); x += cw(ch); }
    return out;
  };

  // ================================================================ the big number above the stack (not shifted: it is outside the hook)
  S.draw((t, G) => {
    let s = '';
    // "Seven p m in New York": the time in the number's place, the city under it
    const aOut = P(t, cFifty - .1, .25);
    s += g(P(t, cSeven, .3) * (1 - aOut), bigNum('7 PM', PX, 430, 170, C.ink), { dy: 10 * (1 - P(t, cSeven, .3)) });
    s += g(P(t, cNY, .3) * (1 - aOut), T(PX, 484, 'New York', 40, C.ink3, { a: 'middle', w: 500 }));
    // "fifty thousand": the number counts up, then down to 2,500; coral while the database is over its limit, white when it is calm
    const v = rate(t), bIn = P(t, cFifty - .05, .2) * (1 - P(t, cFast - .1, .25));
    s += g(bIn, bigNum(fmt(v), PX, 430, 170, v > LIMIT ? C.req : C.ans));
    s += g(bIn, T(PX, 484, 'requests/s reaching the database', 40, C.ink2, { a: 'middle', w: 500 }));
    // the honest note: the example is imagined
    s += g(P(t, cFifty + .3, .4) * (1 - P(t, cFull - .15, .3)), T(PX, 1462, 'Our own estimates, not Uber’s.', 40, C.ink3, { a: 'middle', w: 500 }));
    return s;
  });
  S.panel('big number', cSeven, cFast);

  // ================================================================ the payoff line, in the number's place
  const lineEl = S.mk(`<div style="font:600 108px/1.06 var(--sans);letter-spacing:-.04em;text-align:center"><span class="w">Fast</span> <span class="w">reads,</span><br><span class="w">fresh</span> <span class="w">prices.</span></div>`, 'left:0;width:1080px;top:285px');
  const ws = [...lineEl.querySelectorAll('.w')], wAt = [cFast, cReads, cFresh, cPrices];
  S.each(t => {
    const a = P(t, cFast - .05, .35), ex = 1 - P(t, cFull - .15, .35);
    lineEl.style.opacity = (a * ex).toFixed(3); lineEl.style.visibility = a * ex < .004 ? 'hidden' : 'visible';
    lineEl.style.transform = `translateY(${((1 - a) * 24).toFixed(1)}px)`;
    ws.forEach((w, i) => { const k = P(t, wAt[i] - .05, .2, ease.o3); w.style.color = `rgba(255,255,255,${lerp(.3, 1, k).toFixed(3)})`; });
  });
  S.panel('payoff line', cFast, cFull);

  // ================================================================ the end card: wordmark, address, topic, link in bio, the stack dimmed behind
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  S.mk(mark(64, 56), 'left:0;width:1080px;top:252px;display:flex;justify-content:center;align-items:center;gap:20px', endG);
  const url = S.mk('<span class="u">tech</span><span class="u">.katta</span><span class="u">.cc</span>', 'left:0;width:1080px;top:318px;text-align:center;white-space:nowrap;font:600 150px/1 var(--sans);letter-spacing:-.05em', endG);
  const uparts = [...url.querySelectorAll('.u')], uat = [cTech, cKatta, cCC];
  { const fullW = uparts.reduce((a, p) => a + p.getBoundingClientRect().width, 0); if (fullW > 940) url.style.fontSize = Math.floor(150 * 940 / fullW) + 'px'; }   // the address always fits 940 px
  const lesson = S.mk('<div style="font:600 84px/1.1 var(--sans);letter-spacing:-.035em">Caching</div>', 'left:0;width:1080px;top:490px;text-align:center', endG);
  const bio = S.mk(`<span style="display:inline-flex;align-items:center;padding:16px 46px 18px;border-radius:999px;background:var(--light);color:var(--light-ink);font:700 54px/1 var(--mono)">link in bio</span>`, 'left:0;width:1080px;top:628px;text-align:center', endG);
  const endIn = cFull - .1;
  S.each(t => {
    const a = P(t, endIn, .45, ease.o4);
    endG.style.opacity = a.toFixed(3); endG.style.visibility = a < .004 ? 'hidden' : 'visible';
    endG.style.transform = `translateY(${((1 - a) * 30).toFixed(1)}px)`;
    uparts.forEach((p, i) => { const k = P(t, uat[i] - .08, .25, ease.o3); p.style.color = `rgba(255,255,255,${lerp(.3, 1, k).toFixed(3)})`; });
    const s1 = P(t, cFull + .35, .4, ease.o4), s2 = P(t, cCC - .1, .4, ease.o4);
    lesson.style.opacity = s1; bio.style.opacity = s2; bio.style.transform = `translateY(${((1 - s2) * 20).toFixed(1)}px)`;
  });
  S.panel('end card + stack', cFull - .1, S.TOTAL + 1);
};

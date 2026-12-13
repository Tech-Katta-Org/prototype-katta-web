/* The reel, one scene. Every time in it is a word cue from audio/reel.words.json, so the picture follows the voice.
   One picture stays from the first frame to the last (PREPRODUCTION.md section 4): Sofia's phone and the app server in
   the top row, Redis (a box with one key row) and the database (a cylinder with one row and a load bar) below them,
   and a big line above it that shows the latency or the count. The story only changes what flows through the picture
   and what the row cards say. The globe of the template engine is not used (its opacity is 0 for the whole reel). */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE, COVER } = S, { C, T, R, g, path, W, Path, cross } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt), endOf = (p, o = 0) => S.endOf(p, o);

  // ================================================================ the cues (one per change, all from spoken words)
  const cHere = cue("Here's"), cAside = cue('cache-aside'), cSofia = cue('Sofia opens'), cAsks = cue('asks Redis');
  const cHit = cue('Hit'), cMiss = cue('Miss'), cReads = cue('reads'), cTwenty = cue('twenty milliseconds'), cSaves = cue('saves a copy');
  const cTrap1 = cue('Trap', 0), cRaises = cue('raises'), cFirst = cue('database first'), cDelete = cue('delete');
  const cOver = cue('overwrite'), cRacing = cue('two racing'), cWrites = cue('writes'), cLeave = cue('can leave'), cOld = cue('old price');
  const cNext = cue('next read');
  const cTrap2 = cue('Trap', 1), cSeven = cue('seven p m'), cExpires = cue('expires'), cFive = cue('five thousand'), cReqMiss = cue('requests miss'),
    cHitting = cue('all hitting');
  const cFix = cue('The fix'), cWait = cue('rest wait'), cThat = cue('that copy');
  const cFull = cue('The full lesson'), cTech = cue('tech'), cKatta = cue('katta'), cCC = cue('cc');
  const tHookOut = cHere - .2;

  // Why: the engine's globe is part of the template; this reel has none, so it is switched off for the whole timeline.
  GLOBE.key(0, { op: 0 });
  // Why: the hook is its own caption, so the pill starts with the first word after it.
  S.capFrom = cHere;

  // ================================================================ colours (PREPRODUCTION.md section 5: the globe's periwinkle family only)
  const COL = {
    peri: '#7E86B8', periDk: '#666EA3', indigo: '#2C3355', deep: '#181B2C', label: '#D9D5E6', grey: '#ABA6BC', lilac: '#E8D2FF',
    line: '#3B4472', coral: C.req, white: '#FFFFFF',
  };
  // Why: row cards, chips and strokes move smoothly between states, so one hex mixer keeps every blend in one place.
  const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(k))).toString(16).padStart(2, '0')).join(''); };
  // Why: one tween helper (progress of a move that starts at a and lasts d) keeps every cue-driven change the same shape.
  const seg = (t, a, d, f = ease.io2) => P(t, a, d, f);
  // Why: most things are "on from a to b"; a soft in and out avoids pops.
  const win = (t, a, b, d = .25) => seg(t, a, d, ease.o3) * (1 - seg(t, b, d, ease.o3));
  const FS = 40;                                                         // the smallest text size of the reel (audit limit)

  // ================================================================ geometry (one place, so every part of the picture agrees)
  const DY = COVER ? 60 : 0;
  const PICY = 18;                                 // Why: the whole picture sits 18 px lower so the two-line hook never touches its first row                       // the cover is cropped from y 285, so the whole picture sits 60 px lower there
  const PH = { x: 60, y: 460, w: 270, h: 180 };     // Sofia's phone (top left)
  const SV = { x: 495, y: 460, w: 305, h: 180 };    // the app server (top centre)
  const RD = { x: 60, y: 810, w: 430, h: 270 };     // Redis: a box with one key row
  const DBX = { x: 590, y: 810, w: 430, h: 270 };   // the database: a cylinder with one row and a load bar
  const RY = 22;                                    // the cylinder's rim height
  const CARD = { x: RD.x + 22, y: RD.y + 80, w: RD.w - 44, h: 170 };               // Redis key row card
  const DCARD = { x: DBX.x + 22, y: DBX.y + 108, w: DBX.w - 44, h: 70 };            // database row card
  const BAR = { x: DBX.x + 140, y: DBX.y + 202, w: 214, h: 34 };                  // the load bar track inside the cylinder

  // ---- the lines between the parts (polylines; the dots that travel them are drawn under the boxes, so a dot that
  //      goes "into" Redis or the database simply disappears behind its box)
  const pAreq = Path([[PH.x + PH.w, 535], [SV.x, 535]]), pArep = Path([[SV.x, 585], [PH.x + PH.w, 585]]);
  const BPTS = [[580, 620], [580, 690], [275, 690], [275, RD.y]];                   // server -> Redis
  const CPTS = [[700, 620], [700, 690], [805, 690], [805, DBX.y]];                  // server -> database
  const pB = Path(BPTS), pBr = Path(BPTS.slice().reverse()), pC = Path(CPTS), pCr = Path(CPTS.slice().reverse());
  const pCB = Path([...CPTS.slice().reverse(), ...BPTS]);                           // database -> server -> Redis (the copy)
  const pK = Path([[RD.x + RD.w, 945], [DBX.x, 945]]);                              // Redis -> database corridor (missed requests)
  const pKr = Path([[DBX.x, 945], [RD.x + RD.w, 945]]);

  // ================================================================ small drawn pieces (all paths: no glyph is needed from the fonts)
  // Why: a padlock says "one request holds the lock"; the same shape the OSI reel uses.
  const lock = (x, y, s, f) => {
    const bw = 30 * s, bh = 24 * s, sh = 10 * s;
    return R(x, y + 14 * s, bw, bh, 5 * s, f) +
      path(`M${(x + 6 * s).toFixed(1)} ${(y + 14 * s).toFixed(1)}V${(y + sh + 4 * s).toFixed(1)}a${(9 * s).toFixed(1)} ${(9 * s).toFixed(1)} 0 0 1 ${(18 * s).toFixed(1)} 0V${(y + 14 * s).toFixed(1)}`, f, 4.5 * s);
  };
  // Why: the failure style of the guide: a snapped line is drawn as a gap, plus a white cross.
  const arrowHead = (x, y, dir, f) => path(dir === 'd' ? `M${x - 12} ${y - 14}L${x} ${y}L${x + 12} ${y - 14}` : dir === 'r' ? `M${x - 14} ${y - 12}L${x} ${y}L${x - 14} ${y + 12}` : `M${x + 14} ${y - 12}L${x} ${y}L${x + 14} ${y + 12}`, f, 5);
  // Why: the swarm must look random but identical on every render, so the jitter comes from a hash of the dot's number.
  const hash = n => { let h = Math.imul(n ^ 0x9e3779b1, 2654435761); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
  // Why: a trip is one thing moving along a line (a dashed trail and a dot); the trail fades after it arrives.
  const trip = (t, p, a, d, col, o = {}) => {
    if (t < a) return '';
    const k = seg(t, a, d, o.f || ease.io2), fade = 1 - seg(t, a + d + (o.hold || 0), .3);
    if (fade < .01) return '';
    const [x, y] = p.at(k);
    return p.dashed(0, k, col, 6, [16, 12], `opacity="${(.85 * fade).toFixed(2)}"`) + K.dot(x, y, o.r || 13, col, fade);
  };

  // ================================================================ 1. the hook (frame 1 already shows it, no caption)
  const hookG = S.mk('', 'inset:0');
  const hookT = S.mk('<div style="display:inline-block;font:600 100px/1 var(--sans);letter-spacing:-.04em;white-space:nowrap">Your cache can knock<br>your database over.</div>', `left:0;width:1080px;top:${264 + DY}px;text-align:center`, hookG);
  { // Why: the two lines must fit 940 px at the largest size, so the font shrinks only when the words would not fit.
    const inner = hookT.firstChild, w = inner.getBoundingClientRect().width; if (w > 900) inner.style.fontSize = Math.floor(100 * 900 / w) + 'px';   // 900 px of ink leaves room for the glyph overhang inside x 60-1020
  }
  S.each(t => {
    // Why: frame 1 is already readable at full size; the slow settle only keeps it alive until the story starts.
    const k = P(t, 0, 1.5, ease.o3), ex = P(t, tHookOut, .3, ease.io2);
    hookT.style.transform = `scale(${lerp(1.03, 1, k)})`;
    hookG.style.opacity = (1 - ex).toFixed(3); hookG.style.visibility = ex > .995 ? 'hidden' : 'visible';
    hookG.style.transform = `translateY(${(-ex * 8).toFixed(1)}px)`;
  });
  S.panel('hook text + dim picture, load bar full', 0, tHookOut + .3);

  // ================================================================ 2. the row cards: Redis and the database
  // Redis row: one phase per change of the story; the last phase whose start has passed is the one on screen.
  const dur1 = .9, land1 = cSaves + dur1;                                  // the first copy lands in Redis
  const tFetchDb = cNext + .4, tCopy2 = tFetchDb + .5, land2 = tCopy2 + .8;     // "the next read": miss, fetch $16, copy back
  const tS1 = cFive + .05, N = 25;                                         // the swarm: 25 dots stand for 5,000 requests
  const tS2 = cFix + .15;                                                  // the second wave (one rebuilds, the rest wait)
  const tCopy3 = cWait, land3 = tCopy3 + .6;                               // the rebuilt copy returns to Redis
  const ttlEnd = cExpires + .35;
  const PHASES = [
    { a: 0, mode: 'dim', val: '{…}', ttl: false },
    { a: cHit, mode: 'lit', val: '{…}', ttl: false },
    { a: land1, mode: 'lit', val: '$14', ttl: true },
    { a: cRaises + .6, mode: 'stale', val: '$14', ttl: true },
    { a: cDelete, mode: 'struck', val: '$14', ttl: true },
    { a: land2, mode: 'lit', val: '$16', ttl: true },
    { a: land3, mode: 'lit', val: '$16', ttl: true },
  ];
  // when a row exists at all (the card is removed by "(none)" in between)
  const PRESENT = [[0, cMiss], [land1, cDelete + .8], [land2, ttlEnd], [land3, 1e9]];
  const rowAlpha = t => Math.max(...PRESENT.map(([a, b]) => (a === 0 ? 1 : seg(t, a, .25, ease.o3)) * (1 - seg(t, b, .25, ease.o3))));
  const popAt = t => { let p = 0; [cHit, land1, land2, land3].forEach(a => { p = Math.max(p, (1 - seg(t, a, .6, ease.o3)) * (t >= a ? 1 : 0)); }); return p; };   // a white flash on arrival
  const ttlText = t => { const s = t >= land3 ? 600 : Math.round(600 * (1 - seg(t, cSeven, ttlEnd - cSeven, ease.lin)));   // the rebuilt copy gets a fresh 10:00
    return `TTL ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  // one text line inside a card, in Geist Mono
  const mono = (x, y, s, f, o = {}) => T(x, y, s, o.z || FS, f, { m: 1, w: o.w || 600, op: o.op, a: o.a });
  const redisMarkup = t => {
    const ph = PHASES.filter(p => t >= p.a).pop(), ra = rowAlpha(t), pop = popAt(t);
    const dimK = ph.mode === 'dim' ? 1 : 0, staleK = ph.mode === 'stale' || ph.mode === 'struck' ? 1 : 0;
    // the card's fill and ink for each state: dim (not asked yet), lit (just used), stale (old price, coral)
    const fill = staleK ? COL.deep : mix(mix(COL.periDk, '#232845', dimK), COL.white, pop * .18);
    const ink = staleK ? COL.coral : dimK ? COL.grey : COL.white;
    const key = ink;                                   // the key shares the value's colour, so a stale row reads as one coral thing
    let s = '';
    // the empty slot is always under the row: it shows "(none)" when the row is gone
    const emptyA = clamp(1 - ra * 3);       // Why: a sharp swap, so "(none)" and the row never print over each other
    if (emptyA > .01) s += g(emptyA, R(CARD.x, CARD.y, CARD.w, CARD.h, 18, 'none', `stroke="${COL.grey}" stroke-width="3" stroke-dasharray="12 10"`) +
      mono(CARD.x + 22, CARD.y + 56, 'menu:812', COL.grey) + mono(CARD.x + 22, CARD.y + 104, '→ (none)', COL.grey));
    if (ra > .01) {
      let c = R(CARD.x, CARD.y, CARD.w, CARD.h, 18, fill, staleK ? `stroke="${COL.coral}" stroke-width="3"` : '');
      c += mono(CARD.x + 22, CARD.y + 56, 'menu:812', key) + mono(CARD.x + 22, CARD.y + 104, '→ ' + ph.val, ink, { w: 700 });
      if (ph.ttl) c += mono(CARD.x + 22, CARD.y + 152, ttlText(t), staleK ? COL.grey : t > cSeven && t < land3 ? mix(COL.lilac, COL.coral, seg(t, cSeven + 1.2, 1)) : COL.lilac, { w: 600 });
      // the delete: a white line strikes the row out, then the row fades and "(none)" is left
      if (ph.mode === 'struck') {
        const k = seg(t, cDelete, .35, ease.o3);
        c += path(`M${CARD.x + 12} ${CARD.y + CARD.h / 2}H${(CARD.x + 12 + k * (CARD.w - 24)).toFixed(1)}`, COL.white, 7);
      }
      s += g(ra, c, { s: lerp(.96, 1, ease.o3(clamp(ra))), cx: CARD.x + CARD.w / 2, cy: CARD.y + CARD.h / 2 });
    }
    return s;
  };

  // database row: `menu:812 · $14`, becomes $16 when the restaurant raises the price
  const dbLit = t => Math.max(win(t, cReads + .3, cSaves + .6), win(t, cRaises - .05, cDelete + .1, .3), win(t, tFetchDb + .3, tCopy2 + .3),
    win(t, tS2 + 1.2, tCopy3 + .3), seg(t, tS1 + 1.2, .3) * (1 - seg(t, cFix, .2)));
  const dbMarkup = t => {
    const lit = dbLit(t), k = seg(t, cRaises, .4, ease.lin);
    const fill = mix('#232845', COL.periDk, lit), ink = mix(COL.grey, COL.white, lit);
    const flash = win(t, cRaises, cRaises + .5, .15);
    let s = R(DCARD.x, DCARD.y, DCARD.w, DCARD.h, 18, fill, flash > .01 ? `stroke="#fff" stroke-width="${(5 * flash).toFixed(1)}"` : '');
    const vx = DCARD.x + 20 + W('menu:812 · ', FS, { w: 600, m: 1 });
    s += mono(DCARD.x + 20, DCARD.y + 48, 'menu:812 · ', ink) + mono(vx, DCARD.y + 48, '$14', ink, { w: 700, op: 1 - k }) + mono(vx, DCARD.y + 48, '$16', COL.white, { w: 700, op: k });
    return s;
  };

  // ================================================================ 3. the database load bar
  // the swarm's dots (positions, speeds, and the moment each reaches the database), built once
  const CLOUD = i => [836 + hash(i * 7 + 1) * 170, 480 + hash(i * 7 + 2) * 150];                // where the 5,000 requests start (top right)
  const TRUNK = [[800, 570], [580, 600], [580, 690], [275, 690], [275, 745]];                   // the way every dot takes to Redis
  const DOWN = [[275, 945], [RD.x + RD.w, 945], [DBX.x, 945], [DBX.x + 110, 945]];              // behind Redis, along the corridor, into the database
  const SLOT = j => [82 + (j % 12) * 36, 758 + Math.floor(j / 12) * 28];                         // a waiting dot's place above Redis
  const dots = Array.from({ length: N }, (_, i) => {
    const p0 = CLOUD(i), toDb = Path([p0, ...TRUNK, ...DOWN]), toQ = i ? Path([p0, ...TRUNK, SLOT(i - 1)]) : null;
    const back = i ? Path([SLOT(i - 1), ...TRUNK.slice().reverse(), p0]) : null;
    const s1 = tS1 + (i / N) * 1.1, d1 = toDb.len / 640, s2 = tS2 + (i ? .35 + (i / N) * .8 : 0), d2 = i ? toQ.len / 640 : toDb.len / 520;
    return { p0, toDb, toQ, back, s1, d1, s2, d2, rb: land3 + .08 + (i / N) * .35, db: back ? back.len / 700 : 0 };
  });
  // Why: the bar is the point of the reel, so one function says how full the database is at every moment
  const arrivedFrac = t => dots.reduce((a, d) => a + (t >= d.s1 + d.d1 - .05 ? 1 : 0), 0) / N;
  const loadFill = t => {
    if (t >= cFix) return lerp(arrivedFrac(t), .05, seg(t, cFix, .35));       // the fix: one request instead of the whole swarm
    // hook: full; then the quiet level, with a small bump when a read reaches the database; then the storm fills it
    let v = 1 - .93 * seg(t, cHere, .4);
    v = Math.max(v, .07 + .12 * Math.max(win(t, cReads + .3, cSaves, .2), win(t, tFetchDb + .1, tCopy2, .2)));
    return Math.max(v, arrivedFrac(t) * seg(t, tS1, .1, ease.lin));
  };
  const barMarkup = (t, alpha = 1) => {
    const f = loadFill(t), over = seg(t, cHitting, .9, ease.o3) * (1 - seg(t, cFix, .3));
    const hot = Math.max(1 - seg(t, cHere, .3), seg(t, tS1 + .6, .5) * (1 - seg(t, cFix, .25)));
    const col = mix(COL.peri, COL.coral, hot);
    let s = mono(DBX.x + 22 + 4, BAR.y + 29, 'load', COL.grey, { w: 500 });
    s += R(BAR.x, BAR.y, BAR.w, BAR.h, 17, COL.deep, `stroke="${COL.line}" stroke-width="3"`);
    s += R(BAR.x, BAR.y, Math.max(BAR.w * clamp(f), 0), BAR.h, 17, col);
    // overflow: the coral bar runs out past the end of its track, with a notched end, and the cylinder's rim glows
    if (over > .01) s += R(BAR.x + BAR.w - 10, BAR.y, 10 + over * 60, BAR.h, 17, COL.coral) + path(`M${BAR.x + BAR.w + over * 60 + 12} ${BAR.y - 6}l-10 12l10 12l-10 12l10 12`, COL.coral, 5, `opacity="${over.toFixed(2)}"`);
    // the value, right of the title: "full" on frame 1, the count in the storm, "1 request" once one rebuilds
    let val = '', vcol = COL.coral;
    if (t < cHere + .3) val = 'full';
    else if (t >= cHitting && t < cFix) { val = '5,000'; vcol = COL.coral; }          // the storm's total, once all of it has landed
    else if (t >= cFix + .3) { val = '1 request'; vcol = COL.white; }
    if (val) s += T(DBX.x + DBX.w - 24, DBX.y + 92, val, FS, vcol, { a: 'end', w: 700, op: 1 });
    return g(alpha, s);
  };

  // ================================================================ 4. the whole picture, redrawn each frame
  const chip = (x, y, s, lit, a) => {
    const w = W(s, FS, { w: 600 }) + 44, f = mix(COL.indigo, COL.peri, lit), ink = mix(COL.label, COL.white, lit);
    return g(a, R(x, y, w, 58, 29, f) + T(x + w / 2, y + 41, s, FS, ink, { a: 'middle', w: 600 }), { dy: (1 - a) * 18 });
  };
  const stepTag = (x, y, n, s, a) => {      // a numbered step on the part it happens at (circle + words)
    const w = W(s, FS, { w: 600 }) + 100;
    return g(a, R(x, y, w, 60, 30, COL.peri) + `<circle cx="${x + 30}" cy="${y + 30}" r="24" fill="#fff"/>` + T(x + 30, y + 42, n, FS, COL.deep, { a: 'middle', w: 700 }) +
      T(x + 66, y + 42, s, FS, COL.white, { w: 600 }), { dy: (1 - a) * 18 });
  };
  const badge = (cx, y, s, f, ink, a) => { const w = W(s, FS, { w: 700 }) + 44; return g(a, R(cx - w / 2, y, w, 56, 28, f) + T(cx, y + 40, s, FS, ink, { a: 'middle', w: 700 })); };

  // ---- the head: latency or count, one item at a time (the new one rises in as the old one leaves)
  const msN = t => Math.round(lerp(1, 20, seg(t, cMiss + .05, cTwenty + .5 - cMiss - .05, ease.io2)));
  const HEAD = [
    { t: cAside - .2, s: () => 'Cache-aside', z: 100 },
    { t: cHit, s: t => (t < cMiss ? '1 ms' : msN(t) + ' ms'), z: 140 },       // "1 ms" on a hit; counts up to "20 ms" on a miss
    { t: cTrap1, s: () => 'Trap 1 · stale price', z: 88 },
    { t: cOver, s: () => 'Overwrite race', z: 100 },
    { t: cNext, s: () => '1 ms', z: 140 },
    { t: cTrap2, s: () => 'Trap 2 · stampede', z: 88 },
    { t: cSeven, s: () => '7:00 PM', z: 140 },
    { t: cFive, s: t => Math.round(5000 * seg(t, cFive, endOf('requests') - cFive, ease.o2)).toLocaleString('en-US'), z: 140 },   // counts up to 5,000
    { t: cFix, s: () => '1 rebuild', z: 140 },
  ];
  const headMarkup = t => {
    let s = '';
    HEAD.forEach((h, i) => {
      const last = i === HEAD.length - 1, tOut = last ? cFull - .1 : HEAD[i + 1].t;
      const a = seg(t, h.t, .3, ease.o3), o = seg(t, tOut, last ? .3 : .25), op = a * (1 - o); if (op < .01) return;
      const str = h.s(t), z = Math.min(h.z, Math.floor(h.z * 940 / Math.max(W(str, h.z, { w: 700 }), 1)));
      s += g(op, T(540, 408, str, z, COL.white, { a: 'middle', w: 700 }), { dy: (1 - a) * 36 - o * 30 });
    });
    return s;
  };

  S.draw((t, G) => {
    const hookA = 1 - seg(t, cHere, .4), insetA = win(t, cOver - .1, cNext - .15, .3), endA = seg(t, cFull - .05, .4);
    // the picture's overall brightness: dim behind the hook, behind the inset card and behind the end card
    const pic = (.3 + .7 * (1 - hookA)) * (1 - .78 * insetA) * (1 - .94 * endA);
    let u = '';   // under the boxes: connector lines and the dots that travel them (a dot that goes into a box vanishes behind it)
    const ln = (p, a = 1) => p.dashed(0, 1, COL.line, 5, [14, 12], `opacity="${a}"`);
    u += ln(pAreq) + ln(pArep) + ln(pB) + ln(pC) + ln(pK);
    u += arrowHead(SV.x - 4, 535, 'r', COL.line) + arrowHead(PH.x + PH.w + 4, 585, 'l', COL.line) + arrowHead(275, RD.y - 4, 'd', COL.line) + arrowHead(805, DBX.y - 4, 'd', COL.line);
    // the first trips (one request each, coral = going, white = answer coming back)
    u += trip(t, pAreq, cSofia + .35, .5, COL.coral);
    u += trip(t, pB, cAsks, .55, COL.coral);
    u += trip(t, pBr, cHit + .2, .5, COL.white) + trip(t, pArep, cHit + .7, .45, COL.white);
    u += trip(t, pB, cMiss + .05, .5, COL.coral) + trip(t, pC, cReads, .6, COL.coral);
    u += trip(t, pCB, cSaves, dur1, COL.white, { f: ease.io2 });
    u += trip(t, pB, cNext, .4, COL.coral) + trip(t, pC, tFetchDb, .45, COL.coral) + trip(t, pCB, tCopy2, .8, COL.white);
    // the swarm (wave 1): 25 dots from the cloud, down to Redis, behind it, along the corridor into the database
    dots.forEach((d, i) => {
      if (t >= d.s1 && t < d.s1 + d.d1) { const [x, y] = d.toDb.at(seg(t, d.s1, d.d1, ease.lin)); u += K.dot(x, y, 11, COL.coral, 1); }
    });
    // wave 2: dot 0 carries the lock to the database; the others stop above Redis and wait
    dots.forEach((d, i) => {
      if (t < d.s2) return;
      if (i === 0) {
        if (t < d.s2 + d.d2) { const [x, y] = d.toDb.at(seg(t, d.s2, d.d2, ease.lin)); u += K.dot(x, y, 15, COL.coral, 1) + `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="21" fill="none" stroke="#fff" stroke-width="3"/>`; }
        return;
      }
      if (t >= d.rb) { // the answer: a white reply leaves every waiting dot at once and goes back to where the request came from
        const k = seg(t, d.rb, d.db, ease.io2); if (k < 1) { const [x, y] = d.back.at(k); u += K.dot(x, y, 11, COL.white, 1); }
        return;
      }
      const k = seg(t, d.s2, d.d2, ease.lin), [x, y] = d.toQ.at(k);
      u += K.dot(x, y, 11, mix(COL.coral, COL.grey, seg(t, d.s2 + d.d2 - .3, .3)), 1);
    });
    // the rebuilt copy returns from the database to Redis through the corridor
    u += trip(t, pKr, tCopy3 - .05, .5, COL.white, { f: ease.o2 });

    // ---- the boxes
    let b = '';
    const bodyStroke = (hot, act) => mix(mix(COL.peri, COL.white, act), COL.coral, hot);
    // Sofia's phone: lights its screen when the menu is open
    const open = seg(t, cSofia, .3), got = seg(t, cHit + 1.0, .3), scr = mix(COL.deep, COL.indigo, open);
    b += R(PH.x, PH.y, PH.w, PH.h, 30, 'url(#sea)', `stroke="${mix(COL.peri, COL.white, got)}" stroke-width="4"`);
    b += T(PH.x + PH.w / 2, PH.y + 46, 'Sofia', FS, COL.label, { a: 'middle', w: 700 });
    b += R(PH.x + 16, PH.y + 62, PH.w - 32, PH.h - 78, 16, scr);
    b += g(open, T(PH.x + PH.w / 2, PH.y + 108, "Joe's Pizza", FS, COL.white, { a: 'middle', w: 700 }) + T(PH.x + PH.w / 2, PH.y + 150, 'menu', FS, mix(COL.grey, COL.white, got), { a: 'middle', w: 600, m: 1 }));
    // the app server
    const svAct = Math.max(win(t, cSofia + .6, cAsks + .3), win(t, cMiss, cSaves + 1, .3), win(t, cNext, land2, .3));
    b += R(SV.x, SV.y, SV.w, SV.h, 26, 'url(#sea)', `stroke="${mix(COL.peri, COL.white, svAct * .8)}" stroke-width="4"`);
    b += T(SV.x + SV.w / 2, SV.y + 62, 'App server', 44, COL.label, { a: 'middle', w: 700 });
    // HIT / MISS: what the server learned from Redis (white = answered from memory, coral = missed)
    b += badge(SV.x + SV.w / 2, SV.y + 96, 'HIT', COL.white, COL.deep, Math.max(win(t, cHit + .15, cMiss - .1, .2), win(t, land3 + .1, cFull, .25)));
    b += badge(SV.x + SV.w / 2, SV.y + 96, 'MISS', COL.coral, COL.deep, Math.max(win(t, cMiss, cSaves + .3, .2), win(t, cNext + .3, cNext + 1.1, .2), win(t, cReqMiss, cFix - .1, .2)));
    // Redis: a box with the key row
    const rdAct = Math.max(win(t, cAsks + .3, cAsks + 1.1, .15), win(t, cMiss + .2, cMiss + .8, .15), win(t, cNext + .2, cNext + .8, .15)), rdHot = win(t, cReqMiss, cFix - .1, .3);
    b += R(RD.x, RD.y, RD.w, RD.h, 26, 'url(#sea)', `stroke="${bodyStroke(rdHot, rdAct)}" stroke-width="4"`);
    b += T(RD.x + 24, RD.y + 52, 'Redis', 44, COL.label, { w: 700 }) + T(RD.x + 24 + W('Redis', 44, { w: 700 }) + 14, RD.y + 52, 'cache', FS, COL.grey, { w: 500 });
    b += redisMarkup(t);
    // the database: a cylinder
    const dbAct = Math.max(win(t, cReads + .3, cReads + 1.2, .2), win(t, cRaises, cRaises + .8, .2), win(t, tFetchDb + .3, tFetchDb + .9, .2)), dbHot = Math.max(1 - seg(t, cHere, .3), seg(t, tS1 + .8, .5) * (1 - seg(t, cFix, .25)));
    const shake = seg(t, tS1 + 1.0, .1) * (1 - seg(t, cFix, .1)) * Math.sin(t * 60) * 3;
    const yT = DBX.y + RY, yB = DBX.y + DBX.h, st = bodyStroke(dbHot, dbAct);
    // Why: the cylinder is the database's shape (boxes are Redis and the server), and it shakes while the storm hits it
    b += `<g transform="translate(${shake.toFixed(1)} 0)">`;
    b += `<path d="M${DBX.x} ${yT}V${yB}A${DBX.w / 2} ${RY} 0 0 0 ${DBX.x + DBX.w} ${yB}V${yT}Z" fill="url(#sea)" stroke="${st}" stroke-width="4" stroke-linejoin="round"/>`;
    b += `<ellipse cx="${DBX.x + DBX.w / 2}" cy="${yT}" rx="${DBX.w / 2}" ry="${RY}" fill="${COL.indigo}" stroke="${st}" stroke-width="4"/>`;
    b += T(DBX.x + 24, DBX.y + 92, 'Database', FS, COL.label, { w: 700 });
    b += dbMarkup(t) + barMarkup(t, 1);
    b += '</g>';

    // ---- labels and tags that sit on top of the picture
    let o = '';
    // the step list under the picture while cache-aside is explained
    const chA = seg(t, cAside + .1, .3, ease.o3) * (1 - seg(t, cTrap1 - .05, .3));
    const lit1 = seg(t, cAsks, .25), lit2 = seg(t, cMiss, .25), lit3 = seg(t, cSaves, .25);
    o += chip(60, 1120, '1  ask Redis', lit1, chA) + chip(60, 1182, '2  miss → database', lit2, chA * seg(t, cAside + .35, .25)) + chip(60, 1244, '3  save a copy', lit3, chA * seg(t, cAside + .6, .25));
    // the two steps of a write: update the database, then delete the cached copy
    o += stepTag(DBX.x, 1125, '1', 'update DB', seg(t, cFirst, .3, ease.o3) * (1 - seg(t, cOver - .1, .25)));
    o += stepTag(RD.x, 1125, '2', 'delete key', seg(t, cDelete - .05, .3, ease.o3) * (1 - seg(t, cOver - .1, .25)));
    // the lock tag of the fix, and the queue's label
    const lockA = seg(t, tS2 + .3, .3, ease.o3) * (1 - seg(t, land3 + .2, .3));
    o += g(lockA, R(DBX.x, 1125, W('rebuilding', FS, { w: 600 }) + 100, 60, 30, COL.peri) + lock(DBX.x + 18, 1125 + 4, 1.1, COL.white) + T(DBX.x + 68, 1125 + 42, 'rebuilding', FS, COL.white, { w: 600 }), { dy: (1 - lockA) * 18 });
    const waitA = seg(t, tS2 + 1.9, .3, ease.o3) * (1 - seg(t, land3 + .1, .25));
    o += g(waitA, T(RD.x, 735, 'waiting', FS, COL.grey, { w: 600 }));
    // the disclaimer for the one made-up number (the others are not Uber's traffic)
    o += g(seg(t, cFive - .1, .3), T(60, 1292, "Our own estimates, not Uber's.", FS, COL.grey, { w: 500 }));

    // ---- the overwrite race: a card on top of the picture
    let ins = '';
    if (insetA > .01) {
      const X0 = 60, Y0 = 700, W0 = 960, H0 = 540;
      ins += R(X0, Y0, W0, H0, 28, C.card, `stroke="${COL.peri}" stroke-width="4"`);
      ins += T(X0 + 30, Y0 + 66, 'Two writers, one key', 44, COL.white, { w: 700 });
      ins += mono(X0 + W0 - 30, Y0 + 66, 'menu:812', COL.lilac, { a: 'end' });
      const cols = [455, 685, 905], hy = Y0 + 138;
      ['1st', '2nd', 'final'].forEach((h, i) => { ins += g(seg(t, cRacing - .1, .3), T(cols[i], hy, h, FS, COL.grey, { a: 'middle', w: 600 })); });
      const lane = (y, name, first, second, fin, ta, tb, tf, finCol) => {
        let l = g(seg(t, ta - .15, .3), T(X0 + 30, y + 66, name, FS + 2, COL.label, { w: 700 }));
        const bx = (cx, s, tt) => g(seg(t, tt, .3, ease.o3), R(cx - 92, y, 184, 100, 22, COL.periDk) + mono(cx, y + 66, s, COL.white, { w: 700, a: 'middle' }), { dy: (1 - seg(t, tt, .3)) * 20 });
        l += bx(cols[0], first, ta) + bx(cols[1], second, tb);
        l += g(seg(t, tb, .3), arrowHead(cols[1] - 92 - 8, y + 50, 'r', COL.grey) + path(`M${cols[0] + 100} ${y + 50}H${cols[1] - 100}`, COL.grey, 5));
        l += g(seg(t, tf, .3, ease.o3), T(cols[2], y + 74, fin, 64, finCol, { a: 'middle', w: 700, m: 1 }), { dy: (1 - seg(t, tf, .3)) * 20 });
        return l;
      };
      const l1 = cRacing, l2 = cWrites;
      ins += lane(Y0 + 170, 'Database', 'A $15', 'B $16', '$16', l1, l1 + .3, l1 + .65, COL.white);
      ins += lane(Y0 + 310, 'Redis', 'B $16', 'A $15', '$15', l2, l2 + .3, cLeave + .05, mix(COL.white, COL.coral, seg(t, cLeave + .05, .3)));
      // "the old price": the final cache value is wrong, so a white cross lands on it and its label turns coral
      const crossK = seg(t, cOld, .3, ease.o3);
      ins += g(crossK, T(cols[2], Y0 + 310 + 150, 'old price', 44, COL.coral, { a: 'middle', w: 700 }));
      ins += g(crossK, cross(cols[2], Y0 + 310 + 50, 54, COL.white, 10), { s: lerp(1.5, 1, crossK), cx: cols[2], cy: Y0 + 360 });
      ins = g(insetA, ins, { dy: (1 - insetA) * 24 });
    }

    // the head and the inset are not dimmed by the picture's own dimming; the end card replaces the head
    let out = g(pic, u + b + o);
    // on frame 1 the load bar stays bright while the rest of the picture is dim (the hook's point)
    if (hookA > .01) out += g(hookA, barMarkup(t, 1));
    out = `<g transform="translate(0 ${PICY})">${out + ins}</g>` + g(1 - endA, headMarkup(t));
    return `<g transform="translate(0 ${DY})">${out}</g>`;
  });
  S.panel('stack, cache-aside steps', cHere, cTrap1);
  S.panel('trap 1: stale price', cTrap1, cOver);
  S.panel('overwrite race inset', cOver, cNext);
  S.panel('next read', cNext, cTrap2);
  S.panel('trap 2: the stampede', cTrap2, cFix);
  S.panel('the fix: one rebuilds, the rest wait', cFix, cFull);

  // ================================================================ 5. the end card: wordmark, address, topic, link in bio, the picture dimmed behind
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  S.mk(mark(64, 56), 'left:0;width:1080px;top:252px;display:flex;justify-content:center;align-items:center;gap:20px', endG);
  const url = S.mk('<span class="u">tech</span><span class="u">.katta</span><span class="u">.cc</span>', 'left:0;width:1080px;top:318px;text-align:center;white-space:nowrap;font:600 150px/1 var(--sans);letter-spacing:-.05em', endG);
  const uparts = [...url.querySelectorAll('.u')], uat = [cTech, cKatta, cCC];
  { const fullW = uparts.reduce((a, p) => a + p.getBoundingClientRect().width, 0); if (fullW > 940) url.style.fontSize = Math.floor(150 * 940 / fullW) + 'px'; }   // the address always fits 940 px
  const topic = S.mk('<div style="font:600 84px/1.1 var(--sans);letter-spacing:-.03em">Caching</div>', 'left:0;width:1080px;top:490px;text-align:center', endG);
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
  S.panel('end card + picture', cFull - .1, S.TOTAL + 1);
};

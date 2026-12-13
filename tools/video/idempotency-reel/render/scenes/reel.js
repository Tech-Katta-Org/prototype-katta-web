/* The reel, one scene (PREPRODUCTION.md section 4). Every time in it is a word cue from audio/reel.words.json, so the
   picture follows the voice. One picture stays from the first frame to the end card: Sofia's phone (left) and the
   payment server (right, with the card it charges), a request lane and a reply lane between them, and under them the
   server's keys table (key | status | result) with its UNIQUE(key) badge. A top line (an amount, or the current step)
   and a small grey line under it say what is happening. The globe of the template engine is not used. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE, COVER } = S, { C, T, R, g, path, tag, cross, W } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);

  // ================================================================ the cues (one per spoken fact; the narration is the clock)
  const cSofia = cue('Sofia'), cTaps = cue('taps', 0), cGoes = cue('goes'), cThrough = cue('through');
  const cReply = cue('reply'), cLost = cue('lost'), cRetries = cue('the app retries'), cFix = cue('The fix'), cIdem = cue('idempotency');
  const cRandom = cue('random'), cKey1 = cue('key', 1), cTaps2 = cue('taps', 1), cSends = cue('sends'), cSame = cue('same'), cEvery = cue('every');
  const cServer = cue('server'), cInserts = cue('inserts'), cUnique = cue('unique');
  const cInsW = cue('Insert', 0), cWorks = cue('works'), cChargeCard = cue('charge the card'), cSave = cue('save');
  const cInsF = cue('Insert', 1), cFails = cue('fails');
  const cSaved = cue('saved'), cReturn = cue('return'), cFirst = cue('If the first'), cRunning = cue('running'), cTell = cue('tell'), cWait = cue('wait');
  const cOnly = cue('Only'), cWin = cue('win'), cBoth = cue('both');
  const cKeep = cue('Keep'), cFull = cue('The full lesson'), cTech = cue('tech'), cKatta = cue('katta'), cCC = cue('cc');
  const tHookOut = cSofia - .2;

  // Why: the engine's globe is part of the template; this reel has none, so it is switched off for the whole timeline.
  GLOBE.key(0, { op: 0 });
  // Why: the hook is its own caption, so the pill starts with the first word after it.
  S.capFrom = cSofia;

  // ================================================================ colours (PREPRODUCTION.md section 5: the globe's family only)
  const COL = { peri: '#7E86B8', indigo: '#2C3355', deep: '#181B2C', label: '#D9D5E6', grey: '#ABA6BC', lilac: '#E8D2FF', line: '#3B4472', coral: C.req, white: '#FFFFFF', ink: C.lightInk };
  // Why: row text and the dimmed picture blend between two colours, so one hex mixer keeps every blend in one place.
  const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(k))).toString(16).padStart(2, '0')).join(''); };
  const seg = (t, a, d, f = ease.io2) => P(t, a, d, f);
  // Why: most things are "on from a to b"; a soft in and out avoids pops.
  const win = (t, a, b, d = .22) => seg(t, a, d, ease.o3) * (1 - seg(t, b, d, ease.o3));

  // ================================================================ numbers and geometry (one place, so every part of the picture agrees)
  const DY = COVER ? 60 : 0;                                         // the cover is cropped from y 285, so everything sits 60 px lower there
  const PH = { x0: 60, x1: 340, y0: 535 + DY, y1: 875 + DY };       // Sofia's phone
  const SV = { x0: 680, x1: 1020, y0: 535 + DY, y1: 875 + DY };     // the payment server
  const SVC = (SV.x0 + SV.x1) / 2, PHC = (PH.x0 + PH.x1) / 2;
  const X0 = 356, X1 = 664;                                          // the lanes run from the phone's edge to the server's edge
  const YQ = 650 + DY, YR = 790 + DY;                                // request lane (to the server) and reply lane (back)
  const SNAP_X = 540;                                                // where the reply is lost, inside the "tunnel"
  const TB = { x: 60, y: 1056 + DY, w: 960 };                        // the keys table: header, one data row, footer for the expiry
  const COLK = TB.x + 36, COLS = 336, COLR = 606;                    // text x of the three columns (key | status | result)
  const HDR_B = TB.y + 52, ROW_B = TB.y + 140;                       // baselines of the header labels and of the data row
  const KEY = '7f3a9c';                                              // the idempotency key of the example
  const CH = { h: 56, w: W(KEY, 40, { w: 700, m: 1 }) + 24 };        // the key chip that travels as an insert
  const YCH0 = SV.y1 - 10, YCH_HIT = TB.y - 94, YCH_IN = TB.y - 10;   // chip centre: leaving the server (it emerges from behind it), touching the badge, sinking into the table
  const XCH = 850, XRA = 765, XRB = 935;                             // chip lane for a single insert, and the two lanes of the race

  const reqPath = K.Path([[X0, YQ], [X1, YQ]]), repPath = K.Path([[X1, YR], [X0, YR]]);
  const kSnap = (X1 - SNAP_X) / (X1 - X0);                           // how far along the reply lane the line is when it snaps

  // The requests: [start, duration], all cued to words. tag: carries the key; lbl: its small caption.
  const REQ = [
    { a: cTaps, d: 2.3, tag: false },                                // Sofia taps Pay: the first request, no key yet
    { a: cRetries, d: .7, tag: false },                              // the app retries: a second request, still no key
    { a: cSends, d: .95, tag: true, lbl: 'first' },                  // with the key: the first request
    { a: cEvery, d: .85, tag: true, lbl: 'retry' },                  // and the retry carries the same key
    { a: cServer, d: Math.max(.5, cInserts - cServer - .05), tag: true, lbl: '' },   // the keyed request reaches the server
    { a: cInsF - 1.05, d: .95, tag: true, lbl: 'retry' },            // the repeat arrives
    { a: cFirst, d: .75, tag: true, lbl: 'retry' },                  // a retry while the first is still running
  ];
  const arr = REQ.map(r => r.a + r.d);

  // ================================================================ 1. the hook (frame 1 already shows it, no caption)
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  const hookG = S.mk('', 'inset:0');
  const hookT = S.mk('<div style="font:500 46px/1.1 var(--sans);letter-spacing:-.02em;color:var(--ink-3);margin-bottom:4px">Your app retried a payment.</div><div style="font:600 98px/1.0 var(--sans);letter-spacing:-.04em">Did you just<br>charge twice?</div>', `left:0;width:1080px;top:${260 + DY}px;text-align:center`, hookG);
  S.each(t => {
    // Why: frame 1 is already readable at full size; the slow settle only keeps it alive until the story starts.
    const k = P(t, 0, 1.5, ease.o3), ex = P(t, tHookOut, .4, ease.io2);
    hookT.style.transform = `scale(${lerp(1.03, 1, k)})`;
    hookG.style.opacity = (1 - ex).toFixed(3); hookG.style.visibility = ex > .995 ? 'hidden' : 'visible';
    hookG.style.transform = `translateY(${(-ex * 10).toFixed(1)}px)`;
  });
  S.panel('hook text + dim phone, server and table', 0, tHookOut + .4);

  // ================================================================ 2. small drawn pieces
  // Why: a clock is the plain sign of "wait"; drawn from paths so it needs no icon font.
  const clock = (x, y, r, col, t) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="none" stroke="${col}" stroke-width="5"/>` +
    path(`M${x.toFixed(1)} ${y.toFixed(1)}V${(y - r * .6).toFixed(1)}`, col, 5) + path(`M${x.toFixed(1)} ${y.toFixed(1)}L${(x + Math.sin(t * 5) * r * .5).toFixed(1)} ${(y - Math.cos(t * 5) * r * .5).toFixed(1)}`, col, 5);
  // Why: a filled disc with a tick reads from arm's length on a phone; white = good, coral = the double charge.
  const tickDisc = (x, y, f, ink) => `<circle cx="${x}" cy="${y}" r="26" fill="${f}"/>` + path(`M${x - 11} ${y}L${x - 3} ${y + 9}L${x + 12} ${y - 9}`, ink, 6);
  // Why: the key chip is the one lilac accent; the same shape rides the lane, sits on the phone and travels as an insert.
  const chip = (cx, cy, f = COL.lilac) => R(cx - CH.w / 2, cy - CH.h / 2, CH.w, CH.h, CH.h / 2, f) + T(cx, cy + 14, KEY, 40, COL.ink, { a: 'middle', m: 1, w: 700 });
  // Why: a white cross on the insert (not on the server) says "this insert failed", the failure sign of the guide (no red).
  const crossOn = (cx, cy, a) => g(a, `<circle cx="${cx}" cy="${cy}" r="40" fill="${C.page}" opacity=".9"/>` + cross(cx, cy, 17, '#fff', 8));

  // ================================================================ 3. the phone
  // Why: the phone is where the key is made (at the tap), where Done lands, and where the clock shows "wait".
  const phone = t => {
    const press = Math.max(Math.sin(clamp((t - cTaps) / .35) * Math.PI) * (t >= cTaps ? 1 : 0), Math.sin(clamp((t - cTaps2) / .35) * Math.PI) * (t >= cTaps2 ? 1 : 0));
    const done = seg(t, cReturn + .25, .3, ease.o3) * (1 - seg(t, cFirst, .25));
    const clk = win(t, cWait - .05, cOnly - .05);
    const bx = PH.x0 + 24, bw = PH.x1 - PH.x0 - 48, bh = 68, by = PH.y1 - 20 - bh - 14;
    let s = R(PH.x0, PH.y0, PH.x1 - PH.x0, PH.y1 - PH.y0, 46, COL.peri);
    s += R(PH.x0 + 14, PH.y0 + 34, PH.x1 - PH.x0 - 28, PH.y1 - PH.y0 - 48, 32, COL.deep);          // the screen
    s += R(PHC - 36, PH.y0 + 12, 72, 12, 6, COL.deep);                                                // the speaker slot
    s += T(PHC, PH.y0 + 92, 'Uber Eats', 40, COL.label, { a: 'middle', w: 600 });
    // the key block: two grey bars before the key exists, then "key" and the key typed in at the tap
    const kA = seg(t, cRandom - .1, .2, ease.o3), n = Math.round(KEY.length * seg(t, cRandom, cKey1 - cRandom + .2, ease.lin));
    s += g(1 - kA, R(PH.x0 + 40, PH.y0 + 130, 200, 18, 9, COL.indigo) + R(PH.x0 + 40, PH.y0 + 166, 130, 18, 9, COL.indigo));
    if (kA > .01) {
      s += g(kA, T(PHC, PH.y0 + 150, 'key', 40, COL.grey, { a: 'middle', w: 500 }) + R(PHC - CH.w / 2, PH.y0 + 164, CH.w, CH.h, CH.h / 2, COL.lilac) +
        T(PHC - CH.w / 2 + 12, PH.y0 + 164 + 42, KEY.slice(0, n), 40, COL.ink, { m: 1, w: 700 }));
    }
    // the button: dips at a tap; becomes white "Done" when the saved result arrives; a clock while the first request still runs
    const sc = 1 - .06 * press, bcy = by + bh / 2;
    s += `<g transform="translate(${PHC} ${bcy}) scale(${sc.toFixed(3)}) translate(${-PHC} ${-bcy})">` +
      R(bx, by, bw, bh, bh / 2, COL.label) + R(bx, by, bw, bh, bh / 2, '#fff', `opacity="${done.toFixed(3)}"`) +
      R(bx, by, bw, bh, bh / 2, COL.deep, `opacity="${clk.toFixed(3)}" stroke="${COL.grey}" stroke-width="4"`) +
      T(PHC, by + 48, 'Pay $32.00', 40, COL.ink, { a: 'middle', w: 700, op: clamp(1 - done * 2) * (1 - clk) }) +
      T(PHC, by + 48, 'Done', 40, COL.ink, { a: 'middle', w: 700, op: clamp(done * 2 - 1) }) +
      g(clk, clock(PHC, bcy, 24, COL.grey, t)) + `</g>`;
    s += T(PHC, PH.y1 + 52, "Sofia's phone", 40, COL.label, { a: 'middle', w: 600 });
    return s;
  };

  // ================================================================ 4. the server and the card it charges
  // Why: the card is the thing that gets charged, so the whole charge story (a tick, a ghost second charge) happens on it.
  const server = t => {
    const w = SV.x1 - SV.x0, cx = SVC, cy = SV.y0 + 110, cw = 190, chh = 120;
    const tick1 = Math.max(win(t, cThrough, cFix + .2), win(t, cChargeCard + .3, cOnly - .1, .2), seg(t, cWin + .1, .2) * (1 - seg(t, cOnly + 60, .2)));
    const tickB = seg(t, cBoth, .2, ease.o3) * tick1;
    const ghost = seg(t, arr[1], .08) * (1 - seg(t, cFix + .2, .35)) * (.55 + .45 * Math.sin(t * 22) ** 2);   // a coral second charge that flickers, then rewinds
    let s = R(SV.x0, SV.y0, w, SV.y1 - SV.y0, 40, COL.peri) + R(SV.x0 + 14, SV.y0 + 14, w - 28, SV.y1 - SV.y0 - 28, 30, COL.deep);
    s += T(cx, SV.y0 + 70, 'Payment server', 40, COL.label, { a: 'middle', w: 600 });
    if (ghost > .01) s += g(ghost, R(cx - cw / 2 + 24, cy + 22, cw, chh, 18, 'none', `stroke="${COL.coral}" stroke-width="6"`) + tickDisc(cx + cw / 2 + 24, cy + 22, COL.coral, '#fff'));
    s += R(cx - cw / 2, cy, cw, chh, 18, COL.peri) + R(cx - cw / 2, cy + 26, cw, 28, 0, COL.deep) + R(cx - cw / 2 + 18, cy + 76, 60, 14, 7, COL.indigo);
    s += g(tick1, tickDisc(cx + cw / 2, cy, '#fff', COL.deep));
    s += T(cx, cy + chh + 58, 'card', 40, COL.label, { a: 'middle', w: 600 });
    return s;
  };

  // ================================================================ 5. the keys table
  // Why: the table is the whole mechanism, so it is readable first: Geist Mono at 44 px, three columns, one row.
  const ROWSTEPS = [
    { a: cInserts + .4, status: 'running', result: '–' },       // the insert worked: the key is claimed, the charge is not done yet
    { a: cSave + .3, status: 'done', result: 'paid $32' },       // charged, then the result is saved next to the key
    { a: cFirst, status: 'running', result: '–' },               // the variant: the first request is still running
    { a: cOnly - .15, status: null },                            // the race starts on an empty table
    { a: cWin, status: 'running', result: '–' },                 // the winning insert claims the key
    { a: cBoth, status: 'done', result: 'paid $32' },            // and only it charges
  ];
  const rowAt = t => { let cur = null; for (const r of ROWSTEPS) if (t >= r.a) cur = r; return cur; };
  const table = t => {
    const dim = lerp(.35, 1, seg(t, cInserts - .2, .4, ease.o3));
    const r = rowAt(t), hit = win(t, cFails - .1, cFails + .6, .12);   // the repeat finds its row: a white outline
    const inset = 6, x0 = TB.x + inset, w0 = TB.w - 2 * inset;
    let s = R(TB.x, TB.y, TB.w, 268, 30, COL.peri) + R(x0, TB.y + inset, w0, 256, 25, COL.deep);
    s += R(x0, TB.y + inset, w0, 64, 25, COL.indigo) + R(x0, TB.y + 40, w0, 30, 0, COL.indigo);   // the header band (rounded at the top only)
    s += path(`M${COLS - 26} ${TB.y + inset}V${TB.y + 176}M${COLR - 26} ${TB.y + inset}V${TB.y + 176}`, COL.line, 3);
    s += path(`M${x0} ${TB.y + 70}H${x0 + w0}M${x0} ${TB.y + 176}H${x0 + w0}`, COL.line, 3);
    s += T(COLK, HDR_B, 'key', 40, COL.label, { m: 1, w: 600 }) + T(COLS, HDR_B, 'status', 40, COL.label, { m: 1, w: 600 }) + T(COLR, HDR_B, 'result', 40, COL.label, { m: 1, w: 600 });
    // the data row: each part fades in on its step, so a change reads as a change
    if (r && r.status) {
      const a = seg(t, r.a, .22, ease.o3), done = r.status === 'done';
      s += T(COLK, ROW_B, KEY, 52, COL.lilac, { m: 1, w: 700, op: 1 });
      s += T(COLS, ROW_B, r.status, 52, done ? '#fff' : COL.grey, { m: 1, w: 700, op: a });
      s += T(COLR, ROW_B, r.result, 52, done ? '#fff' : COL.grey, { m: 1, w: 700, op: a });
      if (hit > .01) s += R(x0 + 8, TB.y + 78, w0 - 16, 92, 16, 'none', `stroke="#fff" stroke-width="4" opacity="${hit.toFixed(2)}"`);
      // a brief white flash when the row changes (a new insert, or the result saved)
      const fl = (1 - seg(t, r.a, .5, ease.o3)) * (r.a > 0 ? 1 : 0);
      if (fl > .02) s += R(x0 + 8, TB.y + 78, w0 - 16, 92, 16, 'none', `stroke="#fff" stroke-width="4" opacity="${(fl * .8).toFixed(2)}"`);
    }
    // the expiry: the row is kept for a day
    const ex = seg(t, cKeep, .35, ease.o3);
    if (ex > .01) {
      const lbl = 'expires in 24 h', w = W(lbl, 40, { w: 600, m: 1 }) + 70;
      s += g(ex, R(COLK - 10, TB.y + 190, w, 62, 31, COL.indigo, `stroke="${COL.grey}" stroke-width="3"`) + clock(COLK + 26, TB.y + 221, 17, COL.label, 0) + T(COLK + 56, TB.y + 234, lbl, 40, COL.label, { m: 1, w: 600 }));
    }
    return g(dim, s);
  };

  // Why: UNIQUE(key) is the rule that makes "only one insert can win" true, so it sits on the table's edge like a gate.
  const badge = t => {
    const a = seg(t, cUnique - .1, .3, ease.o3); if (a < .01) return '';
    const lbl = 'UNIQUE(key)', w = W(lbl, 40, { w: 700, m: 1 }) + 36, x = TB.x + TB.w - 12 - w, y = TB.y - 62;
    const flash = Math.max(win(t, cFails - .05, cFails + .5, .1), win(t, cWin, cWin + .5, .1));
    return g(a, R(x, y, w, 56, 28, COL.deep, `stroke="${mix(COL.lilac, '#fff', flash)}" stroke-width="${(3 + 2 * flash).toFixed(1)}"`) + T(x + w / 2, y + 40, lbl, 40, COL.lilac, { a: 'middle', m: 1, w: 700 }));
  };

  // ================================================================ 6. travelling things
  const lanes = () =>
    path(`M${X0} ${YQ}H${X1}`, COL.grey, 4, 'stroke-dasharray="10 16" opacity=".35" stroke-linecap="butt"') +
    path(`M${X0} ${YR}H${X1}`, COL.grey, 4, 'stroke-dasharray="10 16" opacity=".35" stroke-linecap="butt"');

  // One request: a coral dashed line grows from the phone to the server with a packet at its tip; the key tag rides above it.
  const request = (t, r) => {
    if (t < r.a) return '';
    const k = P(t, r.a, r.d, ease.io2), fade = 1 - P(t, r.a + r.d + .25, .4);
    if (fade < .01) return '';
    let s = g(fade, reqPath.dashed(0, k, COL.coral, 8));
    const pk = (1 - P(t, r.a + r.d, .12)) * fade;
    if (pk > .01) s += g(pk, K.packet(reqPath, k, COL.coral, 14));
    if (r.tag) {
      // Why: the tag floats over the middle of the lane (clamped), so it never covers the phone or the server.
      const tw = CH.w + 20, cx = clamp(reqPath.at(k)[0], X0 + tw / 2 + 4, X1 - tw / 2 - 4);
      const ta = P(t, r.a, .2, ease.o3) * (1 - P(t, r.a + r.d - .02, .2)) * fade;
      s += g(ta, chip(cx, YQ - 54));
      if (r.lbl) s += g(ta, T(cx, YQ + 54, r.lbl, 40, COL.grey, { a: 'middle', w: 500 }));
    }
    return s;
  };

  // The lost reply: a white reply leaves the server, the line snaps inside the tunnel, a white cross lands on the break.
  const lostReply = t => {
    if (t < cReply) return '';
    const clear = 1 - P(t, cFix, .4);
    if (clear < .01) return '';
    const kk = P(t, cReply, cLost - cReply, ease.io2) * kSnap, snapped = t >= cLost;
    let s = '';
    if (!snapped) { s += repPath.dashed(0, kk, '#fff', 8); s += K.packet(repPath, kk, '#fff', 14); }
    else {
      const jit = 1 - P(t, cLost, .4, ease.o4);                          // the free end of the line springs back a little as it snaps
      s += repPath.dashed(0, kSnap - .02, '#fff', 8);
      s += path(`M${SNAP_X - 56} ${YR + 4 + 8 * jit}L${SNAP_X - 96} ${YR + 22 + 6 * jit}`, COL.grey, 8, 'opacity=".7"');
      const pop = P(t, cLost + .05, .3, ease.o4), cx = SNAP_X - 36, s2 = lerp(.5, 1, pop);
      s += g(pop, `<circle cx="${cx}" cy="${YR}" r="${(52 * s2).toFixed(1)}" fill="${C.page}" opacity=".9"/>` + cross(cx, YR, 24 * s2, '#fff', 10));
      s += T(cx, YR + 100, 'tunnel', 40, COL.grey, { a: 'middle', w: 600, op: P(t, cLost + .1, .3) });
    }
    return g(clear, s);
  };

  // A white reply chip that travels the reply lane back to the phone (the saved result, or the 409).
  const replyChip = (t, a, d, label, sub, col, ink) => {
    if (t < a) return '';
    const k = P(t, a, d, ease.io2), fade = 1 - P(t, a + d + .35, .4);
    if (fade < .01) return '';
    const [x] = repPath.at(k), w = W(label, 40, { w: 700, m: 1 }) + 40, cx = clamp(x, X0 + w / 2 + 6, X1 - w / 2 - 6);
    let s = repPath.dashed(0, k, col, 8);
    s += R(cx - w / 2, YR - 28, w, 56, 28, col) + T(cx, YR + 14, label, 40, ink, { a: 'middle', m: 1, w: 700 });
    if (sub) s += T(clamp(x, X0 + W(sub, 40, { w: 500 }) / 2 + 6, X1 - W(sub, 40, { w: 500 }) / 2 - 6), YR + 88, sub, 40, COL.grey, { a: 'middle', w: 500 });   // the caption is clamped on its own: it is wider than the chip
    return g(fade, s);
  };

  // A key chip travelling as an insert from the server down to the table: it sinks in (worked), or bounces off the badge (failed).
  // lane x, start time, arrival time, outcome 'in' | 'bounce'
  const insertChip = (t, x, a, b, outcome, label = true) => {
    if (t < a) return '';
    const k = P(t, a, b - a, ease.io2);
    if (outcome === 'in') {
      const y = lerp(YCH0, YCH_IN, k), fade = 1 - P(t, b - .02, .16);
      if (fade < .01) return '';
      return g(fade, (label ? T(x - CH.w / 2 - 14, y + 14, 'insert', 40, COL.label, { a: 'end', w: 600 }) : '') + chip(x, y));
    }
    const y = lerp(YCH0, YCH_HIT, k), up = P(t, b, .4, ease.o3), fade = 1 - P(t, b + .55, .35);
    if (fade < .01) return '';
    const yy = y - 54 * up, sx = 1 + .12 * Math.sin(clamp((t - b) / .2) * Math.PI);
    return g(fade, (label ? T(x - CH.w / 2 - 14, yy + 14, 'insert', 40, COL.label, { a: 'end', w: 600 }) : '') + `<g transform="translate(${x} ${yy.toFixed(1)}) scale(${sx.toFixed(3)}) translate(${-x} ${-yy.toFixed(1)})" opacity="${(1 - .6 * P(t, b + .05, .15)).toFixed(2)}">` + chip(x, yy) + `</g>`) +   // the chip dims under its white cross so the cross reads
      crossOn(x, yy, P(t, b + .05, .15) * fade);
  };

  // A ring that opens on the server when a request lands (coral for a request).
  const landing = (t, ta, col) => {
    const k = clamp((t - ta) / .6); if (k <= 0 || k >= 1) return '';
    return K.ring(SVC, (SV.y0 + SV.y1) / 2, lerp(150, 190, ease.o3(k)), col, 6, .6 * (1 - k));
  };

  // ================================================================ 7. the top line and the small line under it
  const TOPY = 374 + DY, SUBY = 448 + DY;   // a 120 px line's text box starts at its baseline minus 120, so y 254 here: inside the safe area
  const amount = t => {   // the running total in dollars: $0 -> $32 -> $64 (the ghost) -> back to $32 (the rewind)
    const up = 32 * seg(t, cThrough - .1, .45, ease.o3) + 32 * seg(t, arr[1], .35, ease.o3) - 32 * seg(t, cFix - .05, .55);
    return up;
  };
  // Why: a number and its word, measured, so a mixed-size line is centred as one.
  const duo = (y, parts) => {
    const GAP = 14, ps = parts.map(p => ({ ...p, s: p.s.trim() })), ws = ps.map(p => W(p.s, p.z, { w: p.w || 600, m: p.m }));
    let x = 540 - (ws.reduce((a, b) => a + b, 0) + GAP * (ps.length - 1)) / 2, s = '';
    ps.forEach((p, i) => { s += T(x, y, p.s, p.z, p.f || '#fff', { w: p.w || 600, m: p.m }); x += ws[i] + GAP; });
    return s;
  };
  // Why: a numbered step ("1 insert key") is the walk through the mechanism; the disc carries the number.
  const stepLine = (n, txt) => {
    const z = 88, tw = W(txt, z, { w: 600 }), d = 84, x0 = 540 - (d + 22 + tw) / 2;
    return `<circle cx="${x0 + d / 2}" cy="${TOPY - 30}" r="${d / 2}" fill="${COL.lilac}"/>` + T(x0 + d / 2, TOPY - 6, String(n), 64, COL.ink, { a: 'middle', m: 1, w: 700 }) + T(x0 + d + 22, TOPY, txt, z, '#fff', { w: 600 });
  };
  const MAIN = [
    { a: cTaps - .05, b: cIdem - .05, f: t => { const v = amount(t), over = v > 33, col = over ? COL.coral : v > .5 ? '#fff' : COL.grey; return duo(TOPY, [{ s: 'charged', z: 56, f: COL.grey, w: 500 }, { s: '$' + Math.round(v) + (t >= arr[1] + .1 && t < cFix ? '?' : ''), z: 120, m: 1, f: col }]); } },
    { a: cIdem - .05, b: cInserts - .2, f: () => duo(TOPY, [{ s: 'Idempotency key', z: 100 }]) },
    { a: cInserts - .2, b: cWorks - .1, f: () => stepLine(1, 'insert key') },
    { a: cWorks - .1, b: cFails - .15, f: () => stepLine(2, 'charge, save') },
    { a: cFails - .15, b: cOnly - .1, f: () => duo(TOPY, [{ s: 'Repeat', z: 112 }]) },
    { a: cOnly - .1, b: cFull - .15, f: t => duo(TOPY, [{ s: 'charged', z: 56, f: COL.grey, w: 500 }, { s: '$32', z: 120, m: 1 }]) },
  ];
  const tri = (x, y) => `<path d="M${x + 26} ${y - 22}L${x} ${y}L${x + 26} ${y + 22}Z" fill="${COL.grey}"/>`;
  const SUBS = [
    { a: cLost - .05, b: cRetries, s: 'the reply is lost' },
    { a: cRetries, b: cFix - .1, s: 'without a key', f: COL.grey },
    { a: cFix - .1, b: cIdem + .25, rewind: true },
    { a: cIdem + .25, b: cRandom - .1, s: 'charged $32' },
    { a: cRandom - .1, b: cSame - .05, s: 'one random key per tap' },
    { a: cSame - .05, b: cServer - .05, s: 'same key on every retry' },
    { a: cServer - .05, b: cWorks - .1, s: 'claim the key first' },
    { a: cWorks - .1, b: cFails - .15, s: 'insert works' },
    { a: cFails - .15, b: cSaved - .1, s: 'insert fails: key exists' },
    { a: cSaved - .1, b: cFirst - .05, s: 'saved: return it' },
    { a: cFirst - .05, b: cOnly - .1, s: 'running: wait and retry' },
    { a: cOnly - .1, b: cKeep - .1, s: 'two inserts, one key' },
    { a: cKeep - .1, b: cFull - .15, s: 'keys pruned after 24 h' },
  ];

  // ================================================================ 8. the picture
  S.draw((t, G) => {
    const end = P(t, cFull - .1, .45, ease.o4), ex = 1 - end * .9;        // the whole picture almost vanishes behind the end card (it starts at y 535, where the card's text must be)
    const hook = 1 - P(t, tHookOut, .4, ease.io2), pic = lerp(1, .45, hook);   // and sits back behind the hook
    let out = lanes();
    for (const r of REQ) out += request(t, r);
    out += lostReply(t);
    out += replyChip(t, cSaved, cReturn + .35 - cSaved, 'paid $32', '', '#fff', COL.ink);
    out += replyChip(t, cTell, Math.max(.9, cWait + .3 - cTell), '409', 'wait and retry', COL.grey, COL.ink);
    for (const a of arr.slice(0, 2)) out += landing(t, a, COL.coral);
    out += insertChip(t, XCH, cInserts - .05, cInserts + .45, 'in');
    out += insertChip(t, XCH, arr[5], arr[5] + .45, 'bounce');
    out += insertChip(t, XRA, cOnly + .05, cWin + .05, 'in', false);
    out += insertChip(t, XRB, cOnly + .05, cWin + .05, 'bounce', false);
    out += phone(t) + server(t) + table(t) + badge(t);
    // the top line, with a soft cross-fade between steps
    let top = '';
    for (const m of MAIN) { const a = win(t, m.a + .12, m.b, .12);   // the old line fades out before the next fades in, so two big lines never overlap
       if (a > .01) top += g(a, m.f(t), { dy: (1 - Math.min(1, seg(t, m.a, .25, ease.o3))) * 14 }); }
    for (const sb of SUBS) {
      const a = win(t, sb.a + .1, sb.b, .1); if (a < .01) continue;
      if (sb.rewind) top += g(a, tri(398, SUBY - 16) + tri(432, SUBY - 16) + T(486, SUBY, 'rewind', 50, COL.grey, { w: 600 }));
      else top += g(a, T(540, SUBY, sb.s, 50, COL.grey, { a: 'middle', w: 500 }));
    }
    return g(ex, g(pic, out) + g(1 - hook, top));
  });
  S.panel('phone + server + amount', tHookOut, cIdem);
  S.panel('phone + server + key', cIdem, cInserts);
  S.panel('phone + server + keys table', cInserts, cFull);

  // ================================================================ 9. the end card: wordmark, address, topic, link in bio, the picture dimmed behind
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  S.mk(mark(64, 56), `left:0;width:1080px;top:${520 + DY}px;display:flex;justify-content:center;align-items:center;gap:20px`, endG);
  const url = S.mk('<span class="u">tech</span><span class="u">.katta</span><span class="u">.cc</span>', `left:0;width:1080px;top:${600 + DY}px;text-align:center;white-space:nowrap;font:600 150px/1 var(--sans);letter-spacing:-.05em`, endG);
  const uparts = [...url.querySelectorAll('.u')], uat = [cTech, cKatta, cCC];
  { const fullW = uparts.reduce((a, p) => a + p.getBoundingClientRect().width, 0); if (fullW > 940) url.style.fontSize = Math.floor(150 * 940 / fullW) + 'px'; }   // the address always fits 940 px
  const topic = S.mk('<div style="font:600 84px/1.1 var(--sans);letter-spacing:-.03em">Idempotency</div>', `left:0;width:1080px;top:${800 + DY}px;text-align:center`, endG);
  const bio = S.mk(`<span style="display:inline-flex;align-items:center;padding:16px 46px 18px;border-radius:999px;background:var(--light);color:var(--light-ink);font:700 54px/1 var(--mono)">link in bio</span>`, `left:0;width:1080px;top:${940 + DY}px;text-align:center`, endG);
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

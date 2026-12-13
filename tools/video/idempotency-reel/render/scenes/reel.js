/* The reel, one scene. Every time in it is a word cue from audio/reel.words.json, so the picture follows the voice.
   One picture stays from the first frame to the last: Sofia's phone (a Pay $32.00 button) on the left, the payment
   server on the right, a request lane and a reply lane between them, and a big running total above. The reply is lost
   in a tunnel, the retry charges her twice ($64), then the same trip is replayed with a key ("key 7f3a") that the
   server stores in a small table, so the repeat gets the saved reply and the total stays $32.
   The globe of the template engine is not used (its opacity is 0 for the whole reel). */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE, COVER } = S, { C, T, R, g, path, tag, cross, W } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt), endOf = (p, o = 0) => S.endOf(p, o);

  // ================================================================ the cues (one per beat, plus a few inside a beat)
  const cSofia = cue('Sofia'), cPay1 = cue('Pay', 1), cUber = cue('Uber');
  const cPayment = cue('payment'), cGoes = cue('goes'), cBut = cue('but'), cLost = cue('lost'), cTunnel = cue('tunnel');
  const cTries = cue('tries'), cSecond = cue('second'), cSo = cue('So');
  const cSends = cue('sends'), cKey0 = cue('key', 0), cThe2 = cue('The server');
  const cKey1 = cue('key', 1), cResult0 = cue('result', 0), cSame = cue('Same'), cKey2 = cue('key', 2);
  const cReturns = cue('returns'), cResult1 = cue('result', 1), cNo = cue('No');
  const cRetry = cue('Retry'), cOne0 = cue('one', 0), cKey3 = cue('key', 3), cOne1 = cue('one', 1), cCharge2 = cue('charge', 2);
  const cFull = cue('The full lesson'), cTech = cue('tech'), cKatta = cue('katta'), cCC = cue('cc');
  const tHookOut = cSofia - .2;

  // Why: the engine's globe is part of the template; this reel has none, so it is switched off for the whole timeline.
  GLOBE.key(0, { op: 0 });
  // Why: the hook is its own caption, so the pill starts with the first word after it.
  S.capFrom = cSofia;

  // ================================================================ numbers and geometry (one place, so every part of the picture agrees)
  const DY = COVER ? 60 : 0;                        // the cover is cropped from y 285, so the whole picture sits 60 px lower there
  const BODY = C.land, DEEP = C.sea2;               // the globe palette: periwinkle shapes (#7E86B8) on deep indigo (#181B2C), no pastel part colours
  const PH = { x0: 60, x1: 360, y0: 740 + DY, y1: 1200 + DY };      // Sofia's phone
  const SV = { x0: 730, x1: 1010, y0: 740 + DY, y1: 1030 + DY };    // the payment server
  const X0 = 378, X1 = 708;                                         // the lanes run from the phone's edge to the server's edge
  const YQ = 850 + DY, YR = 960 + DY;                               // request lane (to the server) and reply lane (back)
  const SNAP_X = 575;                                               // where the reply is lost, inside the "tunnel"
  const TB = { x: 580, y: 1112 + DY, w: 440, h: 150 };              // the server's table of saved keys
  const KEY = 'key 7f3a';                                           // the idempotency key the app sends (the table row below saves it with its result)
  const seg = (t, a, d, f = ease.io2) => P(t, a, d, f);

  // reqPath / repPath: straight lanes; K.Path gives the dashed line and the packet position for any progress k
  const reqPath = K.Path([[X0, YQ], [X1, YQ]]), repPath = K.Path([[X1, YR], [X0, YR]]);
  const kSnap = (X1 - SNAP_X) / (X1 - X0);          // how far along the reply lane the line is when it snaps

  // The trips: [start, duration] of each request and reply, all cued to words.
  const REQ = [
    { a: cPay1, d: 1.9, tag: null },                // Sofia taps Pay: the first request, no key
    { a: cTries, d: 1.6, tag: null },               // her app tries again: the same request, still no key
    { a: cSends, d: 1.5, tag: cKey0 },              // the app sends a unique key with the payment
    { a: cSame, d: 1.3, tag: cKey2 },               // the same key again
  ];
  const arrive = REQ.map(r => r.a + r.d);

  // ---- progress of each stage, as pure functions of t
  // Why: every drawn part reads these, so the number, the ticks and the table cannot disagree about where the story is.
  const stage = t => ({
    charge1: seg(t, cGoes, .5, ease.o3),                           // 0 -> $32 when "goes through" is said
    charge2: seg(t, cSecond, .45, ease.o3),                        // $32 -> $64 at "second ... charge"
    rewind: seg(t, cSo, .7),                                       // $64 -> $32 at "So the app sends a key"
    end: P(t, cFull - .1, .45, ease.o4),
  });
  const total = st => {                                            // the running total in dollars
    const up = 32 * st.charge1 + 32 * st.charge2;
    return up - 32 * st.rewind;
  };

  // ================================================================ 1. the hook (frame 1 already shows it, no caption)
  // the wordmark: a light square with a K and the name; the same on the hook and on the end card
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  const hookG = S.mk('', 'inset:0');
  S.mk(mark(66, 50), `left:0;width:1080px;top:${270 + DY}px;display:flex;justify-content:center;align-items:center;gap:20px`, hookG);
  const hookT = S.mk('<div style="font:600 100px/1.06 var(--sans);letter-spacing:-.04em">Tap Pay once,<br>get charged<br>twice?</div>', `left:0;width:1080px;top:${375 + DY}px;text-align:center`, hookG);
  S.each(t => {
    // Why: frame 1 is already readable at full size; the slow settle only keeps it alive until the story starts.
    const k = P(t, 0, 1.5, ease.o3), ex = P(t, tHookOut, .4, ease.io2);
    hookT.style.transform = `scale(${lerp(1.04, 1, k)})`;
    hookG.style.opacity = (1 - ex).toFixed(3); hookG.style.visibility = ex > .995 ? 'hidden' : 'visible';
    hookG.style.transform = `translateY(${(-ex * 40).toFixed(1)}px)`;
  });
  S.panel('hook text + phone and server', 0, tHookOut + .4);

  // ================================================================ 2. the central picture (SVG, redrawn each frame from the stage functions)

  // Why: a phone with a lilac Pay button is the one thing the viewer must recognise at once; the button is also the
  // only part of it that changes (pressed at the tap, "Done" when the saved reply arrives).
  const phone = t => {
    const press = Math.sin(clamp((t - cPay1) / .35) * Math.PI);          // a quick dip when she taps
    const done = P(t, cResult1, .3, ease.o3) * (t >= cResult1 ? 1 : 0);  // the saved reply has arrived
    const bx = PH.x0 + 30, bw = PH.x1 - PH.x0 - 60, by = PH.y1 - 150, bh = 84, bcx = (PH.x0 + PH.x1) / 2;
    const sc = 1 - .06 * press;
    let s = R(PH.x0, PH.y0, PH.x1 - PH.x0, PH.y1 - PH.y0, 48, BODY);
    s += R(PH.x0 + 16, PH.y0 + 40, PH.x1 - PH.x0 - 32, PH.y1 - PH.y0 - 70, 30, DEEP);       // the screen
    s += R(bcx - 36, PH.y0 + 14, 72, 12, 6, DEEP);                                           // the speaker slot
    s += T(bcx, PH.y0 + 135, 'Uber Eats', 42, C.ink2, { a: 'middle', w: 600 });
    const btn = `<g transform="translate(${bcx} ${by + bh / 2}) scale(${sc.toFixed(3)}) translate(${-bcx} ${-(by + bh / 2)})">` +
      R(bx, by, bw, bh, 42, C.lb) +
      R(bx, by, bw, bh, 42, '#fff', `opacity="${done.toFixed(3)}"`) +
      T(bcx, by + 56, 'Pay $32.00', 42, C.lightInk, { a: 'middle', w: 700, op: clamp(1 - done * 2) }) +   // the two labels fade one after the other, never overlapping
      
      T(bcx, by + 56, 'Done', 42, C.lightInk, { a: 'middle', w: 700, op: clamp(done * 2 - 1) }) + `</g>`;
    s += btn;
    s += T(bcx, PH.y1 + 58, "Sofia's phone", 42, C.ink2, { a: 'middle', w: 600 });
    return s;
  };

  // Why: three slots with small lights read as "a server"; a light shows the moment a request arrives (white if it is
  // handled well, coral for the double charge), so the viewer sees where each request lands.
  const server = (t) => {
    const w = SV.x1 - SV.x0;
    let s = R(SV.x0, SV.y0, w, SV.y1 - SV.y0, 36, BODY);
    for (let i = 0; i < 3; i++) {
      const y = SV.y0 + 28 + i * 90;
      s += R(SV.x0 + 24, y, w - 48, 64, 18, DEEP);
      // which request each light answers: slot 1 the first charge, slot 2 the second (coral), slot 3 the keyed request and its repeat
      const hits = i === 0 ? [[arrive[0], '#fff']] : i === 1 ? [[arrive[1], C.req]] : [[arrive[2], '#fff'], [arrive[3], '#fff']];
      let col = C.wait, op = .45;
      for (const [ta, c] of hits) { const k = clamp((t - ta) / .12) * (1 - clamp((t - ta - .8) / .5)); if (k > .01) { col = c; op = lerp(.45, 1, k); } }
      s += `<circle cx="${SV.x1 - 54}" cy="${y + 32}" r="11" fill="${col}" opacity="${op.toFixed(2)}"/>`;
      s += R(SV.x0 + 44, y + 27, 90, 10, 5, BODY, 'opacity=".55"');
    }
    s += T((SV.x0 + SV.x1) / 2, SV.y1 + 52, 'Payment server', 40, C.ink2, { a: 'middle', w: 600 });
    return s;
  };

  // Why: the table is where "the server saves the key with the result" becomes visible; each half of the row lands on its word.
  const table = t => {
    const a = P(t, cThe2, .4, ease.o4);
    if (a < .01) return '';
    const kA = P(t, cKey1, .25, ease.o3), rA = P(t, cResult0, .3, ease.o3);
    const hitA = P(t, arrive[3], .15) * (1 - P(t, cResult1 + .8, .4));    // the repeat finds its row: a white outline
    let s = R(TB.x, TB.y, TB.w, TB.h, 28, BODY) + R(TB.x + 10, TB.y + 10, TB.w - 20, TB.h - 20, 20, DEEP);
    s += T(TB.x + 32, TB.y + 62, 'saved keys', 40, C.ink3, { a: 'start', w: 600 });
    // the row is typed in two parts: the key first, then the result it belongs to
    const x0 = TB.x + 32, yy = TB.y + 122;
    s += `<text x="${x0}" y="${yy}" font-size="40" class="m" font-weight="600" fill="${C.lb}" opacity="${kA.toFixed(2)}">7f3a</text>`;
    s += `<text x="${x0 + 4 * 24 + 24}" y="${yy}" font-size="40" class="m" font-weight="600" fill="#fff" opacity="${rA.toFixed(2)}">-&gt; paid $32</text>`;
    if (hitA > .01) s += R(TB.x + 18, TB.y + 76, TB.w - 36, 62, 14, 'none', `stroke="#fff" stroke-width="4" opacity="${hitA.toFixed(2)}"`);
    return g(a, s, { dy: (1 - a) * 18 });
  };

  // The lane lines: faint grey dashes, so the road is always visible and the packets are the only things that move.
  const lanes = () =>
    path(`M${X0} ${YQ}H${X1}`, C.wait, 4, 'stroke-dasharray="10 16" opacity=".35" stroke-linecap="butt"') +
    path(`M${X0} ${YR}H${X1}`, C.wait, 4, 'stroke-dasharray="10 16" opacity=".35" stroke-linecap="butt"');

  // One request: a coral dashed line grows from the phone to the server with a packet at its tip; the key tag rides above it.
  const request = (t, r) => {
    if (t < r.a) return '';
    const k = P(t, r.a, r.d, ease.io2), fade = 1 - P(t, r.a + r.d + .3, .45);
    if (fade < .01) return '';
    let s = g(fade, reqPath.dashed(0, k, C.req, 8));
    const pk = (1 - P(t, r.a + r.d, .12)) * fade;
    if (pk > .01) s += g(pk, K.packet(reqPath, k, C.req, 14));
    if (r.tag !== null && t >= r.tag - .05) {
      // Why: the tag floats over the middle of the lane (clamped), so it never covers the phone or the server.
      const tw = W(KEY, 40, { w: 600, m: 1 }) + 44, cx = clamp(reqPath.at(k)[0], X0 + tw / 2 + 8, X1 - tw / 2 - 8);
      const ta = P(t, r.tag, .25, ease.o3) * (1 - P(t, r.a + r.d - .08, .22)) * fade;
      s += g(ta, tag(cx, YQ - 98, KEY, C.lb, C.lightInk, 40, { mid: true, m: 1 }));
    }
    return s;
  };

  // The lost reply: a white reply leaves the server, the line snaps inside the tunnel, a white cross lands on the break.
  // It stays until the rewind. A failure is a snapped line plus a white cross (no red).
  const lostReply = t => {
    if (t < cBut) return '';
    const clear = 1 - P(t, cSo, .4);
    if (clear < .01) return '';
    const kk = P(t, cBut, cLost - cBut, ease.io2) * kSnap, snapped = t >= cLost;
    let s = '';
    if (!snapped) { s += repPath.dashed(0, kk, '#fff', 8); s += K.packet(repPath, kk, '#fff', 14); }
    else {
      const jit = 1 - P(t, cLost, .4, ease.o4);                          // the free end of the line springs back a little as it snaps
      s += repPath.dashed(0, kSnap - .02, '#fff', 8);
      s += path(`M${SNAP_X - 56} ${YR + 4 + 8 * jit}L${SNAP_X - 96} ${YR + 22 + 6 * jit}`, C.wait, 8, 'opacity=".7"');
      const pop = P(t, cLost + .1, .3, ease.o4), cx = SNAP_X - 36, s2 = lerp(.5, 1, pop);
      s += g(pop, `<circle cx="${cx}" cy="${YR}" r="${(52 * s2).toFixed(1)}" fill="${C.page}" opacity=".9"/>` + cross(cx, YR, 24 * s2, '#fff', 10));
      s += T(cx, YR + 112, 'tunnel', 40, C.ink3, { a: 'middle', w: 600, op: P(t, cTunnel - .1, .3) });
    }
    return g(clear, s);
  };

  // The saved reply: a white reply goes the whole way back to the phone, and arrives.
  const savedReply = t => {
    if (t < cReturns) return '';
    const d = cResult1 - cReturns, k = P(t, cReturns, d, ease.io2), fade = 1 - P(t, cResult1 + .5, .5);
    if (fade < .01) return '';
    let s = repPath.dashed(0, k, '#fff', 8);
    const pk = 1 - P(t, cResult1, .12);
    if (pk > .01) s += g(pk, K.packet(repPath, k, '#fff', 14));
    return g(fade, s);
  };

  // A ring that opens on the server when a request lands (white if fine, coral for the double charge).
  const landing = (t, ta, col) => {
    const k = clamp((t - ta) / .7); if (k <= 0 || k >= 1) return '';
    return K.ring((SV.x0 + SV.x1) / 2, (SV.y0 + SV.y1) / 2, lerp(130, 170, ease.o3(k)), col, 6, .7 * (1 - k));
  };

  // ---- the big running total above the picture: "charged $32", then "$64" in coral, then back to "$32"
  const totalBlock = (t, st) => {
    const a = P(t, cSofia, .3) * (1 - P(t, cRetry - .55, .35)) * (1 - st.end);
    if (a < .01) return '';
    const v = total(st), over = v > 33, charged = v > .5;
    // Why: coral only marks the problem (the double charge); grey while nothing is charged; white is the good state.
    const col = over ? C.req : charged ? '#fff' : C.ink3;
    const pulse = Math.sin(clamp((t - cNo) / .5) * Math.PI) * (t >= cNo ? 1 : 0);   // "No new charge": the total holds and gives one small pulse
    const pop = Math.max(Math.sin(clamp((t - cGoes) / .5) * Math.PI), Math.sin(clamp((t - cSecond) / .5) * Math.PI)) * .05;
    const sc = 1 + pop + .04 * pulse;
    let s = T(540, 380 + DY, 'charged', 48, C.ink3, { a: 'middle', w: 500 });
    s += `<g transform="translate(540 ${540 + DY}) scale(${sc.toFixed(3)}) translate(-540 ${-(540 + DY)})">` + T(540, 540 + DY, '$' + Math.round(v), 190, col, { a: 'middle', w: 600, m: 1 }) + `</g>`;
    // ticks: one white tick for the first charge, a second coral one for the double charge (it goes away with the rewind)
    const tick = (cx, f) => path(`M${cx - 24} ${492 + DY}L${cx - 6} ${512 + DY}L${cx + 26} ${470 + DY}`, f, 13);
    s += g(P(t, cGoes + .15, .25), tick(790, '#fff'));
    s += g(P(t, cSecond + .1, .25) * (1 - P(t, cSo, .3)), tick(870, C.req));
    // rewind marker: two left-pointing triangles and the word, only while the total scrubs back
    const rw = P(t, cSo - .05, .2) * (1 - P(t, cSo + .75, .3));
    if (rw > .01) {
      const tri = x => `<path d="M${x + 30} ${603 + DY}L${x} ${623 + DY}L${x + 30} ${643 + DY}Z" fill="${C.ink3}"/>`;
      s += g(rw, tri(398) + tri(436) + T(490, 640 + DY, 'rewind', 44, C.ink3, { a: 'start', w: 600 }));
    }
    return g(a, s);
  };

  S.draw((t, G) => {
    const st = stage(t), ex = 1 - st.end * .7;       // the whole picture dims behind the end card
    let out = '';
    out += lanes();
    for (const r of REQ) out += request(t, r);
    out += lostReply(t) + savedReply(t);
    out += landing(t, arrive[0], '#fff') + landing(t, arrive[1], C.req) + landing(t, arrive[2], '#fff') + landing(t, arrive[3], '#fff');
    out += phone(t) + server(t) + table(t);
    out += totalBlock(t, st);
    // ---- the honesty line: the example is imagined, so say so once Uber Eats is named
    const noteA = P(t, cUber - .1, .4) * (1 - P(t, cFull - .15, .3));
    out += g(noteA, T(540, 1466 + DY, "Our own estimates, not Uber's.", 40, C.ink3, { a: 'middle', w: 500 }));
    return g(ex, out);
  });
  S.panel('phone + server + running total', tHookOut, cRetry);
  S.panel('phone + server (payoff)', cRetry, cFull);

  // ================================================================ 3. the payoff line, lit word by word
  const lineEl = S.mk(`<div style="font:600 100px/1.06 var(--sans);letter-spacing:-.04em;text-align:center"><span class="w">One</span> <span class="w">key,</span><br><span class="w">one</span> <span class="w">charge.</span></div>`, `left:0;width:1080px;top:${340 + DY}px`);
  const ws = [...lineEl.querySelectorAll('.w')], wAt = [cOne0, cKey3, cOne1, cCharge2];
  S.each(t => {
    const a = P(t, cRetry - .05, .4), ex = 1 - P(t, cFull - .15, .35);
    lineEl.style.opacity = (a * ex).toFixed(3); lineEl.style.visibility = a * ex < .004 ? 'hidden' : 'visible';
    lineEl.style.transform = `translateY(${((1 - a) * 24).toFixed(1)}px)`;
    ws.forEach((w, i) => { const k = P(t, wAt[i] - .05, .2, ease.o3); w.style.color = `rgba(255,255,255,${lerp(.3, 1, k).toFixed(3)})`; });
  });
  S.panel('payoff line + picture', cRetry, cFull);

  // ================================================================ 4. the end card: wordmark, address, topic, link in bio, the picture dimmed behind
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  S.mk(mark(64, 56), 'left:0;width:1080px;top:252px;display:flex;justify-content:center;align-items:center;gap:20px', endG);
  const url = S.mk('<span class="u">tech</span><span class="u">.katta</span><span class="u">.cc</span>', 'left:0;width:1080px;top:318px;text-align:center;white-space:nowrap;font:600 150px/1 var(--sans);letter-spacing:-.05em', endG);
  const uparts = [...url.querySelectorAll('.u')], uat = [cTech, cKatta, cCC];
  { const fullW = uparts.reduce((a, p) => a + p.getBoundingClientRect().width, 0); if (fullW > 940) url.style.fontSize = Math.floor(150 * 940 / fullW) + 'px'; }   // the address always fits 940 px
  const topic = S.mk('<div style="font:600 84px/1.1 var(--sans);letter-spacing:-.03em">Idempotency</div>', 'left:0;width:1080px;top:490px;text-align:center', endG);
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

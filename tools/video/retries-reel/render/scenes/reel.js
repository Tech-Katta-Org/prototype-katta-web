/* The reel, one scene. Every time in it is a word cue from audio/reel.words.json, so the picture follows the voice.
   One picture stays from the first frame to the last: many small phones above one server box with a load gauge.
   The phones send requests (coral dots), the service slows down, every phone retries twice at once, the load triples
   and the service falls over; then a timeline strip shows the waits (1 s, 2 s, 4 s) with jitter and a limit of three
   retries, the service recovers and the load settles back near 20,000. The globe of the template engine is not used
   (its opacity is 0 for the whole reel). The numbers are our own estimates for an imagined example, not Uber's. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE, COVER } = S, { C, T, R, g, path, tag, cross, ring } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt), endOf = (p, o = 0) => S.endOf(p, o);

  // ================================================================ the cues (one per beat, plus a few inside a beat)
  const cEight = cue('Eight'), cUber = cue('Uber'), cSlows = cue('slows'), cTime = cue('time out');
  const cRetries = cue('retries twice'), cNow = cue('Now'), cSixty = cue('sixty thousand'), eSixty = endOf('sixty thousand');
  const cFalls = cue('falls'), cSo = cue('So wait'), cOne = cue('one second'), cTwo = cue('two'), cFour = cue('four');
  const cJitter = cue('jitter'), cAnd = cue('And give up'), cThree = cue('three');
  const cGive = cue('Give a struggling'), cStrug = cue('struggling'), cRoom = cue('room'), cNot = cue('not'), cMore = cue('more'), cWork = cue('work');
  const cFull = cue('The full lesson'), cTech = cue('tech'), cKatta = cue('katta'), cCC = cue('cc');
  const tHookOut = cEight - .2;

  // Why: the engine's globe is part of the template; this reel has none, so it is switched off for the whole timeline.
  GLOBE.key(0, { op: 0 });
  // Why: the hook is its own caption, so the pill starts with the first word after it.
  S.capFrom = cEight;

  // ================================================================ numbers and geometry (one place, so every part of the picture agrees)
  const DY = COVER ? 60 : 0;                        // the cover is cropped from y 285, so the whole picture sits 60 px lower there
  const BASE = 20000, CAP_OK = 40000, CAP_SLOW = 22000;   // requests per second: the normal load, what the service handles when well and when slow (our own estimates)
  const BX0 = 290, BX1 = 790, BY0 = 990 + DY, BY1 = 1275 + DY, BCY = (BY0 + BY1) / 2;   // the server box
  const GX0 = 340, GX1 = 740, GY0 = 1182 + DY, GY1 = 1236 + DY;                          // the load gauge (a track inside the box's dark screen)
  const AXY = 900 + DY;                             // the timeline strip's axis, between the phones and the box
  const TK = [100, 222.9, 468.6, 960];              // x of the first failure and of retry 1, 2, 3: gaps 1 : 2 : 4 (waits of 1 s, 2 s, 4 s)
  const DEEP = C.sea2, BODY = C.land;               // the globe palette: periwinkle shapes (#7E86B8) on deep indigo (#181B2C), no pastel part colours
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');   // 20000 -> "20,000", the same figures as the captions
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };   // fixed pseudo-random: the same frame every render, so the video is repeatable
  const seg = (t, a, d, f = ease.io2) => P(t, a, d, f);

  // the phones: two staggered rows of small shapes, each one an app that sends requests (an imagined crowd, not a count)
  const PH = [];
  for (let i = 0; i < 10; i++) PH.push({ x: 126 + 92 * i, y: 680 + DY });
  for (let i = 0; i < 9; i++) PH.push({ x: 172 + 92 * i, y: 732 + DY });
  const TY = BY0 - 6;                               // where the request dots land: the top edge of the box
  const tx = x => 540 + (x - 540) * .42;            // the streams funnel toward the middle of the box top

  // ---- the state of the story as pure functions of t
  // Why: every drawn part reads these, so the number, the gauge, the box and the dots cannot disagree about where the story is.
  const state = t => {
    // requests per second reaching the service: counts up to 20,000, then to 60,000 with the retries, then glides back as apps wait
    const up = BASE * P(t, cUber, .9, ease.o3) + 2 * BASE * P(t, cRetries, eSixty - cRetries + .1, ease.io2);
    const load = lerp(up, BASE, P(t, cSo, cJitter + .5 - cSo, ease.io2));
    // what the service can handle: drops when it slows down, comes back when the load has eased
    const cap = CAP_OK - (CAP_OK - CAP_SLOW) * P(t, cSlows, .5) + (CAP_OK - CAP_SLOW) * P(t, cFour, .3);
    const dead = P(t, cFalls, .3, ease.o3) * (1 - P(t, cFour, .4, ease.o3));
    const rec = P(t, cFour, .5, ease.o3);           // the white "recovered" look
    return { load, cap, dead, rec, raw: load / cap };
  };

  // ================================================================ 1. the hook (frame 1 already shows it, no caption)
  // the wordmark: a light square with a K and the name; the same on the hook and on the end card
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  const hookG = S.mk('', 'inset:0');
  S.mk(mark(66, 50), `left:0;width:1080px;top:${272 + DY}px;display:flex;justify-content:center;align-items:center;gap:20px`, hookG);
  const hookT = S.mk('<div style="font:600 96px/1.03 var(--sans);letter-spacing:-.04em">Retries can turn<br>a slow server into<br>a dead one.</div>', `left:0;width:1080px;top:${346 + DY}px;text-align:center`, hookG);
  S.each(t => {
    // Why: frame 1 is already readable at full size; the slow settle only keeps it alive until the story starts.
    const k = P(t, 0, 1.5, ease.o3), ex = P(t, tHookOut, .4, ease.io2);
    hookT.style.transform = `scale(${lerp(1.04, 1, k)})`;
    hookG.style.opacity = (1 - ex).toFixed(3); hookG.style.visibility = ex > .995 ? 'hidden' : 'visible';
    hookG.style.transform = `translateY(${(-ex * 40).toFixed(1)}px)`;
  });
  S.panel('hook text + resting server', 0, tHookOut + .4);

  // ================================================================ 2. the central picture (SVG, redrawn each frame from the state)
  // Why: one small shape drawn many times reads as "a crowd of apps" at once.
  const phone = (x, y, op) => `<g opacity="${op.toFixed(3)}">` + R(x - 14, y - 20, 28, 40, 7, BODY) + R(x - 10, y - 15, 20, 26, 3, DEEP) + '</g>';
  // Why: a dot is the request in transit; coral because coral is only ever the moving request (or the problem).
  const reqDot = (x, y, r, op) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${C.req}" opacity="${op.toFixed(3)}"/>`;

  S.draw((t, G) => {
    const st = state(t), ex = 1 - P(t, cFull - .1, .45, ease.o4) * .7;   // the whole picture dims behind the end card
    const picA = 1;                                                       // the picture is there from frame 1 (resting), under the hook
    // the streams: lane 0 is the normal request of every phone; lanes 1 and 2 are the two retries that fire at once
    const a0 = P(t, cUber + .2, .3, ease.lin) * (1 - P(t, cSo - .1, .3, ease.lin)) + P(t, cGive, .5, ease.lin);
    const a12 = P(t, cRetries, .12, ease.lin) * (1 - P(t, cSo - .1, .3, ease.lin));
    const tl = P(t, cSo + .2, .4) * (1 - P(t, cGive - .1, .4));            // the timeline strip's opacity
    const phOp = 1 - .65 * P(t, cSo, .4) * (1 - P(t, cGive, .5));          // the phones dim while they wait, light up again at the payoff
    let out = '';

    // ---- the phones
    for (const p of PH) out += phone(p.x, p.y, phOp);

    // ---- request dots: each phone drops a coral dot toward the box; the retries start together, in step (they all fire at the same moment)
    let dots = '';
    const CYC = .9;                                  // seconds one dot takes from phone to box: slow enough to follow with the eye
    PH.forEach((p, i) => {
      const x1 = tx(p.x);
      if (a0 > .01) {
        const u = (t / CYC + rnd(i)) % 1, k = u < .88 ? 1 : (1 - u) / .12;
        dots += reqDot(lerp(p.x, x1, u), lerp(p.y + 22, TY, u), 8, a0 * k);
      }
      if (a12 > .01 && t >= cRetries) {
        const u = ((t - cRetries) / CYC) % 1, k = u < .88 ? 1 : (1 - u) / .12;
        dots += reqDot(lerp(p.x - 16, x1 - 8, u), lerp(p.y + 22, TY, u), 8, a12 * k) + reqDot(lerp(p.x + 16, x1 + 8, u), lerp(p.y + 22, TY, u), 8, a12 * k);
      }
      // a coral ripple around each phone at the moment it retries, so "every app, at once" is visible
      for (let r = 0; r < 2; r++) {
        const k = clamp((t - cRetries - r * .14) / .55);
        if (k > 0 && k < 1) dots += ring(p.x, p.y, 24 + 38 * ease.o3(k), C.req, 4, (1 - k) * phOp);
      }
    });
    out += dots;

    // ---- the server box: periwinkle frame with a dark screen; it shudders under 60,000 and dims when it is down
    const shake = P(t, cNow, cFalls - cNow, ease.lin) * (1 - st.dead), dx = Math.sin(t * 70) * 3.4 * shake;
    const boxOp = 1 - .5 * st.dead;
    let box = R(BX0, BY0, BX1 - BX0, BY1 - BY0, 30, BODY) + R(BX0 + 20, BY0 + 20, BX1 - BX0 - 40, BY1 - BY0 - 40, 18, DEEP);
    // Why: the labels fade while the service is down, so the white cross reads cleanly on the box instead of cutting through words.
    const lo = 1 - .75 * st.dead;
    box += T(540, BY0 + 72, 'Uber Eats', 40, C.ink3, { a: 'middle', w: 500, op: lo }) + T(540, BY0 + 120, 'restaurant service', 44, C.ink2, { a: 'middle', w: 600, op: lo });
    box += T(GX0, GY0 - 16, 'load', 40, C.ink3, { a: 'start', w: 500, op: lo });
    // the gauge: white while the service copes, coral once the load nears what it can handle (or when it is over)
    const fill = clamp(st.raw) * (1 - st.dead), hot = st.raw > .8 && st.dead < .5;
    box += R(GX0, GY0, GX1 - GX0, GY1 - GY0, 14, C.sunken);
    if (fill > .004) box += R(GX0, GY0, Math.max((GX1 - GX0) * fill, 24), GY1 - GY0, 14, hot ? C.req : '#fff');
    // recovered: a white outline around the frame (white is the good state)
    if (st.rec > .004) box += `<rect x="${BX0 - 8}" y="${BY0 - 8}" width="${BX1 - BX0 + 16}" height="${BY1 - BY0 + 16}" rx="36" fill="none" stroke="#fff" stroke-width="6" opacity="${st.rec.toFixed(3)}"/>`;
    out += g(boxOp * picA, `<g transform="translate(${dx.toFixed(2)} 0)">${box}</g>`);

    // ---- the cable: it joins the box to the wall; it snaps when the service falls over and joins again when it recovers
    const gap = 34 * st.dead, tilt = 14 * st.dead, bx = 215, cc = st.dead > .3 ? C.req : st.rec > .5 ? '#fff' : BODY;
    out += g(picA, path(`M${BX0} ${BCY}L${(bx + gap).toFixed(1)} ${(BCY + tilt).toFixed(1)}`, cc, 10) + path(`M150 ${BCY}L${(bx - gap).toFixed(1)} ${(BCY - tilt).toFixed(1)}`, cc, 10) + R(100, BCY - 30, 52, 60, 12, BODY));

    // ---- the clock: a "timeout" sign beside the box while requests are timing out
    const clA = P(t, cTime - .05, .3) * (1 - P(t, cSo - .2, .3));
    if (clA > .01) {
      const cx = 915, cy = BCY - 40, a = (t - cTime) * 2.6;
      out += g(clA, ring(cx, cy, 44, C.req, 7) + path(`M${cx} ${cy}L${cx} ${cy - 24}`, C.req, 6) + path(`M${cx} ${cy}L${(cx + Math.sin(a) * 30).toFixed(1)} ${(cy - Math.cos(a) * 30).toFixed(1)}`, C.req, 6) + `<circle cx="${cx}" cy="${cy}" r="6" fill="${C.req}"/>` + T(cx, cy + 100, 'timeout', 40, C.req, { a: 'middle', w: 600 }), { dy: (1 - clA) * 14 });
    }

    // ---- the white cross: a failure is a snapped line (the cable) plus a white cross, on a dark disc so it reads on the box
    if (st.dead > .01) out += g(st.dead, `<circle cx="540" cy="${BCY}" r="${(66 * lerp(.5, 1, st.dead)).toFixed(1)}" fill="${C.page}" opacity=".9"/>` + cross(540, BCY, 30 * lerp(.5, 1, st.dead), '#fff', 12));

    // ---- the timeline strip: waits of 1 s, 2 s, 4 s, retries scattered by jitter inside each gap, a stop after three
    if (tl > .01) {
      let s = '';
      const GC = [cOne, cTwo, cFour], GD = [.6, .7, .9], LAB = ['wait 1 s', '2 s', '4 s'];
      s += ring(TK[0], AXY, 15, C.req, 6);                                          // the first request that failed
      for (let i = 0; i < 3; i++) {
        const k = P(t, GC[i], GD[i], ease.o3), x0 = TK[i] + 14, x1 = lerp(x0, TK[i + 1] - 14, k);
        if (k > .01) s += R(x0, AXY - 9, Math.max(x1 - x0, 0), 18, 9, BODY);        // the gap grows to its length: it doubles each time
        const lx = i === 0 ? 70 : (TK[i] + TK[i + 1]) / 2;
        s += T(lx, AXY + 64, LAB[i], 40, C.ink2, { a: i === 0 ? 'start' : 'middle', w: 600, m: 1, op: P(t, GC[i] + .15, .3) });
        // the retries of seven apps: stacked on one tick (all together), then scattered across the gap by jitter
        for (let j = 0; j < 7; j++) {
          const arr = GC[i] + GD[i] * .85 + j * .035, a = P(t, arr, .2, ease.o3), sc = P(t, cJitter + j * .06 + i * .04, .6, ease.io2);
          if (a < .01) continue;
          const sx = TK[i + 1], sy = AXY - 34 - j * 16;
          const jx = TK[i] + (TK[i + 1] - TK[i]) * (.12 + .78 * rnd(i * 9 + j + 3)), jy = AXY - 32 - 48 * rnd(i * 9 + j + 20);
          s += reqDot(lerp(sx, jx, sc), lerp(sy, jy, sc), 8, a);
        }
      }
      // the stop after three retries: a white end bar and a small lilac tag (the only lilac, an accent)
      const stA = P(t, cThree - .1, .35);
      if (stA > .01) s += g(stA, R(TK[3] + 18, AXY - 28, 8, 56, 4, '#fff') + tag(1020, AXY - 160, 'max 3 retries', C.light, C.lightInk, 40, { right: true }), { dy: (1 - stA) * 12 });
      out += g(tl, s);
    }

    // ---- the big number above: requests per second reaching the service (coral while it is more than the service can take)
    const nA = P(t, cUber, .3) * (1 - P(t, cGive - .35, .3));
    if (nA > .01) {
      const col = st.load > st.cap ? C.req : '#fff';
      out += g(nA, T(540, 535 + DY, fmt(st.load), 190, col, { a: 'middle', w: 600, m: 1 }) + T(540, 601 + DY, 'requests per second', 46, C.ink3, { a: 'middle', w: 500 }));
    }
    // ---- the time: a small lilac chip, "8 PM"
    const chA = P(t, cEight, .3) * (1 - P(t, cGive - .35, .3));
    if (chA > .01) out += g(chA, tag(540, 270 + DY, '8 PM', C.light, C.lightInk, 44, { mid: true, m: 1 }), { dy: (1 - chA) * 12 });
    // ---- the honesty line: the numbers are imagined, so say so once they appear
    const noteA = P(t, cUber + .3, .4) * (1 - P(t, cFull - .15, .3));
    out += g(noteA, T(540, 1466 + DY, "Our own estimates, not Uber's.", 40, C.ink3, { a: 'middle', w: 500 }));

    return g(ex, out);
  });
  S.panel('phones + server + load gauge + number', 0, cSo);
  S.panel('timeline strip + server', cSo, cGive);
  S.panel('payoff line + server', cGive, cFull);

  // ================================================================ 3. the payoff line, lit word by word
  const lineEl = S.mk(`<div style="font:600 100px/1.06 var(--sans);letter-spacing:-.04em;text-align:center"><span class="w">Give</span> <span class="w">it</span> <span class="w">room,</span><br><span class="w">not</span> <span class="w">more</span> <span class="w">work.</span></div>`, `left:0;width:1080px;top:${300 + DY}px`);
  const ws = [...lineEl.querySelectorAll('.w')], wAt = [cGive, cStrug, cRoom, cNot, cMore, cWork];
  S.each(t => {
    const a = P(t, cGive - .1, .4), ex = 1 - P(t, cFull - .15, .35);
    lineEl.style.opacity = (a * ex).toFixed(3); lineEl.style.visibility = a * ex < .004 ? 'hidden' : 'visible';
    lineEl.style.transform = `translateY(${((1 - a) * 24).toFixed(1)}px)`;
    ws.forEach((w, i) => { const k = P(t, wAt[i] - .05, .2, ease.o3); w.style.color = `rgba(255,255,255,${lerp(.3, 1, k).toFixed(3)})`; });
  });

  // ================================================================ 4. the end card: wordmark, address, topic, link in bio, the picture dimmed behind
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  S.mk(mark(64, 56), 'left:0;width:1080px;top:252px;display:flex;justify-content:center;align-items:center;gap:20px', endG);
  const url = S.mk('<span class="u">tech</span><span class="u">.katta</span><span class="u">.cc</span>', 'left:0;width:1080px;top:318px;text-align:center;white-space:nowrap;font:600 150px/1 var(--sans);letter-spacing:-.05em', endG);
  const uparts = [...url.querySelectorAll('.u')], uat = [cTech, cKatta, cCC];
  { const fullW = uparts.reduce((a, p) => a + p.getBoundingClientRect().width, 0); if (fullW > 940) url.style.fontSize = Math.floor(150 * 940 / fullW) + 'px'; }   // the address always fits 940 px
  const topic = S.mk('<div style="font:600 84px/1.1 var(--sans);letter-spacing:-.03em">Timeouts and retries</div>', 'left:0;width:1080px;top:490px;text-align:center', endG);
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
  S.panel('end card + server', cFull - .1, S.TOTAL + 1);
};

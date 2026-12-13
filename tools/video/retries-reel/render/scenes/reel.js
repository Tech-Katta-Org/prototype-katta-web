/* The reel, one scene. Every time in it is a word cue from audio/reel.words.json, so the picture follows the voice.
   One picture carries the whole story (PREPRODUCTION.md section 4): a call chain, top to bottom: Sofia's phone, the API,
   the order service, the restaurant service. Between two layers sits a band where the requests of that hop stand as
   dots, so 4 -> 16 -> 64 is seen to multiply, and each layer shows the count it receives in big Geist Mono. At "Three
   rules" the chain resets into a compact row at the top and the area under it carries one rule at a time.
   The globe of the template engine is not used (its opacity is 0 for the whole reel). */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE, COVER } = S, { C, T, R, g, path, W, Path, cross } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);

  // ================================================================ the cues (one per change, all from spoken words)
  const cSofia = cue("Sofia's"), cCalls0 = cue('calls', 0), cApi = cue('A-P-I', 0), cCalls1 = cue('calls', 1), cOrder = cue('order service'),
    cCalls2 = cue('calls', 2), cRest = cue('restaurant service', 0), cSlows = cue('slows');
  const cTimesOut = cue('times out'), cRetries3 = cue('retries three');
  const cFour = cue('Four tries'), cT1 = cue('times four', 1), cT2 = cue('times four', 2), cStruggle = cue('already struggling');
  const cThree = cue('Three rules'), cRetryAt = cue('Retry at'), cOneLayer = cue('one layer');
  const cWaitL = cue('Wait longer'), cLonger = cue('longer'), cOne = cue('one', 3), cTwo = cue('two'), cFourS = cue('four seconds');
  const cRandom = cue('with random'), cJitter = cue('jitter'), cSo = cue('so clients');
  const cAnd = cue('And retry'), cOnlyErr = cue('only errors'), cTimeouts = cue('timeouts'), cBusy = cue('server busy'), cNever = cue('never');
  const cFull = cue('The full lesson'), cTech = cue('tech'), cKatta = cue('katta'), cCC = cue('cc');

  // Why: the engine's globe is part of the template; this reel has none, so it is switched off for the whole timeline.
  GLOBE.key(0, { op: 0 });
  // Why: the hook is its own caption, so the pill starts with the first word after it.
  S.capFrom = cSofia;

  // ================================================================ colours (PREPRODUCTION.md section 5: the globe's periwinkle family only)
  const COL = {
    peri: '#7E86B8', periDk: '#666EA3', indigo: '#2C3355', deep: '#181B2C', label: '#D9D5E6', grey: '#ABA6BC', lilac: '#E8D2FF',
    line: '#3B4472', coral: C.req, white: '#FFFFFF',
  };
  // Why: nodes, gauges and counts move smoothly between states, so one hex mixer keeps every blend in one place.
  const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(k))).toString(16).padStart(2, '0')).join(''); };
  // Why: one tween helper (progress of a move that starts at a and lasts d) keeps every cue-driven change the same shape.
  const seg = (t, a, d, f = ease.io2) => P(t, a, d, f);
  // Why: most things are "on from a to b"; a soft in and out avoids pops.
  const win = (t, a, b, d = .25) => seg(t, a, d, ease.o3) * (1 - seg(t, b, d, ease.o3));
  const FS = 40;                                                         // the smallest text size of the reel (audit limit)
  // Why: the scatter of the jitter dots must look random but identical on every render, so it comes from a hash of the dot's number.
  const hash = n => { let h = Math.imul(n ^ 0x9e3779b1, 2654435761); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
  // Why: counts, codes and the formula are Geist Mono (the guide), one helper keeps their weight the same.
  const mono = (x, y, s, f, o = {}) => T(x, y, s, o.z || FS, f, { m: 1, w: o.w || 600, op: o.op, a: o.a });

  // ================================================================ geometry (one place, so every part of the picture agrees)
  const CX = 540;                                              // the chain's centre line
  const NX = 60, NW = 960, NH = 132, NSTEP = 212, NY0 = 490;   // story nodes: four 132 px layers, 80 px bands between them
  const NY = i => NY0 + i * NSTEP;
  const BY = k => NY(k) + NH;                                  // top of band k (band k lies between layer k and k+1)
  const SLOT1 = [CX - 312, CX - 104, CX + 104, CX + 312];     // hop 1: four attempts, evenly spread (the centres of the 4 groups of hop 2)
  const SLOT2 = Array.from({ length: 16 }, (_, j) => CX + (j - 7.5) * 52);            // hop 2: sixteen, 52 px apart
  const Y1 = BY(0) + 40, Y2 = BY(1) + 40;                      // hop 1 and 2 dots sit on one row in the middle of their band
  const SLOT3 = (j, c) => [SLOT2[j] + ((c & 1) - .5) * 24, BY(2) + 24 + (c >> 1) * 32];   // hop 3: sixty-four, 2 x 2 per parent
  // the compact row of the rules phase
  const SX = i => 60 + i * 242, SY = 470, SW = 232, SH = 226;
  const PANEL_Y = 740;                                         // the rules area starts under the compact row

  // ================================================================ 1. the hook (frame 1 already shows it, no caption)
  const hookG = S.mk('', 'inset:0');
  const hookT = S.mk('<div style="display:inline-block;font:600 96px/1.04 var(--sans);letter-spacing:-.04em;white-space:nowrap">One tap on Uber Eats<br>can become <span style="color:#FF6B4A">64</span><br>requests.</div>', `left:0;width:1080px;top:${284 + (COVER ? 60 : 0)}px;text-align:center`, hookG);
  { // Why: the widest line must fit 900 px, so the font shrinks only when the words would not fit.
    const inner = hookT.firstChild, w = inner.getBoundingClientRect().width; if (w > 900) inner.style.fontSize = Math.floor(96 * 900 / w) + 'px';
  }
  const tHookOut = cSofia - .2;
  S.each(t => {
    // Why: frame 1 is already readable at full size; the slow settle only keeps it alive until the story starts.
    const k = P(t, 0, 1.5, ease.o3), ex = P(t, tHookOut, .3, ease.io2);
    hookT.style.transform = `scale(${lerp(1.03, 1, k)})`;
    hookG.style.opacity = (1 - ex).toFixed(3); hookG.style.visibility = ex > .995 ? 'hidden' : 'visible';
    hookG.style.transform = `translateY(${(-ex * 8).toFixed(1)}px)`;
  });
  S.panel('hook text + dim chain', 0, tHookOut + .3);

  // ================================================================ 2. the dots: the multiplication 1 -> 4 -> 16 -> 64
  // Why: every dot is a real request with its own start; counts below are the number of dots that have arrived, so the
  // numbers and the dots can never disagree.
  const D1 = SLOT1.map((x, d) => ({ x0: CX, y0: NY(0) + 66, x1: x, y1: Y1, s: cFour + d * .15, d: .5 }));
  const D2 = SLOT2.map((x, j) => ({ x0: SLOT1[j >> 2], y0: Y1, x1: x, y1: Y2, s: cT1 + j * .025, d: .42, par: j >> 2 }));
  const D3 = [];
  SLOT2.forEach((x, j) => { for (let c = 0; c < 4; c++) { const [x1, y1] = SLOT3(j, c); D3.push({ x0: x, y0: Y2, x1, y1, s: cT2 + (j * 4 + c) * .012, d: .45, par: j }); } });
  const arrived = (L, t) => L.reduce((a, d) => a + (t >= d.s + d.d * .85 ? 1 : 0), 0);
  // a parent dot stays on screen, dimmed, after its children have left: the fan-out stays readable
  const parentDim = (L, par, t) => 1 - .62 * seg(t, Math.min(...L.filter(d => d.par === par).map(d => d.s)), .3);
  const dotsMarkup = t => {
    let s = '';
    const fly = (d, r, a = 1) => {
      if (t < d.s) return null;
      const k = seg(t, d.s, d.d, ease.o2), x = lerp(d.x0, d.x1, k), y = lerp(d.y0, d.y1, k);
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${COL.coral}" opacity="${a.toFixed(2)}"/>`;
    };
    const fade = 1 - seg(t, cThree - .1, .3);
    if (fade < .01) return '';
    D1.forEach((d, i) => { const a = fly(d, 15, parentDim(D2, i, t) * fade); if (a) s += a; });
    // the 16 parents of hop 3 are the hop-2 dots, dimmed once their four children leave
    D2.forEach((d, j) => { const a = fly(d, 11, parentDim(D3, j, t) * fade); if (a) s += a; });
    D3.forEach(d => { const a = fly(d, 8, fade); if (a) s += a; });
    return s;
  };

  // ================================================================ 3. the restaurant gauge (load against what it can take)
  const tPourEnd = cT2 + .9;
  const gaugeFill = t => t >= cT2 ? lerp(.9, 1, arrived(D3, t) / 64) : lerp(.32, .9, seg(t, cSlows, .6));
  const gauge = (x, y, w, h, fill, hot, over, a = 1, cool = 0) => {
    // Why: cool turns the healthy fill white (the recovered state of the guide); the overflow only shows when the bar really is full
    over *= clamp((fill - .93) * 25);
    let s = R(x, y, w, h, h / 2, COL.deep, `stroke="${COL.line}" stroke-width="3"`) + R(x, y, Math.max(w * clamp(fill), 0), h, h / 2, mix(mix(COL.peri, COL.white, cool), COL.coral, hot));
    // overflow: the coral bar runs out past the end of its track with a notched end
    if (over > .01) s += R(x + w - h / 2, y, h / 2 + over * 54, h, h / 2, COL.coral) + path(`M${x + w + over * 54 + 10} ${y - 5}l-9 ${h / 2 + 5}l9 ${h / 2 + 5}`, COL.coral, 5, `opacity="${over.toFixed(2)}"`);
    return g(a, s);
  };
  // Why: a clock says "slow" without words; it turns coral with the gauge.
  const clock = (x, y, hot) => K.ring(x, y, 24, mix(COL.grey, COL.coral, hot), 5) + path(`M${x} ${y - 14}V${y}l11 8`, mix(COL.grey, COL.coral, hot), 5);

  // ================================================================ 4. the story chain (vertical), redrawn each frame
  const NAMES = ["Sofia's phone", 'API', 'Order service', 'Restaurant service'];
  const lit = (i, t) => seg(t, [cSofia, cApi, cOrder, cRest][i], .3);
  const chip = (x, y, s, o) => {                               // a code chip: coral for the failure, periwinkle for the setting
    const w = W(s, FS, { w: 600, m: 1 }) + 32;
    return g(o.a, R(x, y, w, 52, 14, o.fill, o.stroke ? `stroke="${o.stroke}" stroke-width="3"` : '') + mono(x + w / 2, y + 39, s, o.ink, { a: 'middle' }), { dy: (1 - o.a) * 12 });
  };
  const chipW = s => W(s, FS, { w: 600, m: 1 }) + 32;
  const storyMarkup = t => {
    const hookShift = 120 * (1 - seg(t, tHookOut, .6, ease.o3));            // under the hook the chain waits 120 px lower, clear of the three hook lines
    const alpha = 1 - seg(t, cThree - .1, .35);
    if (alpha < .01) return '';
    let u = '', b = '', o = '';
    // ---- connectors in the bands (grey dashes) and the one request that walks the chain (coral trail + dot)
    const walks = [[cCalls0, cApi], [cCalls1, cOrder], [cCalls2, cRest]];
    for (let k = 0; k < 3; k++) {
      const y0 = BY(k), y1 = NY(k + 1);
      const snapped = k === 2 ? seg(t, cStruggle, .25) : 0;
      if (!snapped) u += path(`M${CX} ${y0}V${y1}`, COL.line, 5, 'stroke-dasharray="14 12"');
      else { // the snapped line: the two stubs and a gap, nothing joins them (guide: a failure is a gap plus a white cross)
        const m = (y0 + y1) / 2;
        u += path(`M${CX} ${y0}V${m - 12 * snapped}`, COL.line, 5, 'stroke-dasharray="14 12"') + path(`M${CX + 10 * snapped} ${m + 12 * snapped}V${y1}`, COL.line, 5, 'stroke-dasharray="14 12"');
      }
      const [a, e] = walks[k], w = seg(t, a, e - a - .05, ease.io2), gone = seg(t, cFour - .1, .3);
      if (w > 0 && gone < 1) {
        const yy = lerp(NY(k) + 66, NY(k + 1) + 66, w);
        u += path(`M${CX} ${NY(k) + NH}V${Math.min(yy, y1)}`, COL.coral, 6, `opacity="${(1 - gone).toFixed(2)}"`) + `<circle cx="${CX}" cy="${yy.toFixed(1)}" r="15" fill="${COL.coral}" opacity="${(1 - gone).toFixed(2)}"/>`;
      }
    }
    u += dotsMarkup(t);
    // ---- the layers
    const hot = seg(t, cSlows, .5), down = seg(t, cStruggle, .4), over = seg(t, tPourEnd, .5, ease.o3);
    const cnt = [null, arrived(D1, t), arrived(D2, t), arrived(D3, t)];
    NAMES.forEach((name, i) => {
      const y = NY(i), L = lit(i, t), last = i === 3;
      const op = (.4 + .6 * L) * (last ? 1 - .45 * down : 1);
      let n = R(NX, y, NW, NH, 26, 'url(#sea)', `stroke="${last ? mix(mix(COL.peri, COL.white, L * .5), COL.coral, hot) : mix(COL.peri, COL.white, L * .6)}" stroke-width="4"`);
      n += T(NX + 28, y + 54, name, 44, COL.label, { w: 700 });
      if (!last) { // the layer's two settings: it times out, and retries three times
        const w1 = chipW('timeout');
        n += chip(NX + 28, y + 66, 'timeout', { a: seg(t, cTimesOut + i * .18, .25, ease.o3), fill: COL.deep, stroke: COL.coral, ink: COL.coral });
        n += chip(NX + 28 + w1 + 14, y + 66, 'retry ×3', { a: seg(t, cRetries3 + i * .18, .25, ease.o3), fill: COL.periDk, ink: COL.white });
      } else { // the restaurant service: its load gauge and, once it slows, a clock
        n += mono(NX + 28, y + 102, 'load', COL.grey, { w: 500 });
        n += gauge(NX + 130, y + 76, 320, 30, gaugeFill(t), seg(t, cSlows, .5), over);
        n += g(seg(t, cSlows + .2, .3), clock(NX + 590, y + 91, 1));
      }
      b += g(op, n);
      // the count each layer receives, big, in Geist Mono; coral because it is the problem multiplying
      const num = i === 0 ? (t >= cSofia + .3 ? '1' : '') : cnt[i] ? String(cnt[i]) : '';
      if (num) b += mono(NX + NW - 28, y + 100, num, i === 0 ? COL.white : COL.coral, { z: 100, w: 700, a: 'end', op: .35 + .65 * Math.max(L, .6) });
    });
    // the white cross over the restaurant service that fell over
    o += g(down, cross(NX + NW - 250, NY(3) + 66, 34, COL.white, 11), { s: lerp(1.4, 1, down), cx: NX + NW - 250, cy: NY(3) + 66 });
    return `<g opacity="${alpha.toFixed(3)}" transform="translate(0 ${hookShift.toFixed(1)})">${u}${b}${o}</g>`;
  };

  // ================================================================ 5. the compact row of the rules phase
  const kc = t => seg(t, cOneLayer + .15, .9);                  // "one layer only": 0 before, 1 after (the counts fall, the retries stop)
  const cRecover = cNever + .6;
  const stripMarkup = t => {
    const a = seg(t, cThree + .1, .4, ease.o3); if (a < .01) return '';
    const k = kc(t), rec = seg(t, cRecover, .9);
    const lab = ['Phone', 'API', 'Order', 'Restaurant'];
    let s = '';
    for (let i = 0; i < 4; i++) {
      const x = SX(i), y = SY, cx = x + SW / 2, last = i === 3;
      const keeps = i === 0;                                    // only the phone (the first layer) keeps its retries
      const dimK = keeps || last ? 0 : k * .35;
      let n = R(x, y, SW, SH, 26, 'url(#sea)', `stroke="${last ? mix(COL.coral, COL.white, rec) : mix(COL.peri, COL.white, keeps ? .6 : 0)}" stroke-width="4"`);
      n += T(cx, y + 52, lab[i], FS, COL.label, { a: 'middle', w: 700 });
      if (!last) {
        const w3 = chipW('retry ×3');
        n += g(keeps ? 1 : 1 - k, R(cx - w3 / 2, y + 74, w3, 52, 14, COL.periDk) + mono(cx, y + 74 + 39, 'retry ×3', COL.white, { a: 'middle' }));
        if (!keeps) n += g(k, R(cx - w3 / 2, y + 74, w3, 52, 14, COL.deep, `stroke="${COL.line}" stroke-width="3"`) + mono(cx, y + 74 + 39, 'retry ×0', COL.grey, { a: 'middle' }));
      } else n += gauge(x + 24, y + 88, 150, 26, lerp(.98, .32, rec), 1 - rec, .45, 1, rec);
      // the count each layer receives: 1, 4, 16, 64 before, 1, 4, 4, 4 after rule 1
      const val = i === 0 ? 1 : i === 1 ? 4 : Math.round(lerp(i === 2 ? 16 : 64, 4, k));
      n += mono(cx, y + 202, String(val), i === 0 ? COL.white : mix(COL.coral, COL.white, i === 1 ? k : Math.max(k, rec * (last ? 1 : 0))), { z: 76, w: 700, a: 'middle' });
      s += g(1 - dimK, n);
    }
    return g(a, s);
  };

  // ================================================================ 6. the area under it, one rule at a time
  const rulesMarkup = t => {
    let s = '';
    // ---- "Three rules": the three rules as three rows (an agenda; each lights when its own rule is spoken)
    const listA = win(t, cThree + .1, cRetryAt - .2, .25);
    if (listA > .01) {
      const rows = ['Retry at one layer', 'Wait longer, add jitter', 'Retry fixable errors only'];
      rows.forEach((r, i) => {
        const y = PANEL_Y + 20 + i * 180, ai = seg(t, cThree + .2 + i * .2, .3, ease.o3);
        s += g(ai * listA, R(60, y, 960, 150, 28, 'url(#sea)', `stroke="${COL.peri}" stroke-width="4"`) + `<circle cx="${130}" cy="${y + 75}" r="38" fill="#fff"/>` +
          mono(130, y + 92, String(i + 1), COL.deep, { z: 54, w: 700, a: 'middle' }) + T(204, y + 90, r, 56, COL.white, { w: 600 }), { dy: (1 - ai) * 20 });
      });
    }
    // ---- rule 1: the formula, 4 x 4 x 4 = 64 becomes 4 x 1 x 1 = 4
    const a1 = win(t, cRetryAt - .05, cWaitL - .1, .3);
    if (a1 > .01) {
      const k = kc(t), z = 100, cw = W('4', z, { m: 1, w: 700 }), x0 = CX - 14 * cw / 2, cx = i => x0 + (i + .5) * cw;
      let f = R(60, PANEL_Y + 20, 960, 490, 28, C.card, `stroke="${COL.peri}" stroke-width="4"`);
      ['app', 'API', 'order'].forEach((n, i) => { f += T(cx(i * 4), PANEL_Y + 120, n, FS, COL.grey, { a: 'middle', w: 600, m: 1 }); });
      const ch = (i, s2, col, op = 1) => mono(cx(i), PANEL_Y + 250, s2, col, { z, w: 700, a: 'middle', op });
      f += ch(0, '4', mix(COL.coral, COL.white, k)) + ch(4, '4', COL.coral, 1 - k) + ch(4, '1', COL.white, k) + ch(8, '4', COL.coral, 1 - k) + ch(8, '1', COL.white, k);
      f += ch(2, '×', COL.grey) + ch(6, '×', COL.grey) + ch(10, '=', COL.grey);
      // the result: 64 falls to 4, and the 4 slides left into the place of the 6
      f += ch(12, '6', COL.coral, 1 - k) + mono(lerp(cx(13), cx(12), k), PANEL_Y + 250, '4', mix(COL.coral, COL.white, k), { z, w: 700, a: 'middle' });
      f += g(seg(t, cOneLayer + .3, .35, ease.o3), T(CX, PANEL_Y + 380, 'Only the app retries.', 60, COL.white, { a: 'middle', w: 700 }) +
        T(CX, PANEL_Y + 450, 'The layers below pass it on.', 48, COL.grey, { a: 'middle', w: 500 }));
      s += g(a1, f, { dy: (1 - a1) * 24 });
    }
    // ---- rule 2 and the jitter: the waits 1 s, 2 s, 4 s on a timeline, then many clients
    const a2 = win(t, cWaitL - .1, cAnd - .15, .3);
    if (a2 > .01) s += g(a2, timeline(t), { dy: (1 - a2) * 24 });
    // ---- rule 3: the three errors
    const a3 = seg(t, cAnd - .05, .3, ease.o3);
    if (a3 > .01) s += g(a3, errors(t), { dy: (1 - a3) * 24 });
    return s;
  };

  // the timeline: x of tick k (0, 1, 3, 7 units), six client rows
  const TX = [120, 240, 480, 960], ROW = r => PANEL_Y + 60 + r * 42, AXY = PANEL_Y + 330;
  const timeline = t => {
    let s = '';
    const jit = seg(t, cJitter, .9), stk = seg(t, cRandom, .3), tickT = [cWaitL, cOne - .05, cTwo - .05, cFourS - .05];
    // faint tick lines and the axis
    TX.forEach((x, k) => { s += g(seg(t, tickT[k], .25), path(`M${x} ${PANEL_Y + 40}V${AXY + 8}`, COL.line, 3, 'stroke-dasharray="8 10"')); });
    s += path(`M${TX[0] - 30} ${AXY}H${TX[3] + 40}`, COL.line, 5);
    // the gaps: a bracket and its length, growing 1 s, 2 s, 4 s (drawn at the ratio 1 : 2 : 4)
    ['1 s', '2 s', '4 s'].forEach((l, k) => {
      const a = seg(t, tickT[k + 1], .3, ease.o3), x0 = TX[k] + 6, x1 = TX[k + 1] - 6, y = AXY + 34, mx = (x0 + x1) / 2;
      s += g(a, path(`M${x0} ${y - 8}V${y}H${x1}V${y - 8}`, COL.label, 4) + mono(mx, y + 62, l, COL.white, { z: 64, w: 700, a: 'middle' }), { dy: (1 - a) * 14 });
    });
    // the clients: row 5 is the one the lesson follows; the other five join when the jitter is explained
    for (let r = 0; r < 6; r++) {
      const joined = r === 5 ? 1 : seg(t, cRandom, .25, ease.o3);
      if (joined < .01) continue;
      for (let k = 0; k < 4; k++) {
        const a = seg(t, tickT[k], .25, ease.o3) * joined; if (a < .01) continue;
        let x = TX[k];
        if (k > 0) { const lo = TX[k - 1] + .15 * (TX[k] - TX[k - 1]), hi = TX[k] - 6; x = lerp(TX[k], lerp(lo, hi, hash(r * 7 + k * 13 + 3)), jit); }
        const col = k === 0 ? COL.white : mix(mix(COL.white, COL.coral, stk), COL.white, jit);
        s += `<circle cx="${x.toFixed(1)}" cy="${ROW(r)}" r="13" fill="${col}" opacity="${a.toFixed(2)}"/>`;
      }
    }
    // the status line under the timeline: waits double, then the clients are in lockstep (coral) and then spread out (white)
    s += g(seg(t, cLonger, .3) * (1 - stk), T(CX, PANEL_Y + 500, 'every wait doubles', 56, COL.white, { a: 'middle', w: 700 }));
    s += g(stk * (1 - jit), T(CX, PANEL_Y + 500, 'all at the same instant', 56, COL.coral, { a: 'middle', w: 700 }));
    s += g(jit, T(CX, PANEL_Y + 500, 'spread out', 56, COL.white, { a: 'middle', w: 700 }));
    return s;
  };

  // the three errors: ✓ for the two a retry can fix, ✗ for the one it cannot
  const check = (x, y, f) => path(`M${x - 18} ${y}l12 14l24 -30`, f, 9);
  const errors = t => {
    let s = '';
    const rows = [['timeout', cTimeouts - .1, true, cTimeouts + .15], ['503 busy', cBusy - .1, true, cBusy + .15], ['400 bad request', cNever - .1, false, cNever + .45]];
    rows.forEach(([name, ta, ok, tv], i) => {
      const y = PANEL_Y + 40 + i * 170, a = seg(t, ta, .3, ease.o3), v = seg(t, tv, .3, ease.o3), bad = !ok ? v : 0;
      // an empty slot first, so the viewer sees "three kinds of error" before each one is named
      s += g(1 - a, R(60, y, 960, 140, 28, 'none', `stroke="${COL.grey}" stroke-width="3" stroke-dasharray="12 10"`), {});
      s += g(a, R(60, y, 960, 140, 28, 'url(#sea)', `stroke="${mix(COL.peri, COL.coral, bad)}" stroke-width="4"`) + mono(100, y + 90, name, COL.label, { z: 56, w: 700 }), { dy: (1 - a) * 20 });
      if (ok) s += g(v, check(790, y + 70, COL.white) + mono(990, y + 90, 'retry', COL.white, { z: 56, w: 700, a: 'end' }));
      else s += g(v, cross(778, y + 70, 24, COL.white, 9) + mono(990, y + 90, "don't", COL.coral, { z: 56, w: 700, a: 'end' }), { s: lerp(1.15, 1, v), cx: 778, cy: y + 70 });
    });
    return s;
  };

  // ================================================================ 7. the head: the big line above the picture
  const HEAD = [
    { t: cSofia, s: () => '1 tap', z: 160, m: 1, col: COL.white, label: 'one request from Sofia' },
    { t: cFour, s: () => '4', z: 160, m: 1, col: COL.coral, label: 'tries leave the phone' },
    { t: cT1, s: () => '16', z: 160, m: 1, col: COL.coral, label: 'calls reach the order service' },
    { t: cT2, s: () => '64', z: 160, m: 1, col: COL.coral, label: 'calls reach the restaurant service' },
    { t: cStruggle, s: () => '64 calls · 1 tap', z: 100, m: 1, col: COL.coral, label: "a server that's already struggling" },
    { t: cThree, s: () => '3 rules', z: 150, m: 0, col: COL.white },
    { t: cRetryAt, s: () => 'Rule 1: one layer', z: 100, m: 0, col: COL.white },
    { t: cWaitL, s: () => 'Rule 2: wait longer', z: 100, m: 0, col: COL.white },
    { t: cAnd, s: () => 'Rule 3: fixable errors', z: 100, m: 0, col: COL.white },
  ];
  const headMarkup = t => {
    let s = '';
    HEAD.forEach((h, i) => {
      const last = i === HEAD.length - 1, tOut = last ? cFull - .1 : HEAD[i + 1].t;
      const a = seg(t, h.t, .3, ease.o3), o = seg(t, tOut, last ? .3 : .25), op = a * (1 - o); if (op < .01) return;
      const str = h.s(t), z = Math.min(h.z, Math.floor(h.z * 920 / Math.max(W(str, h.z, { w: 700, m: h.m }), 1)));
      s += g(op, T(CX, h.label ? 430 : 404, str, z, h.col, { a: 'middle', w: 700, m: h.m }) + (h.label ? T(CX, 466, h.label, 44, COL.grey, { a: 'middle', w: 500 }) : ''), { dy: (1 - a) * 24 - o * 14 });
    });
    return s;
  };

  S.draw((t, G) => {
    const hookA = 1 - seg(t, tHookOut + .1, .4), endA = seg(t, cFull - .05, .4);
    // the picture's overall brightness: dim behind the hook, and behind the end card
    const pic = (.3 + .7 * (1 - hookA)) * (1 - .94 * endA);
    const out = g(pic, storyMarkup(t) + stripMarkup(t) + rulesMarkup(t)) + g(1 - endA, headMarkup(t));
    return `<g transform="translate(0 ${COVER ? 60 : 0})">${out}</g>`;
  });
  S.panel('story chain: one request walks, gauge, timeouts, 4 -> 16 -> 64, struggling', tHookOut, cThree);
  S.panel('rules: three rows', cThree, cRetryAt);
  S.panel('rule 1: one layer', cRetryAt, cWaitL);
  S.panel('rule 2: wait longer, jitter', cWaitL, cAnd);
  S.panel('rule 3: fixable errors', cAnd, cFull);

  // ================================================================ 8. the end card: wordmark, address, topic, link in bio, the picture dimmed behind
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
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
  S.panel('end card + picture', cFull - .1, S.TOTAL + 1);
};

/* The reel, one scene. Every time in it is a word cue from audio/reel.words.json, so the picture follows the voice.
   One object stays from the first frame to the last: Sofia's order card. Each layer word wraps it in a new labelled
   envelope; "fails" greys the stack; "check from the bottom" lights the envelopes again from the outside in. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE, COVER } = S, { C, T, R, g, dot, ring, path, W, cross } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt), endOf = (p, o = 0) => S.endOf(p, o);

  // ================================================================ the cues (one per beat, plus a few inside a beat)
  const cFour = cue('four'), cEnvs = cue('envelopes');
  const cSofia = cue('Sofia taps'), cTaps = cue('taps'), cOrder = cue('Order on'), cUber = cue('Uber Eats'), cNY = cue('New York');
  const cHTTP = cue('HTTP writes'), cWrites = cue('writes');
  const cTCP = cue('TCP numbers'), cPieces = cue('the pieces'), cLost = cue('lost one'), cSent = cue('gets sent again');
  const cIP = cue('IP writes'), cServers = cue("server's address"), cAddrW = cue('address', 0);
  const cWifi = cue('Wi-Fi carries'), cToHer = cue('to her'), cRouter = cue('router'), eRouter = endOf('router');
  const cWhen = cue('When an order'), cFails = cue('fails'), cGuess = cue('guessing'), cThe2 = cue('the layer'), cLayer = cue('layer'), cWastes = cue('wastes');
  const cCheck = cue('So check'), cBottom = cue('from the bottom'), cNet = cue('network'), cAddr = cue('address', 1), cPort = cue('port'), cReply = cue("HTTP's reply");
  const cName = cue('Name the layer'), cTheL = cue('the layer', 1), cLayer2 = cue('layer', 1), cBug = cue('the bug'), cHide = cue('nowhere to hide');
  const cFull = cue('The full lesson'), cTech = cue('tech'), cKatta = cue('katta'), cCC = cue('cc');

  // Why: no globe in this reel; the engine still draws one, so it is switched off for the whole timeline.
  GLOBE.key(0, { op: 0 }).key(S.TOTAL, { op: 0 });
  // Why: the hook is its own caption, so captions start with the first word after it.
  S.capFrom = cSofia - .05;

  // ================================================================ geometry: the order card and the four envelopes around it
  const DY = COVER ? 240 : 0;                               // Why: the cover shows the whole stack lower, under a taller hook.
  const CARD = { x0: 300, y0: 905 + DY, w: 480, h: 150 };    // the order card; every envelope is derived from it
  const SIDE = 56, TOP = 64, BOT = [24, 84, 24, 24];         // Why: TCP's bottom band is taller because the numbered pieces sit in it.
  const LAYERS = [
    { name: 'HTTP', fill: '#666EA3', detail: 'POST /orders', mono: true, t: cHTTP, td: cWrites },
    { name: 'TCP', fill: '#545C90', detail: 'pieces 1-3, numbered', mono: false, t: cTCP, td: cPieces },
    { name: 'IP', fill: '#424A7C', detail: 'to 203.0.113.10', mono: true, t: cIP, td: cServers },   // Why: 203.0.113.x is the documentation range, never a real server.
    { name: 'Wi-Fi', fill: '#2C3355', detail: 'to her router', mono: false, t: cWifi, td: cToHer },
  ];
  // the finished rectangle of each envelope, each one around the one before
  { let r = { x0: CARD.x0, y0: CARD.y0, x1: CARD.x0 + CARD.w, y1: CARD.y0 + CARD.h };
    LAYERS.forEach((L, k) => { r = { x0: r.x0 - SIDE, y0: r.y0 - TOP, x1: r.x1 + SIDE, y1: r.y1 + BOT[k] }; L.fin = r; }); }
  const GREY_BOX = '#3B3948', INK = C.lightInk;
  // Why: the owner's globe palette only: the envelopes are one periwinkle-to-indigo family (lighter inside, darker outside), labels in the soft label colour.
  const PERI = '#7E86B8', LABEL = '#D9D5E6';
  // Why: greying and relighting are colour blends, so one helper mixes two hex colours.
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, '0')).join(''); };
  // a quick rise and fall: the pulse of an outline or a ring
  const pulse = (t, a, d) => P(t, a, .1) * (1 - P(t, a + d * .6, d * .4));

  // when each envelope is checked: from the outside in, so Wi-Fi (network) first and HTTP (reply) last
  const CHK = [cReply, cPort, cAddr, cNet];   // indexed by layer: HTTP is checked last (its reply), Wi-Fi first (the network)
  // the guess hops between envelopes while "guessing the layer wastes hours" is said (an unordered guess)
  const HOP = [[cGuess, 2], [cThe2, 0], [cLayer, 3], [cWastes, 1]];
  const unwrap = t => COVER ? 1 : 1 - P(t, cFull - .2, .55, ease.io2);   // Why: the end card needs the room, and the loop returns to the bare card.
  const wrapOf = (t, k) => COVER ? 1 : P(t, LAYERS[k].t, .55, ease.o3) * unwrap(t);

  // ================================================================ 1. the hook (frame 1 already shows it, no caption)
  // the wordmark: a light square with a K and the name; the same on the hook and on the end card
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  const hookG = S.mk('', 'inset:0');
  S.mk(mark(66, 50), `left:0;width:1080px;top:${COVER ? 300 : 280}px;display:flex;justify-content:center;align-items:center;gap:20px`, hookG);
  if (COVER) S.mk('Networking layers', 'left:0;width:1080px;top:392px;text-align:center;font:500 44px/1.2 var(--sans);color:var(--ink-3)', hookG);
  const hookT = S.mk('<div style="font:600 100px/1.02 var(--sans);letter-spacing:-.04em">Your order leaves<br>your phone inside<br>four envelopes.</div>', `left:0;width:1080px;top:${COVER ? 470 : 360}px;text-align:center`, hookG);
  const tHookOut = cSofia - .2;
  S.each(t => {
    const k = P(t, 0, 1.5, ease.o3), ex = P(t, tHookOut, .4, ease.io2);
    hookT.style.transform = `scale(${lerp(1.04, 1, k)})`;   // frame 1 is already readable; the slow settle keeps it alive
    hookG.style.opacity = (1 - ex).toFixed(3); hookG.style.visibility = ex > .995 ? 'hidden' : 'visible';
    hookG.style.transform = `translateY(${(-ex * 40).toFixed(1)}px)`;
  });
  S.panel('hook text + order card', 0, tHookOut + .4);

  // ================================================================ 2-6. the order card and the four envelopes
  // the order card: "Uber Eats" and the order number; the price joins when "Order" is tapped
  const card = (t, dim) => {
    const { x0, y0, w, h } = CARD, tapK = pulse(t, cOrder, .6), pr = COVER ? 0 : P(t, cOrder + .1, .3);
    const uber = COVER ? 0 : P(t, cUber, .25);
    let s = R(x0, y0, w, h, 22, C.card, `stroke="${mix('#ffffff', '#FF6B4A', tapK)}" stroke-opacity="${(.16 + .84 * tapK).toFixed(2)}" stroke-width="${(2 + 3 * tapK).toFixed(1)}"`);
    s += T(x0 + 32, y0 + 58, 'Uber Eats', 40, mix(C.ink3, C.ink, uber));
    s += T(x0 + 32, y0 + 118, '#4821', 46, C.ink, { m: 1, w: 600 });
    const wid = W('#4821', 46, { m: 1, w: 600 });
    s += T(x0 + 32 + wid, y0 + 118, '\u00a0· $24.90', 46, C.ink, { m: 1, w: 600, op: pr });
    return s;
  };

  // the three numbered pieces in TCP's bottom band: piece 2 is lost ("a lost one") and sent again ("gets sent again")
  const chips = (t, e, fillCol, gk) => {
    const k = LAYERS[1].fin, cy = (LAYERS[0].fin.y1 + k.y1) / 2, xs = [-92, 0, 92];
    let s = '';
    xs.forEach((dx, i) => {
      const a = (COVER ? 1 : P(t, cPieces + .14 * i + .05, .25, ease.o3)) * clamp((e - .6) / .4); if (a <= 0) return;
      const x = 540 + dx;
      let op = 1, stroke = '', mark2 = '';
      if (i === 1 && !COVER) {
        const lost = P(t, cLost, .2), back = P(t, cSent, .25), rp = pulse(t, cSent, .8);
        op = 1 - .8 * lost * (1 - back);
        // coral outline while it is sent again: the request moving, then it settles
        stroke = rp > .02 ? `stroke="${C.req}" stroke-width="5" stroke-opacity="${rp.toFixed(2)}"` : '';
        // the white cross marks the broken trip while the piece is missing
        mark2 = lost * (1 - back) > .02 ? g(lost * (1 - back), cross(x, cy, 14, C.ans, 6)) : '';
        if (back > 0 && back < 1) mark2 += ring(x, cy, 30 + 30 * back, C.req, 5, (1 - back) * .9);
      }
      s += g(a * op, R(x - 33, cy - 28, 66, 56, 12, mix(INK, '#2B2937', gk), stroke) + T(x, cy + 15, String(i + 1), 40, C.ink, { a: 'middle', m: 1, w: 600 }), { s: lerp(.8, 1, a), cx: x, cy });
      s += mark2;
    });
    return s;
  };

  // a tick badge that pops beside an envelope's name when that layer has been checked
  const tickBadge = (x, y, k) => k <= .01 ? '' : g(clamp(k * 1.5), `<circle cx="${x}" cy="${y}" r="22" fill="${C.ans}"/>` + path(`M${x - 10} ${y + 1}l7 8l13 -16`, INK, 6), { s: lerp(.5, 1, ease.o4(k)), cx: x, cy: y });

  const stack = (t, G) => {
    let s = '';
    const e = LAYERS.map((_, k) => wrapOf(t, k));
    // ghost envelopes: four dashed outlines at "four envelopes", each filled in by its own layer word
    const exG = 1 - P(t, cFull - .2, .4);
    if (!COVER) LAYERS.forEach((L, k) => {
      const gh = P(t, cFour + .12 * k, .3) * (1 - clamp(e[k] * 3)) * exG; if (gh <= .01) return;
      const f = { ...L.fin, y0: L.fin.y0 + 0, y1: L.fin.y1 }, ff = (a, b, c, d) => [a, b, c, d];
      s += g(gh * .45, path(`M${f.x0 + 20} ${f.y0}H${f.x1 - 20}a20 20 0 0 1 20 20V${f.y1 - 20}a20 20 0 0 1 -20 20H${f.x0 + 20}a20 20 0 0 1 -20 -20V${f.y0 + 20}a20 20 0 0 1 20 -20z`, C.ink3, 4, 'stroke-dasharray="14 12"'));
    });
    // the boxes: the rectangle of each grows from the one inside it to its finished size; drawn outermost first
    let cur = { x0: CARD.x0, y0: CARD.y0, x1: CARD.x0 + CARD.w, y1: CARD.y0 + CARD.h }; const rect = [];
    LAYERS.forEach((L, k) => { const f = L.fin; cur = { x0: lerp(cur.x0, f.x0, e[k]), y0: lerp(cur.y0, f.y0, e[k]), x1: lerp(cur.x1, f.x1, e[k]), y1: lerp(cur.y1, f.y1, e[k]) }; rect[k] = cur; });
    const failK = P(t, cFails, .3);
    const grey = LAYERS.map((_, k) => COVER ? 0 : failK * (1 - P(t, CHK[k], .3)));   // greyed by "fails", lit again by its check
    for (let k = 3; k >= 0; k--) {
      if (e[k] <= .005) continue;
      const L = LAYERS[k], r = rect[k], gk = grey[k], fill = mix(L.fill, GREY_BOX, gk), ink = mix(LABEL, C.ink3, gk);
      const chk = P(t, CHK[k], .3), act = COVER ? 0 : pulse(t, CHK[k], .55);
      const hop = HOP.reduce((m, [ht, hk]) => hk === k ? Math.max(m, pulse(t, ht, .32)) : m, 0) * (1 - chk);
      const stroke = act > .02 ? `stroke="${C.ans}" stroke-width="6" stroke-opacity="${act.toFixed(2)}"` : hop > .02 ? `stroke="${C.ink3}" stroke-width="6" stroke-opacity="${hop.toFixed(2)}"` : '';
      s += g(clamp(e[k] * 4), R(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0, 20 + 6 * k, fill, stroke || `stroke="${PERI}" stroke-opacity="${(.55 * (1 - gk)).toFixed(2)}" stroke-width="3"`));
      const tOp = clamp((e[k] - .6) / .4), x0 = L.fin.x0, y0 = L.fin.y0;
      const dOp = COVER ? 1 : P(t, L.td, .3);
      let head = T(x0 + 28, y0 + 46, L.name, 44, ink, { w: 700 });
      const tw = W(L.name, 44, { w: 700 });
      head += T(L.fin.x1 - 28, y0 + 46, L.detail, 40, ink, { a: 'end', m: L.mono, w: L.mono ? 500 : 500, op: dOp });
      head += tickBadge(x0 + 28 + tw + 38, y0 + 33, chk);
      s += g(tOp, head);
      if (k === 1) s += chips(t, e[1], L.fill, gk);
    }
    // the card is drawn last: it is the thing inside every envelope
    s += card(t);
    // the tap on "Order": a coral ring spreads over the card
    if (!COVER) { const tp = P(t, cOrder, .55, ease.o3); if (tp > 0 && tp < 1) s += ring(CARD.x0 + CARD.w / 2, CARD.y0 + CARD.h / 2, 24 + 120 * tp, C.req, 6, (1 - tp) * .85); }
    return s;
  };
  S.draw((t, G) => stack(t, G));
  S.panel('order card + envelopes', 0, S.TOTAL + 1);

  // ---------------------------------------------------------------- the tag over the card, and the estimate note
  S.draw((t, G) => {
    if (COVER) return '';
    const a = P(t, cNY - .05, .35) * (1 - P(t, cHTTP - .25, .25)), lab = 'Sofia, New York', w = W(lab, 40, { w: 600 }) + 44;
    let s = g(a, R(540 - w / 2, CARD.y0 - 96, w, 68, 34, C.light) + T(540, CARD.y0 - 50, lab, 40, INK, { a: 'middle', w: 600 }), { dy: 8 * (1 - a) });
    // Why: Uber Eats is an imagined example, so the note stays on screen from the first number until the lesson ends.
    const n = P(t, cOrder + .2, .4) * (1 - P(t, cFull - .15, .3));
    s += g(n, T(540, 604, "Our own estimates, not Uber's.", 40, C.ink3, { a: 'middle', w: 500 }));
    return s;
  });

  // ---------------------------------------------------------------- the counter above the stack: "N of 4 layers"
  const COUNT_T = [cHTTP, cTCP, cIP, cWifi];
  const nOf = t => COUNT_T.reduce((n, ct, i) => t >= ct ? i + 1 : n, 0);
  S.draw((t, G) => {
    if (COVER) return '';
    const a = P(t, cTaps + .1, .35) * (1 - P(t, cCheck - .1, .3)); if (a <= 0) return '';
    const n = nOf(t), tc = n ? COUNT_T[n - 1] : cTaps, pop = 1 + .14 * (1 - P(t, tc, .3, ease.o3)) * (n ? 1 : 0);
    const dw = W(String(n), 150, { m: 1, w: 600 }), rest = ' of 4 layers', rw = W(rest, 64, { w: 600 }), x0 = 540 - (dw + 14 + rw) / 2, base = 500;
    const dim = 1 - .55 * P(t, cFails, .3);   // Why: the count greys when the order fails, like the stack under it.
    const col = n ? C.ink : C.ink3;
    return g(a * dim, T(x0, base, String(n), 150, col, { m: 1, w: 600 }) + T(x0 + dw + 14, base, rest, 64, C.ink2, { w: 600 }), { s: pop, cx: 540, cy: base - 50 });
  });
  S.panel('counter', cTaps, cCheck);

  // ---------------------------------------------------------------- the check, from the bottom: one label per step
  const LAB = ['network', 'address', 'port', 'HTTP reply'];
  S.draw((t, G) => {
    if (COVER || t < cCheck) return '';
    let s = '';
    const a0 = P(t, cCheck, .3) * (1 - P(t, cNet - .05, .2));
    s += g(a0, T(540, 500, 'Check from the bottom', 68, C.ink2, { a: 'middle', w: 600 }), { dy: 10 * (1 - a0) });
    LAB.forEach((w, i) => {
      const a = P(t, [cNet, cAddr, cPort, cReply][i], .3), out = i < 3 ? P(t, [cAddr, cPort, cReply][i] - .02, .15) : P(t, cName - .1, .2);
      s += g(a * (1 - out), T(540, 505, w, 124, C.ink, { a: 'middle', w: 600 }), { dy: 14 * (1 - a) });
    });
    return s;
  });
  S.panel('check labels', cCheck, cName);

  // ---------------------------------------------------------------- the trip strip under the stack: phone, router, server
  const SY = 1274, PX = 150, RX = 540, SX = 930;
  const phone = x => R(x - 28, SY - 44, 56, 88, 14, C.light) + R(x - 20, SY - 34, 40, 60, 6, '#2B2937') + R(x - 8, SY + 31, 16, 5, 2.5, '#2B2937');
  const router = x => path(`M${x - 34} ${SY - 4}L${x - 42} ${SY - 42}M${x + 34} ${SY - 4}L${x + 42} ${SY - 42}`, PERI, 6) + R(x - 58, SY - 6, 116, 46, 12, PERI) + R(x - 34, SY + 12, 14, 10, 5, INK) + R(x - 10, SY + 12, 14, 10, 5, INK);
  const server = x => R(x - 46, SY - 46, 92, 92, 14, PERI) + R(x - 26, SY - 24, 52, 12, 6, INK) + R(x - 26, SY + 8, 52, 12, 6, INK);
  const dash = (x0, x1, f, w = 8) => x1 - x0 < 4 ? '' : path(`M${x0.toFixed(1)} ${SY}H${x1.toFixed(1)}`, f, w, 'stroke-dasharray="18 14"');
  const SNAP = 735;   // where the line breaks, between the router and the server
  S.draw((t, G) => {
    if (COVER || t < cSofia) return '';
    const ex = 1 - P(t, cCheck, .35), aP = P(t, cSofia + .1, .35), aS = P(t, cServers, .35), aR = P(t, cToHer, .3);
    let s = g(aP * ex, phone(PX), { dy: 8 * (1 - aP) }) + g(aS * ex, server(SX), { dy: 8 * (1 - aS) });
    s += g(aR * ex, router(RX), { dy: 8 * (1 - aR) });
    if (aS > .01) s += g(aS * ex * .4, dash(PX + 50, SX - 60, C.ink3));          // the planned way, faint
    // Wi-Fi: the coral packet leaves the phone for the router while "carries it to her router" is said
    const k1 = P(t, cWifi + .15, eRouter - cWifi - .15, ease.io2);
    if (k1 > 0) { const x = lerp(PX + 50, RX - 70, k1); s += g(ex, dash(PX + 50, x, C.req) + (k1 < 1 ? dot(x, SY, 12, C.req) : '')); }
    // "When an order fails": the packet goes on from the router, then the line snaps, and a white cross sits in the gap
    const k2 = P(t, cWhen, cFails - cWhen + .1, ease.io2), sn = P(t, cFails + .1, .3, ease.o3);
    if (k2 > 0) {
      const x = lerp(RX + 70, SNAP - 22, k2);
      s += g(ex, dash(RX + 70, x, C.req) + (sn < .05 ? dot(x, SY, 12, C.req) : ''));
      s += g(sn * ex, dash(SNAP + 22, SX - 60, C.ink3) + cross(SNAP, SY, 16 + 4 * sn, C.ans, 8));
    }
    return s;
  });
  S.panel('trip strip', cSofia, cCheck);

  // ================================================================ 7. the payoff line "Name the layer."
  const payEl = S.mk(`<div style="font:600 124px/1 var(--sans);letter-spacing:-.045em;text-align:center"><span class="w">Name</span> <span class="w">the</span> <span class="w">layer.</span></div>`, 'left:0;width:1080px;top:385px');
  const pws = [...payEl.querySelectorAll('.w')], pAt = [cName, cTheL, cLayer2];
  S.each(t => {
    const a = P(t, cName - .05, .35), ex = 1 - P(t, cFull - .15, .35);
    payEl.style.opacity = (COVER ? 0 : a * ex).toFixed(3); payEl.style.visibility = a * ex < .004 || COVER ? 'hidden' : 'visible';
    payEl.style.transform = `translateY(${((1 - a) * 24).toFixed(1)}px)`;
    pws.forEach((w, i) => { const k = P(t, pAt[i] - .05, .2, ease.o3); w.style.color = `rgba(255,255,255,${lerp(.3, 1, k).toFixed(3)})`; });
  });
  S.panel('payoff line', cName, cFull);

  // ================================================================ 8. the end card: wordmark, address, topic, link in bio
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  S.mk(mark(64, 56), 'left:0;width:1080px;top:252px;display:flex;justify-content:center;align-items:center;gap:20px', endG);
  const url = S.mk('<span class="u">tech</span><span class="u">.katta</span><span class="u">.cc</span>', 'left:0;width:1080px;top:318px;text-align:center;white-space:nowrap;font:600 150px/1 var(--sans);letter-spacing:-.05em', endG);
  const uparts = [...url.querySelectorAll('.u')], uat = [cTech, cKatta, cCC];
  { const fullW = uparts.reduce((a, p) => a + p.getBoundingClientRect().width, 0); if (fullW > 940) url.style.fontSize = Math.floor(150 * 940 / fullW) + 'px'; }   // the address always fits 940 px
  const lesson = S.mk('<div style="font:600 64px/1.12 var(--sans);letter-spacing:-.03em">Networking layers</div>', 'left:0;width:1080px;top:490px;text-align:center', endG);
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
  S.panel('end card', cFull - .1, S.TOTAL + 1);
};

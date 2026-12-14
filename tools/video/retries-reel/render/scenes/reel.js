/* The reel, v3 "attention" (PREPRODUCTION.md). Every time in it is a word cue from audio/reel.words.json.
   Frame 1 is the problem already moving: Sofia's big phone, a finger tap, a coral counter racing to 64 and the huge
   "1 tap. 64 requests.". Then the phone shrinks to the top of a vertical call chain (API, orders, restaurants) and the
   top slot carries one huge kinetic word per beat (4, 16, 64 slam in with dots that split between the pills). The fix
   is a hard cut to calm, then timer bars (1 s, 2 s, 4 s), a clump of retry dots that scatters (jitter), a 400 chip
   with a white cross, a save prompt and the end card. Everything except the caption pill and the end card is one SVG
   drawn per frame in S.draw. The globe of the template engine is switched off. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE, COVER } = S, { C, W } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);
  const f2 = K.f2;

  // ================================================================ cues (the narration is the clock)
  const cOneTap = cue('One tap'), cSixty0 = cue('Sixty-four'), cSofia = cue('Sofia'), cTaps = cue('taps'), cTrack = cue('Track order');
  const cHer = cue('Her app'), cCalls0 = cue('calls', 0), cCalls1 = cue('calls', 1), cCalls2 = cue('calls', 2);
  const cRestW = cue('restaurants', 0), cRestSlow = cue('Restaurants slows'), cSlows = cue('slows');
  const cEvery = cue('Every layer'), cTimesOut = cue('times out'), cRetriesW = cue('retries'), cThree = cue('three');
  const cFour0 = cue('four', 0), cFour1 = cue('four', 1), cFour2 = cue('four', 2), cSixty1 = cue('sixty-four', 1), cCallsW = cue('calls', 3);
  const cFrom = cue('from one tap'), cServer = cue('server'), cAlready = cue('already'), cDrown = cue('drowning');
  const cFix = cue('The fix'), cRetryAt = cue('retry at'), cOneLayer = cue('one layer'), cOnly = cue('only');
  const cBackOff = cue('Back off'), cOneS = cue('one two'), cTwoS = cue('two'), cFourS = cue('four seconds'), cWith = cue('with random'), cRandom = cue('random'), cJitter = cue('jitter');
  const cNever = cue('never'), cBad = cue('bad'), cReq = cue('request', 0);
  const cSave = cue('Save this'), cBefore = cue('before your'), cNext = cue('next');
  const cEnd = S.endOf('outage') + .12;   // the end card follows the last spoken word

  GLOBE.key(0, { op: 0 });   // the template's globe is not part of this reel
  S.capFrom = cSofia;        // the hook has no caption pill (owner: frame 1 is the problem, not subtitles)

  // ================================================================ palette (the globe's family only)
  const COL = { peri: '#7E86B8', indigo: '#2C3355', deep: '#181B2C', label: '#D9D5E6', grey: '#ABA6BC', lilac: '#E8D2FF', line: '#3B4472', coral: C.req, white: '#FFFFFF', ink: C.lightInk, bg: '#121218' };

  // ================================================================ easing helpers
  // Why: the owner wants springy pops, not linear fades; one damped spring (about 13 % overshoot) is reused for every pop.
  const springE = x => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-7 * x) * Math.cos(11 * x));
  const pop = (t, a, d = .45) => springE(clamp((t - a) / d));
  // a quick 0 -> 1 -> 0 bump: how a pulse, a button press or a "ping" is made
  const bump = (t, a, d = .3) => { const u = (t - a) / d; return u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0; };
  const seg = (t, a, d, f = ease.o3) => P(t, a, d, f);
  // Why: dots must scatter the same way on every render (frames are rendered in parallel), so "random" is a fixed hash of the index.
  const rnd = i => { const x = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return x - Math.floor(x); };

  // ================================================================ camera: shake bursts and small zoom punches (pure functions of t)
  const tFix = cFix - .02;   // the hard cut to calm
  // Why: shakes are short decaying bursts (6-14 px) on the beats that hurt or land; the biggest is the crash on "drowning".
  const BURSTS = [[cSixty0, 6], [cThree, 8], [cFour0, 6], [cFour1, 8], [cFour2, 12], [cDrown, 14], [cDrown + .3, 10], [cJitter, 6], [cReq, 6]];
  const shake = t => { let x = 0, y = 0; for (const [a, A] of BURSTS) { const u = t - a; if (u < 0 || u > .55) continue; const d = Math.exp(-6.5 * u); x += A * d * Math.sin(u * 95); y += A * .6 * d * Math.sin(u * 80 + 1.3); } return [x, y]; };
  // Why: a slow push-in on the hook keeps frame 1 from ever being still; punches on the 4, 16, 64 slams add weight to the multiplication.
  const zoomAt = t => 1 + (t < cSofia ? .025 * clamp(t / cSofia) : 0) + .02 * (bump(t, cFour0, .35) + bump(t, cFour1, .35) + bump(t, cFour2, .4));
  const ZY = 960;

  // ================================================================ small drawing helpers
  // a group with opacity, translate, rotate and scale about (cx, cy)
  const G = (op, inner, o = {}) => {
    if (op < .01) return '';
    const { tx = 0, ty = 0, s = 1, cx = 0, cy = 0, rot = 0 } = o;
    return `<g opacity="${op.toFixed(3)}" transform="translate(${f2(tx)} ${f2(ty)}) translate(${f2(cx)} ${f2(cy)}) rotate(${f2(rot)}) scale(${s.toFixed(4)}) translate(${f2(-cx)} ${f2(-cy)})">${inner}</g>`;
  };
  // text with a dark halo so it stays readable over dots and glows; centred unless o.a says otherwise
  const T = (x, y, s, fs, fill, o = {}) => `<text x="${f2(x)}" y="${f2(y)}" font-size="${fs}" font-weight="${o.w || 700}" fill="${fill}" text-anchor="${o.a || 'middle'}"${o.m ? ' class="m"' : ''} stroke="${COL.bg}" stroke-width="${f2((o.halo === undefined ? .08 : o.halo) * fs)}" paint-order="stroke" stroke-linejoin="round"${o.ls ? ` letter-spacing="${o.ls}"` : ''}>${s}</text>`;
  // Why: a check mark is a path, not a glyph, so it renders the same everywhere (it is the "answer" sign, white).
  const tick = (x, y, r, fill = COL.white, ink = COL.deep) => `<circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(r)}" fill="${fill}"/>` +
    K.path(`M${f2(x - .42 * r)} ${f2(y + .02 * r)}L${f2(x - .1 * r)} ${f2(y + .34 * r)}L${f2(x + .46 * r)} ${f2(y - .3 * r)}`, ink, r * .2);

  // ================================================================ geometry
  // The chain, top to bottom: phone (small), API, orders, restaurants; the gaps between them carry the request dots.
  const PH = { cx: 540, cy: 600, w: 83, h: 150 };
  const PILL = { x0: 260, x1: 820, h: 110, lx: 500 };
  // Why: the chain sits 15-20 px higher than before so the restaurants pill ends >= 40 px above the caption pill (top ~1331)
  const NODES = { api: { cy: 810, label: 'API' }, orders: { cy: 1020, label: 'orders' }, rest: { cy: 1230, label: 'restaurants' } };
  const GAPS = [{ y0: PH.cy + PH.h / 2, y1: NODES.api.cy - PILL.h / 2 }, { y0: NODES.api.cy + PILL.h / 2, y1: NODES.orders.cy - PILL.h / 2 }, { y0: NODES.orders.cy + PILL.h / 2, y1: NODES.rest.cy - PILL.h / 2 }];
  // the big hook phone: 600 wide, left of centre, its right side holds the counter
  const BIG = { cx: 390, cy: 1130, w: 600, h: 1080 };
  const BTN = { x: 390, y: 1130 + 285 };   // the Track order button in the world (the finger taps here)

  // ================================================================ the phone (hook: big with the button; later: a small node)
  // Why: the big phone stays the hero (it slides to the middle on "Sofia" and taps again on "Track order") until the API pill
  // drops in; only then does it shrink to the top of the chain, so there is no near-empty frame.
  // Why (tSlide): the hook phone must be at its middle spot BEFORE the first caption pill appears (cSofia - .05), otherwise the pill
  // lands on its Track order button; so the slide, the title exit and the counter exit all start 0.48 s before "Sofia".
  const cShrink = cCalls0 - .05, tSlide = cSofia - .48, slide = t => seg(t, tSlide, .5, ease.io3), morph = t => seg(t, cShrink, .5, ease.io3);
  const phoneMk = (t) => {
    if (t >= tFix && t < cRetryAt) return '';
    if (t >= cBackOff + .3) return '';
    const m = morph(t), sl = slide(t), s = lerp(lerp(1, .85, sl), PH.w / BIG.w, m), cx = lerp(lerp(BIG.cx, 540, sl), PH.cx, m), cy = lerp(lerp(BIG.cy, 1000, sl), PH.cy, m);   // Why: it rises and shrinks a little on the slide so its button clears the caption pill
    const back = t >= cRetryAt ? pop(t, cRetryAt, .45) : 1, out = seg(t, cBackOff - .05, .3, ease.io2);
    const press = 1 - .07 * (bump(t, .05, .3) + bump(t, cTrack, .3));
    const ci = 1 - seg(t, cShrink, .16, ease.io2);   // the app contents fade before the phone gets small
    let inner = `<rect x="-300" y="-540" width="600" height="1080" rx="80" fill="${COL.peri}"/><rect x="-282" y="-522" width="564" height="1044" rx="64" fill="url(#scr)"/><rect x="-100" y="-506" width="200" height="26" rx="13" fill="${COL.bg}"/>`;
    if (ci > .01) {
      let c = T(0, -420, 'Uber Eats', 64, COL.label, { halo: 0 });
      c += `<g transform="translate(0 175) scale(1.25)">`;
      // a delivery bag (a tapered body with a strap), so the screen reads as an order
      c += `<path d="M-130 -290H130L160 -80Q161 -50 130 -50H-130Q-161 -50 -160 -80Z" fill="${COL.peri}"/>` + K.path('M-70 -290V-325Q-70 -370 -30 -370H30Q70 -370 70 -325V-290', COL.label, 18) + K.path('M-70 -170Q0 -115 70 -170', COL.indigo, 16) + '</g>';
      c += G(1, `<rect x="-250" y="210" width="500" height="150" rx="75" fill="${COL.white}"/>` + T(0, 308, 'Track order', 68, COL.deep, { halo: 0 }), { cx: 0, cy: 285, s: press });
      inner += G(ci, c);
    }
    if (ci < .99) inner += G(1 - ci, `<circle cx="0" cy="0" r="150" fill="${COL.white}" opacity=".9"/>`);
    // buzz on the tap, a small shake only in the hook
    const bz = t < .5 ? 7 * Math.sin(t * 150) * (1 - t / .5) : 0;
    return G(back * (1 - out), inner, { tx: cx + bz, ty: cy + (t >= cRetryAt ? (1 - back) * -120 : 0), s: s * (t >= cRetryAt ? .8 + .2 * back : 1) });
  };
  // Sofia's finger: a lilac capsule, tip at the Track order button, coral ripples (the request)
  // t0 is the tap time; the finger comes in .35 s before it (not for the first tap, which is already under way on frame 1)
  // Why: the caption pill sits at y 1331-1431, so a fade mask dissolves ripples before they reach it (a caption is never covered by art)
  const FADE = `<defs><linearGradient id="fadeG" gradientUnits="userSpaceOnUse" x1="0" y1="1230" x2="0" y2="1295"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="fadeM" maskUnits="userSpaceOnUse" x="-300" y="0" width="1700" height="2000"><rect x="-300" y="0" width="1700" height="2000" fill="url(#fadeG)"/></mask></defs>`;
  const finger = (t, t0 = .05, bx = BTN.x, first = true, by = BTN.y, side = false) => {
    const out = seg(t, t0 + .5, .35, ease.io2), inn = first ? 1 : seg(t, t0 - .4, .35, ease.o3); if (out >= 1 || inn <= 0) return '';
    // Why (side): the second tap happens with the caption pill right under the button, so that finger comes in from the right (nearly horizontal) instead of from below
    const tx = side ? bx + 175 + out * 160 + (1 - inn) * 420 : bx + 95 + out * 140 + (1 - inn) * 160, ty = side ? by + 24 + 12 * bump(t, t0, .3) : by + 40 + out * 300 + (1 - inn) * 330 + 12 * bump(t, t0, .3);
    let s = '', rings = '';
    for (let k = 0; k < 3; k++) { const u = (t - (t0 - .15 + k * .17)) / .6; if (u > 0 && u < 1) rings += K.ring(bx, by, 40 + 230 * ease.o3(u), COL.coral, 12 - 8 * u, 1 - u); }
    s += side ? FADE + `<g mask="url(#fadeM)">${rings}</g>` : rings;
    s += `<g transform="translate(${f2(tx)} ${f2(ty)}) rotate(${side ? -80 : -22})"><rect x="-46" y="-4" width="92" height="330" rx="46" fill="${COL.lilac}" opacity="${(1 - out).toFixed(3)}"/></g>`;
    return s;
  };

  // ================================================================ hook: dots flying to the counter, the counter, the title
  const CTR = { x: 864, y: 960 };
  const dotFlight = t => {
    let s = '';
    for (let i = 0; i < 110; i++) {
      // Why: the stream is dense at the start (frame 1 already has many dots in the air) and keeps going until the phone shrinks
      const e = -.45 + 2.3 * Math.pow(i / 110, .85), u = (t - e) / .62;
      if (u <= 0 || u >= 1) continue;
      const k = ease.o2(u), x0 = BTN.x + 270, y0 = BTN.y - 120 + (rnd(i) - .5) * 80, cx = 930 + (rnd(i + 7) - .5) * 160, cy = y0 + 60;
      const ex = CTR.x + (rnd(i + 3) - .5) * 200, ey = CTR.y + 110 + rnd(i + 5) * 80;
      const x = (1 - k) * (1 - k) * x0 + 2 * (1 - k) * k * cx + k * k * ex, y = (1 - k) * (1 - k) * y0 + 2 * (1 - k) * k * (y0 - 150) + k * k * ey;
      s += K.dot(x, y, 12 + 4 * rnd(i + 11), COL.coral, Math.min(1, u * 6) * (1 - clamp((u - .8) / .2)));
    }
    return s;
  };
  const counterMk = t => {
    const out = seg(t, tSlide, .25, ease.io2); if (out >= 1) return '';
    // Why: the counter has already started when frame 1 appears (u starts at .1), so the problem is moving from the first frame
    // Why: frame 0 must already say 64 (it matches the huge text), so the counter starts there and pulses on every dot that lands
    const v = 64, hit = .6 * Math.abs(Math.sin(t * 7)) + bump(t, cSixty0, .4), sc = 1 + .06 * hit;
    let s = `<circle cx="${CTR.x}" cy="${CTR.y - 60}" r="${200 + 20 * hit}" fill="url(#coralGlow)"/>`;
    s += K.ring(CTR.x, CTR.y - 60, 135 + 40 * ((t * 1.2) % 1), COL.coral, 6, .5 * (1 - (t * 1.2) % 1));
    s += T(CTR.x, CTR.y, String(v), 215, COL.coral, { m: 1, ls: -6 });
    return G(1 - out, s, { cx: CTR.x, cy: CTR.y - 60, s: sc * (1 - .3 * out) });
  };
  const hookTitle = t => {
    const ex = seg(t, tSlide - .02, .22, ease.io2); if (ex >= 1) return '';
    const sc = (t < .35 ? lerp(1.1, 1, ease.o3(t / .35)) : 1) * (1 + .06 * bump(t, cSixty0, .35)) * (1 - .25 * ex);
    // Why: the title is 112 px (was 128) and sits 80 px lower (baselines 485 / 605) so the topic chip owns y 262-374 above it (lesson d)
    const s = T(540, 485, '1 tap.', 112, COL.white, { ls: -3, halo: .09 }) + `<text x="540" y="605" font-size="112" font-weight="700" fill="${COL.white}" text-anchor="middle" stroke="${COL.bg}" stroke-width="12" paint-order="stroke" stroke-linejoin="round" letter-spacing="-3"><tspan fill="${COL.coral}">64</tspan> requests.</text>`;
    return G(1 - ex, s, { cx: 540, cy: 550, s: sc });
  };

  // ================================================================ the chain: pills, stamps, clock, flood, crack
  // Why: the problem scene and the fixed scene are the same picture in two states, so one pill function serves both.
  const pillBody = (st, o) => {
    const { y, stroke, fill, id } = o, y0 = y - PILL.h / 2;
    let b = `<rect x="${PILL.x0}" y="${y0}" width="${PILL.x1 - PILL.x0}" height="${PILL.h}" rx="55" fill="${fill}" stroke="${stroke}" stroke-width="9"/>`;
    if (o.flood > 0) b += `<clipPath id="fc${id}"><rect x="${PILL.x0}" y="${y0}" width="${PILL.x1 - PILL.x0}" height="${PILL.h}" rx="55"/></clipPath><rect x="${PILL.x0}" y="${f2(y0 + PILL.h * (1 - o.flood))}" width="${PILL.x1 - PILL.x0}" height="${PILL.h}" fill="${COL.coral}" clip-path="url(#fc${id})"/>`;
    return b;
  };
  const labelMk = (y, label, flooded) => T(PILL.lx, y + 22, label, 64, flooded ? COL.white : COL.label, { halo: flooded ? .1 : 0 });
  // the x3 badge: a coral stamp that slams on a pill (white once the fix keeps it only on the phone)
  const stamp = (t, a, x, y, fill = COL.coral) => {
    if (t < a) return '';
    const u = clamp((t - a) / .2), sc = lerp(2.6, 1, ease.o4(u)) * (1 + .08 * bump(t, a + .2, .3));
    return G(clamp(u * 4), `<rect x="${x - 76}" y="${y - 44}" width="152" height="88" rx="30" fill="${fill}"/>` + T(x, y + 22, '×3', 64, COL.deep, { m: 1, halo: 0 }), { cx: x, cy: y, s: sc, rot: -6 * (1 - u) });
  };
  const clock = (t, a, b) => {
    if (t < a || t >= b) return '';
    const k = pop(t, a, .4), ex = seg(t, b - .25, .25, ease.io2), x = 142, y = NODES.rest.cy, ang = (t - a) * 540;
    const hand = (deg, len, w) => K.path(`M${x} ${y}L${f2(x + len * Math.sin(deg * Math.PI / 180))} ${f2(y - len * Math.cos(deg * Math.PI / 180))}`, COL.white, w);
    return G(clamp(k * 2) * (1 - ex), `<circle cx="${x}" cy="${y}" r="62" fill="${COL.deep}" stroke="${COL.coral}" stroke-width="10"/>` + hand(ang, 46, 9) + hand(ang / 12, 30, 11) + `<circle cx="${x}" cy="${y}" r="8" fill="${COL.coral}"/>`, { cx: x, cy: y, s: .4 + .6 * k });
  };
  // one dot layout per count: n dots in rows, centred on the lane, so a count can be read at a glance
  const dotX = (n, i) => n === 1 ? 540 : n === 4 ? 540 + (i - 1.5) * 150 : n === 16 ? 540 + (i - 7.5) * 46 : 540 + (Math.floor(i / 2) - 15.5) * 21.5;
  const dotY = (n, i, g) => { const yc = (g.y0 + g.y1) / 2; return n === 64 ? yc + (i % 2 ? 17 : -17) : yc; };
  const dotR = n => n <= 4 ? 20 : n === 16 ? 14 : 9.5;
  // Why: each stage of a gap is a count that appears at a time; its dots start at their parents' places in the layer above and slide
  // apart, so the viewer sees every dot split into four (the multiplication) rather than a number simply changing.
  const gapDots = (t, gi, stages, col) => {
    const g = GAPS[gi]; let st = null, prev = null;
    for (let k = 0; k < stages.length; k++) if (t >= stages[k].a) { st = stages[k]; prev = stages[k - 1] || null; }
    if (!st) return '';
    const n = st.n, pn = st.pn || (prev ? prev.n : 1), pnl = gi === 0 ? 1 : st.pl;   // parents: the dots of the gap above (or the phone)
    let s = '';
    // Why: while there is only one request it walks down the lane again and again (a trail behind it), so the early chain is never still
    if (n === 1) {
      const ph = ((t - st.a) * 1.25) % 1, sp = ease.io2(ph);
      for (let q = 2; q >= 0; q--) { const pp = clamp(ph - q * .09), yy = lerp(g.y0 - 4, g.y1 + 4, ease.io2(pp)); s += K.dot(540, yy, 20 - q * 5, col, clamp((t - st.a) / .08) * (1 - q * .3) * (ph > .97 ? 0 : 1)); }
      return s;
    }
    for (let i = 0; i < n; i++) {
      const fx = dotX(n, i), fy = dotY(n, i, g), par = pnl ? dotX(pnl, Math.min(pnl - 1, Math.floor(i * pnl / n))) : 540;
      const e = ease.o3(clamp((t - st.a - (i % 4) * .03) / .4)), x = lerp(par, fx, e), bob = 6 * Math.sin(t * 6 + i * 1.7), y = lerp(g.y0 - 20, fy, e) + bob * e;
      s += K.dot(x, y, dotR(n) * (.5 + .5 * e), col, clamp((t - st.a) / .08));
    }
    // the previous stage's dots fade out as the new ones split from them
    if (prev) { const fo = 1 - clamp((t - st.a) / .12); if (fo > .02) for (let i = 0; i < prev.n; i++) s += K.dot(dotX(prev.n, i), dotY(prev.n, i, g), dotR(prev.n), col, fo * .8); }
    return s;
  };
  // the fix chain: the phone keeps x3, API and orders lose theirs (they fly off), 4 white dots between each pair
  const GAPS_BAD = [
    [{ a: cCalls0 + .35, n: 1 }, { a: cFour0, n: 4, pl: 1 }],
    [{ a: cCalls1 + .35, n: 1 }, { a: cFour1, n: 16, pl: 4 }],
    [{ a: cCalls2 + .35, n: 1 }, { a: cFour2, n: 64, pl: 16 }]];
  const GAPS_FIX = [[{ a: cOnly, n: 4, pl: 1 }], [{ a: cOnly + .15, n: 4, pl: 4 }], [{ a: cOnly + .3, n: 4, pl: 4 }]];
  const lane = (t, gi, a) => {   // a faint dashed lane before the dots multiply, so the hop is visible
    const g = GAPS[gi]; if (t < a) return '';
    return K.path(`M540 ${g.y0}V${g.y1}`, COL.peri, 6, `stroke-dasharray="4 18" opacity="${(.5 * clamp((t - a) / .2)).toFixed(2)}"`);
  };

  // Why: the crack is laid out for a restaurants pill centred at y 1245; CK_DY moves it with NODES.rest (now 1230) so it stays on the pill
  const CK_DY = NODES.rest.cy - 1245;
  const crackPts = [[748, 1175], [762, 1205], [740, 1225], [758, 1251], [738, 1277], [752, 1317]].map(([x, y]) => [x, y + CK_DY]);
  const chainMk = t => {
    // the chain does not exist in the hook, during THE FIX, or after the timer bars take over
    const inFix = t >= cRetryAt, inBad = t >= cCalls0 - .1 && t < tFix;
    if (!inBad && !(inFix && t < cBackOff + .3)) return '';
    const col = inFix ? COL.white : COL.coral;
    const exitK = inFix ? seg(t, cBackOff, .3, ease.io2) : 0;
    let s = '', yShift = -60 * exitK;
    const drop = (a) => { const k = pop(t, a, .45); return { k, dy: -130 * (1 - k), op: clamp((t - a) / .08) }; };
    const appear = { api: inFix ? cRetryAt + .12 : cCalls0, orders: inFix ? cRetryAt + .24 : cCalls1, rest: inFix ? cRetryAt + .36 : cCalls2 };
    // lanes and dots
    for (let gi = 0; gi < 3; gi++) {
      const key = ['api', 'orders', 'rest'][gi], a = appear[key] + .35;
      if (!inFix) { s += lane(t, gi, a); s += gapDots(t, gi, GAPS_BAD[gi], col); }
      else { s += lane(t, gi, a); s += gapDots(t, gi, GAPS_FIX[gi], col); }
    }
    // the pills
    for (const key of ['api', 'orders', 'rest']) {
      const n = NODES[key], d = drop(appear[key]); if (d.op < .01) continue;
      let stroke = COL.peri, fill = 'url(#scr)', flood = 0, wob = 0, flooded = false;
      if (key === 'rest' && !inFix) {
        const slow = t >= cSlows;
        if (slow) { stroke = COL.coral; wob = Math.sin((t - cSlows) * 38) * 2.2 * Math.exp(-(t - cSlows) * 1.1) + (t > cFour2 ? 1.5 * Math.sin(t * 45) : 0); }
        flood = seg(t, cAlready - .5, 1.6, ease.io2); flooded = flood > .3;
        if (t >= cFour2 && flood < .02) flood = .02;
      }
      const parts = [pillBody(t, { y: n.cy, stroke, fill, flood, id: key }), labelMk(n.cy, n.label, flooded)];
      let body = parts.join('');
      if (key === 'rest' && !inFix && t >= cDrown + .1) {
        // the crack: two halves, the right one drops and tilts, a white cross lands on the break
        const k = pop(t, cDrown + .1, .35), left = crackPts.map(p => p.join(' ')).join('L'), poly = (side) => `M${side} ${crackPts[0][1]}L${left}L${side} ${crackPts[crackPts.length - 1][1]}Z`;
        body = `<clipPath id="cl"><path d="${poly(200)}"/></clipPath><clipPath id="cr"><path d="${poly(900)}"/></clipPath>` +
          `<g clip-path="url(#cl)">${body}</g>` + `<g clip-path="url(#cr)" transform="translate(${f2(18 * k)} ${f2(16 * k)}) rotate(${f2(5 * k)} 820 ${1300 + CK_DY})">${body}</g>` +
          K.path('M' + left, COL.white, 6, `opacity="${clamp(k * 2).toFixed(2)}"`);
        body += G(clamp(k * 2), K.cross(774, 1245 + CK_DY, 46, COL.white, 17), { cx: 774, cy: 1245 + CK_DY, s: .4 + .6 * k });
        // coral spill out of the crack (Why: it drops only ~50 px so it fades out before the caption pill)
        for (let i = 0; i < 12; i++) { const u = (t - cDrown - .15 - i * .045) / .55; if (u <= 0 || u >= 1) continue; body += K.dot(750 + (rnd(i) - .3) * 70, 1310 + CK_DY + 28 * u * u + 6 * u, 11, COL.coral, 1 - u); }
      }
      if (key === 'rest' && !inFix) body += clock(t, cSlows, cFour2 + 1.5);
      if (key === 'rest' && inFix && t >= cReq - 99) { /* recovery tick is drawn in the 400 scene */ }
      const wobR = key === 'rest' ? wob : 0;
      s += G(d.op, body, { ty: d.dy, cx: 540, cy: n.cy, rot: wobR, s: .85 + .15 * d.k });
    }
    // x3 stamps: slam on "three"; in the fix they fly off API and orders, only the phone keeps its x3
    const sx = 905;
    if (!inFix) {
      const st = (key, a) => stamp(t, a, sx, NODES[key].cy);
      s += st('rest', cThree) + st('orders', cThree + .14) + st('api', cThree + .28) + stamp(t, cThree + .42, 700, PH.cy);
    } else {
      const sa = cRetryAt + .55, fly = cOneLayer + .05;
      const flyOff = (key, a) => { const u = seg(t, a, .5, ease.io2); if (u >= 1) return ''; const base = stamp(t, sa + (key === 'rest' ? 0 : key === 'orders' ? .1 : .2), sx, NODES[key].cy); return u <= 0 ? base : G(1 - 1.8 * u, base, { tx: 90 * u, ty: -180 * u, rot: 30 * u, cx: sx, cy: NODES[key].cy, s: 1 - .5 * u }); };
      s += flyOff('rest', fly) + flyOff('orders', fly + .1) + flyOff('api', fly + .2);
      s += stamp(t, sa + .3, 700, PH.cy, t >= cOnly ? COL.white : COL.coral);
    }
    return G(1 - exitK, s, { ty: yShift });
  };

  // ================================================================ kinetic words in the top slot (one at a time, baseline 440)
  // Why: the owner wants each beat's key words to land huge and leave; they all share one slot so two texts never overlap.
  // Why: SLOT_B is 18 px lower than before (466) so the words clear the docked topic label (x 60-600, y 254-310) with a visible gap
  const SLOT_B = 484, SLOT_M = 505;   // digits are bigger (210 px) so they sit lower; the chain starts below them
  const slotItem = (t, it) => {
    const a = it.a, ex = seg(t, it.b - .1, .12, ease.io2); if (t < a || ex >= 1) return '';
    const fs0 = it.m ? 210 : (it.fs || 190), w = W(it.s, fs0, { w: 700, m: it.m }), fs = Math.floor(fs0 * Math.min(1, 860 / w)), k = pop(t, a, .38), SB = it.m ? SLOT_M : SLOT_B;
    // Why: digits start at 60 % size so the 4, 16 and 64 are huge from their first frame, not small and dim
    let sc = ((it.m ? .6 : .35) + (it.m ? .4 : .65) * k) * (1 - .4 * ex); for (const bt of it.bumps || []) sc *= 1 + .07 * bump(t, bt, .3);
    return G(clamp((t - a) / .07) * (1 - ex), T(540, SB, it.s, fs, it.fill || COL.white, { m: it.m, ls: -2, halo: .09 }), { cx: 540, cy: SB - .35 * fs, s: sc, ty: -34 * ex + (it.ty || 0) });
  };
  const SLOT = [
    { s: 'TRACK ORDER', a: cTrack, b: cHer - .06, fs: 160 },
    { s: 'HER APP', a: cHer, b: cCalls0 - .02, fs: 190 }, { s: '1 CALL', a: cCalls0, b: cCalls0 + 1.1, fs: 190 }, { s: '1 CALL', a: cCalls1, b: cCalls1 + 1.1, fs: 190 }, { s: '1 CALL', a: cCalls2, b: cCalls2 + 1.1, fs: 190 },
    { s: 'SLOWS DOWN', a: cSlows, b: cEvery - .05, fs: 190, fill: COL.coral },
    { s: 'EVERY LAYER', a: cEvery, b: cTimesOut - .04, fs: 170 }, { s: 'TIMES OUT', a: cTimesOut, b: cRetriesW - .04, fs: 190, fill: COL.coral },
    { s: 'RETRIES', a: cRetriesW, b: cThree - .04, fs: 190 }, { s: '×3', a: cThree, b: cFour0 - .05, fs: 200, fill: COL.coral, m: 1 },
    { s: '4', a: cFour0, b: cFour1 - .04, fs: 200, fill: COL.coral, m: 1 }, { s: '16', a: cFour1, b: cFour2 - .04, fs: 200, fill: COL.coral, m: 1 },
    { s: '64', a: cFour2, b: cFrom - .05, fs: 200, fill: COL.coral, m: 1, bumps: [cSixty1, cCallsW] },
    { s: 'FROM 1 TAP', a: cFrom, b: cServer - .06, fs: 170 }, { s: '64', a: cServer, b: cAlready - .04, fs: 190, fill: COL.coral, m: 1 },
    { s: 'ALREADY', a: cAlready, b: cDrown - .04, fs: 190, fill: COL.coral }, { s: 'DROWNING', a: cDrown, b: tFix - .02, fs: 180, fill: COL.coral },
    { s: 'ONE LAYER', a: cOneLayer, b: cOneLayer + .34, fs: 170 },
    { s: 'BACK OFF', a: cBackOff, b: cWith - .06, fs: 190 },
    { s: 'RANDOM', a: cWith, b: cJitter - .04, fs: 190 }, { s: 'JITTER', a: cJitter, b: cNever - .1, fs: 190, fill: COL.coral },
    { s: 'NEVER RETRY', a: cNever, b: cSave - .1, fs: 170 },
  ];
  // 64 -> 4: the coral 64 drops out, then a white 4 lands in its place (the one-layer fix, 64 calls down to 4). Why sequential:
  // the two numbers share one slot, so the 4 pops only after the 64 has gone (no overlapping texts).
  const dropMk = t => {
    const a = cOneLayer + .36, b = cBackOff - .04; if (t < a || t >= b + .3) return '';
    const u = seg(t, a + .34, .12, ease.io3), ex = seg(t, b - .1, .12, ease.io2), a4 = a + .48;
    const num = (s, fill, k, ty, op) => G(op, T(540, SLOT_M, s, 210, fill, { m: 1, ls: -2, halo: .09 }), { cx: 540, cy: SLOT_M - 74, s: k, ty });
    const k64 = pop(t, a, .38), k4 = pop(t, a4, .38);
    return G(1 - ex, num('64', COL.coral, (.35 + .65 * k64) * (1 - .45 * u), 90 * u, clamp((t - a) / .07) * (1 - u)) +
      (t >= a4 ? num('4', COL.white, .35 + .65 * k4, 0, clamp((t - a4) / .07)) : ''), { ty: -20 * ex });
  };
  // THE FIX: a hard cut to calm, one huge white word in the middle
  const fixMk = t => {
    if (t < tFix || t >= cRetryAt) return '';
    const k = pop(t, tFix, .45), ex = seg(t, cRetryAt - .12, .2, ease.io2), w = W('THE FIX', 230, { w: 700 }), fs = Math.floor(230 * Math.min(1, 880 / w));
    const sweep = seg(t, tFix + .15, .5, ease.o3);
    return G(1 - ex, T(540, 990, 'THE FIX', fs, COL.white, { ls: -4, halo: .08 }) + K.R(540 - 280 * sweep, 1040, 560 * sweep, 12, 6, COL.lilac), { cx: 540, cy: 940, s: (.4 + .6 * k) * (1 - .3 * ex) });
  };

  // ================================================================ timer bars (1 s, 2 s, 4 s) and the jitter clump
  const BARS = [{ s: '1 s', a: cOneS, y: 740, w: 230 }, { s: '2 s', a: cTwoS, y: 940, w: 450 }, { s: '4 s', a: cFourS, y: 1140, w: 810 }];
  const barsMk = t => {
    const out = seg(t, cWith - .05, .3, ease.io2); if (t < cOneS || out >= 1) return '';
    let s = '';
    BARS.forEach((b, i) => {
      const k = pop(t, b.a, .5), x0 = 100, w = b.w * clamp(k, 0, 1.1), run = clamp((t - b.a) / (cWith - b.a));
      s += G(clamp((t - b.a) / .06), `<rect x="${x0}" y="${b.y - 75}" width="${f2(w)}" height="150" rx="75" fill="url(#scr)" stroke="${COL.peri}" stroke-width="9"/>` +
        `<rect x="${x0 + 10}" y="${b.y - 65}" width="${f2(Math.max(0, (w - 20) * run))}" height="130" rx="65" fill="${COL.peri}" opacity=".55"/>` +
        T(x0 + 44, b.y + 34, b.s, 100, COL.white, { a: 'start', m: 1, halo: 0 }) +
        K.dot(x0 + b.w + 42, b.y, 24, COL.coral, clamp((t - b.a - .35) / .15)), { cx: x0, cy: b.y, s: .9 + .1 * Math.min(1, k) });
    });
    return G(1 - out, s, { ty: 40 * out });
  };
  const clumpMk = t => {
    const a = cWith, out = seg(t, cNever - .3, .25, ease.io2); if (t < a || out >= 1) return '';
    const k = pop(t, a, .4), burst = seg(t, cJitter, .55, ease.o4), amp = 5 + 20 * seg(t, cRandom, cJitter - cRandom, ease.lin) * (1 - burst);
    let s = K.path('M130 1120H950', COL.peri, 8, 'opacity=".6"');
    for (const x of [130, 340, 550, 760, 950]) s += K.path(`M${x} 1100V1140`, COL.peri, 8, 'opacity=".6"');
    for (let i = 0; i < 16; i++) {
      const cx0 = 540 + (rnd(i + 20) - .5) * 70, cy0 = 930 + (rnd(i + 40) - .5) * 70, tx = 150 + rnd(i + 60) * 780, ty = 780 + rnd(i + 80) * 420;
      const x = lerp(cx0, tx, burst) + (1 - burst) * amp * Math.sin(t * 70 + i * 2.1) * .5, y = lerp(cy0, ty, burst) + (1 - burst) * amp * Math.cos(t * 63 + i * 1.3) * .5 + (burst >= 1 ? 8 * Math.sin(t * 4 + i) : 0);
      s += K.dot(x, y, 20, COL.coral, clamp(k * 2));
    }
    return G(1 - out, s, { cx: 540, cy: 930, s: .7 + .3 * Math.min(1.1, k) });
  };

  // Why: "Back off" has 0.6 s before the first bar, so a big clock ticks there (a visible change every beat, and it says "wait")
  const bigClock = t => {
    const a = cBackOff + .12, b = cOneS - .05; if (t < a || t >= b + .25) return '';
    const k = pop(t, a, .45), ex = seg(t, b, .2, ease.io2), ang = (t - a) * 360, x = 540, y = 900, r = 190;
    const hand = (deg, len, w) => K.path(`M${x} ${y}L${f2(x + len * Math.sin(deg * Math.PI / 180))} ${f2(y - len * Math.cos(deg * Math.PI / 180))}`, COL.white, w);
    let ticks = ''; for (let i = 0; i < 12; i++) { const d = i * 30 * Math.PI / 180; ticks += K.path(`M${f2(x + (r - 30) * Math.sin(d))} ${f2(y - (r - 30) * Math.cos(d))}L${f2(x + (r - 8) * Math.sin(d))} ${f2(y - (r - 8) * Math.cos(d))}`, COL.peri, 8); }
    return G(clamp(k * 2) * (1 - ex), `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#scr)" stroke="${COL.peri}" stroke-width="12"/>` + ticks + hand(ang, 130, 14) + hand(ang / 12, 85, 18) + `<circle cx="${x}" cy="${y}" r="12" fill="${COL.white}"/>`, { cx: x, cy: y, s: (.3 + .7 * k) * (1 - .4 * ex) });
  };

  // ================================================================ 400 bad request: a chip, a struck retry arrow, the restaurants pill recovers
  // Why: the chip and its struck retry arrow land with the words "NEVER RETRY" (not on the later "bad request"), so those words never sit on an empty screen.
  const badMk = t => {
    if (t < cNever - .05 || t >= cSave - .05) return '';
    const k = pop(t, cNever + .05, .4), ck = pop(t, cNever + .45, .35), ex = seg(t, cSave - .2, .2, ease.io2);
    const chipW = W('400 bad request', 84, { w: 700, m: 1 }) + 70, AY = 1005, R = 105;
    let s = G(clamp(k * 2), `<rect x="${f2(540 - chipW / 2)}" y="700" width="${f2(chipW)}" height="140" rx="56" fill="${COL.lilac}"/>` + T(540, 800, '400 bad request', 84, COL.ink, { m: 1, halo: 0 }), { cx: 540, cy: 770, s: .3 + .7 * k });
    // the retry arrow (coral: a retry is a request) with a white cross struck over it
    const arc = `M${540 + R * Math.cos(-.9)} ${AY + R * Math.sin(-.9)}A${R} ${R} 0 1 0 ${540 + R * Math.cos(.4)} ${AY + R * Math.sin(.4)}`;
    s += G(clamp(k * 2) * (1 - .6 * ck), K.path(arc, COL.coral, 24) + `<path d="M${540 + R * Math.cos(-.9) + 46} ${AY + R * Math.sin(-.9) - 6}l-44 42l-9 -64z" fill="${COL.coral}"/>`, { cx: 540, cy: AY, s: .5 + .5 * k });
    s += G(clamp(ck * 2), K.cross(540, AY, 120, COL.white, 28), { cx: 540, cy: AY, s: .4 + .6 * ck });
    // the restaurants pill recovers: white outline, a white tick
    const rk = pop(t, cReq + .2, .5);
    s += G(clamp(rk * 2), `<rect x="${PILL.x0}" y="${NODES.rest.cy - 55}" width="${PILL.x1 - PILL.x0}" height="110" rx="55" fill="url(#scr)" stroke="${COL.white}" stroke-width="9"/>` + labelMk(NODES.rest.cy, 'restaurants', false) + tick(760, NODES.rest.cy, 36), { cx: 540, cy: NODES.rest.cy, s: .8 + .2 * Math.min(1, rk) });
    return G(1 - ex, s);
  };

  // ================================================================ the last lines: save prompt with a bookmark
  const saveMk = t => {
    if (t < cSave - .02 || t >= cEnd) return '';
    const k = pop(t, cSave, .5), fall = 1 - clamp(k > 1 ? 1 : k);
    let s = G(clamp((t - cSave) / .08), `<path d="M470 360H610V600L540 540L470 600Z" fill="${COL.white}" stroke="${COL.peri}" stroke-width="10" stroke-linejoin="round"/>`, { ty: 70 - 240 * fall, cx: 540, cy: 480, s: 1.5 * (1 + .04 * Math.sin((t - cSave) * 7) * (1 - fall)), rot: 4 * Math.sin((t - cSave) * 5) * (1 - fall) });
    // Why: the bookmark is pushed 70 px down (see ty above) so its top corner clears the long docked topic label
    const lines = [['Save this', cSave], ['before your', cBefore], ['next outage.', cNext]];
    lines.forEach(([l, a], i) => { const kk = pop(t, a, .4), y = 850 + i * 165; s += G(clamp((t - a) / .07), T(540, y, l, 128, i === 2 ? COL.lilac : COL.white, { halo: .06 }), { cx: 540, cy: y - 36, s: .5 + .5 * kk, ty: 30 * (1 - kk) }); });
    return s;
  };

  // ================================================================ draw: one SVG per frame, shake on everything but the caption pill
  const DEFS = `<defs><linearGradient id="scr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${COL.indigo}"/><stop offset=".55" stop-color="${COL.deep}"/></linearGradient>` +
    `<radialGradient id="coralGlow"><stop offset="0" stop-color="${COL.coral}" stop-opacity=".30"/><stop offset="1" stop-color="${COL.coral}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="heroGlow"><stop offset="0" stop-color="${COL.indigo}" stop-opacity=".75"/><stop offset="1" stop-color="${COL.indigo}" stop-opacity="0"/></radialGradient></defs>`;
  S.draw(t => {
    if (t >= cEnd) return '';
    const [sx, sy] = shake(t), z = zoomAt(t);
    let s = DEFS + `<g transform="translate(${f2(sx)} ${f2(sy)})">`;
    if (t < cSave - .05) {
      // Why: a soft indigo glow behind the hero gives depth without a coloured background (owner: globe palette only)
      s += `<ellipse cx="540" cy="940" rx="760" ry="900" fill="url(#heroGlow)" opacity=".8"/>`;
      s += `<g transform="translate(540 ${ZY}) scale(${z.toFixed(4)}) translate(-540 ${-ZY})">`;
      // Why: the hook phone, its tap, the dot stream and the counter start 70 px lower so the smaller title fits between the topic
      // chip and the phone; they ease back up with the slide to the middle on "Sofia", so later scenes keep their old layout.
      // The group is also 7 % smaller at first (scaled about the phone's top edge) so the Track order button stays above y 1480.
      const wy = 70 * (1 - slide(t)), hs = 1 - .07 * (1 - slide(t));
      s += chainMk(t) + `<g transform="translate(0 ${f2(wy)}) translate(540 590) scale(${hs.toFixed(4)}) translate(-540 -590)">${phoneMk(t) + finger(t) + dotFlight(t) + counterMk(t)}</g>` + finger(t, cTrack, 540, false, 1000 + 285 * .85, true) + barsMk(t) + clumpMk(t) + bigClock(t) + badMk(t);
      s += hookTitle(t) + fixMk(t);
      for (const it of SLOT) s += slotItem(t, it);
      s += dropMk(t) + '</g>';
    }
    s += saveMk(t);
    return s + '</g>';
  });

  // ================================================================ topic chip (REEL-BRIEF lesson d): the viewer must know the topic from frame 0
  // Why: the reel opened on the problem but never named the subject; a viewer saw the crash and not what it teaches. The chip is
  // big (and in the cover at 1.6 s) while the hook plays, then docks as a small label top-left so a late joiner still sees it.
  const TOPIC = 'TIMEOUTS &amp; RETRIES';
  const CHIP_BIG = 64, CHIP_DOCK = 40;  // px: the brief wants >= 64 big and >= 40 docked
  const CHIP_HOLD = 2.6, CHIP_MOVE = .4;     // s: held >= 2.5 s, then docks during the next cut so the move is hidden in motion
  const CHIP_Y = 262, CHIP_DOCK_Y = 254;     // px: both below the top safe zone (y >= 250); the hook text sits under the big chip
  // Why: lilac caps on the indigo card with the globe's periwinkle rim is the palette's one accent-on-card pairing; it is an HTML
  // layer above the SVG so the camera shake and whip pans never move it (a label that wobbles is harder to read).
  const topicChip = S.mk(TOPIC, 'width:max-content;z-index:25;white-space:nowrap;font:700 64px/1 var(--sans);letter-spacing:.05em;color:#E8D2FF;background:#2C3355;border:3px solid #7E86B8;border-radius:999px;padding:.26em .4em .26em .55em');
  S.each(t => {
    const k = ease.io3(clamp((t - CHIP_HOLD) / CHIP_MOVE)), fs = lerp(CHIP_BIG, CHIP_DOCK, k);
    topicChip.style.fontSize = fs.toFixed(2) + 'px';
    // Why: the docked label is a thin strip (8 px padding) so it stays clear of the kinetic words that start near y 330 in later scenes
    const pv = lerp(.26 * CHIP_BIG, 8, k); topicChip.style.paddingTop = topicChip.style.paddingBottom = pv.toFixed(1) + 'px';
    // Why: left is the centre-aligned big position easing into the left margin (x 60), so measure the chip at its current size
    const w = topicChip.offsetWidth;
    topicChip.style.left = lerp(540 - w / 2, 60, k).toFixed(1) + 'px'; topicChip.style.top = lerp(CHIP_Y, CHIP_DOCK_Y, k).toFixed(1) + 'px';
    // Why: the end card names the topic itself in big type, so the dock label fades out as the card arrives
    const o = 1 - clamp((t - cEnd) / .25); topicChip.style.opacity = o.toFixed(3); topicChip.style.visibility = o < .004 ? 'hidden' : 'visible';
  });

  // ================================================================ end card: wordmark, address, topic line, link in bio
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  S.mk(mark(64, 56), 'left:0;width:1080px;top:560px;display:flex;justify-content:center;align-items:center;gap:20px', endG);
  S.mk('<div style="font:600 150px/1 var(--sans);letter-spacing:-.05em;white-space:nowrap">tech.katta.cc</div>', 'left:0;width:1080px;top:650px;text-align:center', endG);
  const topic = S.mk('<div style="font:600 92px/1.1 var(--sans);letter-spacing:-.03em;color:#E8D2FF;white-space:nowrap">Timeouts and retries</div>', 'left:0;width:1080px;top:860px;text-align:center', endG);
  const bio = S.mk('<span style="display:inline-flex;align-items:center;padding:16px 46px 18px;border-radius:999px;background:var(--light);color:var(--light-ink);font:700 60px/1 var(--mono)">link in bio</span>', 'left:0;width:1080px;top:1040px;text-align:center', endG);
  S.each(t => {
    const a = pop(t, cEnd, .5), o = clamp(a * 2);
    endG.style.opacity = o.toFixed(3); endG.style.visibility = o < .004 ? 'hidden' : 'visible';
    endG.style.transform = `scale(${(.9 + .1 * a).toFixed(4)})`; endG.style.transformOrigin = '540px 900px';
    const b = pop(t, cEnd + .35, .4); bio.style.opacity = clamp(b).toFixed(3); bio.style.transform = `translateY(${((1 - b) * 30 + 7 * Math.sin((t - cEnd) * 5) * b).toFixed(1)}px)`;   // Why: a small bounce keeps the end card alive for its 2.6 s hold
    topic.style.opacity = clamp(pop(t, cEnd + .18, .4)).toFixed(3);
  });

  // ================================================================ lint panels: what is on screen when (an EMPTY line would be a dead moment)
  S.panel('hook: tap, counter, 1 tap 64 requests', 0, cSofia); S.panel('phone shrinks, TRACK ORDER', cSofia, cCalls0); S.panel('chain drops: API, orders, restaurants', cCalls0, cRestSlow);
  S.panel('restaurants slows, clock', cRestSlow, cEvery); S.panel('every layer times out, x3 stamps', cEvery, cFour0); S.panel('4 16 64, dots multiply', cFour0, cFrom);
  S.panel('from 1 tap, server drowning, crack', cFrom, tFix); S.panel('THE FIX', tFix, cRetryAt); S.panel('one layer only, 64 -> 4', cRetryAt, cBackOff);
  S.panel('timer bars 1 2 4', cBackOff, cWith); S.panel('jitter clump scatters', cWith, cNever); S.panel('400 bad request', cNever, cSave); S.panel('save prompt', cSave, cEnd); S.panel('end card', cEnd, S.TOTAL + 1);
};

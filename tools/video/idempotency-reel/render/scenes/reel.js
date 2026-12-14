/* The reel, v3 "attention pilot" (PREPRODUCTION.md section 4). Every time in it is a word cue from audio/reel.words.json.
   One hero object: Sofia's phone, 600 px wide, centred. The payment server sits to its right in the same world; a camera
   whips between "phone", "lane" (both) and "server". Big kinetic words pop in the middle and shrink away; a money counter
   sits in the top slot. Everything except the caption pill and the end card is one SVG drawn per frame in S.draw.
   The globe of the template engine is switched off. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE, COVER } = S, { C, W } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);
  const f2 = K.f2;

  // ================================================================ cues (the narration is the clock)
  const cOnce = cue('once'), cBank = cue('Your bank'), cTwice = cue('twice');
  const cSofia = cue('Sofia'), cPayW = cue('Pay'), cSubway = cue('subway'), cTunnel = cue('tunnel');
  const cPayment = cue('The payment'), cGoes = cue('goes'), cThrough = cue('through'), cReply = cue('reply'), cLost = cue('lost');
  const cSo = cue('So her'), cQuietly = cue('quietly'), cRetries = cue('retries'), cCharges = cue('charges'), cAgain = cue('again');
  const cFix = cue('The fix'), cEvery = cue('every'), cTapW = cue('tap'), cUnique = cue('unique'), cKeyW = cue('key', 0);
  const cRetryW = cue('the retry'), cSame = cue('same'), cServer = cue('The server'), cSeen = cue('seen'), cDont = cue("Don't"), cChargeW = cue('charge', 0);
  const cSend = cue('Send back'), cFirst = cue('first'), cStore = cue('Store'), cKeysW = cue('keys'), cConstraint = cue('constraint');
  const cTwoRetries = cue('two retries'), cCant = cue("can't"), cWin = cue('win');
  const cOne1 = cue('One tap'), cOne2 = cue('one key'), cOne3 = cue('one charge');
  const cSave = cue('Save this'), cBefore = cue('before you'), cBuild = cue('build');
  const cEnd = S.endOf('checkout') + .12;   // the end card follows the last spoken word

  GLOBE.key(0, { op: 0 });   // the template's globe is not part of this reel
  S.capFrom = cSofia;        // the hook has no caption pill (owner: frame 1 is the problem, not subtitles)

  // ================================================================ palette (the globe's family only; PREPRODUCTION section 5)
  const COL = { peri: '#7E86B8', indigo: '#2C3355', deep: '#181B2C', label: '#D9D5E6', grey: '#ABA6BC', lilac: '#E8D2FF', line: '#3B4472', coral: C.req, white: '#FFFFFF', ink: C.lightInk, card: '#232846', bg: '#121218' };

  // ================================================================ easing helpers
  // Why: the owner wants springy pops, not linear fades; one damped spring (about 13 % overshoot) is reused for every pop.
  const springE = x => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-7 * x) * Math.cos(11 * x));
  const pop = (t, a, d = .45) => springE(clamp((t - a) / d));
  // a quick 0 -> 1 -> 0 bump: how a pulse, a button press or a "ping" is made
  const bump = (t, a, d = .3) => { const u = (t - a) / d; return u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0; };
  const seg = (t, a, d, f = ease.o3) => P(t, a, d, f);

  // ================================================================ the camera: x pan, zoom, shake (all pure functions of t)
  const tFix = cFix - .02;        // the hard cut to calm
  // Why: the lane view starts just past the phone's right edge (840), so the phone is either fully in view or not at all (no half phone)
  const CAM_PH = 0, CAM_LANE = 852, CAM_SRV = 920;   // world x at the left edge of the screen: phone, phone+server, server
  // Why: a whip pan is itself a visible change every time the story moves between the phone and the server; each entry is [start, target, duration].
  const CAM = [[cPayment - .05, CAM_LANE, .5], [cSo - .03, CAM_PH, .45], [cRetries - .05, CAM_LANE, .5], [tFix, CAM_PH, .001],
    [cRetryW + 1.1, CAM_SRV, .75], [cSend + .12, CAM_PH, 1.2], [cStore - .1, CAM_SRV, .45], [cOne1 - .3, CAM_PH, .4]];
  const camX = t => { let x = 0; for (const [a, to, d] of CAM) { if (t <= a) break; x = lerp(x, to, ease.io3(clamp((t - a) / d))); if (t < a + d) break; } return x; };
  // Why: shakes are short decaying bursts (6-10 px, owner rule) on the beats that hurt or land; the phone's own buzz is separate.
  const BURSTS = [[cTwice, 10], [cPayW + .0, 6], [cThrough, 8], [cLost, 10], [cAgain, 10], [cSeen, 8], [cDont + .18, 8], [cTwoRetries - .5 + .66, 10], [cCant, 6]];
  const shake = t => { let x = 0, y = 0; for (const [a, A] of BURSTS) { const u = t - a; if (u < 0 || u > .5) continue; const d = Math.exp(-6.5 * u); x += A * d * Math.sin(u * 95); y += A * .6 * d * Math.sin(u * 80 + 1.3); } return [x, y]; };
  // Why: the notifications zoom in on "twice" (the problem in close-up) and slowly push in before it so frame 1 is never still.
  const zoomAt = t => (t < cTwice ? 1 + .04 * clamp(t / cTwice) : t < cSofia ? 1 + .3 * ease.o4(clamp((t - cTwice) / .22)) : 1);
  const FY = 950;
  const frame = t => { const [sx, sy] = shake(t); return { t, cam: camX(t), z: zoomAt(t), sx, sy }; };
  // screen x of a world x under the frame's camera (the shake included, so the edge fade matches what the audit sees)
  const X = (F, wx) => (wx - F.cam - 540) * F.z + 540 + F.sx;
  // Why: text must stay inside x 60-1020; world text that a pan drags toward the edge fades out before it crosses, so it never sits half cropped.
  const edge = (F, x0, x1) => Math.min(clamp((X(F, x0) - 70) / 16), clamp((1010 - X(F, x1)) / 16));

  // ================================================================ small drawing helpers
  // a group with opacity, translate, rotate and scale about (cx, cy)
  const G = (op, inner, o = {}) => {
    if (op < .01) return '';
    const { tx = 0, ty = 0, s = 1, cx = 0, cy = 0, rot = 0 } = o;
    return `<g opacity="${op.toFixed(3)}" transform="translate(${f2(tx)} ${f2(ty)}) translate(${f2(cx)} ${f2(cy)}) rotate(${f2(rot)}) scale(${s.toFixed(4)}) translate(${f2(-cx)} ${f2(-cy)})">${inner}</g>`;
  };
  // world text, centred, faded by the edge rule above
  const wt = (F, x, y, s, fs, fill, o = {}) => {
    const w = W(s, fs, { w: o.w || 700, m: o.m }), op = edge(F, x - w / 2, x + w / 2) * (o.op === undefined ? 1 : o.op);
    return op < .02 ? '' : K.T(x, y, s, fs, fill, { a: 'middle', w: o.w || 700, m: o.m, op });
  };
  // Why: a check mark is a path, not a glyph, so it renders the same everywhere (and it is the "answer" sign, white).
  const tick = (x, y, r, fill = COL.white, ink = COL.deep) => `<circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(r)}" fill="${fill}"/>` +
    K.path(`M${f2(x - .42 * r)} ${f2(y + .02 * r)}L${f2(x - .1 * r)} ${f2(y + .34 * r)}L${f2(x + .46 * r)} ${f2(y - .3 * r)}`, ink, r * .2);
  // a lilac key chip with dark mono text, 60 px; returns markup and its width
  const CHIP_W = W('key 7f3a', 60, { w: 700, m: 1 }) + 48, CHIP_H = 96;
  const chip = (x, y, label = 'key 7f3a') => `<rect x="${f2(x - CHIP_W / 2)}" y="${f2(y - CHIP_H / 2)}" width="${f2(CHIP_W)}" height="${CHIP_H}" rx="30" fill="${COL.lilac}"/>` +
    K.T(x, y + 21, label, 60, COL.ink, { a: 'middle', w: 700, m: 1 });
  const chipAt = (F, x, y, o = {}) => {   // a chip with pop scale / opacity, faded at the screen edge
    const s = o.s === undefined ? 1 : o.s, op = (o.op === undefined ? 1 : o.op) * edge(F, x - CHIP_W / 2 * s, x + CHIP_W / 2 * s);
    return G(op, chip(x, y, o.label), { cx: x, cy: y, s, rot: o.rot || 0 });
  };

  // ================================================================ geometry (world coordinates)
  const PHONE = { x0: 240, x1: 840, y0: 480, cx: 540 };
  // Why: the server is a hero too (about 600 px wide) so the key check reads big; it is centred when the camera is on it
  // Why: the server box ends at y 1270 (was 1380; feet to 1300) so there are >= 24 px between it and the caption pill (top ~1331) in every server scene
  const SRV = { cx: 1460, x0: 1150, x1: 1770, y0: 500, y1: 1270 };
  const YREQ = 780, YREP = 1000;          // the request lane and the reply lane between phone and server
  const BTN = { x: 290, y: 1040, w: 500, h: 160, cx: 540, cy: 1120 };   // the Pay button
  const SLOT = { x: 1260, y: 1100, w: 400, h: 110 };                    // the UNIQUE slot on the server
  const tTap1 = cPayW, tTap2 = cTapW + .3;   // taps: Sofia's, then the fixed flow's

  // ================================================================ the phone
  // Why: the phone is the hero (frame 1 is its lock screen with two charges), so it is drawn once with several screens.
  const phoneMk = (F, t) => {
    let dy = 0, hide = 0;
    if (t >= tFix && t < tFix + 1.0) { const e = pop(t, tFix + .5, .5); dy = 760 * (1 - e); if (t < tFix + .5) hide = 1; }
    if (hide) return '';
    // the buzz: two quick bursts of random-looking jitter in the first two seconds (a phone on a table)
    let bx = 0, by = 0, br = 0;
    if (t < cTwice) { const on = (t % .62) < .4 ? 1 : 0; bx = on * 9 * Math.sin(t * 173); by = on * 6 * Math.sin(t * 131 + 1); br = on * 1.3 * Math.sin(t * 211); }
    const x0 = PHONE.x0, y0 = PHONE.y0 + dy;
    let s = `<g transform="translate(${f2(bx)} ${f2(by + dy)}) rotate(${f2(br)} 540 1000)">`;
    // body and screen: periwinkle frame, deep indigo screen (the globe's land and sea)
    s += `<rect x="${x0}" y="${PHONE.y0}" width="600" height="1500" rx="80" fill="${COL.peri}"/>` +
      `<rect x="${x0 + 18}" y="${PHONE.y0 + 18}" width="564" height="1500" rx="64" fill="url(#scr)"/>` +
      `<rect x="${x0 + 200}" y="${PHONE.y0 + 34}" width="200" height="26" rx="13" fill="${COL.bg}"/>` +
      `<rect x="${x0 - 8}" y="700" width="10" height="130" rx="5" fill="${COL.peri}"/><rect x="${x0 + 598}" y="760" width="10" height="190" rx="5" fill="${COL.peri}"/>`;
    // buzz marks beside the phone, only while it buzzes (so frame 1 reads "this thing is vibrating")
    if (t < cTwice) { const on = (t % .62) < .4; if (on) for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const gx = 540 + sd * (330 + k * 34), h = 90 - k * 22; s += K.path(`M${gx} ${1000 - h}Q${gx + sd * 14} 1000 ${gx} ${1000 + h}`, k === 0 ? COL.white : COL.label, 9, `opacity="${(0.9 - k * .25).toFixed(2)}"`); } }
    // ---- screens
    if (t < cSofia) s += lockScreen(F, t);
    else if (t >= cSo + .22 && t < tFix) s += retryScreen(F, t);
    else if (t >= PAID_T) s += paidScreen(F, t);
    else s += appScreen(F, t);
    return s + '</g>';
  };
  const PAID_T = cSend + .7;   // the receipt reaches the phone: the app swaps to a white tick and the slip sits below it

  // frame 1: bank alerts, two charges, the second one coral
  const lockScreen = (F, t) => {
    let s = wt(F, 540, 632, 'Bank alerts', 60, COL.grey, { w: 600 });
    // Why: the cards are tall and low so the two charges fill the hero phone instead of leaving its lower half empty
    const cards = [{ y: 680, a: cOnce, col: COL.white }, { y: 950, a: cBank, col: COL.coral }];
    cards.forEach((c, i) => {
      const pb = bump(t, c.a, .45), sc = 1 + .075 * pb;
      let inner = `<rect x="270" y="${c.y}" width="540" height="240" rx="40" fill="${COL.card}" ${i ? `stroke="${COL.coral}" stroke-width="7"` : `stroke="${COL.peri}" stroke-width="3"`}/>` +
        wt(F, 298 + W('Uber Eats', 60, { w: 600 }) / 2, c.y + 84, 'Uber Eats', 60, COL.label, { w: 600 }) +
        wt(F, 298 + W('−$32.00', 120, { w: 700 }) / 2, c.y + 204, '−$32.00', 120, c.col, { w: 700 });
      s += G(1, inner, { cx: 540, cy: c.y + 120, s: sc });
    });
    return s;
  };
  // the app: Uber Eats header, a bag, the big Pay button
  const appScreen = (F, t) => {
    const tap = t < cSo ? tTap1 : tTap2, press = 1 - .07 * bump(t, tap, .25);
    const after = t >= tap + .12;
    let s = wt(F, 540, 648, 'Uber Eats', 68, COL.white, { w: 700 });
    // Why: a delivery bag (a tapered body with a strap), so the screen reads as an order and not a padlock
    s += `<path d="M420 760H660L685 960Q686 985 660 985H420Q394 985 395 960Z" fill="${COL.peri}"/>` + K.path('M470 760V730Q470 690 505 690H575Q610 690 610 730V760', COL.label, 16) +
      K.path('M470 860Q540 910 610 860', COL.indigo, 14);
    const lbl = after ? 'Paying…' : 'Pay $32.00';
    s += G(1, `<rect x="${BTN.x}" y="${BTN.y}" width="${BTN.w}" height="${BTN.h}" rx="80" fill="${after ? COL.grey : COL.white}"/>` +
      wt(F, 540, BTN.y + 105, lbl, 76, COL.deep, { w: 700 }), { cx: BTN.cx, cy: BTN.cy, s: press });
    return s;
  };
  // "quietly retries": the app retries by itself, a coral spinner
  const retryScreen = (F, t) => {
    const a = pop(t, cSo + .22, .4), ang = t * 430;
    const arc = (a0, a1, r) => { const p = d => [540 + r * Math.cos(d * Math.PI / 180), 860 + r * Math.sin(d * Math.PI / 180)]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return `M${f2(x0)} ${f2(y0)}A${r} ${r} 0 1 1 ${f2(x1)} ${f2(y1)}`; };
    const body = `<circle cx="540" cy="860" r="110" fill="none" stroke="${COL.indigo}" stroke-width="26"/>` + K.path(arc(ang, ang + 250, 110), COL.coral, 26) +
      wt(F, 540, 1090, 'Retrying…', 84, COL.white, { w: 700 }) + wt(F, 540, 1190, 'by itself', 60, COL.grey, { w: 600, op: pop(t, cQuietly, .3) });
    return G(clamp(a), body, { cx: 540, cy: 960, s: .7 + .3 * a });
  };
  const paidScreen = (F, t) => {
    const a = pop(t, PAID_T, .5);
    // Why: only the tick here, no "Paid" label, so the receipt slip below it is the one readable thing (text no longer overlaps)
    return G(clamp(a), tick(540, 810, 110), { cx: 540, cy: 810, s: .6 + .4 * a });
  };
  // Sofia's finger: a lilac capsule, the tip at (tipX, tipY), with coral (the request) or white (the fix) ripples
  // Why: the caption pill sits at y 1331-1431, so a fade mask dissolves ripples before they reach it (a caption is never covered by art)
  const FADE = `<defs><linearGradient id="fadeG" gradientUnits="userSpaceOnUse" x1="0" y1="1230" x2="0" y2="1295"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="fadeM" maskUnits="userSpaceOnUse" x="-300" y="0" width="1700" height="2000"><rect x="-300" y="0" width="1700" height="2000" fill="url(#fadeG)"/></mask></defs>`;
  const finger = (t, a0, tapT, col) => {
    const inn = seg(t, a0, .35, ease.o3), out = seg(t, tapT + .35, .35, ease.io2);
    if (inn <= 0 || out >= 1) return '';
    // Why: the finger now comes in from the right (body almost horizontal) instead of from below, because from below it passed behind the caption pill
    const tx = lerp(1050, 745, inn) + out * 160, ty = BTN.cy + 14 + 14 * bump(t, tapT - .06, .2);
    let s = '', rings = '';
    for (let k = 0; k < 2; k++) { const u = (t - (tapT + k * .16)) / .6; if (u > 0 && u < 1) rings += K.ring(BTN.cx + 20, BTN.cy, 30 + 190 * ease.o3(u), col, 10 - 6 * u, 1 - u); }
    s += FADE + `<g mask="url(#fadeM)">${rings}</g>`;
    s += `<g transform="translate(${f2(tx)} ${f2(ty)}) rotate(-80)"><rect x="-46" y="-4" width="92" height="320" rx="46" fill="${COL.lilac}" opacity="${(1 - out).toFixed(3)}"/></g>`;
    return s;
  };

  // ================================================================ the server and the lanes
  const serverMk = (F, t) => {
    let s = `<rect x="${SRV.x0}" y="${SRV.y0}" width="620" height="${SRV.y1 - SRV.y0}" rx="64" fill="${COL.peri}"/><rect x="${SRV.x0 + 20}" y="${SRV.y0 + 20}" width="580" height="${SRV.y1 - SRV.y0 - 40}" rx="48" fill="url(#scr)"/>`;
    s += wt(F, SRV.cx, SRV.y0 + 112, 'Server', 72, COL.label, { w: 700 });
    const led = .55 + .45 * Math.sin(t * 6);
    s += `<circle cx="${SRV.x1 - 52}" cy="${SRV.y0 + 58}" r="14" fill="${COL.white}" opacity="${led.toFixed(2)}"/>`;
    s += `<rect x="${SRV.x0 + 100}" y="${SRV.y1}" width="60" height="30" rx="8" fill="${COL.peri}"/><rect x="${SRV.x1 - 160}" y="${SRV.y1}" width="60" height="30" rx="8" fill="${COL.peri}"/>`;
    // the lane lines between phone and server (faint), so the packets have somewhere to run
    s += K.path(`M860 ${YREQ}H${SRV.x0 - 10}`, COL.peri, 6, 'stroke-dasharray="4 20" opacity=".45"') + K.path(`M860 ${YREP}H${SRV.x0 - 10}`, COL.peri, 6, 'stroke-dasharray="4 20" opacity=".45"');
    return s;
  };

  // the first request and the retry: coral dots along the request lane (the moving request is coral)
  const packetMk = (F, t) => {
    let s = '';
    for (const [a, d] of [[cPayment + .05, .55], [cRetries + .05, .8]]) {
      const u = (t - a) / d; if (u <= 0 || u >= 1) continue;
      const x = lerp(860, SRV.x0, ease.io2(u)); s += K.path(`M${f2(x - 130 * u)} ${YREQ}H${f2(x)}`, COL.coral, 12, 'opacity=".5" stroke-dasharray="14 12"') + K.dot(x, YREQ, 30, COL.coral);
    }
    return s;
  };
  // the charge: a white tick flies in from the right and lands on the server; later a second, coral one slams in beside it
  const tickMk = (F, t) => {
    if (t >= tFix) return '';
    let s = '';
    const flyA = cGoes, u = clamp((t - flyA) / .38), land = pop(t, flyA + .3, .4);
    const slide = seg(t, cAgain, .25, ease.o4);
    if (t >= flyA) {
      const x = lerp(2300, 1460, ease.o3(u)) - 80 * slide, y = 880 - 120 * Math.sin(Math.PI * u) * (1 - u), r = lerp(100, 80, slide);
      s += G(1, tick(x, y, r), { cx: x, cy: y, s: u < 1 ? 1.5 - .5 * u : 1 + .1 * Math.sin(Math.PI * clamp((t - flyA - .38) / .3)) });
      const txt = t >= cAgain ? 'Charged $64' : 'Charged $32';
      s += wt(F, SRV.cx, 1090, txt, 72, t >= cAgain ? COL.coral : COL.white, { op: clamp((t - flyA - .3) / .15) });
    }
    if (t >= cAgain) {
      const u2 = clamp((t - cAgain) / .2), x = 1560, y = 880, sc = lerp(3.4, 1, ease.o4(u2)) * (1 + .08 * bump(t, cAgain + .2, .3));
      s += G(clamp(u2 * 3), tick(x, y, 80, COL.coral, COL.white), { cx: x, cy: y, s: sc });
    }
    return s;
  };
  // the reply lane: a white reply grows toward the phone, then snaps in mid-air with a white cross
  const replyMk = (F, t) => {
    // Why: once the camera is back on the phone ("So her app") the old snapped line and cross must not linger on screen
    const gone = seg(t, cSo - .05, .2, ease.io2);
    if (t < cReply - .35 || t >= tFix || gone >= 1) return '';
    return G(1 - gone, replyInner(F, t));
  };
  const replyInner = (F, t) => {
    const grow = seg(t, cReply - .3, .72, ease.io2) * .62, xTip = SRV.x0 - 340 * grow;
    const snapped = t >= cLost;
    let s = '';
    if (!snapped) { s += K.path(`M${SRV.x0} ${YREP}H${f2(xTip)}`, COL.white, 14) + K.path(`M${f2(xTip + 34)} ${YREP - 28}L${f2(xTip)} ${YREP}L${f2(xTip + 34)} ${YREP + 28}`, COL.white, 14); }
    else {
      const u = (t - cLost) / .6, xB = SRV.x0 - 340 * .62;
      s += K.path(`M${SRV.x0} ${YREP}H1060`, COL.white, 14, `opacity="${(1 - .5 * clamp(u)).toFixed(2)}"`);
      // the loose tip falls away
      s += G(1 - clamp(u), K.path(`M1010 ${YREP}H${f2(xB)}`, COL.white, 14) + K.path(`M${f2(xB + 34)} ${YREP - 28}L${f2(xB)} ${YREP}L${f2(xB + 34)} ${YREP + 28}`, COL.white, 14), { ty: 220 * u * u, tx: -50 * u, rot: -35 * u, cx: 980, cy: YREP });
      const k = pop(t, cLost, .35);
      s += G(clamp(k * 2), K.cross(1035, YREP, 38, COL.white, 14), { cx: 1035, cy: YREP, s: .4 + .6 * k });
    }
    return s;
  };

  // ================================================================ the fix on the server: chip, SEEN stamp, ghost tick, receipt, stored keys, UNIQUE slot, the race
  const chipPath = t => { const u = seg(t, cRetryW, 1.95, ease.io2); return [lerp(540, 1460, u), lerp(1010, 990, u) - 130 * Math.sin(Math.PI * u), u]; };
  const fixMk = (F, t) => {
    if (t < tFix + .4) return '';
    let s = '';
    // the key chip on the Pay button (pops on "unique")
    const popK = pop(t, cUnique, .4), pul = 1 + .12 * (bump(t, cSame, .35) + bump(t, cSame + .32, .35));
    if (t >= cUnique && t < cRetryW) s += chipAt(F, 540, 1010, { s: (.2 + .8 * popK) * pul });
    if (t >= cRetryW && t < cSeen - .2 + 99) {
      // the first chip stays on the phone, the retry carries a copy of it to the server
      if (t < PAID_T) s += chipAt(F, 540, 1010, { s: pul });
      const [x, y, u] = chipPath(t);
      const gone = seg(t, cDont - .05, .25, ease.io2);
      if (t < cDont + .3) s += chipAt(F, x, y, { s: (u < 1 ? pul : 1) * (1 + .5 * u) * (1 - .5 * gone), op: 1 - gone });
    }
    // "the server checks": a lilac scan line sweeps the server screen until it finds the key
    if (t >= cServer && t < cSeen) { const u = ((t - cServer) * 1.6) % 1; s += K.R(1180, 640 + 560 * u, 560, 8, 4, COL.lilac, 'opacity=".75"'); }
    // the SEEN stamp on the server, slammed on "seen"
    if (t >= cSeen && t < cDont) {
      const k = clamp((t - cSeen) / .2), sc = lerp(2.8, 1, ease.o4(k)), ex = seg(t, cDont - .05, .2, ease.io2);
      const inner = `<rect x="1215" y="680" width="490" height="210" rx="34" fill="none" stroke="${COL.white}" stroke-width="12"/>` + wt(F, 1405, 832, 'SEEN', 132, COL.white, { w: 700 }) +
        K.path('M1606 790L1640 826L1696 750', COL.white, 22);
      s += G(clamp(k * 3) * (1 - ex), inner, { cx: 1460, cy: 785, s: sc * (1 - .3 * ex), rot: -6 });
    }
    // "don't charge": a ghost second charge tries to appear and is crossed out
    if (t >= cDont + .1 && t < cSend) {
      const u = seg(t, cDont + .1, .35, ease.o3), crossK = pop(t, cDont + .5, .35), fade = seg(t, cDont + 1.0, .3, ease.io2);
      const x = lerp(1900, 1460, u), y = 950;
      s += G((1 - .55 * fade) * clamp(u * 3), K.ring(x, y, 95, COL.coral, 14) + K.path(`M${x - 40} ${y + 4}L${x - 10} ${y + 36}L${x + 44} ${y - 28}`, COL.coral, 18), { cx: x, cy: y });
      s += G(clamp(crossK * 2) * (1 - fade), K.cross(x, y, 70, COL.white, 20), { cx: x, cy: y, s: .4 + .6 * crossK });
    }
    // the first receipt: a white slip pops out of the server and rides back to the phone
    if (t >= cSend && t < cStore + .2) {
      const u = seg(t, cSend + .08, 1.05, ease.o3), popR = pop(t, cSend, .35), land = seg(t, cStore - .15, .25, ease.io2);
      const x = lerp(1460, 540, u), y = lerp(900, 1135, u) - 60 * Math.sin(Math.PI * u);
      const slip = `<path d="M${x - 270} ${y - 135}H${x + 270}V${y + 135}l-30 22l-30 -22l-30 22l-30 -22l-30 22l-30 -22l-30 22l-30 -22l-30 22l-30 -22l-30 22l-30 -22l-30 22l-30 -22l-30 22l-30 -22l-30 22l-30 -22Z" fill="${COL.white}"/>` +
        wt(F, x, y - 4, '$32.00', 110, COL.deep, { w: 700, m: 1 }) + wt(F, x, y + 80, 'paid', 70, COL.indigo, { w: 700 });
      s += G(clamp(popR * 1.5) * (1 - land), slip, { cx: x, cy: y, s: (.3 + .7 * popR), rot: -4 });
    }
    // the stored keys: three chips drop into the server ("store keys")
    if (t >= cStore && t < cTwoRetries + 1.6) {
      const labels = ['key 41c8', 'key 7f3a', 'key d92e'];
      const ex = seg(t, cTwoRetries + 1.2, .3, ease.io2);
      labels.forEach((l, i) => { const a = cKeysW - .1 + i * .16, k = pop(t, a, .4); const y = 760 + i * 110; s += chipAt(F, 1460, y + 6 * Math.sin(t * 5 + i * 2), { label: l, s: (.3 + .7 * k) * (1 - .15 * ex) * (1 + .05 * bump(t, cConstraint + i * .18, .3)), op: clamp(k * 3) * (i === 1 ? 1 : .55) * (1 - ex), rot: 0 }); });
    }
    // the UNIQUE slot: appears on "unique constraint", the race on "two retries at once"
    if (t >= cConstraint - .45 && t < cOne1 - .4) {
      const k = pop(t, cConstraint - .45, .4), win = t >= RACE_A + .62;
      s += G(clamp(k * 2), K.R(SLOT.x, SLOT.y, SLOT.w, SLOT.h, 26, COL.deep, `stroke="${win ? COL.white : COL.lilac}" stroke-width="${win ? 9 : 6}" ${win ? '' : `stroke-dasharray="16 12" stroke-dashoffset="${f2(-t * 60)}"`}`) +
        // Why: the slot breathes and sends out rings while it waits, so the "unique constraint" beat is never a still frame
        // Why: the rings stay inside the server box (clipped to its screen) so they never reach the caption pill below it
        `<clipPath id="srvClip"><rect x="${SRV.x0 + 20}" y="${SRV.y0 + 20}" width="580" height="${SRV.y1 - SRV.y0 - 40}" rx="48"/></clipPath><g clip-path="url(#srvClip)">` + [0, .5].map(o => { const u = ((t - cConstraint + .45) * 1.1 + o) % 1; return K.ring(SRV.cx, SLOT.y + 55, 70 + 150 * u, COL.lilac, 6, .5 * (1 - u)); }).join('') + '</g>' +
        wt(F, SRV.cx, SLOT.y - 24, 'UNIQUE', 60, COL.lilac, { w: 700, m: 1 }), { cx: SRV.cx, cy: SLOT.y + 55, s: .7 + .3 * k });
    }
    if (t >= RACE_A - .3 && t < cOne1 - .3) {
      const sy = SLOT.y + SLOT.h / 2;
      // chip A (from the left) wins the slot; chip B (from the right) bounces off it
      const ua = seg(t, RACE_A, .62, ease.o4), xa = lerp(620, SRV.cx, ua);
      s += chipAt(F, xa, sy, { s: 1 + .1 * bump(t, RACE_A + .6, .3) });
      const ub = seg(t, RACE_A + .15, .5, ease.o3), back = seg(t, RACE_A + .7, .35, ease.o3), xb = lerp(2300, SRV.cx + 230, ub) + back * 520, yb = sy - 150 * Math.sin(Math.PI * back * .9);
      if (t >= RACE_A + .1) s += chipAt(F, xb, yb, { rot: 30 * back, op: 1 - .4 * back });
      const ck = pop(t, RACE_A + .66, .35);
      s += G(clamp(ck * 2), K.cross(SRV.cx + 250, sy - 90, 44, COL.white, 16), { cx: SRV.cx + 250, cy: sy - 90, s: .4 + .6 * ck });
    }
    return s;
  };
  const RACE_A = cTwoRetries - .5;   // the two retries start to race just before "two retries", so the clash lands on "at once"

  // ================================================================ the stamp "x2" on the zoomed notifications
  const stampMk = (F, t) => {
    if (t < cTwice || t >= cSofia) return '';
    const u = clamp((t - cTwice) / .2), sc = lerp(2.6, 1, ease.o4(u)) * (1 + .07 * bump(t, cTwice + .2, .3));
    const txt = `<text x="730" y="1040" font-size="230" font-weight="700" fill="${COL.coral}" text-anchor="middle" stroke="${COL.bg}" stroke-width="26" paint-order="stroke" stroke-linejoin="round">×2</text>`;
    return G(clamp((u - .25) * 5), txt, { cx: 730, cy: 960, s: sc, rot: -10 });
  };

  // ================================================================ the world (everything under the camera)
  const worldMk = (F, t) => {
    if (t >= tFix && t < tFix + .5) return '';   // Why: the hard cut to calm shows only the huge word, nothing of the problem scene
    let s = serverMk(F, t) + phoneMk(F, t) + packetMk(F, t) + replyMk(F, t) + tickMk(F, t) + fixMk(F, t) + stampMk(F, t);
    // the finger: coral ripple for Sofia's tap, white for the fixed flow's tap
    s += finger(t, cSofia + .08, tTap1, COL.coral);
    if (t >= tFix + .5) s += finger(t, cEvery - .06, tTap2, COL.white);
    return s;
  };

  // ================================================================ the tunnel: the background darkens and arches rush toward the viewer
  const tunnelMk = t => {
    const a = clamp((t - cSubway) / .5) * (t < tFix ? 1 : 0); if (a < .01) return '';
    let s = `<rect width="1080" height="1920" fill="#05050a" opacity="${(.62 * a).toFixed(3)}"/>`;
    const ph = (t * .75) % 1;
    for (let k = 0; k < 7; k++) {
      const u = (k + ph) / 7, r = 60 + 1050 * u * u, sw = 3 + 18 * u, op = a * (.12 + .5 * u) * (1 - .35 * u);
      s += K.path(`M${f2(540 - r)} ${f2(990 + r * 1.3)}V990A${f2(r)} ${f2(r)} 0 0 1 ${f2(540 + r)} 990V${f2(990 + r * 1.3)}`, COL.line, sw, `opacity="${op.toFixed(3)}"`);
    }
    return s;
  };

  // ================================================================ kinetic words: huge in the middle, then they shrink away
  // Why: the owner wants each beat's key words to land big (110-200 px) and leave, so the screen is never a still slide.
  const kin = (t, o) => {
    const fs0 = o.fs, longest = Math.max(...o.lines.map(l => W(l.s, fs0, { w: 700 })));
    const fs = Math.floor(fs0 * Math.min(1, 900 / (longest * 1.12)));
    let s = '';
    o.lines.forEach((l, i) => {
      const a = l.a, k = pop(t, a, .38), ex = seg(t, o.out + (o.stagger || 0) * i * 0, .28, ease.io2);
      if (t < a || ex >= 1) return;
      const y = o.y + (i - (o.lines.length - 1) / 2) * fs * 1.05, sc = (.35 + .65 * k) * (1 - .45 * ex);
      s += G(clamp((t - a) / .07) * (1 - ex), `<text x="540" y="${f2(y + fs * .35)}" font-size="${fs}" font-weight="700" fill="${l.fill || o.fill || COL.white}" text-anchor="middle" stroke="${COL.bg}" stroke-width="${f2(fs * .1)}" paint-order="stroke" stroke-linejoin="round" letter-spacing="-2">${l.s}</text>`, { cx: 540, cy: y, s: sc, ty: -34 * ex, rot: o.rot || 0 });
    });
    return s;
  };
  const KINS = [
    { lines: [{ s: 'TAP PAY', a: cSofia }], out: cPayW + .85, y: 400, fs: 150 },
    { lines: [{ s: 'SUBWAY', a: cSubway }, { s: 'TUNNEL', a: cTunnel }], out: cTunnel + .75, y: 850, fs: 190 },
    { lines: [{ s: 'LOST', a: cLost, fill: COL.coral }], out: cLost + .45, y: 425, fs: 220 },
    // Why: the real voice pauses ~1 s after "The fix:" (the stand-in ran straight on), so leaving at "every" kept the huge word over the rising phone
    // for 0.9 s; it now leaves 0.6 s after it lands, as before, and still no later than "every".
    { lines: [{ s: 'THE FIX', a: tFix }], out: Math.min(cEvery - .05, tFix + .6), y: 960, fs: 210 },
    { lines: [{ s: 'UNIQUE', a: cUnique }, { s: 'KEY', a: cKeyW }], out: cKeyW + .8, y: 760, fs: 190 },
    // Why: the top of the server view is otherwise empty while the server checks, so the step is named huge up there
    { lines: [{ s: 'SERVER CHECKS', a: cServer }], out: cSeen - .1, y: 380, fs: 130 },
    { lines: [{ s: 'SAME KEY', a: cSame }], out: cSame + .8, y: 700, fs: 190 },
    { lines: [{ s: 'DON’T', a: cDont }, { s: 'CHARGE', a: cChargeW }], out: cChargeW + .85, y: 780, fs: 190 },
    { lines: [{ s: 'ONLY ONE', a: cCant }, { s: 'WINS', a: cWin }], out: cOne1 - .08, y: 790, fs: 190 },
  ];
  // the closing three: ONE TAP / ONE KEY / ONE CHARGE, stacked, each landing on its beat
  const TRIPLE = { lines: [{ s: 'ONE TAP', a: cOne1 }, { s: 'ONE KEY', a: cOne2 }, { s: 'ONE CHARGE', a: cOne3 }], out: cSave - .08, y: 860, fs: 170 };

  // ================================================================ the money counter (top slot) and the hook title
  // Why: the money counter sits 22 px lower (baseline 442) so it clears the docked topic label (x 60-360, y 254-320)
  const counter = t => {
    let v = null, col = COL.white, a0 = 0;
    if (t >= cThrough && t < tFix) { v = 32; a0 = cThrough; if (t >= cAgain) { v = 32 + Math.round(32 * seg(t, cAgain, .35, ease.lin)); col = COL.coral; a0 = cAgain; } }
    else if (t >= cDont + .55 && t < cOne1 - .1) { v = 32; a0 = cDont + .55; }
    if (v === null) return '';
    // Why: "LOST" takes the top slot for its moment, above the server, so the counter steps aside
    const hideL = seg(t, cLost - .05, .1) * (1 - seg(t, cLost + .8, .2));
    const k = pop(t, a0, .4), sc = .45 + .55 * k, out = Math.max(hideL, t >= cOne1 - .3 ? seg(t, cOne1 - .3, .2) : 0);
    return G(clamp((t - a0) / .06) * (1 - out), K.T(540, 442, '$' + v + '.00', 150, col, { a: 'middle', w: 700 }), { cx: 540, cy: 392, s: sc });
  };
  // Why: the title is 116 px (was 128) and sits at y 484 so the topic chip owns y 262-374 above it (lesson d); the world is pushed down in the hook (see wy)
  const titleMk = t => {
    if (t >= cSofia) return '';
    const fs = Math.floor(116 * Math.min(1, 860 / W('Charged twice.', 116, { w: 700 }))), ex = seg(t, cTwice, .25, ease.io2);
    const sc = (t < .35 ? lerp(1.1, 1, ease.o3(t / .35)) : 1) * (1 + .09 * bump(t, cBank, .3)) * (1 + .2 * ex);
    return G(1 - ex, `<text x="540" y="494" font-size="${fs}" font-weight="700" fill="${COL.white}" text-anchor="middle" stroke="${COL.bg}" stroke-width="12" paint-order="stroke" stroke-linejoin="round" letter-spacing="-3">Charged <tspan fill="${COL.coral}">twice.</tspan></text>`, { cx: 540, cy: 454, s: sc, ty: 20 * ex });
  };

  // ================================================================ the last lines: save prompt with a bookmark
  const saveMk = (F, t) => {
    if (t < cSave - .02 || t >= cEnd) return '';
    const k = pop(t, cSave, .5), fall = 1 - clamp(k > 1 ? 1 : k);
    let s = G(clamp((t - cSave) / .08), `<path d="M470 360H610V600L540 540L470 600Z" fill="${COL.white}" stroke="${COL.peri}" stroke-width="10" stroke-linejoin="round"/>`, { ty: 70 - 240 * fall, cx: 540, cy: 480, s: 1.5 });   // Why: +70 px so the bookmark's top corner clears the docked topic label (IDEMPOTENCY is wide, ends x 450)
    const lines = [['Save this', cSave], ['before you', cBefore], ['build checkout.', cBuild]];
    lines.forEach(([l, a], i) => { const kk = pop(t, a, .4), y = 860 + i * 150; s += G(clamp((t - a) / .07), K.T(540, y, l, 112, i === 2 ? COL.lilac : COL.white, { a: 'middle', w: 700 }), { cx: 540, cy: y - 36, s: .5 + .5 * kk, ty: 30 * (1 - kk) }); });
    return s;
  };

  // ================================================================ draw: one SVG per frame, shake on everything but the caption pill
  const DEFS = `<defs><linearGradient id="scr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${COL.indigo}"/><stop offset=".55" stop-color="${COL.deep}"/></linearGradient></defs>`;
  S.draw((t, Gl) => {
    if (t >= cEnd) return '';
    // Why: the cover is the frame at 1.6 s as it plays (chip, title and phone must keep the spacing the video has), so no cover-only shift any more
    const F = frame(t), dy = 0;
    const scrim = t >= cOne1 - .35 ? .86 * seg(t, cOne1 - .35, .25) : 0;
    let s = DEFS + `<g transform="translate(${f2(F.sx)} ${f2(F.sy + dy)})">`;
    s += tunnelMk(t);
    if (t < cSave - .05) {
      // Why: the hook phone starts 55 px lower so the title fits between the topic chip and the phone; it slides up as "Sofia" starts the story
      const wy = 55 * (1 - seg(t, cSofia - .15, .3, ease.io2));
      s += `<g transform="translate(0 ${f2(wy)}) translate(540 ${FY}) scale(${F.z.toFixed(4)}) translate(-540 ${-FY}) translate(${f2(-F.cam)} 0)">${worldMk(F, t)}</g>`;
      if (scrim > .01) s += `<rect x="-20" y="-20" width="1120" height="1960" fill="#0b0b12" opacity="${scrim.toFixed(3)}"/>`;
      s += titleMk(t) + counter(t);
      for (const k of KINS) s += kin(t, k);
      s += kin(t, TRIPLE);
    }
    s += saveMk(F, t);
    return s + '</g>';
  });

  // ================================================================ topic chip (REEL-BRIEF lesson d): the viewer must know the topic from frame 0
  // Why: the reel opened on the problem but never named the subject; a viewer saw the crash and not what it teaches. The chip is
  // big (and in the cover at 1.6 s) while the hook plays, then docks as a small label top-left so a late joiner still sees it.
  const TOPIC = 'IDEMPOTENCY';
  const CHIP_BIG = 72, CHIP_DOCK = 42;  // px: the brief wants >= 64 big and >= 40 docked
  const CHIP_HOLD = 2.6, CHIP_MOVE = .4;     // s: held >= 2.5 s, then docks during the next cut so the move is hidden in motion
  const CHIP_Y = 262, CHIP_DOCK_Y = 254;     // px: both below the top safe zone (y >= 250); the hook text sits under the big chip
  // Why: lilac caps on the indigo card with the globe's periwinkle rim is the palette's one accent-on-card pairing; it is an HTML
  // layer above the SVG so the camera shake and whip pans never move it (a label that wobbles is harder to read).
  const topicChip = S.mk(TOPIC, 'width:max-content;z-index:25;white-space:nowrap;font:700 72px/1 var(--sans);letter-spacing:.08em;color:#E8D2FF;background:#2C3355;border:3px solid #7E86B8;border-radius:999px;padding:.26em .4em .26em .55em');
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
  const topic = S.mk('<div style="font:600 96px/1.1 var(--sans);letter-spacing:-.03em;color:#E8D2FF">Idempotency</div>', 'left:0;width:1080px;top:860px;text-align:center', endG);
  const bio = S.mk('<span style="display:inline-flex;align-items:center;padding:16px 46px 18px;border-radius:999px;background:var(--light);color:var(--light-ink);font:700 60px/1 var(--mono)">link in bio</span>', 'left:0;width:1080px;top:1040px;text-align:center', endG);
  S.each(t => {
    const a = pop(t, cEnd, .5), o = clamp(a * 2);
    endG.style.opacity = o.toFixed(3); endG.style.visibility = o < .004 ? 'hidden' : 'visible';
    endG.style.transform = `scale(${(.9 + .1 * a).toFixed(4)})`; endG.style.transformOrigin = '540px 900px';
    const b = pop(t, cEnd + .35, .4); bio.style.opacity = clamp(b).toFixed(3); bio.style.transform = `translateY(${((1 - b) * 30 + 7 * Math.sin((t - cEnd) * 5) * b).toFixed(1)}px)`;   // Why: a small bounce keeps the end card alive for its 2.6 s hold
    topic.style.opacity = clamp(pop(t, cEnd + .18, .4)).toFixed(3);
  });

  // ================================================================ lint panels: what is on screen when (an EMPTY line would be a dead moment)
  S.panel('lock screen buzz, two charges', 0, cTwice); S.panel('zoom + x2 stamp', cTwice, cSofia);
  S.panel('app, tap, tunnel', cSofia, cPayment); S.panel('lane: request, charge tick', cPayment, cReply - .3);
  S.panel('reply snaps, LOST', cReply - .3, cSo); S.panel('retry spinner', cSo, cCharges); S.panel('second charge, $64', cCharges, tFix);
  S.panel('THE FIX', tFix, cEvery); S.panel('key chip, retry flies', cEvery, cServer); S.panel('server: seen, don’t charge', cServer, cSend);
  S.panel('receipt back to phone', cSend, cStore); S.panel('stored keys, unique slot, race', cStore, cOne1 - .3);
  S.panel('one tap, one key, one charge', cOne1 - .3, cSave); S.panel('save prompt', cSave, cEnd); S.panel('end card', cEnd, S.TOTAL + 1);
};

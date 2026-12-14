/* The reel, v3 "attention" (PREPRODUCTION.md). Every time in it is a word cue from audio/reel.words.json.
   Frame 0 is the hook already moving: a finger taps a phone, seven glowing slabs burst out of it and fan upward, and the
   huge text "Your tap, 7 layers deep." sits above. Then one full-width slab per layer with its huge number (7 .. 1) and
   ONE big fact chip below it (GET /menu, the padlock, pieces 1 2 3 and :443, 203.0.113.10, the next-hop MAC, the bits);
   a column of the slabs already passed (7 -> 1) runs down the left. "Radio waves" fills the screen, then the L4 / L7
   split (L4 grey and locked sees only :443, L7's lock opens to GET /menu in white), the save prompt and the end card.
   Everything except the caption pill and the end card is one SVG drawn per frame in S.draw; the globe is switched off. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE, COVER } = S, { C, W } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);
  const f2 = K.f2;

  // ================================================================ cues (the narration is the clock)
  const cH7 = cue('seven', 0), cDeep = cue('deep'), cLeaves1 = cue('leaves', 0);
  const cL7 = cue('seven', 1), cHTTP = cue('HTTP'), cWrites = cue('writes', 0), cGet = cue('get'), cMenu = cue('menu');
  const cSix = cue('Six'), cFive = cue('five'), cTLS = cue('TLS'), cLocks = cue('locks');
  const cFour = cue('Four', 0), cTCP = cue('TCP'), cChops = cue('chops'), cPort = cue('port'), cFFT = cue('forty-three');
  const cThree = cue('Three'), cIP = cue('IP'), cSrv = cue("server's"), cAddr = cue('address', 0);
  const cTwo = cue('Two'), cWifi = cue('Wi-Fi'), cNextW = cue('next', 0), cHop = cue('hop');
  const cNumbered = cue('numbered'), cOne = cue('One', 0), cLeaves2 = cue('leaves', 1), cRadio = cue('radio'), cWaves = cue('waves');
  const cAnd = cue("And that's"), cL4 = cue('layer four'), cOnly = cue('only'), cPorts = cue('ports'), cL7b = cue('layer seven'), cRead = cue('read'), cURL = cue('URL');
  const cSave = cue('Save this'), cYourNext = cue('your next'), cSystem = cue('system');
  const cEnd = S.endOf('design') + .12;   // the end card follows the last spoken word

  GLOBE.key(0, { op: 0 });   // the template's globe is not part of this reel
  S.capFrom = cL7;           // the hook has no caption pill (owner: frame 1 is the problem, not subtitles)

  // ================================================================ palette (periwinkle on indigo; coral only for the closed lock and the hex)
  const COL = { peri: '#7E86B8', indigo: '#2C3355', deep: '#181B2C', label: '#D9D5E6', grey: '#ABA6BC', lilac: '#E8D2FF', coral: C.req, white: '#FFFFFF', ink: C.lightInk, bg: '#121218', dull: '#34364A' };
  const hex2 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const toHex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  // Why: the flash on a slab is a mix toward white, so one helper serves every glow and highlight
  const mix = (a, b, k) => { const x = hex2(a), y = hex2(b); return toHex(x.map((v, i) => lerp(v, y[i], k))); };
  // Why: the layers read as one family, lighter for the higher layers (7 lightest .. 1 darkest), as PREPRODUCTION section "Colours" says
  const LC = n => mix('#8E96C8', '#424A7C', (7 - n) / 6);

  // ================================================================ easing helpers
  // Why: the owner wants springy pops, not linear fades; one damped spring (about 13 % overshoot) is reused for every pop.
  const springE = x => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-7 * x) * Math.cos(11 * x));
  const pop = (t, a, d = .45) => springE(clamp((t - a) / d));
  const bump = (t, a, d = .3) => { const u = (t - a) / d; return u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0; };   // a 0 -> 1 -> 0 pulse
  const seg = (t, a, d, f = ease.o3) => P(t, a, d, f);
  // Why: layout values (a chip's height, a row's y) glide between beats; one keyframe tween replaces a pile of ad-hoc lerps
  const tw = (t, keys, f = ease.io3) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i]; return lerp(va, vb, f(clamp((t - a) / (b - a)))); }
    return keys[keys.length - 1][1];
  };
  const G = (op, inner, o = {}) => {
    if (op < .01) return '';
    const { tx = 0, ty = 0, s = 1, cx = 0, cy = 0, rot = 0 } = o;
    return `<g opacity="${op.toFixed(3)}" transform="translate(${f2(tx)} ${f2(ty)}) translate(${f2(cx)} ${f2(cy)}) rotate(${f2(rot)}) scale(${s.toFixed(4)}) translate(${f2(-cx)} ${f2(-cy)})">${inner}</g>`;
  };
  // text: centred by default; o.stroke gives the dark sticker outline that keeps white text readable on any slab shade
  const TX = (x, y, s, fs, fill, o = {}) => `<text x="${f2(x)}" y="${f2(y)}" font-size="${f2(fs)}" font-weight="${o.w || 700}" fill="${fill}" text-anchor="${o.a || 'middle'}"${o.m ? ' class="m"' : ''}${o.op !== undefined ? ` opacity="${f2(o.op)}"` : ''}${o.stroke ? ` stroke="${COL.deep}" stroke-width="${f2(fs * (o.sw || .09))}" paint-order="stroke" stroke-linejoin="round"` : ''}>${s}</text>`;
  const chipRect = (cx, cy, w, h, fill, o = {}) => `<rect x="${f2(cx - w / 2)}" y="${f2(cy - h / 2)}" width="${f2(w)}" height="${f2(h)}" rx="${f2(h * .3)}" fill="${fill}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw || 6}"` : ''}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
  const MW = (s, fs) => W(s, fs, { w: 700, m: 1 });   // mono width, for chips that wrap an address or a request

  // ================================================================ the camera: only short decaying shakes on the beats that land
  const tB7 = cL7 - .06, tB65 = cSix - .06, tB4 = cFour - .06, tB3 = cThree - .06, tB2 = cTwo - .06, tB1 = cOne - .06;
  const tRadio = cRadio - .12, tSplit = cAnd - .06;
  const tLand = cLocks + .02;   // the padlock lands on the message
  const tSlam = tLand;
  // Why: shakes are short bursts (6-12 px) on the beats that slam; the amplitude says how hard
  const BURSTS = [[cH7, 6], [cDeep, 8], [cLeaves1, 10], [tB7, 8], [tB65, 8], [tLand, 12], [tB4, 8], [cChops, 8], [cPort + .1, 8], [tB3, 8], [cSrv + .05, 8], [tB2, 8], [cNextW + .05, 8],
    [tB1, 8], [cRadio + .2, 10], [tSplit, 6], [cL4, 6], [cPorts - .15, 8], [cL7b, 6], [cRead, 8]];
  const shake = t => { let x = 0, y = 0; for (const [a, A] of BURSTS) { const u = t - a; if (u < 0 || u > .5) continue; const d = Math.exp(-6.5 * u); x += A * d * Math.sin(u * 95); y += A * .6 * d * Math.sin(u * 80 + 1.3); } return [x, y]; };

  // ================================================================ shared drawing: impact rings, stamps, locks, slab bodies
  // Why: every stamp and slam gets a ring and sparks so the landing is felt, not just seen
  const slamFx = (t, a, cx, cy, col = COL.white, R = 300) => {
    const u = (t - a) / .42; if (u <= 0 || u >= 1) return '';
    let s = K.ring(cx, cy, 40 + R * ease.o3(u), col, 14 * (1 - u) + 2, .8 * (1 - u));
    for (let k = 0; k < 10; k++) { const ang = (k * 36 + (k * 17) % 11) * Math.PI / 180, r = 60 + R * .85 * ease.o3(u); s += K.dot(cx + r * Math.cos(ang), cy + r * Math.sin(ang), 9 * (1 - u) + 2, col, 1 - u); }
    return s;
  };
  // a stamp: scales in from big, a quick overshoot, a slight rotation settling to straight
  const stamp = (t, a, cx, cy, inner, o = {}) => {
    if (t < a) return '';
    const u = clamp((t - a) / .18), sc = lerp(o.s0 || 2.4, 1, ease.o4(u)) * (1 + .05 * bump(t, a + .18, .3));
    return G(clamp((t - a) / .05), inner, { cx, cy, s: sc, rot: lerp(o.r0 === undefined ? -8 : o.r0, 0, ease.o3(u)) });
  };
  // a padlock centred on its body (cx, cy), s scales it, open 0..1 lifts the right leg of the shackle
  const lockMk = (cx, cy, s, open, fill, ink, wob = 0) => {
    const bw = 220 * s, bh = 170 * s, top = cy - bh / 2, lift = 52 * s * open;
    const sh = `M${f2(cx - 65 * s)} ${f2(top + 6 * s)}V${f2(top - 60 * s - lift)}A${f2(65 * s)} ${f2(65 * s)} 0 0 1 ${f2(cx + 65 * s)} ${f2(top - 60 * s - lift)}V${f2(top + 6 * s - lift)}`;
    return `<g transform="rotate(${f2(wob)} ${f2(cx)} ${f2(cy)})">` + K.path(sh, fill, 26 * s) + K.R(cx - bw / 2, top, bw, bh, 36 * s, fill) +
      `<circle cx="${f2(cx)}" cy="${f2(cy - 10 * s)}" r="${f2(21 * s)}" fill="${ink}"/>` + K.R(cx - 8 * s, cy + 4 * s, 16 * s, 46 * s, 8 * s, ink) + '</g>';
  };
  // a slab: glow, body in its layer colour, a lighter top face and a rim; the flash mixes it toward white
  const slabBody = (cx, cy, w, h, n, o = {}) => {
    const fl = o.flash || 0, col = mix(LC(n), '#FFFFFF', .5 * fl), r = o.r === undefined ? 30 : o.r;
    const gl = o.glow === undefined ? .2 : o.glow;
    return `<g transform="translate(${f2(cx)} ${f2(cy)}) rotate(${f2(o.rot || 0)})">` +
      K.R(-w / 2 - 22, -h / 2 - 22, w + 44, h + 44, r + 20, col, `opacity="${(gl * .5).toFixed(3)}"`) +
      K.R(-w / 2 - 10, -h / 2 - 10, w + 20, h + 20, r + 10, col, `opacity="${(gl + .15 * fl).toFixed(3)}"`) +
      K.R(-w / 2, -h / 2, w, h, r, col) + K.R(-w / 2 + 6, -h / 2 + 6, w - 12, h * .4, Math.max(r - 6, 4), '#FFFFFF', 'opacity=".13"') +
      K.R(-w / 2, -h / 2, w, h, r, 'none', 'stroke="#FFFFFF" stroke-opacity=".28" stroke-width="3"') + '</g>';
  };

  // ================================================================ geometry
  const SL = { x: 196, y: 300, w: 824, h: 480 };                       // the main slab, full width right of the column
  const CHIPC = { x: 78, w: 84, h: 56, y0: 300 };                      // the column of passed slabs, as tall as the main slab
  const PITCH = (SL.h - CHIPC.h) / 6;
  const chipY = n => CHIPC.y0 + (7 - n) * PITCH;

  // ================================================================ the beats (one slab each)
  const BEATS = [
    { n: [7], num: '7', name: 'HTTP', stake: 'WRITES', t0: tB7, tName: cHTTP, tStake: cWrites },
    { n: [6, 5], num: '6·5', name: 'TLS', stake: 'LOCKS', t0: tB65, tName: cTLS, tStake: cLocks },
    { n: [4], num: '4', name: 'TCP', stake: 'CHOPS', t0: tB4, tName: cTCP, tStake: cChops },
    { n: [3], num: '3', name: 'IP', stake: 'ADDRESS', t0: tB3, tName: cIP, tStake: cAddr },
    { n: [2], num: '2', name: 'Wi-Fi', stake: 'NEXT HOP', t0: tB2, tName: cWifi, tStake: cue('addresses') },
    { n: [1], num: '1', name: 'RADIO', stake: 'LEAVES', t0: tB1, tName: cOne + .2, tStake: cLeaves2 },
  ];
  BEATS.forEach((b, i) => { b.t1 = i < 5 ? BEATS[i + 1].t0 : tRadio; });

  // ================================================================ the hook: finger, phone, seven slabs bursting out (frame 0)
  const PIV = [540, 1235];      // the top middle of the phone: the slabs burst from here
  const PH = { x: 290, y: 1235, w: 500, h: 640 };
  const BTNH = { cx: 540, cy: 1730, w: 320, h: 118 };
  const TAP1 = -.1, TAP2 = cLeaves1;
  // Sofia's finger: a lilac capsule, tip on the Pay button, with coral ripples (the moving request is coral)
  const finger = (t, tapT, inT, outT) => {
    const inn = seg(t, inT, .35, ease.o3), out = seg(t, outT, .3, ease.io2);
    if (inn <= 0 || out >= 1) return '';
    const tx = lerp(800, 560, inn) + out * 200, ty = lerp(1990, BTNH.cy + 8, inn) + out * 300 + 14 * bump(t, tapT - .06, .2);
    let s = '';
    for (let k = 0; k < 2; k++) { const u = (t - (tapT + k * .16)) / .6; if (u > 0 && u < 1) s += K.ring(BTNH.cx + 14, BTNH.cy, 30 + 200 * ease.o3(u), COL.coral, 11 - 7 * u, 1 - u); }
    s += `<g transform="translate(${f2(tx)} ${f2(ty)}) rotate(-22)"><rect x="-46" y="-4" width="92" height="230" rx="46" fill="${COL.lilac}" opacity="${(1 - out).toFixed(3)}"/></g>`;
    return s;
  };
  const phoneHook = t => {
    const press = 1 - .07 * (bump(t, TAP1 - .06, .25) + bump(t, TAP2 - .06, .25));
    let s = K.R(PH.x, PH.y, PH.w, PH.h, 64, COL.peri) + K.R(PH.x + 16, PH.y + 16, PH.w - 32, PH.h - 32, 50, 'url(#scr)') + K.R(PH.x + 150, PH.y + 28, 200, 22, 11, COL.bg);
    [[1325, 400, .55], [1410, 340, .4], [1495, 400, .3]].forEach(([y, w, o]) => { s += K.R(540 - w / 2, y, w, 62, 31, COL.peri, `opacity="${o}"`); });
    s += G(1, K.R(BTNH.cx - BTNH.w / 2, BTNH.cy - BTNH.h / 2, BTNH.w, BTNH.h, 55, COL.white), { cx: BTNH.cx, cy: BTNH.cy, s: press });
    return s;
  };
  // the fan: slab k (0 = layer 1 .. 6 = layer 7); angles open wider on "deep", each slab lights in a sweep on "seven" and again on "deep"
  const fanGeom = (k, t) => {
    const pDeep = pop(t, cDeep - .05, .4), kick = bump(t, cLeaves1, .4);
    const ang = (3 - k) * 1.8 * (1 + .6 * pDeep + .3 * kick);
    const cy = 1212 - k * 94 + 6 * Math.sin(t * 3.2 + k * .9), cx = 540 + (k - 3) * 6 * pDeep + 16 * Math.sin(t * 2.4 + k * 1.3);
    const flash = Math.max(bump(t, cH7 + (6 - k) * .07, .3), bump(t, cDeep + k * .07, .3), bump(t, cLeaves1 + k * .04, .3));
    return { cx, cy, ang, flash, w: 700, h: 84 };
  };
  const hookMk = t => {
    const tin = tB7 - .12;                                   // the fan flies into the column from here
    const ex = seg(t, tin, .3, ease.io2);                    // 0..1: the hook (title, phone, rays) leaves
    let s = '';
    // the soft glow behind the burst
    s += `<circle cx="540" cy="1000" r="760" fill="url(#glow)" opacity="${((1 - ex) * .9).toFixed(3)}"/>`;
    // rays out of the phone top, pulsing; sparks flying out
    s += `<circle cx="${PIV[0]}" cy="${PIV[1]}" r="${f2(520 + 50 * Math.sin(t * 6))}" fill="url(#glow)" opacity="${((.9 + .1 * Math.sin(t * 6)) * (1 - ex)).toFixed(3)}"/>`;
    if (ex < 1) {
      for (let r = -9; r <= 9; r++) {
        const a = (r * 8.6 + 0) * Math.PI / 180, len = 240 + 220 * (.5 + .5 * Math.sin(t * 5 + r * 1.7)), st = 80;
        s += K.path(`M${f2(PIV[0] + st * Math.sin(a))} ${f2(PIV[1] - st * Math.cos(a))}L${f2(PIV[0] + (st + len) * Math.sin(a))} ${f2(PIV[1] - (st + len) * Math.cos(a))}`, COL.lilac, 6, `opacity="${((.14 + .12 * Math.abs(Math.sin(r + t * 4))) * (1 - ex)).toFixed(3)}"`);
      }
      for (let k = 0; k < 22; k++) {
        const ph = (t * .9 + k * .137) % 1, a = (-70 + (k * 37) % 140) * Math.PI / 180, r = 160 + 560 * ph;
        s += K.dot(PIV[0] + r * Math.sin(a), PIV[1] - 40 - r * Math.cos(a), 9 * (1 - ph) + 2, k % 3 ? COL.lilac : COL.white, (1 - ph) * (1 - ex));
      }
    }
    // the seven slabs (drawn before the phone so they come out of its top); each flies to its column slot on "tin"
    for (let k = 6; k >= 0; k--) {
      const g = fanGeom(k, t), n = k + 1;
      const tf = tin + (6 - k) * .03, u = seg(t, tf, .34, ease.io3);
      const cx = lerp(g.cx, CHIPC.x + CHIPC.w / 2, u), cy = lerp(g.cy, chipY(n) + CHIPC.h / 2, u), w = lerp(g.w, CHIPC.w, u), h = lerp(g.h, CHIPC.h, u), rot = lerp(g.ang, 0, u);
      if (u >= 1) continue;
      let sl = slabBody(cx, cy, w, h, n, { flash: g.flash, rot, r: lerp(30, 18, u), glow: .2 * (1 - u) });
      const numOp = 1 - clamp(u * 4);
      sl += G(numOp, `<g transform="translate(${f2(cx)} ${f2(cy)}) rotate(${f2(rot)})">${TX(-w / 2 + 64, 26, n, 72, COL.white, { stroke: 1 })}</g>`, {});
      s += G(1, sl, { cx, cy, s: 1 + .06 * g.flash });
    }
    // the phone and the finger fall away with the hook
    s += G(1 - ex, phoneHook(t), { ty: 300 * ex });
    if (t < tin + .1) s += G(1 - ex, finger(t, TAP1, TAP1 - .4, TAP1 + .35) + finger(t, TAP2, TAP2 - .4, TAP2 + .35), { ty: 300 * ex });
    // the title: huge, "7" in lilac; punches on "seven"
    const fs2 = Math.floor(132 * Math.min(1, 880 / W('7 layers deep.', 132, { w: 700 }))), fs1 = Math.floor(fs2 * .9);
    const sc = (t < .35 ? lerp(1.06, 1, ease.o3(t / .35)) : 1) * (1 + .07 * bump(t, cH7, .3));
    s += G(1 - clamp(ex * 2), `<text x="540" y="385" font-size="${fs1}" font-weight="700" fill="${COL.white}" text-anchor="middle" stroke="${COL.bg}" stroke-width="12" paint-order="stroke" stroke-linejoin="round" letter-spacing="-3">Your tap,</text>` +
      `<text x="540" y="535" font-size="${fs2}" font-weight="700" fill="${COL.white}" text-anchor="middle" stroke="${COL.bg}" stroke-width="12" paint-order="stroke" stroke-linejoin="round" letter-spacing="-3"><tspan fill="${COL.lilac}">7</tspan> layers deep.</text>`, { cx: 540, cy: 460, s: sc * (1 + .08 * ex), ty: -30 * ex });
    return s;
  };

  // ================================================================ the column of passed slabs (7 -> 1)
  const colState = (n, t) => {
    for (const b of BEATS) if (b.n.includes(n)) { if (t >= b.t1 + .25) return 2; if (t >= b.t0) return 1; }
    return 0;
  };
  const columnMk = t => {
    const tin = tB7 - .12, out = seg(t, tRadio + .3, .3, ease.io2);
    if (t < tin || out >= 1) return '';
    let s = '';
    for (let n = 7; n >= 1; n--) {
      const k = n - 1, tf = tin + (6 - k) * .03 + .26, a = clamp((t - tf) / .08);
      if (a <= 0) continue;
      const st = colState(n, t), y = chipY(n), op = (st === 0 ? .38 : st === 1 ? 1 : .85) * a;
      const pulse = st === 1 ? .5 + .5 * Math.sin(t * 7) : 0;
      let c = '';
      if (st === 1) c += K.R(CHIPC.x - 7, y - 7, CHIPC.w + 14, CHIPC.h + 14, 24, '#FFFFFF', `opacity="${(.18 + .18 * pulse).toFixed(3)}"`);
      c += K.R(CHIPC.x, y, CHIPC.w, CHIPC.h, 18, LC(n), st === 1 ? 'stroke="#FFFFFF" stroke-width="5"' : '');
      c += TX(CHIPC.x + CHIPC.w / 2, y + 40, n, 42, n >= 6 ? COL.ink : COL.white);
      s += G(op, c);
    }
    return G(1 - out, s);
  };

  // ================================================================ the main slab: huge number, name, stake word
  // Why: the name and the stake word sit right of the number and pop on their spoken words; the ghost reuses this so the title does not vanish as the slab shrinks away
  const slabTexts = (b, t, wN) => {
    let s = '';
    const x0 = SL.x + 48 + wN + 44, x1 = 950, mid = (x0 + x1) / 2;
    const fsName = Math.floor(Math.min(150, (x1 - x0) / (W(b.name, 100, { w: 700 }) / 100)));
    const kn = pop(t, b.tName, .4);
    if (t >= b.tName) s += G(clamp((t - b.tName) / .06), TX(mid, SL.y + 215, b.name, fsName, COL.white, { stroke: 1 }), { cx: mid, cy: SL.y + 170, s: .35 + .65 * kn });
    if (b.stake && t >= b.tStake) {
      const fsS = Math.floor(Math.min(92, (x1 - x0) / (W(b.stake, 100, { w: 700 }) / 100))), ks = pop(t, b.tStake, .4);
      s += G(clamp((t - b.tStake) / .06), TX(mid, SL.y + 365, b.stake, fsS, COL.lilac, { stroke: 1 }), { cx: mid, cy: SL.y + 330, s: .35 + .65 * ks });
    }
    return s;
  };
  const slabLive = (b, t) => {
    const a = t - b.t0, sc = lerp(1.22, 1, springE(clamp(a / .38))), ty = -50 * (1 - ease.o3(clamp(a / .2)));
    const cx = SL.x + SL.w / 2, cy = SL.y + SL.h / 2, n = Math.min(...b.n);
    const glow = .2 + .08 * Math.sin(t * 5);
    let s = slabBody(cx, cy, SL.w, SL.h, n, { glow, r: 56 });
    const fsN = b.num.length > 1 ? 250 : 330, wN = W(b.num, fsN, { w: 700 });
    const nx = SL.x + 48 + wN / 2, nk = pop(t, b.t0 + .04, .45);
    s += G(clamp(a / .05), TX(nx, cy + .36 * fsN, b.num, fsN, COL.white, { stroke: 1, sw: .06 }), { cx: nx, cy, s: lerp(1.5, 1, nk) });
    s += slabTexts(b, t, wN);
    return G(clamp(a / .06), s, { cx, cy, s: sc, ty });
  };
  // the slab that has just been passed shrinks into its slot in the column (its text goes first so nothing overlaps the next slab)
  const slabGhost = (b, t) => {
    const u = seg(t, b.t1, .3, ease.io3); if (u >= 1) return '';
    const lo = Math.min(...b.n), hi = Math.max(...b.n);
    const ty0 = chipY(hi), ty1 = chipY(lo) + CHIPC.h;
    const cx = lerp(SL.x + SL.w / 2, CHIPC.x + CHIPC.w / 2, u), cy = lerp(SL.y + SL.h / 2, (ty0 + ty1) / 2, u), w = lerp(SL.w, CHIPC.w, u), h = lerp(SL.h, ty1 - ty0, u);
    let s = slabBody(cx, cy, w, h, lo, { glow: .2 * (1 - u), r: lerp(56, 18, u) });
    const fsN = b.num.length > 1 ? 250 : 330, wN = W(b.num, fsN, { w: 700 }), nx = SL.x + 48 + wN / 2;
    s += G(1 - seg(t, b.t1, .1, ease.o2), TX(nx, SL.y + SL.h / 2 + .36 * fsN, b.num, fsN, COL.white, { stroke: 1, sw: .06 }) + slabTexts(b, 1e4, wN));
    return s;
  };
  const slabsMk = t => {
    if (t < tB7) return '';
    let s = '';
    for (const b of BEATS) { if (t >= b.t0 && t < b.t1) s += slabLive(b, t); else if (t >= b.t1 && t < b.t1 + .31) s += slabGhost(b, t); }
    return s;
  };

  // ================================================================ the fact below the slab (one big chip per beat)
  const CHW = Math.ceil(W('GET /menu', 130, { w: 700, m: 1 })) + 70;   // pill = the 130 px text + padding; later the hex fits in the same width
  const tType = cHTTP + .15;   // typing starts on "HTTP" and is done in .4 s, so the whole request is readable by "get the menu"
  const CHW_OLD = 790;   // the message chip keeps one width the whole way (GET /menu, then its hex), so it can move and shrink without jumping
  const MSG = 'GET /menu';
  const HEX = ['47', '45', '54', '20', '2f'];   // "GET /" as bytes: the first five bytes of the request
  const scramble = (t, a) => {   // a short hex flicker that settles on the real bytes: the message being encrypted
    const u = (t - a) / .45;
    const real = HEX.join(' ');
    if (u >= 1) return real;
    const ds = '0123456789abcdef'; let o = '';
    for (let i = 0; i < real.length; i++) o += real[i] === ' ' ? ' ' : (i / real.length < u * 1.2 - .1 ? real[i] : ds[Math.floor(((Math.sin(t * 91 + i * 7.3) + 1) * 8)) % 16]);
    return o;
  };
  const msgChip = t => {
    if (t < tB7 + .15 || t >= cChops + .15) return '';
    const cy = tw(t, [[tB65, 1040], [tB65 + .4, 1225], [tB4, 1225], [tB4 + .4, 940]]);
    const h = tw(t, [[tB65, 200], [tB65 + .4, 130], [tB4, 130], [tB4 + .4, 180]]);
    const fs = tw(t, [[tB65, 130], [tB65 + .4, 84], [tB4, 84], [tB4 + .4, 84]]);
    const pk = pop(t, tB7 + .15, .4), split = seg(t, cChops, .15, ease.o2);
    let s = '';
    if (t < tSlam) {
      const typed = Math.ceil(MSG.length * clamp((t - tType) / .4));
      const shown = t < tType ? '' : MSG.slice(0, typed), cur = Math.sin(t * 12) > 0;
      if (t < tType) s += chipRect(540, cy, CHW, h, 'none', { stroke: COL.lilac, sw: 5, dash: '16 12' });
      else s += chipRect(540, cy, CHW, h, COL.lilac);
      const wFull = MSG.length * .6 * fs;
      s += `<text x="${f2(540 - wFull / 2)}" y="${f2(cy + fs * .35)}" font-size="${f2(fs)}" font-weight="700" fill="${COL.ink}" class="m">${shown}${cur && typed < MSG.length ? '<tspan fill="' + COL.coral + '">|</tspan>' : ''}</text>`;
      if (t < tType && cur) s += K.R(540 - 20, cy - fs * .45, 8, fs * .9, 3, COL.lilac);
    } else {
      // after the padlock: dark chip, coral border, coral hex
      const txt = scramble(t, tSlam), jit = t < tSlam + .45 ? 3 * Math.sin(t * 120) : 0;
      s += chipRect(540 + jit, cy, CHW, h, COL.deep, { stroke: COL.coral, sw: 7 }) + TX(540 + jit, cy + fs * .35, txt, fs, COL.coral, { m: 1 });
    }
    return G((1 - split) * clamp(pk * 2), s, { cx: 540, cy, s: (.55 + .45 * pk) * (1 + .12 * split) * (1 + .06 * bump(t, cGet, .35)) }) + (t < tB65 ? slamFx(t, cGet, 540, cy, COL.lilac, 280) : '');
  };
  // the padlock: hovers open, lifts, slams shut on "locks" (closed = coral)
  const lockScene = t => {
    if (t < tB65 + .1 || t >= tB4 + .35) return '';
    const pk = pop(t, tB65 + .1, .45), gone = seg(t, tB4, .3, ease.io2);
    const lift = 70 * seg(t, tLand - .5, .3, ease.o3) * (t < tLand - .2 ? 1 : 0);   // anticipation
    const drop = t >= tLand - .2 ? seg(t, tLand - .2, .22, x => x * x * x) : 0;
    const base = 1020, y = t < tLand - .2 ? base - lift : lerp(base - 70, base, drop);
    const closed = t >= tLand, open = closed ? 0 : 1;
    const settle = closed ? 1 + .12 * bump(t, tLand, .3) : 1;
    let s = lockMk(540, y + 28 * pk * 0, 1, closed ? 0 : open, closed ? COL.coral : COL.lilac, COL.deep, closed ? 0 : 4 * Math.sin(t * 6));
    s += slamFx(t, tLand, 540, 1080, COL.coral, 340);
    return G(clamp(pk * 2) * (1 - gone), s, { cx: 540, cy: 1060, s: (.5 + .5 * pk) * settle * (1 - .6 * gone) });
  };
  // pieces 1 2 3 after the chop: a row that moves down as the packet gets wrapped
  const piecesMk = t => {
    if (t < cChops - .02) return '';
    const fly = seg(t, tRadio, .4, ease.io3), bye = seg(t, tB1, .25, ease.io2); if (fly >= 1 || bye >= 1) return '';   // Why: on layer 1 the pieces become bits and then waves, so they leave the frame instead of crowding the radio waves
    const y = tw(t, [[cChops, 940], [tB3, 940], [tB3 + .4, 1115], [tB2, 1115], [tB2 + .4, 1195]]);
    const w = tw(t, [[tB4, 270], [tB3, 270], [tB3 + .4, 250]]), h = tw(t, [[tB3, 180], [tB3 + .4, 140], [tB2, 140], [tB2 + .4, 110]]);
    const fs = tw(t, [[tB3, 120], [tB3 + .4, 84], [tB2, 84], [tB2 + .4, 64]]), gap = 30;
    let s = '';
    for (let i = 0; i < 3; i++) {
      const k = pop(t, cChops + .02 + i * .07, .4), tx = lerp(540 + (i - 1) * 60, 540 + (i - 1) * (w + gap), ease.o3(clamp((t - cChops) / .35)));
      const wob = (t >= tB1 ? 3 : 0) * Math.sin(t * 9 + i * 2) - 26 * bump(t, cNumbered + i * .16, .3);   // Why: the pieces hop one by one as they are numbered
      let c = K.R(tx - w / 2, y - h / 2 + wob, w, h, h * .22, COL.peri, 'stroke="#FFFFFF" stroke-opacity=".3" stroke-width="3"') + TX(tx, y + fs * .35 + wob, i + 1, fs, COL.deep);
      s += G(clamp(k * 2), c, { cx: tx, cy: y, s: .4 + .6 * k });
    }
    // lift off toward the phone on "radio"
    return G((1 - fly * .85) * (1 - bye), s, { cx: 540, cy: y, tx: 0, ty: (1060 - y) * fly, s: 1 - .85 * fly });
  };
  // Why: the :443 stamp starts at a modest scale (1.7) so it never shows as a faint giant ghost
  const portChip = t => {
    const a = cue('pieces') + .05, gone = seg(t, tB3 - .05, .25, ease.io2);
    if (t < a || gone >= 1) return '';
    const fs = 130, w = MW(':443', fs) + 90;
    const inner = TX(540, 1118, 'port', 56, COL.grey, { w: 600 }) + chipRect(540, 1215, w, 160, COL.lilac) + TX(540, 1215 + fs * .35, ':443', fs, COL.ink, { m: 1 });
    return G(1 - gone, stamp(t, a, 540, 1215, inner, { s0: 1.7 }) + slamFx(t, a + .15, 540, 1215, COL.white, 260) + slamFx(t, cFFT, 540, 1215, COL.lilac, 300), { cx: 540, cy: 1215, s: (1 - .4 * gone) * (1 + .08 * bump(t, cFFT, .35)) });
  };
  const ipChip = t => {
    const a = cue('writes', 1), out = seg(t, tB1 - .02, .25, ease.io2);   // Why: the address is written on "IP writes", not left for the end of the sentence
    if (t < a || out >= 1) return '';
    const sm = seg(t, tB2, .4, ease.io3);
    const cy = lerp(945, 1090, sm), h = lerp(190, 80, sm), fs = lerp(105, 58, sm), w = MW('203.0.113.10', fs) + lerp(70, 44, sm);
    const inner = chipRect(540, cy, w, h, COL.lilac) + TX(540, cy + fs * .35, '203.0.113.10', fs, COL.ink, { m: 1 });
    return G((1 - out) * (1 - .45 * sm), stamp(t, a, 540, cy, inner, { s0: 1.25 }) + (sm < .01 ? slamFx(t, a + .15, 540, 945, COL.white, 300) : ''), { cx: 540, cy, s: 1 - .5 * out });
  };
  const macChip = t => {
    const a = cue('addresses') + .05, out = seg(t, tB1 - .02, .25, ease.io2);
    if (t < a || out >= 1) return '';
    const fs = 104, w = MW('3c:22:fb:01', fs) + 70, cy = 945;
    const inner = chipRect(540, cy, w, 190, COL.lilac) + TX(540, cy + fs * .35, '3c:22:fb:01', fs, COL.ink, { m: 1 });
    return G(1 - out, stamp(t, a, 540, cy, inner, { s0: 1.4 }) + slamFx(t, a + .15, 540, cy, COL.white, 300), { cx: 540, cy, s: 1 - .5 * out });
  };
  const bitsChip = t => {
    const a = tB1 + .25, fly = seg(t, tRadio, .4, ease.io3);
    if (t < a || fly >= 1) return '';
    const fs = 110, w = MW('1011 0010', fs) + 80, cy = 1010, lift = t >= cLeaves2 ? 14 * Math.sin((t - cLeaves2) * 14) : 0;
    const inner = chipRect(540, cy, w, 190, COL.deep, { stroke: COL.white, sw: 6 }) + TX(540, cy + fs * .35, '1011 0010', fs, COL.white, { m: 1 });
    return G(1 - fly * .85, stamp(t, a, 540, cy, inner, { s0: 1.4 }), { cx: 540, cy, tx: 0, ty: (1060 - cy) * fly + lift, s: 1 - .85 * fly });
  };
  // Why: layer 1 turns the bits into radio waves: big arcs leave the slab downward and fill the frame (the owner's review: layer 1 was a bare slab).
  // Arcs are born at the slab's bottom edge on "leaves", grow to near the caption pill and fade out before touching it.
  const wavesMk = t => {
    const a = cLeaves2 - .1, fly = seg(t, tRadio, .3, ease.io2);
    if (t < a || fly >= 1) return '';
    let s = '';
    for (let k = 0; k < 5; k++) {
      const u = (((t - a) * .8 + k * .2) % 1), r = 90 + 500 * ease.o2(u), op = Math.min(1, u * 6) * Math.pow(1 - u, .45);
      const a0 = 28 * Math.PI / 180, x0 = 540 - r * Math.cos(a0), x1 = 540 + r * Math.cos(a0), yy = 800 + r * Math.sin(a0);
      s += K.path(`M${f2(x0)} ${f2(yy)}A${f2(r)} ${f2(r)} 0 0 0 ${f2(x1)} ${f2(yy)}`, k % 2 ? COL.lilac : COL.white, 16 + 10 * (1 - u), `opacity="${(.9 * op).toFixed(3)}" stroke-linecap="round"`);
    }
    return G(1 - fly, s);
  };
  const factsMk = t => wavesMk(t) + msgChip(t) + lockScene(t) + piecesMk(t) + portChip(t) + ipChip(t) + macChip(t) + bitsChip(t);

  // ================================================================ radio waves: the packet flies into the phone and the screen fills with rings
  const radioMk = t => {
    const out = seg(t, tSplit - .05, .3, ease.io2);
    if (t < tRadio || out >= 1) return '';
    const pk = seg(t, tRadio - .02, .45, ease.o3), ty = (1 - pk) * 760,   // Why: no spring here, an overshoot would push the phone into the RADIO WAVES words
      tRing = cRadio + .2, cx = 540, cy = 840;
    let s = `<circle cx="540" cy="900" r="800" fill="url(#glow)" opacity=".8"/>`;
    // rings: each ring is born at the phone and grows to fill the screen
    for (let k = 0; k < 9; k++) {
      const u = (t - tRing - k * .14) * .8; if (u <= 0) continue;
      const ph = u % 1, r = 90 + 1250 * ease.o2(ph), col = k % 2 ? COL.lilac : COL.white;
      s += K.ring(cx, cy, r, col, 8 + 26 * ph, .9 * Math.pow(1 - ph, 1.3));
    }
    // the phone (small, in the middle, the source of the waves)
    let ph = K.R(360, 760, 360, 600, 60, COL.peri) + K.R(376, 776, 328, 568, 46, 'url(#scr)') + K.R(470, 792, 140, 18, 9, COL.bg);
    const wf = t - tRing;
    [[60, 0], [118, .18], [176, .36]].forEach(([r, d]) => { const o = wf < 0 ? .25 : .35 + .65 * (.5 + .5 * Math.sin((wf - d) * 8)); ph += K.path(`M${f2(540 - r * .8)} ${f2(1150 - r * .6)}A${r} ${r} 0 0 1 ${f2(540 + r * .8)} ${f2(1150 - r * .6)}`, COL.white, 18, `opacity="${o.toFixed(2)}"`); });
    ph += `<circle cx="540" cy="1190" r="18" fill="${COL.white}"/>`;
    s += G(1, ph, { ty: ty - 70 });   // Why: the phone sits above the caption pill (y 1330)
    s += slamFx(t, tRing, cx, cy + 40, COL.lilac, 420);
    // the kinetic words (stake words), with a dark outline so rings behind them never touch the letters
    const kw = (str, a, y) => { const k = pop(t, a, .38); return t < a ? '' : G(clamp((t - a) / .07), TX(540, y, str, 200, COL.white, { stroke: 1, sw: .1 }), { cx: 540, cy: y - 70, s: .35 + .65 * k }); };
    s += kw('RADIO', cRadio, 470) + kw('WAVES', cWaves, 665);
    return G(1 - out, s);
  };

  // ================================================================ the L4 / L7 split
  const panelA = { y: 290, h: 470 }, panelB = { y: 810, h: 480 };
  const splitMk = t => {
    const exit = seg(t, cSave - .15, .25, ease.io2);
    if (t < tSplit || exit >= 1) return '';
    let s = '';
    // ---- panel A: L4, grey, locked: it sees :443 at once and the request only as a blurred, crossed-out chip
    {
      const k = pop(t, tSplit, .45), slide = (1 - k) * -700, y0 = panelA.y, cyL = y0 + 190, cy2 = y0 + 365;
      let p = K.R(70, y0, 940, panelA.h, 50, COL.dull, `stroke="${COL.grey}" stroke-width="5"`);
      const kl = pop(t, tSplit + .2, .4);
      p += G(clamp((t - tSplit - .2) / .06), TX(110, y0 + 250, 'L4', 190, COL.grey, { a: 'start' }), { cx: 210, cy: y0 + 170, s: .4 + .6 * kl });
      p += lockMk(880, cyL - 20, .75, 0, COL.grey, COL.dull, 2.5 * Math.sin(t * 2.5) + 9 * bump(t, cL4, .5) * Math.sin(t * 40));
      const ko = pop(t, cL4 + .1, .4);
      if (t >= cL4 + .1) p += G(clamp((t - cL4 - .1) / .06), TX(610, y0 + 235, 'ports only', 62, COL.label, { w: 600 }), { cx: 610, cy: y0 + 205, s: .4 + .6 * ko });
      // Why: ":443" lands on "layer four" itself, so the card is never an empty placeholder
      const ap = cL4 + .05, cxA = 330;
      if (t >= ap) { const inner = chipRect(cxA, cy2, MW(':443', 120) + 90, 150, COL.grey) + TX(cxA, cy2 + 120 * .35, ':443', 120, COL.deep, { m: 1 }); p += stamp(t, ap, cxA, cy2, inner, { s0: 2.4 }) ; }
      // what L4 cannot read: GET /menu blurred, with a coral cross ("can't see")
      const ah = cL4 + .35, kh = pop(t, ah, .4), kx = pop(t, ah + .2, .35);
      if (t >= ah) {
        p += G(clamp((t - ah) / .08), `<g filter="url(#blur)" opacity=".8">${chipRect(760, cy2, MW('GET /menu', 64) + 56, 130, COL.dull, { stroke: COL.grey, sw: 4 })}${TX(760, cy2 + 64 * .35, 'GET /menu', 64, COL.label, { m: 1 })}</g>`, { cx: 760, cy: cy2, s: .5 + .5 * kh });
        p += G(clamp(kx * 2), K.cross(760, cy2, 50, COL.coral, 16), { cx: 760, cy: cy2, s: .4 + .6 * kx });
      }
      s += G(clamp(k * 2), p, { tx: slide });
    }
    // ---- panel B: L7, shown dimmed from the start so the screen is full, then lit: the lock opens and the request shows in white
    {
      const k = pop(t, tSplit + .15, .45), slide = 0, rise = (1 - clamp(k)) * 90, y0 = panelB.y, cyL = y0 + 170;   // Why: B rises in place (no sideways slide) so its text never crosses the safe area
      const dim = lerp(.4, 1, seg(t, cL7b - .2, .3, ease.io2)), openK = seg(t, cCanW, .35, ease.o3);
      let p = K.R(70, y0, 940, panelB.h, 50, COL.indigo, `stroke="${COL.white}" stroke-width="${f2(4 + 3 * openK)}"`);
      const kl = pop(t, tSplit + .3, .4);
      p += G(clamp((t - tSplit - .3) / .06), TX(110, y0 + 235, 'L7', 190, COL.white, { a: 'start' }), { cx: 210, cy: y0 + 150, s: .4 + .6 * kl });
      p += lockMk(890, y0 + 190, .65, openK, COL.white, COL.indigo,   // Why: s .65 at y0+190 keeps the opened shackle inside the card and clear of the 'reads the URL' text
         t >= cCanW ? 4 * Math.sin(t * 7) * (1 - openK) : 0);
      const ku = pop(t, cCanW + .15, .4);
      if (t >= cCanW + .15) p += G(clamp((t - cCanW - .15) / .06), TX(585, y0 + 230, 'reads the URL', 56, COL.lilac, { w: 600 }), { cx: 585, cy: y0 + 200, s: .4 + .6 * ku });
      const cyC = y0 + 345, fsC = 116, wC = MW('GET /menu', fsC) + 80, ar = cCanW + .1;
      // before it can read: the same request, blurred and grey (the lock is shut), then it sharpens to a white chip
      if (t < ar + .15) p += G(1 - seg(t, ar, .15), `<g filter="url(#blur)">${chipRect(540, cyC, wC, 150, COL.dull, { stroke: COL.grey, sw: 4 })}${TX(540, cyC + fsC * .35, 'GET /menu', fsC, COL.label, { m: 1 })}</g>`);
      if (t >= ar) {
        const inner = chipRect(540, cyC, wC, 150, COL.white) + TX(540, cyC + fsC * .35, 'GET /menu', fsC, COL.deep, { m: 1 });
        p += slamFx(t, ar + .15, 540, cyC, COL.white, 300) + stamp(t, ar, 540, cyC, inner, { s0: 1.3, r0: 5 });   // Why: sparks first so the opaque chip covers them instead of cutting through its letters
      }
      s += G(clamp(k * 2) * dim, p, { tx: slide, ty: rise });
    }
    return G(1 - exit, s);
  };
  const cCanW = cue('can');

  // ================================================================ the last lines: save prompt with a bookmark
  const saveMk = t => {
    if (t < cSave - .02 || t >= cEnd) return '';
    const k = pop(t, cSave, .5), fall = 1 - clamp(k > 1 ? 1 : k);
    let s = G(clamp((t - cSave) / .08), `<path d="M470 360H610V600L540 540L470 600Z" fill="${COL.white}" stroke="${COL.peri}" stroke-width="10" stroke-linejoin="round"/>`, { ty: -240 * fall + (k >= 1 ? 14 * Math.sin((t - cSave) * 5) : 0), cx: 540, cy: 480, s: 1.5 + .06 * bump(t % 1, 0, 1) });
    if (t > cSave + .3) { const u = ((t - cSave) * .9) % 1; s += K.ring(540, 480, 120 + 220 * u, COL.lilac, 8, .5 * (1 - u)); }
    const lines = [['Save this', cSave], ['for your next', cYourNext], ['system design.', cSystem]];
    lines.forEach(([l, a], i) => { const kk = pop(t, a, .4), y = 860 + i * 150, fs = i === 1 ? 100 : 112; s += G(clamp((t - a) / .07), TX(540, y, l, fs, i === 2 ? COL.lilac : COL.white, { stroke: 1 }), { cx: 540, cy: y - 36, s: .5 + .5 * kk, ty: 30 * (1 - kk) }); });
    return s;
  };

  // ================================================================ draw: one SVG per frame, shake on everything but the caption pill
  const DEFS = `<defs><linearGradient id="scr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${COL.indigo}"/><stop offset=".55" stop-color="${COL.deep}"/></linearGradient>` +
    `<filter id="blur" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="7"/></filter><radialGradient id="glow"><stop offset="0" stop-color="${COL.indigo}" stop-opacity=".95"/><stop offset="1" stop-color="${COL.indigo}" stop-opacity="0"/></radialGradient></defs>`;
  S.draw((t, Gl) => {
    if (t >= cEnd) return '';
    const [sx, sy] = shake(t), dy = COVER ? 44 : 0;
    let s = DEFS + `<g transform="translate(${f2(sx)} ${f2(sy + dy)})">`;
    if (t < cSave - .05) {
      if (t < tB7 + .5) s += hookMk(t);
      s += columnMk(t) + slabsMk(t);
      if (t < tRadio + .35) s += factsMk(t);
      s += radioMk(t) + splitMk(t);
    }
    s += saveMk(t);
    return s + '</g>';
  });

  // ================================================================ end card: wordmark, address, topic line, link in bio
  const pop2 = (t, a, d = .45) => springE(clamp((t - a) / d));
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  S.mk(mark(64, 56), 'left:0;width:1080px;top:560px;display:flex;justify-content:center;align-items:center;gap:20px', endG);
  S.mk('<div style="font:600 150px/1 var(--sans);letter-spacing:-.05em;white-space:nowrap">tech.katta.cc</div>', 'left:0;width:1080px;top:650px;text-align:center', endG);
  const topic = S.mk('<div style="font:600 96px/1.1 var(--sans);letter-spacing:-.03em;color:#E8D2FF">OSI model</div>', 'left:0;width:1080px;top:860px;text-align:center', endG);
  const bio = S.mk('<span style="display:inline-flex;align-items:center;padding:16px 46px 18px;border-radius:999px;background:var(--light);color:var(--light-ink);font:700 60px/1 var(--mono)">link in bio</span>', 'left:0;width:1080px;top:1040px;text-align:center', endG);
  S.each(t => {
    const a = pop2(t, cEnd, .5), o = clamp(a * 2);
    endG.style.opacity = o.toFixed(3); endG.style.visibility = o < .004 ? 'hidden' : 'visible';
    endG.style.transform = `scale(${(.9 + .1 * a).toFixed(4)})`; endG.style.transformOrigin = '540px 900px';
    const b = pop2(t, cEnd + .35, .4); bio.style.opacity = clamp(b).toFixed(3); bio.style.transform = `translateY(${((1 - b) * 30 + 7 * Math.sin((t - cEnd) * 5) * b).toFixed(1)}px)`;   // Why: a small bounce keeps the end card alive for its 2.6 s hold
    topic.style.opacity = clamp(pop2(t, cEnd + .18, .4)).toFixed(3);
  });

  // ================================================================ lint panels: what is on screen when (an EMPTY line would be a dead moment)
  S.panel('hook: tap, slabs burst, title', 0, tB7); S.panel('slab 7 HTTP, GET /menu', tB7, tB65); S.panel('slab 6.5 TLS, padlock', tB65, tB4);
  S.panel('slab 4 TCP, pieces, :443', tB4, tB3); S.panel('slab 3 IP, address', tB3, tB2); S.panel('slab 2 Wi-Fi, next hop MAC', tB2, tB1);
  S.panel('slab 1 radio, bits, waves', tB1, tRadio); S.panel('radio waves', tRadio, tSplit); S.panel('L4 vs L7', tSplit, cSave - .15);
  S.panel('save prompt', cSave - .15, cEnd); S.panel('end card', cEnd, S.TOTAL + 1);
};

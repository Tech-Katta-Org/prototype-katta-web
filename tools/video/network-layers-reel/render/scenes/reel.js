/* The reel, v3 "attention" (PREPRODUCTION.md). Every time in it is a word cue from audio/reel.words.json.
   Frame 0 is the problem already moving: a big router with a coral padlock over a blurred "POST /orders" note and the
   huge text "Your router can't see your order." Then Sofia's phone taps Order and a coral envelope (the packet) bursts out
   with four labels on its outside (MAC, IP, port, a sealed flap). A spotlight lights one label per machine (Wi-Fi: MAC;
   router: IP, which flips to the public address), the envelope zips through 12 routers while a huge TTL counts 64 -> 52,
   a lost packet loops until its TTL hits 0 and pops, the layer 7 load balancer opens the envelope and reads POST /orders,
   a split shows the router's crossed-out rule and the load balancer's ticked one, then the save prompt and the end card.
   Everything except the caption pill and the end card is one SVG drawn per frame in S.draw; the globe is switched off. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE, COVER } = S, { C, W } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);
  const f2 = K.f2;

  // ================================================================ cues (the narration is the clock)
  const cNo = cue('no'), cIdea = cue('idea'), cOrdered = cue('ordered');
  const cSofia = cue('Sofia'), cTaps = cue('taps'), cOrder = cue('Order');
  const cWifi = cue('Wi-Fi'), cReads0 = cue('reads', 0), cOne1 = cue('one', 0), cWhich = cue('which');
  const cRouter1 = cue('Her router'), cReads1 = cue('reads', 1), cOne2 = cue('one', 1), cAddr1 = cue('address', 0), cSwaps = cue('swaps'), cPublic = cue('public');
  const cDozen = cue('dozen'), cStill = cue('still'), cCounter = cue('counter'), cDrops = cue('drops'), cHop = cue('hop'), cSo = cue('so', 0), cLost = cue('lost'), cDie = cue('die');
  const cOnly = cue('Only'), cLayer1 = cue('layer', 0), cOpens = cue('opens'), cReads2 = cue('reads', 2), cPost = cue('post');
  const cSoR = cue('So', 1), cCant = cue("can't"), cBlock = cue('block'), cURL = cue('URL');
  const cLayer2 = cue('layer', 1), cLB2 = cue('load balancer', 1), cCan = cue('can');
  const cSave = cue('Save this'), cBefore = cue('before your'), cDebug = cue('debugging');
  const cEnd = S.endOf('session') + .12;   // the end card follows the last spoken word

  GLOBE.key(0, { op: 0 });   // the template's globe is not part of this reel
  S.capFrom = cSofia;        // the hook has no caption pill (owner: frame 1 is the problem, not subtitles)

  // ================================================================ palette (the globe's family only; coral is the packet in flight and the problem)
  const COL = { peri: '#7E86B8', indigo: '#2C3355', deep: '#181B2C', label: '#D9D5E6', grey: '#ABA6BC', lilac: '#E8D2FF', coral: C.req, white: '#FFFFFF', ink: C.lightInk, bg: '#121218', card: '#1C1B24', envBody: '#232A47', flap: '#3A4472' };
  const hex2 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const toHex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  // Why: a lit label is the periwinkle mixed toward white, so one helper serves every spotlight state
  const mix = (a, b, k) => { const x = hex2(a), y = hex2(b); return toHex(x.map((v, i) => lerp(v, y[i], k))); };

  // ================================================================ easing helpers
  // Why: the owner wants springy pops, not linear fades; one damped spring (about 13 % overshoot) is reused for every pop.
  const springE = x => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-7 * x) * Math.cos(11 * x));
  const pop = (t, a, d = .45) => springE(clamp((t - a) / d));
  // a quick 0 -> 1 -> 0 pulse: a tick, a press, a flash
  const bump = (t, a, d = .3) => { const u = (t - a) / d; return u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0; };
  const seg = (t, a, d, f = ease.o3) => P(t, a, d, f);
  // a group with opacity, translate, rotate and scale about (cx, cy): how everything fades, pops and moves
  const G = (op, inner, o = {}) => {
    if (op < .01) return '';
    const { tx = 0, ty = 0, s = 1, cx = 0, cy = 0, rot = 0 } = o;
    return `<g opacity="${op.toFixed(3)}" transform="translate(${f2(tx)} ${f2(ty)}) translate(${f2(cx)} ${f2(cy)}) rotate(${f2(rot)}) scale(${s.toFixed(4)}) translate(${f2(-cx)} ${f2(-cy)})">${inner}</g>`;
  };
  // text with an optional dark sticker outline so white words stay readable over glows and shapes
  const TX = (x, y, s, fs, fill, o = {}) => `<text x="${f2(x)}" y="${f2(y)}" font-size="${f2(fs)}" font-weight="${o.w || 700}" fill="${fill}" text-anchor="${o.a || 'middle'}"${o.m ? ' class="m"' : ''}${o.op !== undefined ? ` opacity="${f2(o.op)}"` : ''}${o.stroke ? ` stroke="${COL.bg}" stroke-width="${f2(fs * (o.sw || .09))}" paint-order="stroke" stroke-linejoin="round"` : ''}>${s}</text>`;
  const chipRect = (cx, cy, w, h, fill, o = {}) => `<rect x="${f2(cx - w / 2)}" y="${f2(cy - h / 2)}" width="${f2(w)}" height="${f2(h)}" rx="${f2(h * .3)}" fill="${fill}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw || 6}"` : ''}/>`;
  const MW = (s, fs) => W(s, fs, { w: 700, m: 1 });   // mono width, for chips that wrap a rule or a request
  // Why: a check mark is a path, not a glyph, so it renders the same everywhere (it is the "answer" sign, white)
  const tick = (x, y, r) => `<circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(r)}" fill="${COL.white}"/>` +
    K.path(`M${f2(x - .42 * r)} ${f2(y + .02 * r)}L${f2(x - .1 * r)} ${f2(y + .34 * r)}L${f2(x + .46 * r)} ${f2(y - .3 * r)}`, COL.deep, r * .2);

  // ================================================================ the camera: short decaying shakes on the beats that land
  const tHookOut = cSofia - .12, tRowIn = cDozen - .15, tL0 = cSo - .12, tSplit = cSoR - .06;
  // Why: shakes are short bursts (6-12 px) on the beats that slam; the amplitude says how hard
  const BURSTS = [[cNo, 6], [cIdea, 8], [cOrdered, 6], [cOrder + .06, 10], [cReads0, 5], [cReads1, 5], [cPublic, 9], [cDozen, 6], [cDie, 14], [cOpens, 6], [cReads2, 10], [cCant, 10], [cCan, 6], [cSave, 6]];
  const shake = t => { let x = 0, y = 0; for (const [a, A] of BURSTS) { const u = t - a; if (u < 0 || u > .5) continue; const d = Math.exp(-6.5 * u); x += A * d * Math.sin(u * 95); y += A * .6 * d * Math.sin(u * 80 + 1.3); } return [x, y]; };

  // ================================================================ shared drawing: impact rings, stamps, padlocks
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
  // a padlock centred on its body (cx, cy); s scales it, open 0..1 lifts the right leg of the shackle (closed = the sealed packet)
  const lockMk = (cx, cy, s, open, fill, ink, wob = 0) => {
    const bw = 220 * s, bh = 170 * s, top = cy - bh / 2, lift = 52 * s * open;
    const sh = `M${f2(cx - 65 * s)} ${f2(top + 6 * s)}V${f2(top - 60 * s - lift)}A${f2(65 * s)} ${f2(65 * s)} 0 0 1 ${f2(cx + 65 * s)} ${f2(top - 60 * s - lift)}V${f2(top + 6 * s - lift)}`;
    return `<g transform="rotate(${f2(wob)} ${f2(cx)} ${f2(cy)})">` + K.path(sh, fill, 26 * s) + K.R(cx - bw / 2, top, bw, bh, 36 * s, fill) +
      `<circle cx="${f2(cx)}" cy="${f2(cy - 10 * s)}" r="${f2(21 * s)}" fill="${ink}"/>` + K.R(cx - 8 * s, cy + 4 * s, 16 * s, 46 * s, 8 * s, ink) + '</g>';
  };

  // ================================================================ the machines: router, Wi-Fi access point, load balancer
  // Why: the reel is about who reads what, so every machine is one flat periwinkle icon at one design size (about 260 wide)
  // that scales to wherever it is needed (hook hero 2.45x, name row 0.85x, loop 0.8x, split panel 0.95x).
  const routerIcon = (cx, cy, s, o = {}) => {
    const fill = o.fill || COL.peri, tt = o.t || 0, glow = o.glow || 0;
    let g = '';
    if (glow > .01) g += K.R(-150, -105, 300, 200, 50, COL.white, `opacity="${(.22 * glow).toFixed(3)}"`);
    g += K.path('M-90 -8L-112 -86M90 -8L112 -86', fill, 12);
    g += `<circle cx="-112" cy="-90" r="12" fill="${COL.white}"/><circle cx="112" cy="-90" r="12" fill="${COL.white}"/>`;
    g += K.R(-130, -10, 260, 80, 24, fill) + K.R(-122, -4, 244, 30, 16, COL.white, 'opacity=".13"');
    for (let i = 0; i < 4; i++) { const on = Math.sin(tt * 7 + i * 1.9) > -.2 ? 1 : .3; g += `<circle cx="${-96 + 40 * i}" cy="52" r="8" fill="${COL.white}" opacity="${(on * .95).toFixed(2)}"/>`; }
    return `<g transform="translate(${f2(cx)} ${f2(cy)}) scale(${s.toFixed(4)})">${g}</g>`;
  };
  // the Wi-Fi access point: a disc with the Wi-Fi symbol (layer 2)
  const apIcon = (cx, cy, s, o = {}) => {
    const glow = o.glow || 0, tt = o.t || 0;
    let g = glow > .01 ? `<circle r="128" fill="${COL.white}" opacity="${(.22 * glow).toFixed(3)}"/>` : '';
    g += `<circle r="100" fill="${COL.peri}"/><circle cx="0" cy="42" r="12" fill="${COL.white}"/>`;
    [36, 70, 104].forEach((r, i) => { const a = 42 * Math.PI / 180; g += K.path(`M${f2(-r * Math.sin(a))} ${f2(42 - r * Math.cos(a))}A${r} ${r} 0 0 1 ${f2(r * Math.sin(a))} ${f2(42 - r * Math.cos(a))}`, COL.white, 13, `opacity="${(.5 + .5 * Math.sin(tt * 6 - i * 1.1)).toFixed(2)}"`); });
    return `<g transform="translate(${f2(cx)} ${f2(cy)}) scale(${s.toFixed(4)})">${g}</g>`;
  };
  // the load balancer: a box with one line in and three lines out (it chooses a server), "L7" on its front
  const lbIcon = (cx, cy, s, o = {}) => {
    const glow = o.glow || 0;
    let g = glow > .01 ? K.R(-150, -100, 300, 200, 50, COL.white, `opacity="${(.22 * glow).toFixed(3)}"`) : '';
    g += K.path('M-170 0H-110M110 -38L170 -62M110 0H170M110 38L170 62', COL.peri, 12);
    [[170, -62], [170, 0], [170, 62]].forEach(([x, y]) => { g += `<circle cx="${x}" cy="${y}" r="12" fill="${COL.white}"/>`; });
    g += K.R(-110, -70, 220, 140, 30, COL.peri) + K.R(-102, -64, 204, 46, 22, COL.white, 'opacity=".13"') + TX(0, 24, 'L7', 76, COL.deep);
    return `<g transform="translate(${f2(cx)} ${f2(cy)}) scale(${s.toFixed(4)})">${g}</g>`;
  };

  // ================================================================ kinetic words in the top slot (one at a time, baseline 452)
  // Why: the owner wants each beat's key words to land huge and leave; they all share one slot so two texts never overlap.
  const SLOT_B = 482;   // 30 px lower than v3a so the words keep a clear gap under the docked topic label
  const slotItem = (t, it) => {
    const a = it.a, b = Math.max(it.b, a + .4), ex = seg(t, b - .1, .12, ease.io2); if (t < a || ex >= 1) return '';
    const fs0 = it.fs || 190, w = W(it.s, fs0, { w: 700 }), fs = Math.floor(fs0 * Math.min(1, 830 / w)), k = pop(t, a, .38);
    const sc = (.35 + .65 * k) * (1 - .4 * ex);
    return G(clamp((t - a) / .07) * (1 - ex), TX(540, SLOT_B, it.s, fs, it.fill || COL.white, { stroke: 1, sw: .09 }), { cx: 540, cy: SLOT_B - .35 * fs, s: sc, ty: -34 * ex });
  };
  // each word is the stake of its line (what the machine reads, what changes, what dies), cued to the spoken word
  const SLOT = [
    { s: 'SOFIA TAPS', a: cSofia, b: cOrder - .05, fs: 170 }, { s: 'ORDER', a: cOrder, b: cWifi - .05 },
    { s: 'ONE THING', a: cOne1, b: cWhich - .05 }, { s: 'WHICH DEVICE', a: cWhich, b: cRouter1 - .05, fs: 170 },
    { s: 'ONE THING', a: cOne2, b: cAddr1 - .05 }, { s: 'ADDRESS', a: cAddr1, b: cSwaps - .05 }, { s: 'SWAPS', a: cSwaps, b: cPublic - .05 }, { s: 'PUBLIC', a: cPublic, b: cDozen - .1 },
    { s: 'A DOZEN', a: cDozen, b: cStill - .05 }, { s: 'STILL', a: cStill, b: cCounter - .05 }, { s: 'COUNTER', a: cCounter, b: cDrops - .05 }, { s: 'DROPS', a: cDrops, b: cLost - .05 },
    { s: 'LOST PACKETS', a: cLost, b: cDie - .05, fs: 170, fill: COL.coral }, { s: 'DIE', a: cDie, b: cOnly - .12, fill: COL.coral },
    { s: 'ONLY', a: cOnly, b: cLayer1 - .05 }, { s: 'LAYER 7', a: cLayer1, b: cOpens - .05 }, { s: 'OPENS', a: cOpens, b: cReads2 - .05 }, { s: 'READS', a: cReads2, b: tSplit - .1 },
  ];

  // ================================================================ the hook (frame 0): the router that cannot see the order
  // Why: the router is the hero at about 640 px wide; the padlock sits on the note so the problem (a closed lock on "POST /orders") is read in one glance.
  const HR = { cx: 540, cy: 1150, s: 2.45 };   // pushed down 70 px so the topic chip and the three title lines fit above the antennas
  const hookMk = t => {
    const ex = seg(t, tHookOut, .3, ease.io2); if (ex >= 1) return '';
    const zoom = 1 + .03 * clamp(t / cSofia), pulse = .5 + .5 * Math.sin(t * 5);
    let s = `<ellipse cx="540" cy="1090" rx="700" ry="620" fill="url(#heroGlow)" opacity=".9"/>`;
    s += `<ellipse cx="540" cy="1190" rx="${f2(330 + 30 * pulse)}" ry="${f2(210 + 20 * pulse)}" fill="url(#coralGlow)" opacity=".9"/>`;
    // the router, big
    s += routerIcon(HR.cx, HR.cy, HR.s, { t });
    // the blurred note "POST /orders" on the router's front: the router carries it but cannot read it
    const nx = 540, ny = 1150;
    s += chipRect(nx, ny, 500, 150, COL.deep, { stroke: COL.lilac, sw: 5 });
    s += `<g filter="url(#blur)">${TX(nx, ny + 22, 'POST /orders', 62, COL.label, { m: 1 })}</g>`;
    // the closed coral padlock over the note, jittering when the voice says "no idea"
    const jit = 5 * bump(t, cNo, .5) * Math.sin(t * 40) + 6 * bump(t, cIdea, .5) * Math.sin(t * 38) + 3 * Math.sin(t * 2.3);
    s += lockMk(nx, ny + 6, 1.0, 0, COL.coral, COL.deep, jit);
    for (let k = 0; k < 2; k++) { const u = ((t * .8 + k * .5) % 1); s += K.ring(nx, ny + 6, 110 + 150 * u, COL.coral, 6, .45 * (1 - u)); }
    // the huge title (140 px); "can't see" in coral because it is the problem; it punches on "no" and on "ordered"
    const punch = 1 + .07 * bump(t, cNo, .3) + .05 * bump(t, cOrdered, .3);
    const lines = [['Your router', COL.white, 480], ["can't see", COL.coral, 612], ['your order.', COL.white, 744]];
    lines.forEach(([l, col, y], i) => {
      const fs = Math.floor(132 * Math.min(1, 900 / W(l, 132, { w: 700 }))), sc = (t < .3 ? lerp(1.05, 1, ease.o3(t / .3)) : 1) * (i === 1 ? punch : 1 + .02 * (punch - 1));
      s += G(1, TX(540, y, l, fs, col, { stroke: 1, sw: .08 }), { cx: 540, cy: y - 46, s: sc });
    });
    return G(1 - clamp(ex * 2.2), s, { cx: 540, cy: 960, s: zoom * (1 + .06 * ex), ty: -30 * ex });   // Why: it fades out fast so the title never lingers above the safe area while it moves
  };


  // ================================================================ the topic chip (owner, lesson d): the viewer knows the topic from frame 0
  // Why: a big lilac "NETWORKING LAYERS" pill above the hook for the first 2.5 s, then it docks as a small top-left label for the
  // rest of the reel, so someone who joins late still knows what the reel teaches.
  const TOPIC = 'NETWORKING LAYERS', TLS_ = 4, TFS = 64;
  const tTw = W(TOPIC, TFS, { w: 700 }) + TLS_ * TOPIC.length, tPad = 44, tPillW = tTw + 2 * tPad, tPillH = 96, tPillX = 540 - tPillW / 2, tPillY = 254, tBase = tPillY + 70;
  const tDock = Math.max(2.55, cSofia - .5);   // the big chip is up for at least 2.5 s, and docks just before the hook leaves
  const topicMk = t => {
    if (t >= cEnd - .05) return '';
    // Why: the pill fades out first (0.15 s), then the bare text slides and shrinks to the corner, so the text never slides out of a half-faded pill
    const fade = seg(t, tDock, .15, ease.o2), u = seg(t, tDock + .12, .3, ease.io3), pk = t < .3 ? lerp(1.05, 1, ease.o3(t / .3)) : 1;
    const x0 = tPillX + tPad, txt = `<text x="${f2(x0)}" y="${f2(tBase)}" font-size="${TFS}" font-weight="700" fill="${COL.lilac}" letter-spacing="${TLS_}">${TOPIC}</text>`;
    // docked: the text alone, scaled to 40 px, anchored just inside the left of the safe area (x 78 leaves room for the shake), baseline 294
    const sc = lerp(1, 40 / TFS, u), tx = lerp(0, 78 - x0, u), ty = lerp(0, 294 - tBase, u);
    return G(1 - fade, K.R(tPillX, tPillY, tPillW, tPillH, tPillH / 2, COL.indigo), { cx: 540, cy: tPillY + tPillH / 2, s: pk }) + G(1, txt, { cx: x0, cy: tBase, s: sc * (u < 1 ? pk : 1), tx, ty });
  };

  // ================================================================ Sofia's phone, the finger and the Order button
  const PHN = { x: 330, y: 540, w: 420, h: 760 }, BTN = { cx: 540, cy: 1175, w: 320, h: 112 };
  // Why: the finger is a lilac capsule with coral ripples (the request starts here); it presses on the word "Order" itself
  const finger = t => {
    const tapT = cOrder - .03, inn = seg(t, cTaps - .1, .4, ease.o3), out = seg(t, cOrder + .15, .3, ease.io2);
    if (inn <= 0 || out >= 1) return '';
    const tx = lerp(820, 556, inn) + out * 200, ty = lerp(1990, BTN.cy + 10, inn) + out * 300 + 14 * bump(t, tapT - .06, .2);
    let s = '';
    for (let k = 0; k < 2; k++) { const u = (t - (tapT + k * .16)) / .6; if (u > 0 && u < 1) s += K.ring(BTN.cx + 14, BTN.cy, 30 + 200 * ease.o3(u), COL.coral, 11 - 7 * u, 1 - u); }
    s += `<g transform="translate(${f2(tx)} ${f2(ty)}) rotate(-22)"><rect x="-46" y="-4" width="92" height="230" rx="46" fill="${COL.lilac}" opacity="${(1 - out).toFixed(3)}"/></g>`;
    return s;
  };
  const phoneMk = t => {
    const pin = pop(t, cSofia - .05, .5), out = seg(t, cOrder + .1, .3, ease.io2);
    if (t < cSofia - .1 || out >= 1) return '';
    const press = 1 - .07 * bump(t, cOrder - .09, .25);
    let s = K.R(PHN.x, PHN.y, PHN.w, PHN.h, 64, COL.peri) + K.R(PHN.x + 16, PHN.y + 16, PHN.w - 32, PHN.h - 32, 50, 'url(#scr)') + K.R(PHN.x + 110, PHN.y + 28, 200, 22, 11, COL.bg);
    [[640, 340, .55], [730, 280, .4], [820, 340, .3], [910, 260, .25]].forEach(([y, w, o]) => { s += K.R(540 - w / 2, y, w, 62, 31, COL.peri, `opacity="${o}"`); });
    s += G(1, K.R(BTN.cx - BTN.w / 2, BTN.cy - BTN.h / 2, BTN.w, BTN.h, 50, COL.white) + TX(BTN.cx, BTN.cy + 22, 'Order', 64, COL.deep), { cx: BTN.cx, cy: BTN.cy, s: press });
    return G(clamp(pin * 2) * (1 - out), s, { cx: 540, cy: 920, s: .6 + .4 * pin, ty: (1 - pin) * 380 + 260 * out });
  };

  // ================================================================ the envelope: the packet, with four labels on its outside
  // Why: sizes are fixed at 56 px text (the minimum) so the envelope is 680 wide and 494 tall; its labels (MAC, IP, PORT) and the
  // sealed flap are the four things the story reads, so each one is a chip of its own.
  const ENV = { x: 200, y: 790, w: 680, h: 494, fh: 150, cx: 540, cy: 1037 };
  const CHX = 240, CHW = 600, CHIPS = { mac: { y: 962, h: 76, key: 'MAC' }, ip: { y: 1050, h: 140, key: 'IP' }, port: { y: 1202, h: 70, key: 'PORT' } };
  const VX = CHX + 26 + Math.max(...Object.values(CHIPS).map(c => W(c.key, 56, { w: 700 }))) + 26;   // the value column starts right of the widest key
  const MAC = '3c:22:fb:01:9a:4e';   // a full 6-byte MAC (owner review), the Wi-Fi's one thing to read
  const fromAddr = t => (t < cPublic - .05 ? '192.168.1.20' : '198.51.100.7');
  // one label chip: lit (white, glowing), dimmed (the spotlight is elsewhere) or normal
  const chipMk = (t, id, st) => {
    const c = CHIPS[id], cy = c.y + c.h / 2, lit = st.lit || 0, dim = st.dim || 0;
    let s = '';
    if (lit > .01) s += K.R(CHX - 18, c.y - 18, CHW + 36, c.h + 36, 38, COL.white, `opacity="${(.24 * lit + .3 * (st.flash || 0)).toFixed(3)}"`);
    s += K.R(CHX, c.y, CHW, c.h, 22, mix(COL.peri, COL.white, .9 * lit), lit > .01 ? `stroke="#FFFFFF" stroke-width="${f2(5 * lit)}"` : '');
    s += TX(CHX + 26, c.key === 'IP' ? cy + 20 : cy + 20, c.key, 56, COL.deep, { a: 'start' });
    if (id === 'mac') {
      // Why: the full 6-byte MAC is 17 characters, so it starts right after its short key and shrinks to fit one line (never below 40 px)
      const mx = CHX + 26 + W('MAC', 56, { w: 700 }) + 24, avail = CHX + CHW - 20 - mx, fsM = Math.max(40, Math.min(56, Math.floor(56 * avail / W(MAC, 56, { w: 600 }))));
      // Why: MAC addresses are rewritten at every hop, so after the first router (the 12-router run) the row stops showing Sofia's MAC
      const rew = t >= tRowIn, txt = rew ? 'rewritten each hop' : MAC, fsT = rew ? Math.max(40, Math.min(56, Math.floor(56 * avail / W(txt, 56, { w: 600 })))) : fsM;
      s += TX(mx, cy + fsT * .36, txt, fsT, COL.deep, { a: 'start', w: 600 });
    }
    if (id === 'port') s += TX(VX, cy + 20, ':443', 56, COL.deep, { a: 'start', w: 600 });
    if (id === 'ip') {
      // Why: the IP rows are the longest text on the envelope, so this chip starts its values right after its short key ("IP") to fit 56 px
      const vx = CHX + 26 + W('IP', 56, { w: 700 }) + 30;
      s += TX(vx, c.y + 62, 'to 203.0.113.10', 56, COL.deep, { a: 'start', w: 600 });
      // the from-address flips (squash, swap, stretch) when the router swaps in the public one
      const f = seg(t, cPublic - .05, .45, ease.lin), sy = f < .5 ? 1 - 2 * f : 2 * f - 1, y2 = c.y + 120;
      s += `<g transform="translate(0 ${f2(y2 - 20)}) scale(1 ${Math.max(sy, .05).toFixed(3)}) translate(0 ${f2(-(y2 - 20))})">${TX(vx, y2, 'from ' + fromAddr(t), 56, COL.deep, { a: 'start', w: 600 })}</g>`;
    }
    return G(lerp(1, .26, dim), s, { cx: 540, cy, s: 1 + .05 * lit + .03 * (st.flash || 0) });
  };
  // which label is lit when: the Wi-Fi reads the MAC, the router jumps to the IP, at the load balancer everything is dim
  const chipStates = (t, l7) => {
    if (l7) { const d = seg(t, cOnly - .05, .2) * (1 - 0); return { mac: { dim: d }, ip: { dim: d }, port: { dim: d } }; }
    const sp1 = seg(t, cReads0, .25), sp2 = seg(t, cReads1, .25), fl = bump(t, cPublic, .5);
    return { mac: { lit: sp1 * (1 - sp2), dim: sp2 }, ip: { lit: sp2, dim: sp1 * (1 - sp2), flash: fl }, port: { dim: sp1 } };
  };
  // the envelope drawn at its home place; open 0..1 flips the flap up (the load balancer opened it), chipsOp fades the labels
  const envMk = (t, o) => {
    const E = ENV, open = o.open || 0, chipsOp = o.chipsOp === undefined ? 1 : o.chipsOp;
    let s = `<ellipse cx="540" cy="1037" rx="480" ry="390" fill="url(#coralGlow)" opacity=".8"/>`;
    s += K.R(E.x, E.y, E.w, E.h, 30, lerp(0, 1, open) > .5 ? COL.deep : COL.envBody, `stroke="${COL.coral}" stroke-width="8"`);
    const st = chipStates(t, o.l7);
    s += G(chipsOp, chipMk(t, 'mac', st.mac) + chipMk(t, 'ip', st.ip) + chipMk(t, 'port', st.port));
    // the flap: a V hanging from the top edge; opening flips it about the top edge to point up
    const sy = lerp(1, -.5, ease.io3(open)), sealOp = 1 - clamp(open * 4);
    let fl = `<path d="M${E.x} ${E.y}H${E.x + E.w}L540 ${E.y + E.fh}Z" fill="${open > .5 ? COL.indigo : COL.flap}" stroke="${COL.coral}" stroke-width="8" stroke-linejoin="round"/>`;
    s += `<g transform="translate(0 ${E.y}) scale(1 ${sy.toFixed(3)}) translate(0 ${-E.y})">${fl}</g>`;
    if (sealOp > .01) s += G(sealOp, TX(540, E.y + 70, 'SEALED', 56, COL.label, { w: 700 }) + `<circle cx="540" cy="${E.y + 128}" r="34" fill="${COL.coral}"/>` + lockMk(540, E.y + 130, .22, 0, COL.deep, COL.coral) +
      // Why: the HTTPS tag says why routers cannot read the URL: it travels inside TLS
      chipRect(770, E.y + 118, 160, 56, COL.lilac) + TX(770, E.y + 118 + 44 * .36, 'HTTPS', 44, COL.deep));
    return s;
  };
  // the pose of the big envelope: bursts out of the phone, floats, then shrinks onto the start of the router row
  const envPose = t => {
    const pe = pop(t, cOrder + .06, .55), ee = seg(t, cOrder + .06, .45, ease.o3), u1 = seg(t, tRowIn, .4, ease.io3);
    const baseTy = (1 - ee) * (900 - ENV.cy) + 5 * Math.sin(t * 2.2), baseS = lerp(.3, 1, pe);
    return { tx: lerp(0, START.x - 540, u1), ty: lerp(baseTy, START.y - ENV.cy, u1), s: lerp(baseS, .17, u1), chips: 1 - clamp(u1 * 2.5), u1 };
  };
  const bigEnvMk = t => {
    if (t < cOrder + .05 || t >= tRowIn + .75) return '';
    const p = envPose(t), fade = 1 - seg(t, tRowIn + .22, .25, ease.o2);
    return G(clamp((t - cOrder - .05) / .08) * fade, envMk(t, { chipsOp: p.chips }), { cx: 540, cy: ENV.cy, tx: p.tx, ty: p.ty, s: p.s });
  };

  // ================================================================ the machine row (above the envelope): name and layer, glowing while it reads
  const MC = { cy: 612, ix: 235, nx: 450 };   // 17 px lower to keep the machine row clear of the lowered kinetic words
  // the machine pops in on its cue, swaps out when the next arrives; lit = the spotlight is on what it reads
  const machineMk = (t, kind, a, b, lit, name, sub) => {
    const k = pop(t, a, .45), out = seg(t, b - .05, .15, ease.io2); if (t < a || out >= 1) return '';
    const L = lit ? seg(t, lit, .25) : 0, o = { t, glow: L };
    const icon = kind === 'ap' ? apIcon(MC.ix, MC.cy, .9, o) : kind === 'lb' ? lbIcon(MC.ix, MC.cy, .95, o) : routerIcon(MC.ix, MC.cy + 12, .85, o);
    const txt = TX(MC.nx, MC.cy - 8, name, 72, COL.white, { a: 'start', stroke: 1 }) + TX(MC.nx, MC.cy + 62, sub, Math.floor(56 * Math.min(1, (1000 - MC.nx) / W(sub, 56, { w: 600 }))), COL.label, { a: 'start', w: 600 });
    return G(clamp(k * 2) * (1 - out), icon + txt, { cx: 540, cy: MC.cy, s: .5 + .5 * k, ty: (1 - k) * 30 });
  };
  const machinesMk = t => machineMk(t, 'ap', cWifi, cRouter1, cReads0, 'Wi-Fi', 'layer 2') + machineMk(t, 'router', cRouter1, tRowIn + .1, cReads1, 'router', 'layer 3') +
    machineMk(t, 'lb', cOnly, tSplit - .1, cOpens - .2, 'load balancer', 'layer 7 \u00b7 ends TLS');

  // ================================================================ a dozen routers: the envelope zips, the TTL counts down
  // Why: 12 routers cost 12 ticks, so TTL ends at 64 - 12 = 52 exactly when the envelope leaves the twelfth (drawn to scale, no cheating).
  // Why: a 2 x 6 snake of 110 px routers (row 1 left to right, row 2 right to left) is much bigger than a 12-in-a-line row and keeps the path order obvious.
  const RP = Array.from({ length: 12 }, (_, i) => { const row = i < 6 ? 0 : 1, col = i < 6 ? i : 11 - i; return { x: 150 + col * 156, y: row ? 790 : 620 }; });
  const EP = RP.map(p => ({ x: p.x, y: p.y - 75 }));   // the envelope rides 75 px above each router
  const START = EP[0];
  // Why: the twelfth router must be passed (TTL 52) well before the loop scene replaces the number, so 52 is held on screen for about half a second
  const tS = cDozen + .25, tE = cHop - .25, tRowOut = tL0 - .1;   // the row leaves just before the loop appears so the two scenes never overlap
  const passT = i => lerp(tS, tE, i / 11);   // the time the envelope is over router i
  const ttlRow = t => 64 - Array.from({ length: 12 }, (_, i) => passT(i)).filter(a => t >= a - 1e-6).length;
  const miniEnv = (x, y) => K.R(x - 52, y - 37, 104, 74, 12, COL.envBody, `stroke="${COL.coral}" stroke-width="7"`) + K.path(`M${f2(x - 50)} ${f2(y - 35)}L${f2(x)} ${f2(y + 4)}L${f2(x + 50)} ${f2(y - 35)}`, COL.coral, 6);
  const rowMk = t => {
    if (t < tRowIn || t >= tRowOut + .2) return '';
    const inn = seg(t, tRowIn + .1, .3), out = 1 - seg(t, tRowOut, .15, ease.io2);
    let s = K.path('M' + RP.map(p => f2(p.x) + ' ' + f2(p.y)).join('L'), COL.indigo, 10, 'stroke-dasharray="4 18"');
    for (let i = 0; i < 12; i++) {
      const { x, y } = RP[i], dt = t - passT(i), lit = dt >= 0 && dt < .45 ? 1 - dt / .45 : 0, seen = dt >= 0;
      let r = K.path(`M${x - 26} ${y - 26}L${x - 36} ${y - 66}M${x + 26} ${y - 26}L${x + 36} ${y - 66}`, COL.peri, 9);
      r += K.R(x - 55, y - 30, 110, 60, 18, mix(COL.peri, COL.white, .9 * lit));
      r += `<circle cx="${x}" cy="${y + 4}" r="8" fill="${seen ? COL.white : COL.deep}"/>`;
      s += G(seen ? 1 : .5, r, { cx: x, cy: y, s: 1 + .18 * lit });
    }
    // the small envelope hops from router to router along the snake
    const f = clamp((t - tS) / (tE - tS)) * 11, i0 = Math.min(Math.floor(f), 10), fr = f - i0;
    const ex = lerp(EP[i0].x, EP[i0 + 1].x, fr), ey = lerp(EP[i0].y, EP[i0 + 1].y, fr) - (f > 0 && f < 11 ? 18 * Math.abs(Math.sin(Math.PI * fr)) : 0);
    s += G(seg(t, tRowIn + .2, .2), miniEnv(ex, ey));
    // label: what these routers read
    s += G(inn, TX(540, 905, 'reads the address only', 60, COL.label, { w: 600 }));
    return G(inn * out, s);
  };
  // the big TTL number: 64 -> 52 across the row, then 3 -> 0 in the loop; ticks bump it
  const loopTick = k => lerp(tL0, cDie, k / 3);   // k-th touch of a router in the loop; k = 3 is the death
  const ttlMk = t => {
    if (t < tRowIn + .1 || t >= cOnly - .12) return '';
    const inLoop = t >= tL0 + .05;
    const val = inLoop ? 3 - [1, 2, 3].filter(k => t >= loopTick(k)).length : ttlRow(t);
    const lastTick = inLoop ? [0, 1, 2, 3].map(loopTick).filter(a => t >= a).pop() : [...Array(12).keys()].map(passT).filter(a => t >= a).pop();
    const bmp = lastTick === undefined ? 0 : bump(t, lastTick, .28), dead = inLoop && t >= cDie;
    const inn = seg(t, tRowIn + .1, .3), out = 1 - seg(t, cOnly - .3, .18, ease.io2);
    const s = TX(540, 985, 'TTL: -1 per hop', 64, COL.label, { w: 600 }) + TX(540, 1270, val, 330, dead ? COL.coral : COL.white, { m: 1, stroke: 1, sw: .05 });
    return G(inn * out, s, { cx: 540, cy: 1100, s: (.7 + .3 * inn) * (1 + .1 * bmp) });
  };

  // ================================================================ the lost packet: two routers, a loop, TTL 3 2 1 0, then the pop
  const LP = { cx: 540, cy: 665, rx: 310, ry: 80 };   // raised so the envelope's lowest point (cy + ry + 37) stays above the label below
  const loopMk = t => {
    if (t < tL0 || t >= cOnly - .1) return '';
    const inn = seg(t, tL0 + .02, .18), out = 1 - seg(t, cOnly - .3, .18, ease.io2), dead = t >= cDie;
    let s = routerIcon(LP.cx - LP.rx, LP.cy + 12, .75, { t, glow: bump(t, loopTick(2), .3) }) + routerIcon(LP.cx + LP.rx, LP.cy + 12, .75, { t, glow: bump(t, loopTick(1), .3) + bump(t, loopTick(3), .3) });
    s += K.path(`M${LP.cx - LP.rx} ${LP.cy}A${LP.rx} ${LP.ry} 0 0 1 ${LP.cx + LP.rx} ${LP.cy}M${LP.cx + LP.rx} ${LP.cy}A${LP.rx} ${LP.ry} 0 0 1 ${LP.cx - LP.rx} ${LP.cy}`, COL.indigo, 8, 'stroke-dasharray="4 16"');
    s += TX(540, 835, 'stuck in a loop', 60, COL.label, { w: 600 });
    if (!dead) {
      const th = Math.PI * 3 * clamp((t - tL0) / (cDie - tL0)), x = LP.cx - LP.rx * Math.cos(th), y = LP.cy + LP.ry * Math.sin(th);
      s += miniEnv(x, y);
    } else {
      // the pop: coral shards fly out and a white cross marks the death (it clears before the next beat)
      const u = clamp((t - cDie) / .6), x0 = LP.cx + LP.rx, y0 = LP.cy;
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + .3, r = 40 + 190 * ease.o3(u); s += G(1 - u, K.R(x0 + r * Math.cos(a) - 14, y0 + r * Math.sin(a) - 9, 28, 18, 4, COL.coral), { cx: x0 + r * Math.cos(a), cy: y0 + r * Math.sin(a), rot: k * 50 + 200 * u }); }
      s += G(1 - seg(t, cDie + .55, .2, ease.io2), K.cross(x0, y0, 60, COL.white, 16) + slamFx(t, cDie, x0, y0, COL.white, 150), { cx: x0, cy: y0, s: .5 + .5 * pop(t, cDie, .3) });
    }
    return G(inn * out, s);
  };

  // ================================================================ the layer 7 load balancer: opens the envelope, reads POST /orders
  const l7Pose = t => ({ pk: pop(t, cOnly - .05, .5), ex: seg(t, tSplit - .08, .22, ease.io2) });
  const l7EnvMk = t => {
    if (t < cOnly - .05 || t >= tSplit + .2) return '';
    const { pk, ex } = l7Pose(t), open = seg(t, cOpens, .4, ease.io3), chipsOp = 1 - seg(t, cOpens, .2, ease.o2);
    let s = envMk(t, { l7: true, open, chipsOp });
    // Why: between "opens" and "reads" the opened envelope would be an empty hero, so a pulsing dashed slot shows where the request is about to appear
    if (t >= cOpens + .25 && t < cReads2) { const pu = .55 + .35 * Math.sin(t * 6), w = MW('POST /orders', 78) + 70; s += G(seg(t, cOpens + .25, .25) * pu, K.R(540 - w / 2, 970, w, 140, 42, 'none', `stroke="${COL.white}" stroke-width="6" stroke-dasharray="22 16"`)); }
    // the note slides out of the opened envelope on "reads" and sharpens on "post orders"
    if (t >= cReads2) {
      const k = seg(t, cReads2, .4, ease.o3), sharp = t < cPost ? 0 : t < cPost + .3 ? 1 : 2, w = MW('POST /orders', 78) + 70, y = lerp(1150, 1040, k);
      const note = chipRect(540, y, w, 140, COL.white) + TX(540, y + 78 * .35, 'POST /orders', 78, COL.deep, { m: 1 });
      s += G(clamp((t - cReads2) / .1), sharp === 0 ? `<g filter="url(#blur)">${note}</g>` : sharp === 1 ? `<g filter="url(#blurS)">${note}</g>` : note, { cx: 540, cy: y, s: .85 + .15 * k });
      s += slamFx(t, cPost + .02, 540, 1040, COL.white, 190);
    }
    return G(clamp(pk * 2) * (1 - ex), s, { cx: 540, cy: ENV.cy, s: (.5 + .5 * pk) * (1 - .12 * ex) });
  };

  // ================================================================ the split: the router cannot block a URL, the load balancer can
  const PA = { y: 308, h: 480 }, PBY = { y: 808, h: 480 };   // PA starts at 308 so the docked topic label (y 255-300) sits clear above it
  const splitPanel = (t, P0, a, kind, kinWord, kinCol, kinCue, rule, ruleCue, markCue, good) => {
    const k = pop(t, a, .45), y0 = P0.y; if (t < a) return '';
    let p = K.R(60, y0, 960, P0.h, 50, COL.card, `stroke="${good ? COL.white : COL.grey}" stroke-width="${good ? 6 : 4}"`);
    p += kind === 'router' ? routerIcon(262, y0 + 240, .95, { t }) : lbIcon(262, y0 + 205, .8, { t, glow: good ? .6 + .4 * Math.sin(t * 5) : 0 });
    p += TX(262, y0 + 385, kind === 'router' ? 'router' : 'load balancer', 56, COL.white, { stroke: 1 }) + TX(262, y0 + 445, kind === 'router' ? 'layer 3' : 'layer 7', 56, COL.grey, { w: 600 });
    // the kinetic verdict: CAN'T (coral) or CAN (white), huge
    if (t >= kinCue) { const kk = pop(t, kinCue, .38); p += G(clamp((t - kinCue) / .07), TX(735, y0 + 175, kinWord, Math.floor(180 * Math.min(1, 440 / W(kinWord, 180, { w: 700 }))), kinCol, { stroke: 1, sw: .08 }), { cx: 735, cy: y0 + 110, s: .35 + .65 * kk }); }
    // the same rule chip in both panels (block /admin), then its verdict mark in the same corner: a thin coral cross (router) or a white tick (load balancer); neither touches the rule's text
    if (t >= ruleCue) { const kr = pop(t, ruleCue, .4), w = MW(rule, 58) + 60; p += G(clamp((t - ruleCue) / .06), chipRect(735, y0 + 330, w, 120, COL.deep, { stroke: good ? COL.white : COL.coral, sw: 4 }) + TX(735, y0 + 330 + 58 * .35, rule, 58, COL.label, { m: 1 }), { cx: 735, cy: y0 + 330, s: .6 + .4 * kr }); }
    if (t >= markCue) {
      const km = pop(t, markCue, .35);
      p += good ? G(clamp(km * 2), tick(962, y0 + 262, 42), { cx: 962, cy: y0 + 262, s: .4 + .6 * km }) + slamFx(t, markCue, 962, y0 + 262, COL.white, 120)
        : G(clamp(km * 2), K.cross(962, y0 + 262, 30, COL.coral, 12), { cx: 962, cy: y0 + 262, s: .4 + .6 * km });
    }
    return G(clamp(k * 2), p, { ty: (1 - clamp(k, 0, 1)) * 90 });
  };
  const splitMk = t => {
    const exit = seg(t, cSave - .15, .25, ease.io2);
    if (t < tSplit || exit >= 1) return '';
    const s = splitPanel(t, PA, tSplit, 'router', "CAN'T", COL.coral, cCant, 'block /admin', tSplit + .3, cURL - .12, false) +
      splitPanel(t, PBY, cLayer2 - .1, 'lb', 'CAN', COL.white, cCan, 'block /admin', cLayer2 + .1, cCan + .1, true);
    return G(1 - exit, s);
  };

  // ================================================================ the last lines: save prompt with a bookmark
  const saveMk = t => {
    if (t < cSave - .02 || t >= cEnd) return '';
    const k = pop(t, cSave, .5), fall = 1 - clamp(k > 1 ? 1 : k);   // Why: the bookmark below sits 90 px lower so the docked topic label above it stays clear
    let s = G(clamp((t - cSave) / .08), `<path d="M470 360H610V600L540 540L470 600Z" fill="${COL.white}" stroke="${COL.peri}" stroke-width="10" stroke-linejoin="round"/>`, { ty: 90 - 240 * fall + (k >= 1 ? 14 * Math.sin((t - cSave) * 5) : 0), cx: 540, cy: 480, s: 1.5 });
    if (t > cSave + .3) { const u = ((t - cSave) * .9) % 1; s += K.ring(540, 570, 120 + 150 * u, COL.lilac, 8, .5 * (1 - u)); }   // max radius 270 keeps the ring below the topic label
    const lines = [['Save this', cSave, 112], ['before your next', cBefore, 100], ['debugging session.', cDebug, 100]];
    lines.forEach(([l, a, fs0], i) => { const kk = pop(t, a, .4), y = 940 + i * 150, fs = Math.floor(fs0 * Math.min(1, 840 / W(l, fs0, { w: 700 }))); s += G(clamp((t - a) / .07), TX(540, y, l, fs, i === 2 ? COL.lilac : COL.white, { stroke: 1 }), { cx: 540, cy: y - 36, s: .5 + .5 * kk, ty: 30 * (1 - kk) }); });
    return s;
  };

  // ================================================================ draw: one SVG per frame, shake on everything but the caption pill
  const DEFS = `<defs><linearGradient id="scr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${COL.indigo}"/><stop offset=".55" stop-color="${COL.deep}"/></linearGradient>` +
    `<filter id="blur" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="8"/></filter><filter id="blurS" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="3"/></filter>` +
    `<radialGradient id="heroGlow"><stop offset="0" stop-color="${COL.indigo}" stop-opacity=".85"/><stop offset="1" stop-color="${COL.indigo}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="coralGlow"><stop offset="0" stop-color="${COL.coral}" stop-opacity=".26"/><stop offset="1" stop-color="${COL.coral}" stop-opacity="0"/></radialGradient></defs>`;
  S.draw(t => {
    if (t >= cEnd) return '';
    const [sx, sy] = shake(t), dy = COVER ? 44 : 0;
    let s = DEFS + `<g transform="translate(${f2(sx)} ${f2(sy + dy)})">`;
    if (t < cSave - .05) {
      // Why: a soft indigo glow behind the hero gives depth without a coloured background (owner: globe palette only)
      if (t >= tHookOut) s += `<ellipse cx="540" cy="940" rx="760" ry="900" fill="url(#heroGlow)" opacity=".7"/>`;
      s += hookMk(t) + phoneMk(t) + finger(t) + bigEnvMk(t) + machinesMk(t) + rowMk(t) + loopMk(t) + ttlMk(t) + l7EnvMk(t) + splitMk(t);
      for (const it of SLOT) s += slotItem(t, it);
    }
    s += saveMk(t) + topicMk(t);   // the topic chip / docked label is on screen from frame 0 to the end card
    return s + '</g>';
  });

  // ================================================================ end card: wordmark, address, topic line, link in bio
  const pop2 = (t, a, d = .45) => springE(clamp((t - a) / d));
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  S.mk(mark(64, 56), 'left:0;width:1080px;top:560px;display:flex;justify-content:center;align-items:center;gap:20px', endG);
  S.mk('<div style="font:600 150px/1 var(--sans);letter-spacing:-.05em;white-space:nowrap">tech.katta.cc</div>', 'left:0;width:1080px;top:650px;text-align:center', endG);
  const topic = S.mk('<div style="font:600 96px/1.1 var(--sans);letter-spacing:-.03em;color:#E8D2FF;white-space:nowrap">Networking layers</div>', 'left:0;width:1080px;top:860px;text-align:center', endG);
  const bio = S.mk('<span style="display:inline-flex;align-items:center;padding:16px 46px 18px;border-radius:999px;background:var(--light);color:var(--light-ink);font:700 60px/1 var(--mono)">link in bio</span>', 'left:0;width:1080px;top:1040px;text-align:center', endG);
  S.each(t => {
    const a = pop2(t, cEnd, .5), o = clamp(a * 2);
    endG.style.opacity = o.toFixed(3); endG.style.visibility = o < .004 ? 'hidden' : 'visible';
    endG.style.transform = `scale(${(.9 + .1 * a).toFixed(4)})`; endG.style.transformOrigin = '540px 900px';
    bio.style.opacity = '1'; bio.style.transform = `translateY(${(4 * Math.sin((t - cEnd) * 5)).toFixed(1)}px)`;   // Why: the link pill is part of the card from its first frame (owner review), with a small float so the longer hold is not static
    topic.style.opacity = clamp(pop2(t, cEnd + .18, .4)).toFixed(3);
  });

  // ================================================================ lint panels: what is on screen when (an EMPTY line would be a dead moment)
  S.panel('hook: router, padlock, title', 0, tHookOut + .3); S.panel('phone taps Order', tHookOut + .3, cOrder + .4); S.panel('envelope, Wi-Fi reads MAC', cOrder + .4, cRouter1);
  S.panel('router reads IP, address flips', cRouter1, tRowIn); S.panel('12 routers, TTL 64 -> 52', tRowIn, tL0); S.panel('lost packet loop, TTL 0, pop', tL0, cOnly - .1);
  S.panel('L7 load balancer opens envelope', cOnly - .1, tSplit); S.panel('split: router CAN\'T, LB CAN', tSplit, cSave - .15); S.panel('save prompt', cSave - .15, cEnd); S.panel('end card', cEnd, S.TOTAL + 1);
};

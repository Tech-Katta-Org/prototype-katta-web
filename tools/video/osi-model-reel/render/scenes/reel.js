/* The reel, one scene. Every time in it is a word cue from audio/reel.words.json, so the picture follows the voice.
   One picture stays from the first frame to the last (PREPRODUCTION.md section 4): the layer stack on the left (rows 7
   to 1) and the packet on the right, which grows one header per layer (HTTP, TLS around it, TCP, IP, Wi-Fi) and then
   turns into radio waves. At the end two load-balancer cards show what an L4 and an L7 balancer can read.
   The globe of the template engine is not used (its opacity is 0 for the whole reel). */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE, COVER } = S, { C, T, R, g, path, W } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt), endOf = (p, o = 0) => S.endOf(p, o);

  // ================================================================ the cues (one per change, all from spoken words)
  const cTap = cue('tap'), cHeres = cue("Here's"), cEach = cue('each one'), cAdds = cue('adds', 0);
  const cSeven = cue('Seven application'), cHttp = cue('HTTP'), cGet = cue('GET slash menu'), eGet = endOf('slash menu');
  const cSix = cue('Six presentation'), cTls = cue('TLS encrypts'), cEnc = cue('encrypts');
  const cFive = cue('Five session'), cBarely = cue('barely'), cApp = cue('and the app');
  const cFour = cue('Four transport'), cTcp = cue('TCP adds'), cPort = cue('port four'), cNumbers = cue('numbers the pieces'),
    cResends = cue('resends'), cLost = cue('lost'), cOnes = cue('ones');
  const cThree = cue('Three network'), cIp = cue('IP adds'), cAddr = cue("server's address"), cSame = cue('the same');
  const cTwo = cue('Two data link'), cWifi = cue('Wi-Fi adds'), cMac = cue('MAC address'), cRewr = cue('rewritten');
  const cOne = cue('One physical'), cLeaves = cue('leaves'), cRadio = cue('radio waves');
  const cL4 = cue('layer four'), cOnly = cue('only addresses'), cPorts = cue('and ports');
  const cL7 = cue('layer seven'), cDecrypts = cue('decrypts'), cRoute = cue('route by'), cUrl = cue('URL');
  const cFull = cue('The full lesson'), cTech = cue('tech'), cKatta = cue('katta'), cCC = cue('cc');
  const tHookOut = cHeres - .15;

  // Why: the engine's globe is part of the template; this reel has none, so it is switched off for the whole timeline.
  GLOBE.key(0, { op: 0 });
  // Why: the hook is its own caption, so the pill starts with the first word after it.
  S.capFrom = cHeres;

  // ================================================================ colours (PREPRODUCTION.md section 5, all from the globe's periwinkle family)
  const COL = {
    dimFill: '#181B2C', dimLine: '#2C3355', dimInk: '#ABA6BC',          // layer row not yet reached
    litFill: '#7E86B8', litInk: '#FFFFFF',                              // layer row being spoken
    doneFill: '#2C3355', doneInk: '#D9D5E6',                            // layer row already passed
    http: '#8E96C8', tls: '#7E86B8', tcp: '#666EA3', ip: '#545C90', wifi: '#424A7C',   // header blocks: lighter = higher layer
    dark: '#181B2C', label: '#D9D5E6', coral: C.req,
  };
  // Why: row and block colours move smoothly between states, so a hex mixer keeps every blend in one place.
  const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(k))).toString(16).padStart(2, '0')).join(''); };

  // ================================================================ geometry (one place, so every part of the picture agrees)
  const DY = COVER ? 60 : 0;                       // the cover is cropped from y 285, so the whole picture sits 60 px lower there
  const TOP = 490 + DY;                            // the picture starts under the hook / header
  const SX = 60, SW = 380, RH = 94, RG = 6;        // the stack: x 60-440, seven rows
  const PX = 460, PW = 560, LP = 46;               // the packet: x 460-1020, LP = line pitch inside a block
  const ROW_Y = i => TOP + i * (RH + RG);          // i = 0 for layer 7 ... 6 for layer 1
  // block rectangles (y, h): outermost header on top; heights hold the lines each block will show
  const B = {
    wifi: { y: TOP, h: 110 },                      // label + MAC line
    ip: { y: TOP + 118, h: 156 },                  // label + address + the "unchanged" pin line
    tcp: { y: TOP + 282, h: 180 },                 // label + port + the row of numbered pieces
    tls: { y: TOP + 470, h: 228 },                 // TLS header strip + the HTTP block inside it
  };
  const HTTP_IN = { x: PX + 6, y: B.tls.y + 62, w: PW - 12, h: B.tls.h - 62 - 8 };
  const PHONE = { x: 94, y: 1262 + DY };            // Sofia's phone, bottom left; the radio waves start here
  const base = (b, line) => b.y + 44 + line * LP;  // text baseline of line n in a block
  const seg = (t, a, d, f = ease.io2) => P(t, a, d, f);
  const mono = { m: 1 };

  // ================================================================ 1. the hook (frame 1 already shows it, no caption)
  const hookG = S.mk('', 'inset:0');
  const hookT = S.mk('<div style="font:600 100px/1.06 var(--sans);letter-spacing:-.04em">Every tap goes down<br>7 layers.</div>', `left:0;width:1080px;top:${262 + DY}px;text-align:center`, hookG);
  S.each(t => {
    // Why: frame 1 is already readable at full size; the slow settle only keeps it alive until the story starts.
    const k = P(t, 0, 1.5, ease.o3), ex = P(t, tHookOut, .35, ease.io2);
    hookT.style.transform = `scale(${lerp(1.04, 1, k)})`;
    hookG.style.opacity = (1 - ex).toFixed(3); hookG.style.visibility = ex > .995 ? 'hidden' : 'visible';
    hookG.style.transform = `translateY(${(-ex * 8).toFixed(1)}px)`;
  });
  S.panel('hook text + dim stack + empty packet', 0, tHookOut + .35);

  // ================================================================ small drawn pieces (icons are paths: no glyph is needed from the fonts)
  // Why: a padlock says "encrypted" at a glance; open = 1 lifts the shackle for the L7 balancer that decrypts.
  const lock = (x, y, s, f, open = 0) => {   // (x, y) = top-left of the body, s = scale
    const bw = 30 * s, bh = 24 * s, sh = 10 * s, lift = open * 9 * s;
    return R(x, y + 14 * s, bw, bh, 5 * s, f) +
      path(`M${(x + 6 * s).toFixed(1)} ${(y + 14 * s).toFixed(1)}V${(y + sh - lift + 4 * s).toFixed(1)}a${(9 * s).toFixed(1)} ${(9 * s).toFixed(1)} 0 0 1 ${(18 * s).toFixed(1)} 0V${(y + 14 * s - open * 4 * s).toFixed(1)}`, f, 4.5 * s);
  };
  // Why: a pin marks a value that must not move ("unchanged end to end").
  const pin = (x, y, f) => `<circle cx="${x}" cy="${y - 8}" r="10" fill="${f}"/>` + path(`M${x} ${y + 2}V${y + 18}`, f, 4);
  // Why: a router is the place where the MAC address is rewritten; a flat box with two aerials reads as one.
  const router = (x, y, f, ink) => path(`M${x + 10} ${y}L${x + 4} ${y - 18}M${x + 38} ${y}L${x + 44} ${y - 18}`, f, 4) + R(x, y, 48, 22, 6, f) +
    `<circle cx="${x + 12}" cy="${y + 11}" r="3.5" fill="${ink}"/><circle cx="${x + 24}" cy="${y + 11}" r="3.5" fill="${ink}"/><circle cx="${x + 36}" cy="${y + 11}" r="3.5" fill="${ink}"/>`;
  const arrow = (x, y, w, f) => path(`M${x} ${y}H${x + w}M${x + w - 14} ${y - 12}L${x + w} ${y}L${x + w - 14} ${y + 12}`, f, 5);
  // Why: the hex that replaces the readable request has to look random but must not flicker differently between runs.
  const hash = n => { let h = Math.imul(n ^ 0x9e3779b1, 2654435761); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
  const HEXL = ['9f 3a c1 7e 04', 'd2 8b 5e f0 31 a7 6c'];     // the dim hex shown for "GET /menu" and "Host: ..."
  const scramble = (t, line, k) => HEXL[line].split('').map((ch, i) => ch === ' ' ? ' ' : '0123456789abcdef'[Math.floor(hash(line * 97 + i * 13 + Math.floor(t * 14)) * 16)]).join('');

  // ================================================================ 2. the picture (SVG, redrawn each frame)
  // the layers: number, name, what the layer does (shown once it is lit), and the cue that lights it
  const LAYERS = [
    { n: 7, name: 'Application', job: 'HTTP request', on: cSeven, next: cSix },
    { n: 6, name: 'Presentation', job: 'encrypts', on: cSix, next: cFive },
    { n: 5, name: 'Session', job: 'barely a layer', job2: 'TLS + app', on: cFive, next: cFour },
    { n: 4, name: 'Transport', job: 'ports, resends', on: cFour, next: cThree },
    { n: 3, name: 'Network', job: 'IP address', on: cThree, next: cTwo },
    { n: 2, name: 'Data link', job: 'MAC address', on: cTwo, next: cOne },
    { n: 1, name: 'Physical', job: 'radio waves', on: cOne, next: cL4 },
  ];
  // Why: the sweep during "Here's what each one adds" shows the whole stack once before the layers are taken one by one.
  const sweepP = t => seg(t, cEach, cSeven - .4 - cEach, ease.lin);
  const stackAlpha = t => (1 - .9 * P(t, cFull - .05, .4)) ;                     // dimmed behind the end card

  const stackMarkup = t => {
    let s = '';
    const sw = sweepP(t), hasSweep = t > cEach - .1 && t < cSeven;
    LAYERS.forEach((L, i) => {
      const y = ROW_Y(i);
      const seen = seg(t, L.on, .25), cur = seen * (1 - seg(t, L.next, .3));
      // row 5 greys as soon as the voice says TLS and the app handle it (a small tag says who does it)
      const cur5 = L.n === 5 ? cur * (1 - seg(t, cApp, .3)) : cur;
      // at the payoff the stack keeps only the two layers the balancers work at: 7 and 4
      const pay = seg(t, cL4 - .1, .35), payLit = (L.n === 7 || L.n === 4) ? pay : 0, payDim = (L.n === 7 || L.n === 4) ? 0 : pay;
      let fill = mix(COL.dimFill, COL.doneFill, seen), ink = mix(COL.dimInk, COL.doneInk, seen);
      fill = mix(fill, COL.litFill, cur5); ink = mix(ink, COL.litInk, cur5);
      fill = mix(fill, COL.dimFill, payDim); ink = mix(ink, COL.dimInk, payDim);
      fill = mix(fill, COL.litFill, payLit); ink = mix(ink, COL.litInk, payLit);
      if (hasSweep) { const bump = Math.max(0, 1 - Math.abs(sw * 7 - i - .5) / 1.1) * (1 - seg(t, cSeven - .3, .3)); fill = mix(fill, COL.doneFill, bump * .85); ink = mix(ink, COL.doneInk, bump); }
      let r = R(SX, y, SW, RH, 22, fill, `stroke="${mix(COL.dimLine, '#FFFFFF', Math.max(cur5, payLit))}" stroke-width="${(2 + 2 * Math.max(cur5, payLit)).toFixed(1)}"`);
      r += `<circle cx="${SX + 40}" cy="${y + RH / 2}" r="28" fill="${mix(fill, '#000000', .28)}"/>`;
      r += T(SX + 40, y + RH / 2 + 14, String(L.n), 40, ink, { a: 'middle', w: 700, m: 1 });
      // Why: with no job line yet the name sits in the middle of its row; it moves up when the job line arrives
      const jobA = seg(t, L.on + .1, .3);
      r += T(SX + 84, y + lerp(RH / 2 + 14, 38, jobA), L.name, 40, ink, { w: 700 });
      const second = L.job2 ? seg(t, cApp, .3) : 0;
      if (jobA > .01) r += T(SX + 84, y + 80, L.job, 40, ink, { w: 500, op: jobA * (1 - second) });
      if (L.job2 && second > .01) r += T(SX + 84, y + 80, L.job2, 40, ink, { w: 500, op: second * jobA });
      s += r;
    });
    return s;
  };
  // ---- the packet: one function per block, each drawn at its fixed place and revealed by its cue
  const blockBox = (b, fill, op, extra = '') => R(PX, b.y, PW, b.h, 22, fill, extra);
  const appear = (t, a, d = .4) => seg(t, a, d, ease.o3);
  const packetMarkup = t => {
    const m = seg(t, cLeaves - .1, .9, ease.io2);                  // 0 = a packet, 1 = gone into radio waves
    if (m > .995) return '';
    let s = '';
    // the empty packet: dashed slots from frame 1, each slot fills in when its block arrives
    const slot = (b, a) => { const o = (1 - a) * .55; return o > .01 ? path(`M${PX + 22} ${b.y}H${PX + PW - 22}a22 22 0 0 1 22 22V${b.y + b.h - 22}a22 22 0 0 1 -22 22H${PX + 22}a22 22 0 0 1 -22 -22V${b.y + 22}a22 22 0 0 1 22 -22Z`, COL.dimInk, 3, `stroke-dasharray="12 12" opacity="${o.toFixed(3)}"`) : ''; };
    const aHttp = appear(t, cHttp), aTls = appear(t, cTls), aTcp = appear(t, cTcp), aIp = appear(t, cIp), aWifi = appear(t, cWifi);
    s += slot(B.wifi, aWifi) + slot(B.ip, aIp) + slot(B.tcp, aTcp) + slot(B.tls, Math.max(aHttp, aTls));
    // a block that has just arrived gets a white outline that fades out
    const flash = (a0) => P(t, a0, .2) * (1 - P(t, a0 + 1.0, .6));
    const rise = a => ({ dy: (1 - a) * 26 });

    // ---- TLS container + HTTP block (the HTTP block is the innermost; TLS wraps it from "TLS encrypts")
    {
      const a = Math.max(aHttp, 0), enc = seg(t, cEnc - .05, .6, ease.lin), tlsA = aTls;
      let b = '';
      // TLS frame (periwinkle) appears around HTTP: it is grown from the inner rectangle outwards
      if (tlsA > .01) {
        const k = ease.o3(tlsA);
        const x = lerp(HTTP_IN.x, PX, k), y = lerp(HTTP_IN.y, B.tls.y, k), w = lerp(HTTP_IN.w, PW, k), h = lerp(HTTP_IN.h, B.tls.h, k);
        b += R(x, y, w, h, 22, COL.tls, flash(cTls) > .01 ? `stroke="#fff" stroke-width="${(5 * flash(cTls)).toFixed(1)}"` : '');
        b += g(tlsA, T(PX + 24, B.tls.y + 44, 'TLS', 40, COL.dark, { w: 700 }) + T(PX + 24 + W('TLS', 40, { w: 700 }) + 16, B.tls.y + 44, 'layer 6', 40, mix(COL.tls, COL.dark, .62), { w: 500 }));
        b += g(seg(t, cEnc, .35), lock(PX + PW - 62, B.tls.y + 8, 1.35, COL.dark));
      }
      // HTTP block (lighter periwinkle) with its real lines
      const hf = a < .01 ? '' : R(HTTP_IN.x, HTTP_IN.y, HTTP_IN.w, HTTP_IN.h, 18, COL.http, flash(cHttp) > .01 && tlsA < .01 ? `stroke="#fff" stroke-width="${(5 * flash(cHttp)).toFixed(1)}"` : '');
      // Why: the request is shown in the clear first, then turns to dim hex once TLS encrypts it; the L7 balancer reads it again at the end.
      const unhex = seg(t, cDecrypts, .5, ease.lin), hexK = enc * (1 - unhex);
      const tx = HTTP_IN.x + 14, y0 = HTTP_IN.y;
      const lineA = seg(t, cGet - .1, .3);
      let tt = T(tx, y0 + 44, 'HTTP', 40, COL.dark, { w: 700 });
      const l1 = T(tx, y0 + 44 + LP, 'GET /menu', 40, COL.dark, { w: 600, m: 1, op: lineA * (1 - hexK) }) + T(tx, y0 + 44 + 2 * LP, 'Host: ubereats.example', 40, COL.dark, { w: 500, m: 1, op: lineA * (1 - hexK) });
      const hx1 = hexK > .01 ? T(tx, y0 + 44 + LP, scramble(t, 0), 40, COL.dark, { w: 500, m: 1, op: hexK * .5 }) + T(tx, y0 + 44 + 2 * LP, scramble(t, 1), 40, COL.dark, { w: 500, m: 1, op: hexK * .5 }) : '';
      b += hf + tt + l1 + hx1;
      s += g(a, b, rise(a));
    }

    // ---- TCP block: label, port, and the row of numbered pieces with the lost-and-resent one
    {
      const b = B.tcp, a = aTcp; let c = blockBox(b, COL.tcp, 1, flash(cTcp) > .01 ? `stroke="#fff" stroke-width="${(5 * flash(cTcp)).toFixed(1)}"` : '');
      c += T(PX + 24, base(b, 0), 'TCP', 40, COL.label, { w: 700 }) + T(PX + 24 + W('TCP', 40, { w: 700 }) + 16, base(b, 0), 'layer 4', 40, mix(COL.tcp, COL.label, .6), { w: 500 });
      c += T(PX + 24, base(b, 1), 'port 443', 40, '#fff', { w: 600, m: 1, op: seg(t, cPort, .3) });
      // the pieces: 1, 2, 3 appear one by one as "numbers the pieces" is spoken
      const py = b.y + b.h - 14 - 56, sx = PX + 112, gap = 80, pa = i => seg(t, cNumbers + i * .3, .3);
      c += T(PX + 24, py + 42, 'seq', 40, COL.label, { w: 500, m: 1, op: pa(0) });
      for (let i = 0; i < 3; i++) {
        const x = sx + i * gap, a2 = pa(i);
        if (i === 1) {
          // piece 2: coral and dropping at "lost", then a white copy slides in from piece 1's slot at "ones" (the re-send)
          const lostK = seg(t, cResends, .25), fall = seg(t, cLost, .45, ease.o2), resend = seg(t, cOnes, .45, ease.o3);
          const col = mix('#8E96C8', COL.coral, lostK);
          if (fall < .98) c += g(a2 * (1 - fall * .92), R(x, py + fall * 36, 56, 56, 12, col) + T(x + 28, py + 42 + fall * 36, '2', 40, COL.dark, { a: 'middle', w: 700, m: 1 }) +
            (fall > .05 ? path(`M${x + 16} ${py + 16 + fall * 36}l24 24m0 -24l-24 24`, '#fff', 5, `opacity="${fall.toFixed(2)}"`) : ''));
          if (resend > .01) c += g(resend, R(lerp(sx, x, resend), py, 56, 56, 12, '#FFFFFF') + T(lerp(sx, x, resend) + 28, py + 42, '2', 40, COL.dark, { a: 'middle', w: 700, m: 1 }));
        } else c += g(a2, R(x, py, 56, 56, 12, '#8E96C8') + T(x + 28, py + 42, String(i + 1), 40, COL.dark, { a: 'middle', w: 700, m: 1 }));
      }
      const sx2 = sx + 3 * gap + 6;
      c += T(sx2, py + 42, 'lost', 40, COL.coral, { w: 700, op: seg(t, cLost, .25) * (1 - seg(t, cOnes + .2, .25)) }) + T(sx2, py + 42, 're-sent', 40, '#FFFFFF', { w: 700, op: seg(t, cOnes + .25, .3) });
      s += g(a, c, rise(a));
    }

    // ---- IP block: the server's address, pinned as unchanged end to end
    {
      const b = B.ip, a = aIp; let c = blockBox(b, COL.ip, 1, flash(cIp) > .01 ? `stroke="#fff" stroke-width="${(5 * flash(cIp)).toFixed(1)}"` : '');
      c += T(PX + 24, base(b, 0), 'IP', 40, COL.label, { w: 700 }) + T(PX + 24 + W('IP', 40, { w: 700 }) + 16, base(b, 0), 'layer 3', 40, mix(COL.ip, COL.label, .6), { w: 500 });
      c += T(PX + 24, base(b, 1), 'to 203.0.113.10', 40, '#fff', { w: 600, m: 1, op: seg(t, cAddr, .3) });
      const pa = seg(t, cSame, .35);
      c += g(pa, pin(PX + 40, base(b, 2) - 10, '#FFFFFF') + T(PX + 68, base(b, 2), 'unchanged end to end', 40, '#FFFFFF', { w: 700 }));
      s += g(a, c, rise(a));
    }

    // ---- Wi-Fi block: the next hop's MAC, rewritten at every router while the IP block stays still
    {
      const b = B.wifi, a = aWifi; let c = blockBox(b, COL.wifi, 1, flash(cWifi) > .01 ? `stroke="#fff" stroke-width="${(5 * flash(cWifi)).toFixed(1)}"` : '');
      c += T(PX + 24, base(b, 0), 'Wi-Fi', 40, COL.label, { w: 700 }) + T(PX + 24 + W('Wi-Fi', 40, { w: 700 }) + 16, base(b, 0), 'layer 2', 40, mix(COL.wifi, COL.label, .6), { w: 500 });
      // the router hop: a router icon and its name appear at "rewritten"
      const hop = seg(t, cRewr - .1, .35);
      c += g(hop, T(PX + PW - 100, base(b, 0), 'hop', 40, '#fff', { a: 'end', w: 700 }) + router(PX + PW - 84, base(b, 0) - 12, '#fff', COL.wifi));
      // the MAC line flips (scaleY 1 -> 0 -> 1) at "rewritten": the old MAC leaves, the new one comes in
      const f = seg(t, cRewr, .6, ease.lin), k = Math.abs(Math.cos(Math.PI * f)), mac = f < .5 ? 'to MAC 3c:22:fb:01' : 'to MAC 7a:10:e4:9c', cy = base(b, 1) - 14;
      const macA = seg(t, cMac, .3);
      c += g(macA, `<g transform="translate(0 ${cy}) scale(1 ${Math.max(k, .04).toFixed(3)}) translate(0 ${-cy})">` + T(PX + 24, base(b, 1), mac, 40, '#fff', { w: 600, m: 1 }) + '</g>');
      s += g(a, c, rise(a));
    }

    // the whole packet shrinks into the phone and fades as the radio waves leave it (layer 1)
    return g(1 - m, s, { s: 1 - .85 * m, cx: PHONE.x, cy: PHONE.y });
  };

  // ---- Sofia's phone, bottom left, and the radio waves it sends at layer 1
  const phoneMarkup = t => {
    const x = PHONE.x - 34, y = PHONE.y - 52, a = P(t, 0, .01);
    let s = R(x, y, 68, 104, 16, '#7E86B8') + R(x + 7, y + 12, 54, 74, 8, COL.dark) + R(x + 22, y + 92, 24, 4, 2, COL.dark);
    // the tap: a ring grows on the screen at "tap"
    const tp = clamp((t - cTap) / .7);
    if (tp > 0 && tp < 1) s += `<circle cx="${PHONE.x}" cy="${PHONE.y - 14}" r="${(8 + 34 * tp).toFixed(1)}" fill="none" stroke="#fff" stroke-width="4" opacity="${(1 - tp).toFixed(2)}"/>`;
    s += T(PHONE.x + 56, PHONE.y + 14, "Sofia's phone", 40, C.ink3, { w: 500 });
    // radio waves: rings leave the phone to the right; four, one after the other, from "radio waves"
    let w = '';
    for (let k = 0; k < 4; k++) {
      const u = clamp((t - (cLeaves + .3 + k * .5)) / 1.9);
      // Why: the rings start wide (r 330) so they are visible beyond the stack, in the column the packet just left
      if (u > 0 && u < 1) { const r = 330 + 720 * ease.o2(u), a0 = -.7, a1 = .12, cx = PHONE.x + 20, cy = PHONE.y - 14;
        w += path(`M${(cx + r * Math.cos(a0)).toFixed(1)} ${(cy + r * Math.sin(a0)).toFixed(1)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(cx + r * Math.cos(a1)).toFixed(1)} ${(cy + r * Math.sin(a1)).toFixed(1)}`, '#FFFFFF', 9, `opacity="${(.95 * (1 - u)).toFixed(3)}"`); }
    }
    return { body: g(1, s), waves: w };
  };

  // ---- the payoff cards: what an L4 and an L7 load balancer can read
  const CARD_X = PX, CARD_W = PW, C7 = { y: TOP, h: 310 }, C4 = { y: TOP + 320, h: 378 };
  const cardMarkup = t => {
    const a4 = seg(t, cL4, .4, ease.o3), a7 = seg(t, cL7, .4, ease.o3), out = 1 - seg(t, cFull - .1, .3);
    let s = '';
    const frame = (c, a, hi) => { let f = R(CARD_X, c.y, CARD_W, c.h, 26, C.card, `stroke="${mix('#7E86B8', '#FFFFFF', hi)}" stroke-width="${(3 + 2 * hi).toFixed(1)}"`); return f; };
    if (a4 > .01) {
      let c = frame(C4, a4, 0);
      c += T(CARD_X + 28, C4.y + 64, 'L4 load balancer', 40, '#fff', { w: 700 });
      c += g(seg(t, cOnly, .3), T(CARD_X + 28, C4.y + 124, 'sees only', 40, C.ink3, { w: 500 }) + T(CARD_X + 28, C4.y + 190, '203.0.113.10 : 443', 40, '#fff', { w: 600, m: 1 }));
      c += g(seg(t, cPorts - .1, .35), lock(CARD_X + 28, C4.y + 232, 1.5, C.ink3) + T(CARD_X + 100, C4.y + 292, "can't read inside", 40, C.ink3, { w: 600 }));
      // the lock is closed for good: the L4 balancer forwards the encrypted bytes untouched
      s += g(a4, c, { dy: (1 - a4) * 30 });
      s += g(a4, path(`M${SX + SW} ${ROW_Y(3) + RH / 2}H${CARD_X}`, '#fff', 5));
    }
    if (a7 > .01) {
      const un = seg(t, cDecrypts, .45);
      let c = frame(C7, a7, un);
      c += T(CARD_X + 28, C7.y + 64, 'L7 load balancer', 40, '#fff', { w: 700 });
      c += lock(CARD_X + CARD_W - 28 - 40, C7.y + 18, 1.3, mix(C.ink3, '#FFFFFF', un), un);
      c += g(un, T(CARD_X + 28, C7.y + 124, 'decrypts, then sees', 40, C.ink3, { w: 500 }) + T(CARD_X + 28, C7.y + 190, 'GET /menu', 40, '#fff', { w: 700, m: 1 }));
      c += g(seg(t, cRoute, .35), arrow(CARD_X + 28, C7.y + 254, 60, '#fff') + T(CARD_X + 112, C7.y + 266, 'menu service', 40, '#fff', { w: 700 }) + T(CARD_X + 112 + W('menu service', 40, { w: 700 }) + 16, C7.y + 266, 'by URL', 40, C.ink3, { w: 500, op: seg(t, cUrl, .3) }));
      s += g(a7, c, { dy: (1 - a7) * 30 });
      s += g(a7, path(`M${SX + SW} ${ROW_Y(0) + RH / 2}H${CARD_X}`, '#fff', 5));
    }
    return g(out, s);
  };

  // ---- the top line: "7 -> 1", then "Layer n · Name", then "L4 vs L7"; the new line rises in as the old one leaves upward
  const HEAD = [
    { t: cHeres, s: '7 → 1' },
    { t: cSeven, s: 'Layer 7 · Application' }, { t: cSix, s: 'Layer 6 · Presentation' }, { t: cFive, s: 'Layer 5 · Session' },
    { t: cFour, s: 'Layer 4 · Transport' }, { t: cThree, s: 'Layer 3 · Network' }, { t: cTwo, s: 'Layer 2 · Data link' },
    { t: cOne, s: 'Layer 1 · Physical' }, { t: cL4, s: 'L4 vs L7' },
  ];
  const headMarkup = t => {
    let s = '';
    HEAD.forEach((h, i) => {
      const last = i === HEAD.length - 1, tOut = last ? cFull - .1 : HEAD[i + 1].t;
      const a = seg(t, h.t, .3, ease.o3), o = last ? seg(t, tOut, .3) : seg(t, tOut, .25);
      const op = a * (1 - o); if (op < .01) return;
      const z = Math.min(88, Math.floor(88 * 940 / Math.max(W(h.s, 88, { w: 700 }), 1)));
      s += g(op, T(540, 372 + DY, h.s, z, '#fff', { a: 'middle', w: 700 }), { dy: (1 - a) * 36 - o * 30 });
    });
    return s;
  };

  S.draw((t, G) => {
    let out = '';
    const ph = phoneMarkup(t);
    out += ph.waves + headMarkup(t);
    out += g(stackAlpha(t), stackMarkup(t));
    out += g(1 - seg(t, cFull - .1, .3), packetMarkup(t));
    out += ph.body + cardMarkup(t);
    return out;
  });
  S.panel('stack + empty packet, dim', 0, cSeven);
  S.panel('stack + packet growing', cSeven, cLeaves);
  S.panel('radio waves', cLeaves, cL4);
  S.panel('L4 / L7 cards', cL4, cFull);

  // ================================================================ 3. the end card: wordmark, address, topic, link in bio, the stack dimmed behind
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  S.mk(mark(64, 56), 'left:0;width:1080px;top:252px;display:flex;justify-content:center;align-items:center;gap:20px', endG);
  const url = S.mk('<span class="u">tech</span><span class="u">.katta</span><span class="u">.cc</span>', 'left:0;width:1080px;top:318px;text-align:center;white-space:nowrap;font:600 150px/1 var(--sans);letter-spacing:-.05em', endG);
  const uparts = [...url.querySelectorAll('.u')], uat = [cTech, cKatta, cCC];
  { const fullW = uparts.reduce((a, p) => a + p.getBoundingClientRect().width, 0); if (fullW > 940) url.style.fontSize = Math.floor(150 * 940 / fullW) + 'px'; }   // the address always fits 940 px
  const topic = S.mk('<div style="font:600 84px/1.1 var(--sans);letter-spacing:-.03em">OSI model</div>', 'left:0;width:1080px;top:490px;text-align:center', endG);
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
  S.panel('end card + stack', cFull - .1, S.TOTAL + 1);
};

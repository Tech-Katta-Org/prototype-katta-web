/* The reel, one scene. Every time in it is a word cue from audio/reel.words.json, so the picture follows the voice.
   One picture stays from the first frame to the last (PREPRODUCTION.md section 4): a winding path of machines on the
   left (phone, access point, home router, a block of 12 routers, load balancer, server) and the packet beside it as a
   card of four rows (L2 frame, L3 IP, L4 TCP, L7 HTTP). At each machine only the rows it reads light up; the NAT swap,
   the MAC rewrite and the TTL countdown are white-highlighted changes in Geist Mono. A note card under the packet says
   what the lit machine does, and carries the loop inset and the two rule cards at the end.
   The globe of the template engine is not used (its opacity is 0 for the whole reel). */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE, COVER } = S, { C, T, R, g, path, W, bez, Path, dot, cross } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);

  // ================================================================ the cues (one per change, all from spoken words)
  const cSofia = cue('Sofia'), cTaps = cue('taps Order'), cAP = cue('access point'), cHome = cue('home router');
  const cSwaps = cue('swaps'), cHop = cue('next hop'), cDozen = cue('dozen routers'), cTtl = cue('T-T-L');
  const cStuck = cue('stuck'), cDies = cue('dies'), cLB = cue('load balancer', 0), cL4 = cue('layer four');
  const cL7 = cue('layer seven', 0), cServer = cue('server'), cPlain = cue('plain router'), cCant = cue("can't"), cBut = cue('but'), cCan = cue('can');
  const cFull = cue('The full lesson'), cTech = cue('tech'), cKatta = cue('katta'), cCC = cue('cc');
  const tHookOut = cSofia - .15;

  // Why: the engine's globe is part of the template; this reel has none, so it is switched off for the whole timeline.
  GLOBE.key(0, { op: 0 });
  // Why: the hook is its own caption, so the pill starts with the first word after it.
  S.capFrom = cSofia;

  // ================================================================ colours (PREPRODUCTION.md section 5, all from the globe's periwinkle family)
  const COL = {
    dimFill: '#181B2C', dimLine: '#2C3355', dimInk: '#ABA6BC',                  // a row or machine nobody is reading now
    l7: '#8E96C8', l4: '#666EA3', l3: '#545C90', l2: '#424A7C',                 // lit rows: lighter = higher layer (spec section 5)
    peri: '#7E86B8', indigo: '#2C3355', deep: '#181B2C', label: '#D9D5E6', coral: C.req, white: '#FFFFFF', pathDim: '#3B4472',
  };
  // Why: rows, machines and notes move smoothly between lit and dim, so a hex mixer keeps every blend in one place.
  const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(k))).toString(16).padStart(2, '0')).join(''); };
  // Why: one tween helper keeps every cue-driven change the same shape.
  const seg = (t, a, d, f = ease.io2) => P(t, a, d, f);
  // Why: "lit from a to b" with a quick fade in and a faster fade out, so two neighbouring windows never ghost over each other.
  const win = (t, a, b) => seg(t, a, .22, ease.o3) * (1 - seg(t, b - .1, .1, ease.o3));
  const litOf = (t, ivs) => Math.max(...ivs.map(([a, b]) => win(t, a, b)));
  // Why: the hex shown for an encrypted request has to look random but identical on every render, so it comes from a hash.
  const hash = n => { let h = Math.imul(n ^ 0x9e3779b1, 2654435761); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
  const scramble = t => '9f 3a c1 7e 04 d2'.split('').map((ch, i) => ch === ' ' ? ' ' : '0123456789abcdef'[Math.floor(hash(i * 13 + Math.floor(t * 12)) * 16)]).join('');

  // ================================================================ geometry (one place, so every part of the picture agrees)
  const DY = COVER ? 60 : 0;                       // the cover is cropped from y 285, so the whole picture sits 60 px lower there
  const TOP = 462;                                 // the picture starts under the top line
  const CARD_X = 450, CARD_W = 570;                // the packet card: x 450-1020
  const ROWS = {                                   // heights hold the lines each row shows
    L2: { y: TOP, h: 124, col: COL.l2, n: 'L2', title: 'Frame' },
    L3: { y: TOP + 134, h: 178, col: COL.l3, n: 'L3', title: 'IP' },
    L4: { y: TOP + 322, h: 124, col: COL.l4, n: 'L4', title: 'TCP' },
    L7: { y: TOP + 456, h: 124, col: COL.l7, n: 'L7', title: 'HTTP' },
  };
  const NOTE = { x: CARD_X, y: TOP + 606, w: CARD_W, h: 240 };      // the note card under the packet: y 1068-1308 (the pill starts at 1330)
  const NX = 114, NY = i => TOP + 40 + i * 150;                          // the six machines on the path, 150 px apart
  const L1 = 52, L2Y = 104, L3Y = 154;                              // baselines inside a row: title line, value line, second value line

  // ================================================================ 1. the hook (frame 1 already shows it, no caption)
  const hookG = S.mk('', 'inset:0');
  const hookT = S.mk('<div style="display:inline-block;font:600 92px/1 var(--sans);letter-spacing:-.04em;white-space:nowrap">Your request crosses<br>a dozen machines.</div>', `left:0;width:1080px;top:${268 + DY}px;text-align:center`, hookG);
  { // Why: the widest line must fit 920 px, so the font shrinks only when the words would not fit.
    const inner = hookT.firstChild, w = inner.getBoundingClientRect().width; if (w > 920) inner.style.fontSize = Math.floor(92 * 920 / w) + 'px';
  }
  S.each(t => {
    // Why: frame 1 is already readable at full size; the slow settle only keeps it alive until the story starts.
    const k = P(t, 0, 1.5, ease.o3), ex = P(t, tHookOut, .35, ease.io2);
    hookT.style.transform = `scale(${lerp(1.04, 1, k)})`;
    hookG.style.opacity = (1 - ex).toFixed(3); hookG.style.visibility = ex > .995 ? 'hidden' : 'visible';
    hookG.style.transform = `translateY(${(-ex * 8).toFixed(1)}px)`;
  });
  S.panel('hook text + dim path + dim packet', 0, tHookOut + .35);

  // ================================================================ 2. the path of machines
  // Why: the path winds (alternating bows) so six machines fit the tall frame and it reads as a route, not a list.
  const NODES = [
    { name: 'Phone', win: [[cTaps, cAP]] },
    { name: 'Access point', win: [[cAP, cHome]] },
    { name: 'Home router', win: [[cHome, cDozen], [cPlain, cBut]] },
    { name: '× 12 routers', win: [[cDozen, cLB]] },
    { name: 'Load balancer', win: [[cLB, cServer], [cBut, cFull - .1]] },
    { name: 'Server', win: [[cServer, cPlain]] },
  ];
  const SEGN = 40;
  let pts = [];
  for (let i = 0; i < 5; i++) {
    const bow = i % 2 ? -34 : 34, a = [NX, NY(i)], b = [NX, NY(i + 1)];
    const s = bez(a, [NX + bow, NY(i) + 55], [NX - bow, NY(i) + 95], b, SEGN);
    pts = pts.concat(i ? s.slice(1) : s);
  }
  const PATH = Path(pts);
  // Why: the dot and the trail need each machine's place along the path as a 0-1 fraction.
  const KN = (() => { let acc = 0; const cum = [0]; for (let i = 1; i < pts.length; i++) { acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); cum.push(acc); } return NODES.map((_, i) => cum[i * SEGN] / acc); })();

  // Why: each machine needs a glyph of its own so the eye tells them apart before it reads the label; all are plain paths.
  const GL = {
    phone: (x, y, f, d) => R(x - 15, y - 25, 30, 50, 8, f) + R(x - 10, y - 18, 20, 32, 3, d) + R(x - 5, y + 18, 10, 3, 1.5, d),
    ap: (x, y, f) => [14, 26, 38].map(r => path(`M${(x - r * .72).toFixed(1)} ${(y + 14 - r * .72).toFixed(1)}A${r} ${r} 0 0 1 ${(x + r * .72).toFixed(1)} ${(y + 14 - r * .72).toFixed(1)}`, f, 5)).join('') + `<circle cx="${x}" cy="${y + 14}" r="6" fill="${f}"/>`,
    router: (x, y, f, d) => path(`M${x - 14} ${y - 4}L${x - 20} ${y - 22}M${x + 14} ${y - 4}L${x + 20} ${y - 22}`, f, 5) + R(x - 26, y - 4, 52, 26, 7, f) + [-14, 0, 14].map(o => `<circle cx="${x + o}" cy="${y + 9}" r="3.5" fill="${d}"/>`).join(''),
    lb: (x, y, f, d) => R(x - 30, y - 15, 26, 30, 7, f) + [-20, 0, 20].map(o => path(`M${x - 6} ${y}L${x + 12} ${y + o}`, f, 5) + `<circle cx="${x + 19}" cy="${y + o}" r="6" fill="${f}"/>`).join(''),
    server: (x, y, f, d) => [-27, 3].map(o => R(x - 27, y + o, 54, 24, 7, f) + `<circle cx="${x + 16}" cy="${y + o + 12}" r="3.5" fill="${d}"/><circle cx="${x + 5}" cy="${y + o + 12}" r="3.5" fill="${d}"/>`).join(''),
  };
  // the 12 squares of the router block: a 4 x 3 grid read left to right, then back, then left to right again
  const SQ = Array.from({ length: 12 }, (_, k) => { const r = Math.floor(k / 4), c = r % 2 ? 3 - k % 4 : k % 4; return [NX + (c - 1.5) * 21, NY(3) + (r - 1) * 21]; });
  // Why: the dot walks the 12 squares while "A dozen routers later" is spoken, then the TTL count replays them one tick each.
  const tChain0 = cDozen + .15, tChain1 = cTtl - .45, tTick0 = cTtl, tTick1 = cStuck + .35;
  const sqVisit = k => tChain0 + (k + .5) / 12 * (tChain1 - tChain0);
  const tickAt = k => lerp(tTick0, tTick1, k / 12);                   // the k-th TTL decrement (k = 0..11)
  const ticks = t => { let n = 0, pulse = 0, last = -1; for (let k = 0; k < 12; k++) if (t >= tickAt(k)) { n++; last = k; } if (last >= 0) pulse = 1 - seg(t, tickAt(last), .3, ease.lin); return { n, pulse, last }; };

  // the dot's journey: one stretch per hop, each ends on the word that names the next machine
  const HOPS = [
    { a: cAP - .7, b: cAP + .05 }, { a: cHome - .7, b: cHome + .05 }, { a: cHop + .35, b: cDozen + .1 },
    { a: cDies + .1, b: cLB + .15 }, { a: cServer - .95, b: cServer + .1 },
  ];
  const hopU = (t, i) => seg(t, HOPS[i].a, HOPS[i].b - HOPS[i].a);
  const kDot = t => { let k = KN[0]; for (let i = 0; i < 5; i++) k += (KN[i + 1] - KN[i]) * hopU(t, i); return k; };
  const dotAt = t => {
    const inChain = t >= HOPS[2].b - .05 && t < HOPS[3].a + .05;
    let [x, y] = PATH.at(kDot(t));
    if (inChain) {
      const f = clamp((t - tChain0) / (tChain1 - tChain0)) * 11, i = Math.min(Math.floor(f), 10), u = f - i;
      const px = lerp(SQ[i][0], SQ[i + 1][0], u), py = lerp(SQ[i][1], SQ[i + 1][1], u), e = seg(t, tChain0 - .1, .3);
      [x, y] = [lerp(x, px, e), lerp(y, py, e)];
    } else if (t >= HOPS[3].a && t < HOPS[3].b) {            // leaving the block from the last square, easing back onto the path
      const e = 1 - hopU(t, 3); x += (SQ[11][0] - NX) * e; y += (SQ[11][1] - NY(3)) * e;
    }
    return [x, y];
  };
  const nodeMarkup = t => {
    let s = '';
    NODES.forEach((N, i) => {
      const cx = NX, cy = NY(i), lit = litOf(t, N.win);
      const tile = i === 3 ? [cx - 52, 104] : [cx - 38, 76];
      s += R(tile[0], cy - 38, tile[1], 76, 20, COL.indigo, `stroke="${mix(COL.pathDim, COL.white, lit)}" stroke-width="${(3 + 3 * lit).toFixed(1)}"`);
      const gf = mix(COL.peri, '#E8E6F4', lit * .6);
      if (i === 0) s += GL.phone(cx, cy, gf, COL.indigo);
      else if (i === 1) s += GL.ap(cx, cy - 6, gf);
      else if (i === 2) s += GL.router(cx, cy - 6, gf, COL.indigo);
      else if (i === 3) {
        const tk = ticks(t);
        SQ.forEach(([x, y], k) => {
          const vis = seg(t, sqVisit(k), .15), flash = tk.last === k ? tk.pulse : 0;
          const f = mix(mix(mix(COL.indigo, COL.peri, .4), COL.peri, vis), COL.white, flash);
          s += R(x - 8, y - 8, 16, 16, 4, f);
        });
      } else if (i === 4) s += GL.lb(cx, cy, gf, COL.indigo);
      else s += GL.server(cx, cy - 2, gf, COL.indigo);
      s += T(cx + (i === 3 ? 66 : 54), cy + 14, N.name, 40, mix(COL.dimInk, COL.white, lit), { w: 600 });
    });
    return s;
  };
  const pathMarkup = t => {
    let s = path('M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'), COL.pathDim, 5, 'stroke-dasharray="3 14"');
    const k = kDot(t);
    if (t >= cTaps && k > KN[0] + .002) s += path('M' + PATH.part(KN[0], k).map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'), COL.peri, 6);
    return s;
  };
  // Why: the dot rides over the line but under a machine's tile (it "goes inside"), except in the router block, where it
  // walks over the squares as a smaller dot so each router is seen to be passed.
  const dotMarkup = (t, over) => {
    const a = seg(t, cTaps + .3, .25, ease.o3) * (1 - seg(t, cPlain - .3, .3));
    const inChain = t >= tChain0 - .2 && t < HOPS[3].a + .3;
    if (a < .01 || inChain !== over) return '';
    const [x, y] = dotAt(t);
    return dot(x, y, inChain ? 8 : 12, COL.coral, a);
  };
  // Why: the tap on the phone is the first moment of the story, so a coral ring marks it before the dot sets off.
  const tapRing = t => { const u = clamp((t - cTaps) / .7); return u > 0 && u < 1 ? `<circle cx="${NX}" cy="${NY(0)}" r="${(30 + 34 * u).toFixed(1)}" fill="none" stroke="${COL.coral}" stroke-width="5" opacity="${(1 - u).toFixed(2)}"/>` : ''; };

  // ================================================================ 3. the packet card: four rows, lit by what the machine reads
  // which rows are lit when: [from, to] windows (the phone builds all four, the server reads all four)
  const ALL = [cTaps, cAP], SRV = [cServer, cPlain];
  const LIT = {
    L2: [ALL, [cAP, cHome], [cHop, cDozen - .05], SRV],
    L3: [ALL, [cHome, cLB - .05], SRV],
    L4: [ALL, [cL4, cL7], SRV],
    L7: [ALL, [cL7, cPlain], [cBut, cFull - .1]],
  };
  const OPEN7 = [ALL, [cL7, cPlain], [cBut, cFull - .1]];       // the L7 lock is open only for the phone, the L7 load balancer and the server
  // Why: a lock says "encrypted" at a glance; open = 1 lifts the shackle for the machines that decrypt.
  const lock = (x, y, s, f, open = 0) => {
    const bw = 30 * s, bh = 24 * s, sh = 10 * s, lift = open * 9 * s;
    return R(x, y + 14 * s, bw, bh, 5 * s, f) +
      path(`M${(x + 6 * s).toFixed(1)} ${(y + 14 * s).toFixed(1)}V${(y + sh - lift + 4 * s).toFixed(1)}a${(9 * s).toFixed(1)} ${(9 * s).toFixed(1)} 0 0 1 ${(18 * s).toFixed(1)} 0V${(y + 14 * s - open * 4 * s).toFixed(1)}`, f, 4.5 * s);
  };
  // Why: every change (NAT swap, MAC rewrite) uses one animation: the old text rises out, the new one drops in on a white
  // highlight that fades to plain white text, so the eye lands on exactly what changed.
  const swap = (t, tA, x, y, pre, oldS, newS, ink) => {
    const u = seg(t, tA, .3, ease.o3), hl = u * (1 - seg(t, tA + .35, 1.1, ease.lin)), nx = x + W(pre, 40, { m: 1 });
    let s = T(x, y, pre, 40, ink, { m: 1, w: 600 });
    if (u < .99) s += T(nx, y - u * 20, oldS, 40, ink, { m: 1, w: 600, op: 1 - u });
    if (u > .01) {
      if (hl > .01) s += R(nx - 10, y - 37, W(newS, 40, { m: 1 }) + 20, 52, 12, COL.white, `opacity="${hl.toFixed(3)}"`);
      s += T(nx, y + (1 - u) * 20, newS, 40, mix(ink, COL.deep, hl), { m: 1, w: 700, op: u });
    }
    return s;
  };
  const rowMarkup = (key, t) => {
    const r = ROWS[key], lit = litOf(t, LIT[key]), fill = mix(COL.dimFill, r.col, lit), ink = mix(COL.dimInk, COL.white, lit), x = CARD_X + 26;
    let s = R(CARD_X, r.y, CARD_W, r.h, 22, fill, `stroke="${mix(COL.dimLine, COL.white, lit)}" stroke-width="${(2 + 2 * lit).toFixed(1)}"`);
    s += `<circle cx="${CARD_X + 46}" cy="${r.y + 36}" r="29" fill="${mix(fill, '#000000', .28)}"/>` + T(CARD_X + 46, r.y + 50, r.n, 40, ink, { a: 'middle', w: 700, m: 1 });
    s += T(CARD_X + 90, r.y + L1, r.title, 40, ink, { w: 700 });
    const y2 = r.y + L2Y, y3 = r.y + L3Y;
    if (key === 'L2') s += swap(t, cHop, x, y2, 'to MAC of ', 'AP', 'next router', ink);
    if (key === 'L3') {
      s += swap(t, cSwaps, x, y2, 'from ', '192.168.1.20', '198.51.100.7', ink);
      s += T(x, y3, 'to 203.0.113.10', 40, ink, { m: 1, w: 600 });
      // the TTL field: white pulse on the number at every decrement, from 64 down to 52 (one per router)
      const tk = ticks(t), num = String(64 - tk.n), bw = W('TTL 64', 40, { m: 1 }) + 34, bx = CARD_X + CARD_W - 20 - bw, by = r.y + 12;
      const nx = bx + 17 + W('TTL ', 40, { m: 1 }), hl = tk.pulse;
      s += R(bx, by, bw, 52, 14, COL.deep, `stroke="${mix(COL.dimLine, COL.white, Math.max(lit, hl))}" stroke-width="3"`);
      s += T(bx + 17, by + 38, 'TTL ', 40, mix(COL.dimInk, COL.white, lit), { m: 1, w: 600 });
      if (hl > .01) s += R(nx - 6, by + 6, W('64', 40, { m: 1 }) + 12, 40, 9, COL.white, `opacity="${hl.toFixed(3)}"`);
      s += T(nx, by + 38, num, 40, mix(mix(COL.dimInk, COL.white, lit), COL.deep, hl), { m: 1, w: 700 });
    }
    if (key === 'L4') s += T(x, y2, 'port :443', 40, ink, { m: 1, w: 600 });
    if (key === 'L7') {
      // the lock is closed whenever a machine without the key (access point, routers) holds the packet; the request is then hex
      const open = litOf(t, OPEN7);
      s += lock(CARD_X + CARD_W - 24 - 39, r.y + 6, 1.3, mix(COL.dimInk, COL.white, open), open);
      s += T(x, y2, 'POST /orders', 40, ink, { m: 1, w: 700, op: open });
      s += T(x, y2, scramble(t), 40, COL.dimInk, { m: 1, w: 500, op: (1 - open) * .75 });
    }
    return s;
  };

  // ================================================================ 4. the note card: what the lit machine does
  const NOTES = [
    { a: cTaps, b: cAP, h: "Sofia's phone", l: ['builds all four layers'] },
    { a: cAP, b: cHome, h: 'Wi-Fi access point', l: ['forwards by MAC address'] },
    { a: cHome, b: cSwaps, h: 'Home router', l: ['reads the IP address'] },
    { a: cSwaps, b: cHop, h: 'NAT', l: ['private → public address'] },
    { a: cHop, b: cDozen, h: 'Next hop', l: ['writes a new L2 header'] },
    { a: cDozen, b: cTtl, h: '12 routers', l: ['each reads only L3'] },
    { a: cTtl, b: cStuck - .12, h: 'TTL', l: ['-1 at every router', 'at 0 it is dropped'] },
    { a: cLB, b: cL7, h: 'L4 load balancer', l: ['reads address and port'] },
    { a: cL7, b: cServer, h: 'L7 load balancer', l: ['decrypts TLS, reads HTTP'] },
    { a: cServer, b: cPlain, h: 'Server', l: ['reads every layer'] },
    { a: cPlain, b: cBut, h: 'Plain router', rule: 'block /orders', ok: 0, l: ["can't read the URL"] },
    { a: cBut, b: cFull - .1, h: 'L7 load balancer', rule: 'block /admin', ok: 1, l: ['reads the URL'] },
  ];
  const noteMarkup = t => {
    let s = '';
    NOTES.forEach(n => {
      const o = win(t, n.a, n.b); if (o < .01) return;
      const x = NOTE.x + 28; let c = T(x, NOTE.y + 66, n.h, 44, COL.white, { w: 700 });
      if (n.rule) {
        // a rule: the white cross says "cannot", the white tick says "can" (no red, no green)
        const ry = NOTE.y + 146, sa = seg(t, n.ok ? cCan : cCant, .3);
        c += R(x, ry - 46, NOTE.w - 56, 66, 16, COL.deep, `stroke="${COL.dimLine}" stroke-width="3"`);
        c += T(x + 22, ry, n.rule, 44, COL.white, { m: 1, w: 700 });
        const ix = NOTE.x + NOTE.w - 28 - 44, mk = n.ok ? path(`M${ix - 16} ${ry - 12}l11 13l23 -27`, COL.white, 9) : cross(ix, ry - 12, 17, COL.white, 9);
        c += g(sa, mk);
        c += T(x, NOTE.y + 216, n.l[0], 40, COL.label, { w: 500 });
      } else n.l.forEach((ln, i) => { c += T(x, NOTE.y + 132 + i * 56, ln, 40, COL.label, { w: 500 }); });
      s += g(o, c, { dy: (1 - o) * 14 });
    });
    return s;
  };
  // the loop inset: a packet circling two routers, TTL 3, 2, 1, 0, then a white cross
  const loopMarkup = t => {
    const a = win(t, cStuck - .12, cLB - .05); if (a < .01) return '';
    const cx = NOTE.x + 200, cy = NOTE.y + 156, rx = 112, ry = 58;
    const vals = [3, 2, 1, 0], tt = [cStuck - .05, lerp(cStuck, cDies, .34), lerp(cStuck, cDies, .67), cDies];
    let idx = 0; tt.forEach((x, i) => { if (t >= x) idx = i; });
    const pulse = 1 - seg(t, tt[idx], .4, ease.lin), dead = seg(t, cDies, .25, ease.o3), ang = (t - cStuck) * 2 * Math.PI / 1.2;
    let s = T(NOTE.x + 28, NOTE.y + 66, 'A loop', 44, COL.white, { w: 700 });
    s += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${COL.pathDim}" stroke-width="5" stroke-dasharray="3 14" stroke-linecap="round"/>`;
    // Why: the two routers of the loop are drawn 1.5x so the inset reads at phone size
    s += [-rx, rx].map(o => `<g transform="translate(${cx + o} ${cy}) scale(1.5) translate(0 -9)">${GL.router(0, 0, COL.peri, COL.indigo)}</g>`).join('');
    s += g(1 - dead, dot(cx + rx * Math.cos(ang), cy + ry * Math.sin(ang), 12, COL.coral));
    s += g(dead, cross(cx, cy, 30, COL.white, 11));
    const bx = NOTE.x + NOTE.w - 28 - 150;
    s += T(bx + 75, NOTE.y + 132, 'TTL', 40, COL.label, { m: 1, w: 600, a: 'middle' });
    if (pulse > .01) s += R(bx + 75 - 40, NOTE.y + 152, 80, 98, 18, COL.white, `opacity="${pulse.toFixed(3)}"`);
    s += T(bx + 75, NOTE.y + 232, String(vals[idx]), 96, mix(COL.white, COL.deep, pulse), { m: 1, w: 700, a: 'middle' });
    return g(a, s, { dy: (1 - a) * 14 });
  };

  // ================================================================ 5. the top line: what the lit machine reads
  const HEAD = [
    { t: cTaps, s: 'Builds all 4 layers' }, { t: cAP, s: 'Reads L2' }, { t: cHome, s: 'Reads L3' }, { t: cSwaps, s: 'NAT' },
    { t: cHop, s: 'Reads L3' }, { t: cDozen, s: 'Reads L3 × 12' }, { t: cTtl, s: 'TTL 64 → 52' }, { t: cLB, s: 'Load balancer' },
    { t: cL4, s: 'L4: reads the port' }, { t: cL7, s: 'L7: reads the URL' }, { t: cServer, s: 'Reads L2–L7' },
    { t: cPlain, s: 'Router: no URL' }, { t: cBut, s: 'L7 LB: can' },
  ];
  const headMarkup = t => {
    let s = '';
    HEAD.forEach((h, i) => {
      const last = i === HEAD.length - 1, tOut = last ? cFull - .1 : HEAD[i + 1].t;
      // Why: the old line leaves just before the new one arrives, so two top lines are never readable on top of each other.
      const a = seg(t, h.t + .05, .28, ease.o3), o = seg(t, last ? tOut : tOut - .1, .15);
      const op = a * (1 - o); if (op < .01) return;
      const z = Math.min(88, Math.floor(88 * 940 / Math.max(W(h.s, 88, { w: 700 }), 1)));
      s += g(op, T(540, 372, h.s, z, COL.white, { a: 'middle', w: 700 }), { dy: (1 - a) * 36 - o * 30 });
    });
    return s;
  };

  const stackAlpha = t => 1 - .88 * P(t, cFull - .05, .4);                // dimmed behind the end card
  S.draw(t => {
    let inner = pathMarkup(t) + dotMarkup(t, false) + nodeMarkup(t) + dotMarkup(t, true) + tapRing(t);
    inner += rowMarkup('L2', t) + rowMarkup('L3', t) + rowMarkup('L4', t) + rowMarkup('L7', t);
    inner += R(NOTE.x, NOTE.y, NOTE.w, NOTE.h, 24, C.card, `stroke="${COL.dimLine}" stroke-width="3"`);
    inner += noteMarkup(t) + loopMarkup(t);
    return `<g transform="translate(0 ${DY})">${headMarkup(t) + g(stackAlpha(t), inner)}</g>`;
  });
  S.panel('dim path + dim packet', 0, cTaps);
  S.panel('path + packet rows, machine by machine', cTaps, cFull);

  // ================================================================ 6. the end card: wordmark, address, topic, link in bio, the picture dimmed behind
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  S.mk(mark(64, 56), 'left:0;width:1080px;top:252px;display:flex;justify-content:center;align-items:center;gap:20px', endG);
  const url = S.mk('<span class="u">tech</span><span class="u">.katta</span><span class="u">.cc</span>', 'left:0;width:1080px;top:318px;text-align:center;white-space:nowrap;font:600 150px/1 var(--sans);letter-spacing:-.05em', endG);
  const uparts = [...url.querySelectorAll('.u')], uat = [cTech, cKatta, cCC];
  { const fullW = uparts.reduce((a, p) => a + p.getBoundingClientRect().width, 0); if (fullW > 940) url.style.fontSize = Math.floor(150 * 940 / fullW) + 'px'; }   // the address always fits 940 px
  const topic = S.mk('<div style="font:600 84px/1.1 var(--sans);letter-spacing:-.03em">Networking layers</div>', 'left:0;width:1080px;top:490px;text-align:center', endG);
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

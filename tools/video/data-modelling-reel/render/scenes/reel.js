/* The reel, v3 "attention" (PREPRODUCTION.md): Sofia's receipt changed a week after she paid. Every time in it is a word cue
   from audio/reel.words.json. Frame 0 is the hook, fully on (no fade-in): the topic chip, "Sofia's receipt changed." (changed in
   coral) and a big receipt whose $14.00 is struck out in coral with a coral $16.00 under it (the "an imagined example" tag is its footer). Then: a PAID stamp and a
   calendar chip (Fri -> next Fri), "$14", the restaurant's menu tablet flips to $16 and the old receipt flips with it (WRONG).
   WHY?: the receipt flips over into the database row (orders: item_id 42, no price) with a dashed lilac link to menu_items
   (LINK); the menu price moves and the receipt moves with it. The fix: a camera flash copies the price into the order as
   price_paid $14.00 and a lock closes (COPY IT). A split screen (the menu keeps changing, the receipt stays) ends on
   RECEIPT = HISTORY. Save prompt, then an end card whose receipt is back in the frame-0 pose (a clean loop).
   Everything except the chip, the caption pill and the end card text is SVG drawn per frame. The globe of the engine is off. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE } = S, { C, W } = K;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt), endOf = (p, o = 0) => S.endOf(p, o);
  const f2 = K.f2;

  // ================================================================ the cues (the narration is the clock)
  const cChanged = cue('changed');                                                    // beat 0: the hook
  const cA = cue('a week'), cPaid = cue('paid');                                                 // beat 1: PAID stamp, calendar
  const cLast = cue('Last'), cFriday = cue('Friday'), cPizza = cue('pizza'), cFourteen = cue('fourteen'), cDollars = endOf('dollars'); // beat 2: $14
  const cToday = cue('Today'), cRaised = cue('raised'), cSixteen0 = cue('sixteen', 0);                                // beat 3: the menu goes to $16
  const cSixteen1 = cue('sixteen', 1), cToo = cue('too'), cTooEnd = endOf('too');                                      // beat 4: the old receipt says $16: WRONG
  const cWhy = cue('Why'), cWhyEnd = endOf('Why'), cOrderW = cue('The order'), cDidnt = cue("didn't"), cStore = cue('store'), cPrice0 = cue('price', 0), cPrice0End = endOf('price', 0); // beat 5: no price
  const cStored = cue('stored'), cLink = cue('link'), cMenu0 = cue('menu', 0), cItemEnd = endOf('item');             // beat 5: a link to the menu item
  const cAnd2 = cue('and the menu'), cMoved = cue('moved'), cBack = cMoved + .28;   // $18 is held .28 s (never more than .3 s), so it reads as a tick, not a flicker                                // beat 6: the menu moved
  const cFix = cue('fix'), cCopy = cue('copy'), cPrice1 = cue('price', 1), cPays = cue('pays'), cPaysEnd = endOf('pays'); // beat 7: the fix
  const cAMenu = cue('A menu'), cPrice2 = cue('price', 2), cChange = cue('change'), cAReceipt = cue('A receipt'), cReceipt2 = cue('receipt', 2), cNever = cue('never'), cShouldEnd = endOf('should'); // beat 8: split screen
  const cSave = cue('Save this'), cBefore = cue('before your'), cSystem = cue('system'), cDesign = cue('design'); // beat 9
  // Why: the whole sentence "Save this before your next system design interview." must be readable, so the end card waits .8 s after the last word
  const cEnd = endOf('interview') + .8;

  GLOBE.key(0, { op: 0 });   // the engine's globe is not part of this reel
  // Why: the hook is the big text and the pill would repeat it; the pill starts with "a week". The save prompt carries its own words, so the pill hides there.
  S.capFrom = cA;
  const WH = .2;                                            // a whip pan lasts 0.2 s: long enough to read as a pan, short enough to stay a cut
  const tCutF = cAMenu - .16;                               // whip pan: database cards -> split screen (starts as COPY IT has gone, ends on "A menu")
  const tSave = cSave - .05;                                // a hard cut to the save prompt on its first word
  S.capHide = [[tSave - .05, cEnd]];

  // ================================================================ palette (the globe's family only, owner 2026-12-14)
  // Why: one table so no beat invents a colour; periwinkle/indigo are the globe's land and sea, lilac is the fix, coral the problem.
  const COL = { peri: '#7E86B8', indigo: '#2C3355', deep: '#181B2C', lilac: C.lb, coral: C.req, white: C.ans, grey: C.ink3, ink: C.ink, ink2: C.ink2, dark: C.lightInk, bg: '#121218' };

  // ================================================================ small helpers
  // Why: one damped spring (about 13 % overshoot) is how everything pops in; the same feel on every beat.
  const springE = x => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-7 * x) * Math.cos(11 * x));
  const pop = (t, a, d = .45) => springE(clamp((t - a) / d));
  const seg = (t, a, d, f = ease.o3) => P(t, a, d, f);
  // Why: a quick 0 -> 1 -> 0 bump is how a pulse or a "ping" is made without a second animation system
  const bump = (t, a, d = .3) => { const u = (t - a) / d; return u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0; };
  // Why: dots must scatter the same way on every render (frames render in parallel browsers), so "random" is a fixed hash of the index
  const rnd = i => { const x = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return x - Math.floor(x); };
  // Why: a text's width scales with its size, so measuring at 100 px once lets any size be fitted to a width
  const wpx = (s, o) => W(s, 100, o) / 100;
  // Why: a decaying shake burst starting at a is the "hit" of a word or a number that lands hard
  const shakeAt = (t, a, A, len = .5) => { const u = t - a; if (u < 0 || u > len) return [0, 0]; const d = Math.exp(-7 * u); return [A * d * Math.sin(u * 95), A * .6 * d * Math.sin(u * 80 + 1.3)]; };
  // Why: a price that flips ON its spoken word: the text changes at the cue, and its height springs back from a squash (a card flip),
  // so the new value is on screen (40 % high, readable) at the word's first frame, never late.
  const flipY = (t, a, d = .16) => (t < a ? 1 : .4 + .6 * seg(t, a, d, ease.o3));
  // a group with opacity, translate, rotate and scale about (cx, cy)
  const G = (op, inner, o = {}) => {
    if (op < .01) return '';
    const { tx = 0, ty = 0, s = 1, sy, cx = 0, cy = 0, rot = 0 } = o;
    return `<g opacity="${op.toFixed(3)}" transform="translate(${f2(tx)} ${f2(ty)}) translate(${f2(cx)} ${f2(cy)}) rotate(${f2(rot)}) scale(${s.toFixed(4)} ${(sy === undefined ? s : sy).toFixed(4)}) translate(${f2(-cx)} ${f2(-cy)})">${inner}</g>`;
  };
  // text with a dark halo so it stays readable over lines and glows; centred unless o.a says otherwise
  const T = (x, y, s, fs, fill, o = {}) => `<text x="${f2(x)}" y="${f2(y)}" font-size="${f2(fs)}" font-weight="${o.w || 700}" fill="${fill}" text-anchor="${o.a || 'middle'}"${o.m ? ' class="m"' : ''}${o.op !== undefined ? ` opacity="${f2(o.op)}"` : ''} stroke="${COL.bg}" stroke-width="${f2((o.halo === undefined ? .07 : o.halo) * fs)}" paint-order="stroke" stroke-linejoin="round"${o.ls ? ` letter-spacing="${o.ls}"` : ''} style="font-variant-numeric:tabular-nums">${s}</text>`;

  // ================================================================ camera: tremble and shakes
  // Why: shakes are short decaying bursts on the beats that hurt or land; the old receipt turning to $16 is the biggest.
  const BURSTS = [[cPaid, 8], [cFourteen, 6], [cSixteen0, 8], [cSixteen1, 16], [cWhy, 5], [cCopy, 6], [cPays, 9], [cReceipt2, 6]];
  // Why: frame 0 has a small constant tremble (the price is about to change), so the hook is never a still picture; it is a pure function of its own
  // clock, so the end card can reuse it to land on the same pose as frame 0.
  const tremble = (tt, A = 2.5) => [A * Math.sin(tt * 47), A * .7 * Math.sin(tt * 39 + 1)];
  const shake = t => {
    let [x, y] = t < cA ? tremble(t, 2.5) : [0, 0];
    for (const [a, A] of BURSTS) { const u = t - a, len = .5; if (u < 0 || u > len) continue; const d = Math.exp(-7 * u); x += A * d * Math.sin(u * 95); y += A * .6 * d * Math.sin(u * 80 + 1.3); }
    return [x, y];
  };
  // Why: a whip pan (the old scene slides out left, the new one in from the right, both blurred sideways) is a visible
  // change that also says "next". o.inW / o.outW are the pan start times. Text is faded while it is off-screen so no word is half cut.
  const place = (t, o, fn) => {
    if (t < o.a || t >= o.b) return '';
    let x = 0, u = 0;
    if (o.inW !== undefined && t < o.inW + WH) { u = clamp((t - o.inW) / WH); x = (1 - ease.io3(u)) * 1200; }
    if (o.outW !== undefined && t >= o.outW) { u = clamp((t - o.outW) / WH); x = -ease.io3(u) * 1200; }
    const sd = x === 0 ? 0 : 55 * Math.sin(Math.PI * u) + 3;
    const filt = sd > 3.5 ? ` filter="url(#wb)"` : '', def = sd > 3.5 ? `<filter id="wb" x="-30%" y="-5%" width="160%" height="110%"><feGaussianBlur stdDeviation="${sd.toFixed(1)} 0"/></filter>` : '';
    let op = 1;
    if (o.inW !== undefined && t < o.inW + WH) op = Math.min(op, clamp((clamp((t - o.inW) / WH) - (o.inVis || .7)) / .2));
    if (o.outW !== undefined && t >= o.outW) op = Math.min(op, 1 - clamp(clamp((t - o.outW) / WH) / .25));
    return op < .01 ? '' : def + `<g transform="translate(${f2(x)} 0)" opacity="${op.toFixed(3)}"${filt}>${fn(t)}</g>`;
  };
  // a kinetic word: slams in at a (spring from large), holds to b, then leaves in .12 s (4 frames or fewer) so nothing ghosts under the next word
  // Why: the beat's key word fills the middle (780 px wide at most keeps it out of the right 150 px); the short exit lets the next text take its place cleanly.
  const kinetic = (t, txt, a, b, size, fill, base = 600, shk = 0) => {
    if (t < a || t > b + .12) return '';
    const k = pop(t, a, .38), out = P(t, b, .12, ease.io2), z = Math.min(size, 780 / wpx(txt, { w: 700 })), [dx, dy] = shakeAt(t, a, shk);
    // Why: the slam starts 25 % big, but never so big that the word passes x 930 (a wide word would sit in the right 150 px)
    const s0 = Math.min(1.25, 780 / (wpx(txt, { w: 700 }) * z));
    return G(clamp(k * 3) * (1 - out), T(540, base, txt, z, fill, { halo: .09, ls: -2 }), { s: lerp(s0, 1, k) * (1 - .35 * out), cx: 540, cy: base - z * .35, tx: dx, ty: dy });
  };

  // ================================================================ gradients (the card fill and the soft glow behind the hero; the globe palette only)
  const DEFS = `<defs><linearGradient id="scr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${COL.indigo}"/><stop offset=".55" stop-color="${COL.deep}"/></linearGradient>` +
    `<radialGradient id="heroGlow"><stop offset="0" stop-color="${COL.indigo}" stop-opacity=".75"/><stop offset="1" stop-color="${COL.indigo}" stop-opacity="0"/></radialGradient></defs>`;

  // ================================================================ topic chip (REEL-BRIEF lesson d): the viewer knows the topic from frame 0
  // Why: held 2.6 s (the brief asks for at least 2.5 s), then it docks as a 48 px label top-left, so a late viewer still sees the topic.
  const CHIP_HOLD = 2.6, CHIP_MOVE = .4;
  // Why: ONE chip element does the whole move (it is measured at its big size, then translated and scaled to the corner, 64 px x .75 = 48 px),
  // so the words never double up mid-move the way a cross-fade of two chips would.
  const chipCss = 'z-index:25;white-space:nowrap;color:#E8D2FF;background:#2C3355;border:3px solid #7E86B8;font-weight:700;letter-spacing:.06em;text-align:center;font-size:64px;line-height:1.08;padding:.22em .5em;border-radius:52px;left:0;top:0;transform-origin:0 0';
  const chip = S.mk('DATA MODELLING', chipCss);
  const chipW = chip.getBoundingClientRect().width, DOCK_S = .75, DOCK_X = 60, DOCK_Y = 254, BIG_X = 540 - chipW / 2, BIG_Y = 290;
  S.each(t => {
    const k = ease.io3(clamp((t - CHIP_HOLD) / CHIP_MOVE)), o = 1 - clamp((t - (cEnd - .1)) / .12);
    chip.style.transform = `translate(${lerp(BIG_X, DOCK_X, k).toFixed(1)}px, ${lerp(BIG_Y, DOCK_Y, k).toFixed(1)}px) scale(${lerp(1, DOCK_S, k).toFixed(4)})`;
    // Why: the end card names the topic itself in big type, so the dock label goes (in .12 s) just before the card's wordmark lands
    chip.style.opacity = o.toFixed(3); chip.style.visibility = o < .004 ? 'hidden' : 'visible';
  });

  // ================================================================ small drawn objects
  // Why: one pizza, drawn the same on the receipt and the menu, ties them to Joe's Pizza of the caching reel without a photo.
  const pizza = (x, y, r) => {
    let s = `<circle cx="${x}" cy="${y}" r="${r}" fill="${COL.peri}"/><circle cx="${x}" cy="${y}" r="${f2(r * .78)}" fill="${COL.lilac}"/>`;
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + .6; s += `<circle cx="${f2(x + r * .42 * Math.cos(a))}" cy="${f2(y + r * .42 * Math.sin(a))}" r="${f2(r * .13)}" fill="${COL.indigo}"/>`; }
    return s + `<path d="M${x} ${y - r * .78}V${y + r * .78}M${f2(x - r * .78)} ${y}H${f2(x + r * .78)}" stroke="${COL.peri}" stroke-width="3" opacity=".6"/>`;
  };
  // Why: a padlock is the one picture of "this value is fixed" that needs no words; lilac because the fix is lilac.
  const lock = (x, y, s, fill = COL.lilac) =>
    `<path d="M${f2(x - s * .26)} ${f2(y - s * .05)}V${f2(y - s * .3)}a${f2(s * .26)} ${f2(s * .26)} 0 0 1 ${f2(s * .52)} 0V${f2(y - s * .05)}" fill="none" stroke="${fill}" stroke-width="${f2(s * .12)}" stroke-linecap="round"/>` +
    K.R(x - s * .42, y - s * .05, s * .84, s * .66, s * .12, fill) + `<circle cx="${x}" cy="${f2(y + s * .26)}" r="${f2(s * .08)}" fill="${COL.deep}"/>`;
  // Why: a check mark is drawn as a path because the font may not carry the glyph (a missing glyph would show as a box).
  const check = (x, y, s, f, w = 8) => K.path(`M${f2(x - s)} ${f2(y + s * .05)}L${f2(x - s * .3)} ${f2(y + s * .75)}L${f2(x + s * 1.1)} ${f2(y - s * .8)}`, f, w);
  // Why: the calendar icon is what says "time passed" in the one beat that is about a week, so the chip needs no explanation.
  const calIcon = (x, y, f) => `<rect x="${x}" y="${y}" width="72" height="66" rx="12" fill="none" stroke="${f}" stroke-width="7"/><rect x="${x}" y="${y}" width="72" height="22" rx="10" fill="${f}"/>` +
    `<path d="M${x + 20} ${y - 10}V${y + 10}M${x + 52} ${y - 10}V${y + 10}" stroke="${f}" stroke-width="7" stroke-linecap="round"/>`;
  // Why: a dashed rule is the receipt's own convention (it separates the lines on a till roll), so it also makes the tablet and receipt look related.
  const divider = (y, x0 = 240, x1 = 840) => K.path(`M${x0} ${y}H${x1}`, COL.peri, 4, 'stroke-dasharray="14 12" opacity=".7"');

  // ================================================================ the receipt (hero of the hook, the wrong flip, the split screen and the end card)
  // Why: 680 px wide (hero >= 600), bottom at y 1305 so the caption pill (top 1331) keeps its 24 px of clearance; the zigzag is what makes it read as a receipt.
  // The whole receipt is drawn 14 px higher (RY): its zigzag bottom is at y 1291 (+4 px of outline), so even a shake burst (up to about 10 px down) leaves 24 px or more above the caption pill (top y 1331).
  const RY = -14;
  const RC = { x: 200, w: 680, t: 720, b: 1305, cx: 540 };
  const RPATH = (() => {
    const x0 = RC.x, x1 = RC.x + RC.w, y0 = RC.t, yb = RC.b - 25, r = 40, n = 17, tw = RC.w / n;
    let d = `M${x0} ${y0 + r}Q${x0} ${y0} ${x0 + r} ${y0}H${x1 - r}Q${x1} ${y0} ${x1} ${y0 + r}V${yb}`;
    for (let i = 0; i < n; i++) d += `L${f2(x1 - tw * (i + .5))} ${RC.b}L${f2(x1 - tw * (i + 1))} ${yb}`;
    return d + 'Z';
  })();
  // Why: 140 px mono makes "$14.00" 504 px wide (inside the 680 px card, the biggest thing on it) and its baseline y 1050 leaves room under it for the stamp and the footer.
  const PRICE_Y = 1050, PRICE_Z = 140;
  // Why: the cover must show a CHANGE, so frame 0 is a price edit: the old price struck through in coral and the new coral "$16.00" under it (120 px, y 1190, in the empty
  // space above the footer). Nothing overlaps except the strike across the old price, which is the point. e (0..1) is how much of the edit is on.
  const EDIT_Z = 120, EDIT_Y = 1190;
  // The price text with the optional edit (strike + new price) and the flip squash (sy); tt is the clock of the new price's 1-2 px jitter and pulse
  // (frame time, or the counted-back time of the end card, so the end card lands on frame 0's pose).
  const priceMk = (str, fill, tt, e, sy = 1) => {
    let s = G(1, T(540, PRICE_Y, str, PRICE_Z, fill, { m: 1, halo: 0 }), { cx: 540, cy: PRICE_Y - 50, sy });
    if (e > .03) {
      const hw = W('$14.00', PRICE_Z, { w: 700, m: 1 }) / 2 + 14, sy0 = PRICE_Y - PRICE_Z * .36;
      s += G(e, K.path(`M${f2(540 - hw)} ${f2(sy0)}H${f2(540 + hw)}`, COL.coral, 8) +
        T(540 + 1.5 * Math.sin(tt * 61), EDIT_Y + 1.5 * Math.sin(tt * 53 + 1), '$16.00', EDIT_Z, COL.coral, { m: 1, halo: 0 }), { cx: 540, cy: EDIT_Y - 40, s: (1 + .025 * Math.sin(tt * 7)) * (.92 + .08 * e) });
    }
    return s;
  };
  // o: price/pf (text and colour), tt (clock of the edit's jitter), e (the price edit 0..1: strike + new price), sy (flip squash), edge (outline colour), stamp (0..1 landing progress), lockK (0..1),
  // hl (white highlight ring 0..1), pizzaB (a pulse of the pizza on its word), foot (opacity of the "an imagined example" footer), wrongK (0..1 coral wash)
  const receiptInner = (t, o = {}) => {
    const tt = o.tt === undefined ? t : o.tt;
    let s = `<path d="${RPATH}" fill="url(#scr)" stroke="${o.edge || COL.peri}" stroke-width="8" stroke-linejoin="round"/>`;
    if (o.wrongK) s += `<path d="${RPATH}" fill="${COL.coral}" opacity="${(.16 * o.wrongK).toFixed(3)}"/>`;
    s += T(540, 798, "Joe's Pizza", 64, COL.lilac, { halo: 0 }) + divider(826);
    const pk = o.pizzaB || 0;
    s += G(1, pizza(275, 878, 32), { cx: 275, cy: 878, s: 1 + .3 * pk }) + T(325, 898, 'Margherita', 56, COL.white, { a: 'start', halo: 0 }) + divider(930);
    if (o.hl) s += K.R(RC.x + 30, 942, RC.w - 60, 130, 30, COL.white, `opacity="${(.12 * o.hl).toFixed(3)}"`) + K.R(RC.x + 30, 942, RC.w - 60, 130, 30, 'none', `stroke="${COL.white}" stroke-width="${f2(7 * o.hl)}"`);
    s += priceMk(o.price || '$14.00', o.pf || COL.white, tt, o.e || 0, o.sy === undefined ? 1 : o.sy);
    if (o.stamp > 0) {
      const w = W('PAID FRI', 48, { w: 700 }), sw = w + 118;
      const k = o.stamp;
      s += G(clamp(k * 6), `<rect x="${f2(-sw / 2)}" y="-36" width="${f2(sw)}" height="72" rx="16" fill="${COL.deep}" fill-opacity=".85" stroke="${COL.lilac}" stroke-width="7"/>` + check(-sw / 2 + 46, 0, 24, COL.lilac, 9) + T(-sw / 2 + 80, 17, 'PAID FRI', 48, COL.lilac, { a: 'start', halo: 0 }), { tx: 690, ty: 1143, rot: -7, s: lerp(1.35, 1, k) });   // Why: the stamp starts only 35 % big so its thud stays clear of the price and inside the safe area
    }
    if (o.lockK) s += G(clamp(o.lockK * 2), lock(272, 1136, 84), { cx: 272, cy: 1160, s: .5 + .5 * Math.min(o.lockK, 1.1) });
    if (o.foot) s += T(540, 1262, 'an imagined example', 48, COL.grey, { w: 600, halo: 0, op: o.foot });
    return s;
  };
  // Why: one wrapper applies the 14 px lift to every part of the receipt (text, stamp, lock, footer), so no coordinate inside has to change.
  const receiptMk = (t, o = {}) => `<g transform="translate(0 ${RY})">${receiptInner(t, o)}</g>`;
  // ================================================================ the menu tablet (beat 3, 4 and the split screen)
  const TB = { x: 200, w: 680, t: 395, h: 275 };   // Why: y 395-670 leaves 50 px above the receipt (top 720) and clears the docked chip (bottom 318)
  // Why: the tablet is the restaurant's side of the story; its price is the one thing that moves, so it is the only coloured text on it.
  const tabletMk = (t, o = {}) => {
    let s = K.R(TB.x, TB.t, TB.w, TB.h, 44, 'url(#scr)', `stroke="${o.edge || COL.peri}" stroke-width="9"`);
    s += T(240, TB.t + 68, "Joe's menu", 48, COL.lilac, { a: 'start', halo: 0 }) + divider(TB.t + 90);
    s += pizza(272, TB.t + 178, 30) + T(320, TB.t + 196, 'Margherita', 56, COL.white, { a: 'start', halo: 0 });
    s += G(1, T(840, TB.t + 212, o.price || '$14', 104, o.pf || COL.white, { a: 'end', m: 1, halo: 0 }), { cx: 740, cy: TB.t + 178, sy: o.sy === undefined ? 1 : o.sy });
    return s;
  };

  // ================================================================ beat 0-1: the hook, the PAID stamp and the calendar (frame 0 = the cover)
  // Why: the widest hook line ("Sofia's receipt") is fitted to 780 px (x 150-930), clear of the right 150 px, so the hook is as big as the safe area allows.
  const HZ = Math.min(130, 780 / Math.max(wpx("Sofia's receipt", { w: 700 }), wpx('changed.', { w: 700 })) * .985);
  const HOOK_Y1 = 505, HOOK_Y2 = 505 + HZ * 1.04;
  const hookText = t => {
    // Why: the headline stays until "paid" (2.68 s) and leaves in .12 s (4 frames or fewer), so the calendar chip can take its place without a collision; it is whole, fully on, from t = 0
    const ex = P(t, cPaid - .06, .12, ease.io2); if (t >= cPaid + .08) return '';
    const br = 1 + .07 * bump(t, cChanged, .4);          // Why: "changed." swells on its own spoken word, so the hook has a change inside it while frame 0 stays whole
    return G(1 - ex, T(540, HOOK_Y1, "Sofia's receipt", HZ, COL.ink, { ls: -3 }) + G(1, T(540, HOOK_Y2, 'changed.', HZ, COL.coral, { ls: -3 }), { cx: 540, cy: HOOK_Y2 - HZ * .3, s: br }), { ty: -40 * ex });
  };
  // Why: the calendar chip is the clock of "a week after she paid". It takes the headline's place on "paid" (with the stamp, which also says FRI): FRI, then NEXT FRI as "paid" ends, then LAST FRI on "Friday," (beat 2).
  const cNext = endOf('paid') - .12;
  const calMk = t => {
    const a = cPaid + .06, b = cFourteen - .12; if (t < a || t >= b + .12) return '';
    const k = pop(t, a, .4), out = P(t, b, .12, ease.io2);
    const txt = t >= cFriday ? 'LAST FRI' : t >= cNext ? 'NEXT FRI' : 'FRI';
    const cue0 = t >= cFriday ? cFriday : t >= cNext ? cNext : a, sy = flipY(t, cue0), fill = t >= cFriday ? COL.lilac : COL.white;
    const inner = K.R(220, 445, 640, 150, 40, 'url(#scr)', `stroke="${COL.peri}" stroke-width="8"`) + calIcon(262, 487, COL.lilac) + G(1, T(600, 550, txt, 84, fill, { halo: 0 }), { cx: 600, cy: 520, sy });
    return G(clamp(k * 2) * (1 - out), inner, { cx: 540, cy: 520, s: (.7 + .3 * Math.min(k, 1.1)) * (1 - .3 * out) });
  };

  // ================================================================ the database cards (beats 5-7)
  // Why: both cards are 680 px wide and end by y 1300 (the pill's top is 1331); orders sits at the top (y 615) so y 380-600 stays free for the kinetic words.
  const OC = { x: 200, w: 680, t: 615, h: 280 }, MC = { x: 200, w: 680, t: 1010, h: 280 };
  // Why: 66 px rows hold 52 px mono text (above the 48 px label floor) with room to spare; the shared header height keeps both cards aligned.
  const ROWH = 66, HEADH = 66;
  // Why: every row's text and highlight use one centre line, so a highlight can never sit off its text.
  const rowY = (c, i) => c.t + HEADH + ROWH * i + ROWH / 2;    // centre of data row i of a card
  // Why: a database "row card" is a header tab plus key/value rows in mono, so a developer reads it as a table at a glance.
  const cardFrame = (c, name, edge = COL.peri) => K.R(c.x, c.t, c.w, c.h, 36, 'url(#scr)', `stroke="${edge}" stroke-width="8"`) +
    `<path d="M${c.x} ${c.t + HEADH}V${c.t + 36}Q${c.x} ${c.t} ${c.x + 36} ${c.t}H${c.x + c.w - 36}Q${c.x + c.w} ${c.t} ${c.x + c.w} ${c.t + 36}V${c.t + HEADH}Z" fill="${COL.peri}"/>` +
    T(c.x + 36, c.t + 48, name, 52, COL.deep, { a: 'start', m: 1, halo: 0 });
  // Why: key left, value right is how a database row reads, and it keeps the value column fixed while a value changes ($16 -> $18).
  const kv = (c, i, k, v, fk = COL.ink2, fv = COL.white, o = {}) => {
    const y = rowY(c, i) + 18;
    return T(c.x + 40, y, k, 52, fk, { a: 'start', m: 1, w: 600, halo: 0 }) + T(c.x + c.w - 40, y, v, 52, fv, { a: 'end', m: 1, halo: 0, op: o.op });
  };
  // Why: one lilac outline is the highlight for "these two cells are the link" (item_id and id) and for the new column, so the eye learns one signal.
  const rowHi = (c, i, k, f = COL.lilac) => k > .01 ? K.R(c.x + 10, rowY(c, i) - ROWH / 2 + 3, c.w - 20, ROWH - 6, 14, f, `opacity="${(.2 * k).toFixed(3)}"`) + K.R(c.x + 10, rowY(c, i) - ROWH / 2 + 3, c.w - 20, ROWH - 6, 14, 'none', `stroke="${f}" stroke-width="4" opacity="${(.9 * k).toFixed(3)}"`) : '';
  const ARX = 300, ARY0 = OC.t + OC.h + 4, ARY1 = MC.t - 6;   // the dashed link: from the orders card down to the menu_items card
  // Why: the arrow draws itself from the order down to the menu on "link" (prog 0..1), and its dashes march, so it reads as a live reference, not a static line.
  const linkArrow = (t, prog, col) => {
    if (prog < .01) return '';
    const y = lerp(ARY0, ARY1, prog);
    let s = K.path(`M${ARX} ${ARY0}V${f2(y)}`, col, 8, `stroke-dasharray="20 14" stroke-dashoffset="${f2(-t * 70)}"`);
    if (prog > .9) s += `<path d="M${ARX} ${ARY1 + 4}L${ARX - 20} ${ARY1 - 30}H${ARX + 20}Z" fill="${col}"/>`;
    return s;
  };
  // Why: after a menu change, coral dots run up the link from menu_items to the order: the order "reads" the new price, which is how the receipt moves with the menu.
  const dragDots = (t, a) => {
    let s = ''; if (t < a || t > a + .5) return s;
    for (let j = 0; j < 4; j++) { const u = clamp((t - a - j * .05) / .32); if (u > 0 && u < 1) s += K.dot(ARX, lerp(ARY1, ARY0, ease.o2(u)), 11, COL.coral, 1 - u * .4); }
    return s;
  };
  // a camera flash: a bright white-lilac wash (60 % peak, gone in 4 frames, never a dull grey) is the "snapshot" of the fix, so the copy reads as a moment, not a slow change
  const flashMk = (t, a) => { const u = (t - a) / .13; return u > 0 && u < 1 ? `<rect x="-60" y="0" width="1200" height="1920" fill="#F4ECFF" opacity="${(.6 * (1 - u)).toFixed(3)}"/>` : ''; };
  // Why: four corner brackets are the viewfinder of the "snapshot": they frame the row that is being copied, so the flash has a subject.
  const brackets = (x, y, w, h, s, f, k) => {
    const L = (px, py, dx, dy) => K.path(`M${px} ${py + dy * s}V${py}H${px + dx * s}`, f, 8);
    return `<g opacity="${k.toFixed(2)}">${L(x, y, 1, 1)}${L(x + w, y, -1, 1)}${L(x, y + h, 1, -1)}${L(x + w, y + h, -1, -1)}</g>`;
  };

  // Why: the flip happens just before "The order" so the order card is whole on the word; the scan bar fills the silence after "Why?"; the tablet is on screen
  // only from "Today" to just before WRONG, so the top zone is free for each kinetic word.
  const flipT0 = cOrderW - .1, flipD = .14;
  const scanA = cWhyEnd + .02, scanD = flipT0 - cWhyEnd - .02;
  const tTabIn = cToday, tTabOut = cToo - .1;
  // Why: beats 0-4 (and the flip) live in one function because they share one receipt object that changes state; every state is a function of t and the word cues.
  const sceneMain = t => {
    let s = '';
    // ---- the receipt (frames 0 to the flip)
    if (t < flipT0 + flipD) {
      const wrong = t >= cSixteen1;
      const stamp = t >= cPaid ? seg(t, cPaid, .22, ease.o4) : 0;
      // Why: the price edit (strike + coral $16.00) is frame 0's hook; it leaves in .1 s on "a week" so the story restarts clean at $14 on "Last Friday"
      const e = t < cA ? 1 : 1 - seg(t, cA, .1, ease.lin);
      const hl = t >= cFourteen && t < cToday ? pop(t, cFourteen, .3) * (1 - seg(t, cToday - .08, .08, ease.lin)) : 0;
      const [wx, wy] = shakeAt(t, cSixteen1, 14), fk = 1 - seg(t, cToday - .12, .1, ease.lin);   // Why: the footer tag goes just before the tablet slides in, so it never sits under it
      const flipK = t >= flipT0 ? seg(t, flipT0, flipD, ease.io2) : 0;
      const rcv = receiptMk(t, { price: wrong ? '$16.00' : '$14.00', pf: wrong ? COL.coral : COL.white, e, sy: wrong ? flipY(t, cSixteen1) : 1, edge: wrong ? COL.coral : COL.peri, wrongK: wrong ? clamp(1 - (t - cSixteen1) / 1.4) * .6 + .4 : 0, stamp, hl, foot: clamp(fk), pizzaB: bump(t, cPizza, .4) });
      // Why: the flip is a scale of x about the receipt's centre line (1 -> 0), so the card turns over like a page
      s += G(1, rcv, { cx: RC.cx, cy: 1010, tx: wx, ty: wy, s: Math.max(1 - flipK, .001), sy: 1 });
      // the x-ray scan: a lilac bar sweeps down the receipt just before it flips (Why? -> the picture looks inside)
      if (t >= scanA && t < flipT0 + .06) { const u = clamp((t - scanA) / scanD), y = lerp(RC.t, RC.b, ease.io2(u)) + RY; const gt = Math.max(y - 60, RC.t + RY); s += K.R(RC.x - 20, y - 6, RC.w + 40, 12, 6, COL.lilac, `opacity=".95"`) + K.R(RC.x - 20, gt, RC.w + 40, Math.max(y - 6 - gt, 0), 0, COL.lilac, `opacity=".12"`); }   // Why: the glow trails the bar but never rises above the receipt, so it cannot touch the WHY? above it
    }
    // ---- the menu tablet slides in on "Today", flips to $16 on "sixteen", leaves just before WRONG
    if (t >= tTabIn && t < tTabOut + .14) {
      const inK = seg(t, tTabIn, .4, ease.o3), outK = seg(t, tTabOut, .12, ease.io2), new16 = t >= cSixteen0;
      const hit = bump(t, cSixteen0, .5);
      // Why: a 130 px slide (in from the right, out to the left) with a fade keeps the tablet inside x 60-1020 the whole time; a 900 px slide would cross the right 150 px.
      s += G(clamp(inK * 2) * (1 - outK), tabletMk(t, { price: new16 ? '$16' : '$14', pf: new16 ? COL.coral : COL.white, sy: flipY(t, cSixteen0), edge: hit > .1 ? COL.coral : COL.peri }), { tx: (1 - inK) * 130 - outK * 130, cx: 540, cy: TB.t + TB.h / 2, s: 1 + .05 * bump(t, cRaised, .35) });
    }
    // ---- the calendar chip
    s += calMk(t);
    // ---- the hook
    s += hookText(t);
    // ---- kinetic words of beats 2, 4, 5
    s += kinetic(t, '$14', cFourteen, cDollars, 270, COL.white, 640, 6);
    s += kinetic(t, 'WRONG', cToo, cTooEnd - .1, 240, COL.coral, 650, 10);
    s += kinetic(t, 'WHY?', cWhy, cWhyEnd, 270, COL.lilac, 650, 5);
    return s;
  };
  S.panel('hook: chip, "Sofia\'s receipt changed.", receipt with a struck-out $14.00 and a coral $16.00', 0, cA);
  S.panel('hook stays, clean $14.00 receipt', cA, cPaid + .06);
  S.panel('PAID stamp + calendar chip FRI -> NEXT FRI', cPaid + .06, cLast);
  S.panel('$14 on the receipt, LAST FRI', cLast, cToday);
  S.panel('menu tablet $14 -> $16', cToday, cSixteen1);
  S.panel('old receipt flips to $16: WRONG', cSixteen1, cWhy);
  S.panel('WHY? x-ray scan', cWhy, cOrderW);

  // ---------------------------------------------------------------- beats 5-7: the database cards
  // Why: the database cards are a second function (not a second scene) so the receipt can flip into the order card without a cut.
  const sceneDB = t => {
    if (t < flipT0 + flipD) return '';
    let s = '';
    const oK = seg(t, flipT0 + flipD, .2, ease.o3);
    // ---- orders card
    const fixed = t >= cPrice1, wantSlot = t >= cFix && !fixed;
    const hiItem = t >= cMenu0 ? pop(t, cMenu0, .4) : 0;
    let oc = cardFrame(OC, 'orders') + kv(OC, 0, 'id', '812') + kv(OC, 1, 'item_id', '42', COL.ink2, COL.lilac) + rowHi(OC, 1, hiItem) + (t >= cMoved ? rowHi(OC, 1, bump(t, cMoved, .4) + bump(t, cBack, .4), COL.coral) : '');
    const r3 = rowY(OC, 2);
    if (!wantSlot && !fixed) {
      // "no price": a dashed empty slot where the price should be; a white cross on "price"
      const sk = pop(t, cDidnt, .4);
      oc += G(clamp(sk * 2), K.R(OC.x + 10, r3 - ROWH / 2 + 3, OC.w - 20, ROWH - 6, 14, 'none', `stroke="${COL.grey}" stroke-width="4" stroke-dasharray="14 10"`) + T(OC.x + 40, r3 + 18, 'price', 52, COL.grey, { a: 'start', m: 1, w: 600, halo: 0 }) + T(OC.x + OC.w - 100, r3 + 18, 'none', 52, COL.grey, { a: 'end', m: 1, halo: 0 }), { cx: 540, cy: r3, s: .85 + .15 * Math.min(sk, 1.1) });
      const xk = pop(t, cPrice0, .35); if (xk > .01) oc += G(clamp(xk * 2), K.cross(OC.x + OC.w - 56, r3, 14, COL.white, 8), { cx: OC.x + OC.w - 56, cy: r3, s: .6 + .4 * Math.min(xk, 1.1) });
    } else if (wantSlot) {
      // the fix: the slot lights up lilac and asks for a new column
      const wk = pop(t, cFix, .4);
      oc += G(clamp(wk * 2), K.R(OC.x + 10, r3 - ROWH / 2 + 3, OC.w - 20, ROWH - 6, 14, COL.lilac, `opacity=".16"`) + K.R(OC.x + 10, r3 - ROWH / 2 + 3, OC.w - 20, ROWH - 6, 14, 'none', `stroke="${COL.lilac}" stroke-width="5" stroke-dasharray="14 10"`) + T(OC.x + 40, r3 + 18, '+ price_paid', 52, COL.lilac, { a: 'start', m: 1, halo: 0 }), { cx: 540, cy: r3, s: .85 + .15 * Math.min(wk, 1.1) });
    } else {
      const fk = pop(t, cPrice1, .35), lk = t >= cPays ? pop(t, cPays, .4) : 0;
      oc += rowHi(OC, 2, 1) + G(1, T(OC.x + 40, r3 + 18, 'price_paid', 52, COL.white, { a: 'start', m: 1, w: 600, halo: 0 }) + T(OC.x + OC.w - 40, r3 + 18, '$14.00', 52, COL.white, { a: 'end', m: 1, halo: 0 }), { cx: 540, cy: r3, s: 1 + .06 * bump(t, cPrice1, .3) });
      // Why: the lock is 90 px tall (the key fix symbol must read); a 66 px row cannot hold it, so it hangs just outside the card, beside the price_paid row
      if (lk > 0) oc += G(clamp(lk * 2), lock(130, r3 - 2, 77), { cx: 130, cy: r3, s: .4 + .6 * Math.min(lk, 1.15) });
      if (t < cPrice1 + .6) oc += brackets(OC.x + 6, r3 - ROWH / 2 - 4, OC.w - 12, ROWH + 8, 26, COL.lilac, clamp(1 - (t - cPrice1 - .25) / .35) * clamp((t - cPrice1) / .06));
      // the order card rings lilac when the lock closes
      if (t >= cPays) { const r = clamp((t - cPays) / .5); if (r < 1) oc += K.R(OC.x - 8 - 24 * ease.o3(r), OC.t - 8 - 24 * ease.o3(r), OC.w + 16 + 48 * ease.o3(r), OC.h + 16 + 48 * ease.o3(r), 40, 'none', `stroke="${COL.lilac}" stroke-width="6" opacity="${(.9 * (1 - r)).toFixed(2)}"`); }
    }
    const [sx, sy] = shakeAt(t, cMoved, 6), [sx2, sy2] = shakeAt(t, cBack, 6);
    // Why: the order card first stands where the receipt was (so the flip reads as the same object turned over), then glides up as "stored" starts (done by .15 s after it) to make room for menu_items
    const oy = 255 * (1 - seg(t, cStored - .21, .3, ease.io3));
    s += G(clamp(oK * 2), oc, { cx: 540, cy: OC.t + OC.h / 2, s: .93 + .07 * oK, tx: sx + sx2, ty: sy + sy2 + oy });
    // ---- menu_items card (appears on "stored", its price moves on "moved")
    if (t >= cStored) {
      const mk = pop(t, cStored, .45), up = t >= cMoved && t < cBack, price = up ? '$18' : '$16';
      const tick = flipY(t, t >= cBack ? cBack : cMoved, .2);
      const edge = bump(t, cMoved, .5) + bump(t, cBack, .5) > .1 ? COL.coral : COL.peri;
      const mc = cardFrame(MC, 'menu_items', edge) + kv(MC, 0, 'id', '42', COL.ink2, COL.lilac) + kv(MC, 1, 'name', 'Margherita') + rowHi(MC, 0, hiItem) +
        T(MC.x + 40, rowY(MC, 2) + 18, 'price', 52, COL.ink2, { a: 'start', m: 1, w: 600, halo: 0 }) + G(1, T(MC.x + MC.w - 40, rowY(MC, 2) + 18, price, 52, COL.coral, { a: 'end', m: 1, halo: 0 }), { cx: MC.x + MC.w - 100, cy: rowY(MC, 2), sy: tick });
      s += G(clamp(mk * 2), mc, { cx: 540, cy: MC.t + MC.h / 2, s: .93 + .07 * Math.min(mk, 1.1), ty: (1 - Math.min(mk, 1)) * 40 });
    }
    // ---- the link
    const lp = seg(t, cLink, .45, ease.o3), arrCol = t >= cPays ? COL.grey : COL.lilac;
    s += linkArrow(t, lp, arrCol) + dragDots(t, cMoved) + dragDots(t, cBack);
    // ---- the live pill: what the receipt shows right now (follows the menu, then is copied at checkout)
    if (t >= cAnd2) {
      const k = pop(t, cAnd2, .4), snap = t >= cPrice1;
      const txt = snap ? 'receipt: $14.00' : 'receipt: ' + (t >= cMoved && t < cBack ? '$18' : '$16');
      const tw = W(txt, 48, { w: 600 }) + 44, cue0 = snap ? cPrice1 : (t >= cBack ? cBack : t >= cMoved ? cMoved : cAnd2);
      const y0 = 906, x0 = 440;
      const pill = K.R(x0, y0, tw, 82, 41, snap ? COL.lilac : COL.coral) + T(x0 + tw / 2, y0 + 58, txt, 48, COL.dark, { w: 600, halo: 0 });
      s += G(clamp(k * 2), G(1, pill, { cx: x0 + tw / 2, cy: y0 + 41, sy: flipY(t, cue0, .2) }), { cx: x0 + tw / 2, cy: y0 + 41, s: .7 + .3 * Math.min(k, 1.1) });
    }
    // ---- kinetic words of beats 5-7 (top zone y 380-600)
    s += kinetic(t, 'NO PRICE', cStore, cPrice0End, 190, COL.coral, 575, 8);
    s += kinetic(t, 'LINK', cLink, cItemEnd, 190, COL.lilac, 575, 6);
    s += kinetic(t, 'THE FIX', cFix, cCopy - .14, 190, COL.lilac, 575, 0);
    s += kinetic(t, 'COPY IT', cCopy, cPaysEnd, 190, COL.lilac, 575, 6);
    s += flashMk(t, cPrice1);
    return s;
  };
  S.panel('orders row card: item_id 42, no price (NO PRICE)', cOrderW, cStored);
  S.panel('link to menu_items (LINK)', cStored, cAnd2);
  S.panel('the menu moved: $16 -> $18 -> $16, receipt follows', cAnd2, cFix);
  S.panel('the fix: copy the price (COPY IT), price_paid $14.00 + lock', cFix, tCutF);

  // ---------------------------------------------------------------- beat 8: split screen (the menu keeps changing, the receipt stays)
  // Why: the split screen proves the fix on one frame: the menu (coral, moving) above, the receipt (white, locked) below.
  const sceneF = t => {
    let s = '';
    const tabOut = cReceipt2 - .1, ok = P(t, tabOut, .12, ease.io2);
    // menu tablet on top: its price keeps moving ($18 on "price", $16 on "change.", $18 on "A")
    if (t < tabOut + .14) {
      const p = t >= cAReceipt ? '$18' : t >= cChange ? '$16' : t >= cPrice2 ? '$18' : '$16';
      const c0 = t >= cAReceipt ? cAReceipt : t >= cChange ? cChange : t >= cPrice2 ? cPrice2 : cAMenu;
      s += G(1 - ok, tabletMk(t, { price: p, pf: COL.coral, sy: flipY(t, c0), edge: t >= c0 && t < c0 + .5 && c0 !== cAMenu ? COL.coral : COL.peri }), { cx: 540, cy: TB.t + TB.h / 2, ty: -40 * ok, s: 1 - .2 * ok });
    }
    // the receipt below: $14.00, locked, never moves; it pulses lilac on each menu change to show it does not follow
    const pulse = bump(t, cPrice2, .4) + bump(t, cChange, .4) + bump(t, cAReceipt, .4);
    const lk = pop(t, cAMenu + .1, .45);
    // Why: the receipt stays at scale 1.0 (a grow would push its bottom toward the caption pill); only its outline pulses lilac
    s += G(1, receiptMk(t, { price: '$14.00', pf: COL.white, edge: pulse > .05 ? COL.lilac : COL.peri, stamp: 1, lockK: lk, hl: t >= cNever ? pop(t, cNever, .4) : 0, tt: 0, e: 0 }), {});
    // kinetic: RECEIPT = HISTORY (two lines, white then lilac)
    const z = Math.min(150, 780 / wpx('= HISTORY', { w: 700 }));
    // Why: the second line's baseline is 26 px above the receipt's top (y 706), so the words never touch the receipt; the first line sits one line above it
    const b2 = RC.t + RY - 26, b1 = b2 - z * 1.1;
    s += kinetic(t, 'RECEIPT', cReceipt2, cShouldEnd - .1, z, COL.white, b1, 6) + kinetic(t, '= HISTORY', cReceipt2 + .14, cShouldEnd - .1, z, COL.lilac, b2, 0);
    return s;
  };
  S.panel('split screen: menu keeps changing, receipt locked at $14.00', tCutF, cReceipt2 - .1);
  S.panel('RECEIPT = HISTORY over the locked receipt', cReceipt2 - .1, tSave);

  // ================================================================ the draw: one SVG per frame, a whip pan between the last two scenes, shake on all but the chip and pill
  S.draw(t => {
    if (t >= cEnd) return '';
    const [sx, sy] = shake(t);
    let s = DEFS + `<g transform="translate(${f2(sx)} ${f2(sy)})">`;
    if (t < tSave) {
      // Why: a soft indigo glow behind the hero gives depth without a coloured background (globe palette only)
      s += `<ellipse cx="540" cy="1030" rx="760" ry="780" fill="url(#heroGlow)" opacity=".8"/>`;
      s += place(t, { a: 0, b: tCutF + WH, outW: tCutF }, tt => sceneMain(tt) + sceneDB(tt));
      s += place(t, { a: tCutF, b: tSave, inW: tCutF }, sceneF);
    }
    return s + saveMk(t) + '</g>';
  });

  // ================================================================ beat 9: save prompt (a bookmark) and the end card
  // Why: a save is what Instagram ranks, so the ask gets its own full screen with a bookmark that drops in on "Save this"
  const saveMk = t => {
    if (t < tSave || t >= cEnd) return '';
    const k = pop(t, cSave, .5), fall = 1 - clamp(k > 1 ? 1 : k);
    // Why: the bookmark drops in hollow and FILLS white on "before your" (the save is made), with a small bump and a ring: a second motion in the beat
    const fill = P(t, cBefore, .2), bm = 1 + .1 * Math.sin(Math.PI * clamp((t - cBefore) / .3));
    let s = G(clamp((t - cSave) / .08), `<path d="M470 380H610V620L540 560L470 620Z" fill="${COL.white}" fill-opacity="${f2(fill)}" stroke="${COL.peri}" stroke-width="10" stroke-linejoin="round"/>`, { ty: 50 - 290 * fall, cx: 540, cy: 520, s: 1.3 * bm * (1 + .04 * Math.sin((t - cSave) * 7) * (1 - fall)), rot: 4 * Math.sin((t - cSave) * 5) * (1 - fall) });
    const rk = clamp((t - cBefore) / .6); if (rk > 0 && rk < 1) s += K.ring(540, 540, 90 + 110 * ease.o3(rk), COL.lilac, 6, (1 - rk) * .8);   // Why: the ring stops at r 200 (top y 340) so it never reaches the docked chip (bottom y 318)
    // four lines, each on its spoken words; the last is lilac like the topic
    [['Save this', cSave], ['before your next', cBefore], ['system design', cSystem], ['interview.', cDesign]].forEach(([l, a], i) => {
      const kk = pop(t, a, .4), y = 880 + i * 128, z = Math.min(112, 700 / wpx(l, { w: 600 }));   // Why: 700 px leaves room for the pop overshoot inside x 60-930
      s += G(clamp((t - a) / .07), T(540, y, l, z, i === 3 ? COL.lilac : COL.white, { w: 600, halo: .06 }), { cx: 540, cy: y - 36, s: .5 + .5 * kk, ty: 30 * (1 - kk) });
    });
    return s;
  };
  S.panel('save prompt', tSave, cEnd);

  // the end card's receipt sits where it was in frame 0 (same pose: the edit's jitter and the tremble clock count back from the last frame), so the loop is a clean cut
  S.draw(t => {
    if (t < cEnd) return '';
    const op = P(t, cEnd + .1, .4), ti = t - S.TOTAL, [tx, ty] = tremble(ti, 2.5);
    return op < .01 ? '' : DEFS + `<ellipse cx="540" cy="1030" rx="760" ry="780" fill="url(#heroGlow)" opacity=".8"/>` + G(op, receiptMk(t, { tt: ti, e: 1, foot: 1 }), { cx: RC.cx, cy: 1010, tx, ty });
  });

  // the wordmark: a light square with a K and the name; the same on the end card as everywhere on the channel
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  // the end card sits in the top block where the hook was, and the receipt below is in the frame-0 pose (its top is y 760)
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  S.mk(mark(72, 60), 'left:0;width:1080px;top:262px;display:flex;justify-content:center;align-items:center;gap:20px', endG);
  const url = S.mk('<div style="font:600 130px/1 var(--sans);letter-spacing:-.05em;white-space:nowrap">tech.katta.cc</div>', 'left:0;width:1080px;top:350px;text-align:center', endG);
  { const w = url.firstChild.getBoundingClientRect().width; if (w > 780) url.firstChild.style.fontSize = Math.floor(130 * 780 / w) + 'px'; }   // the address always fits 780 px (x 150-930), clear of the right 150 px
  const topic = S.mk('<div style="font:600 70px/1.1 var(--sans);letter-spacing:-.03em;color:#E8D2FF;white-space:nowrap">Data modelling</div>', 'left:0;width:1080px;top:496px;text-align:center', endG);
  const bio = S.mk('<span style="display:inline-flex;align-items:center;padding:14px 44px 16px;border-radius:999px;background:var(--light);color:var(--light-ink);font:700 54px/1 var(--mono)">link in bio</span>', 'left:0;width:1080px;top:604px;text-align:center', endG);
  S.each(t => {
    const a = pop(t, cEnd, .5), o = clamp(a * 2);
    endG.style.opacity = o.toFixed(3); endG.style.visibility = o < .004 ? 'hidden' : 'visible';
    endG.style.transform = `scale(${(.92 + .08 * a).toFixed(4)})`; endG.style.transformOrigin = '540px 500px';
    topic.style.opacity = clamp(pop(t, cEnd + .18, .4)).toFixed(3);
    // Why: a small bounce keeps the end card alive for its hold
    const b = pop(t, cEnd + .35, .4); bio.style.opacity = clamp(b).toFixed(3); bio.style.transform = `translateY(${((1 - b) * 30 + 6 * Math.sin((t - cEnd) * 5) * b).toFixed(1)}px)`;
  });
  S.panel('end card + receipt in the frame-0 pose', cEnd, S.TOTAL + 1);
};

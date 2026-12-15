/* Shared pieces of the "Biggest outages ever" reels (series of 10): the series tag, the end card, the palette, the motion
   helpers (pop, shake, kinetic words) and the drawing parts that more than one reel needs (laptop, person, cloud, shield).
   Why one file: every reel of the series must look like the same show (same tag, same end card, same colour meaning), and
   a fix to one of these parts must reach all of them. A new reel copies this file unchanged and only writes its own scene file. */
window.OUTAGE = S => {
  const { P, ease, lerp, clamp } = S, { C, T, R, dot, ring, path, W, tag, Path, f2 } = K;

  // ================================================================ palette
  // Why: one table so no scene invents a colour. Coral is failure, lilac and periwinkle are healthy and the fix, white is
  // neutral, grey is waiting. CRASH is the muted crash blue and is used ONLY for crashed screens (PREPRODUCTION "Colours").
  const COL = { peri: '#7E86B8', indigo: '#2C3355', deep: '#181B2C', lilac: C.lb, coral: C.req, white: C.ans, grey: C.ink3, ink: C.ink, ink2: C.ink2, dark: C.lightInk, light: C.light, bg: C.page, crash: '#1F5FBF' };

  // ================================================================ motion helpers
  // Why: one damped spring (about 13 % overshoot) is how everything pops in, so every scene has the same feel.
  const springE = x => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-7 * x) * Math.cos(11 * x));
  const pop = (t, a, d = .45) => springE(clamp((t - a) / d));
  // Why: a text's width scales with its size, so measuring at 100 px once fits any size to a width.
  const wpx = (s, o) => W(s, 100, o) / 100;
  // Why: a decaying shake burst is the "hit" of a crash or a landing number; a pure function of t so a seek is exact.
  const shakeAt = (t, a, A, len = .5) => { const u = t - a; if (u < 0 || u > len) return [0, 0]; const d = Math.exp(-7 * u); return [A * d * Math.sin(u * 95), A * .6 * d * Math.sin(u * 80 + 1.3)]; };
  // Why: a scene fades in over 3 frames just before its cue (the picture is never late for the word) and out over 3 frames
  // before the next scene's cue, so two scenes cross-fade and a ghost never stays under the next one (3 frames, under the 4-frame limit).
  const span = (t, a, b) => P(t, a - .08, .1, ease.o2) * (1 - P(t, b - .08, .1, ease.o2));
  // Why: the position (0 to 1) inside a repeating cycle, so loops (packets, pulses) are pure functions of t.
  const cyc = (t, a, len) => ((((t - a) % len) + len) % len) / len;
  // Why: things drop in from 3 % big and settle at exactly 1, never below, so a 48 px label is never under 48 px on screen.
  const grow = v => lerp(1.03, 1, clamp(v));
  // Why: K.g cannot rotate; one group with opacity, offset, scale and rotation about (cx, cy) covers every pop, tip and shake.
  const G = (op, inner, o = {}) => {
    if (op < .004) return '';
    const { dx = 0, dy = 0, s = 1, rot = 0, cx = 0, cy = 0 } = o;
    return `<g opacity="${op.toFixed(3)}" transform="translate(${f2(dx)} ${f2(dy)}) translate(${f2(cx)} ${f2(cy)}) rotate(${f2(rot)}) scale(${s.toFixed(4)}) translate(${f2(-cx)} ${f2(-cy)})">${inner}</g>`;
  };
  // Why: a fixed pseudo-random number per index, so flicker and wave order are the same on every render (no Math.random in a frame function).
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  // ================================================================ small shapes
  // Why: arrow heads are drawn by hand so they follow any line direction and keep their size while the line grows.
  const head = (x, y, dx, dy, f, z = 17) => { const d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d; return `<path d="M${f2(x)} ${f2(y)}L${f2(x - ux * z - uy * z * .6)} ${f2(y - uy * z + ux * z * .6)}L${f2(x - ux * z + uy * z * .6)} ${f2(y - uy * z - ux * z * .6)}Z" fill="${f}"/>`; };
  // Why: drawing only part of a path is how a line grows on a cue without a dash trick that would also clip the head.
  const solid = (p, k0, k1, f, w = 6) => (k1 - k0 < .004 ? '' : path('M' + p.part(k0, k1).map(q => f2(q[0]) + ' ' + f2(q[1])).join('L'), f, w));
  // Why: a check is a path because the font may lack the glyph (a missing glyph shows as a box).
  const check = (x, y, z, f, w = 9) => path(`M${f2(x - z)} ${f2(y + z * .05)}L${f2(x - z * .3)} ${f2(y + z * .75)}L${f2(x + z * 1.1)} ${f2(y - z * .8)}`, f, w);
  // Why: a cloud is the vendor / provider in every outage story; circles and a base make one without an image file.
  const cloudShape = (cx, cy, w, f) => {
    const h = w * .5, b = cy + h * .32;
    return `<g fill="${f}"><circle cx="${f2(cx - w * .24)}" cy="${f2(b - h * .28)}" r="${f2(h * .3)}"/><circle cx="${f2(cx + w * .02)}" cy="${f2(b - h * .46)}" r="${f2(h * .42)}"/><circle cx="${f2(cx + w * .28)}" cy="${f2(b - h * .26)}" r="${f2(h * .3)}"/>` +
      `<rect x="${f2(cx - w * .43)}" y="${f2(b - h * .3)}" width="${f2(w * .86)}" height="${f2(h * .6)}" rx="${f2(h * .3)}"/></g>`;
  };
  // the cloud with an outline (a slightly bigger copy under it) and a label; cy is the middle of the cloud
  const cloud = (cx, cy, w, label, st = 'idle', lz = 56) => {
    const edge = st === 'sick' ? COL.coral : st === 'ok' ? COL.lilac : COL.peri;
    return cloudShape(cx, cy, w + 14, edge) + cloudShape(cx, cy, w, COL.deep) + T(cx, cy + lz * .26, label, lz, COL.ink, { a: 'middle', w: 700 });
  };
  // Why: a shield is the sign of security software and of the audit tool in reel 2; a crack drawn on top shows it failing.
  const shield = (cx, cy, s, f, fill = 'none', cracked = 0) => {
    const d = `M${f2(cx)} ${f2(cy - s)}L${f2(cx + s * .8)} ${f2(cy - s * .62)}V${f2(cy + s * .1)}Q${f2(cx + s * .8)} ${f2(cy + s * .7)} ${f2(cx)} ${f2(cy + s)}Q${f2(cx - s * .8)} ${f2(cy + s * .7)} ${f2(cx - s * .8)} ${f2(cy + s * .1)}V${f2(cy - s * .62)}Z`;
    let o = `<path d="${d}" fill="${fill}" stroke="${f}" stroke-width="${f2(Math.max(5, s * .13))}" stroke-linejoin="round"/>`;
    if (cracked > 0) o += path(`M${f2(cx + s * .05)} ${f2(cy - s * .9)}L${f2(cx - s * .2)} ${f2(cy - s * .3)}L${f2(cx + s * .22)} ${f2(cy + s * .05)}L${f2(cx - s * .1)} ${f2(cy + s * .55)}L${f2(cx + s * .04)} ${f2(cy + s * .95)}`, COL.coral, Math.max(6, s * .1) * cracked);
    return o;
  };
  // Why: a person is the "by hand" of an outage (an engineer on a task); head and body in the globe's periwinkle keep it in the palette.
  const person = (cx, base, s, f = COL.lilac, step = 0) => {
    const sw = Math.sin(step) * s * .12;   // a small body sway while walking, so it reads as walking and not sliding
    return `<g transform="translate(${f2(sw)} ${f2(-Math.abs(Math.sin(step)) * s * .06)})"><circle cx="${f2(cx)}" cy="${f2(base - s * 1.42)}" r="${f2(s * .22)}" fill="${f}"/>` +
      `<path d="M${f2(cx - s * .38)} ${f2(base - s * .1)}V${f2(base - s * .72)}Q${f2(cx - s * .38)} ${f2(base - s * 1.12)} ${f2(cx)} ${f2(base - s * 1.12)}Q${f2(cx + s * .38)} ${f2(base - s * 1.12)} ${f2(cx + s * .38)} ${f2(base - s * .72)}V${f2(base - s * .1)}Z" fill="${f}"/></g>`;
  };

  // ================================================================ the laptop (the unit of most outages: a machine that works or does not)
  // (cx, top) is the middle of the lid's top edge, w its width. st: 'ok' (healthy, lilac windows), 'crash' (crash blue), 'dead' (black), 'boot' (spinner).
  // o.text: draw the plain crash message (only on big laptops, where it is at least 48 px); o.k: spin angle for boot; o.glitch: 0 to 1 scan-line flicker.
  const laptop = (cx, top, w, st, o = {}) => {
    const sh = w * .62, bz = w * .035, x0 = cx - w / 2, ir = w * .03;
    const fill = st === 'crash' ? COL.crash : st === 'dead' ? '#07070B' : st === 'boot' ? '#0B0D18' : COL.indigo;
    let s = R(x0, top, w, sh, w * .045, COL.deep, `stroke="${st === 'crash' ? COL.coral : COL.peri}" stroke-width="${f2(Math.max(3, w * .014))}"`);
    s += R(x0 + bz, top + bz, w - 2 * bz, sh - 2 * bz, ir, fill);
    const sx = x0 + bz, sy = top + bz, sw = w - 2 * bz, shh = sh - 2 * bz;
    if (st === 'ok') {
      s += R(sx + sw * .08, sy + shh * .14, sw * .5, shh * .16, ir, COL.lilac, 'opacity=".55"') + R(sx + sw * .08, sy + shh * .4, sw * .84, shh * .1, ir, COL.peri, 'opacity=".6"') + R(sx + sw * .08, sy + shh * .58, sw * .62, shh * .1, ir, COL.peri, 'opacity=".4"');
    } else if (st === 'crash') {
      if (o.text) {
        const z = 48;
        s += T(cx, sy + shh * .44, 'Your device ran', z, COL.white, { a: 'middle', w: 600 }) + T(cx, sy + shh * .44 + z * 1.25, 'into a problem', z, COL.white, { a: 'middle', w: 600 });
      } else {   // Why: below 48 px a text would break the size rule, so small crashed laptops show the message as plain bars (a stand-in for text)
        s += R(sx + sw * .2, sy + shh * .3, sw * .6, shh * .1, ir, COL.white, 'opacity=".85"') + R(sx + sw * .3, sy + shh * .52, sw * .4, shh * .1, ir, COL.white, 'opacity=".6"');
      }
      if (o.glitch) for (let i = 0; i < 3; i++) s += R(sx, sy + shh * (.12 + .3 * i + .1 * Math.sin(o.glitch * 9 + i)), sw, shh * .035, 0, '#fff', `opacity="${f2(.1 + .12 * o.glitch)}"`);
    } else if (st === 'boot') {
      const r = shh * .14, a0 = (o.k || 0) * 6.283;
      s += path(`M${f2(cx + r * Math.cos(a0))} ${f2(sy + shh / 2 + r * Math.sin(a0))}A${f2(r)} ${f2(r)} 0 1 1 ${f2(cx + r * Math.cos(a0 + 4.2))} ${f2(sy + shh / 2 + r * Math.sin(a0 + 4.2))}`, COL.lilac, Math.max(5, w * .016));
    }
    s += R(cx - w * .56, top + sh, w * 1.12, Math.max(6, w * .04), Math.max(3, w * .02), COL.peri);
    return s;
  };

  // ================================================================ the date card (both reels start the story with a date: when it happened is part of the lesson)
  // A wall-calendar card: the month lands on its word, the year is added on its word, the day slams in on its word, a tag lands last.
  // o: { month, year, day, cMonth, cDay, cYear, tag, cTag, stroke }. Why a shared card: the date beat looks the same in every reel of the series.
  const dateCard = (t, a, b, o) => {
    const A = span(t, a, b);
    if (A < .004) return '';
    const kc = pop(t, o.cMonth, .45), kd = pop(t, o.cDay, .5), ky = pop(t, o.cYear, .4), kt = pop(t, o.cTag, .4);
    const CX = 150, CY = 540, CW = 780;
    let s = R(CX, CY, CW, 600, 40, COL.deep, `stroke="${COL.peri}" stroke-width="6"`) + R(CX, CY, CW, 130, 40, COL.lilac) + R(CX, CY + 70, CW, 60, 0, COL.lilac);
    // two binder holes: it reads as a wall calendar without any text
    s += `<circle cx="${CX + 150}" cy="${CY}" r="16" fill="${COL.bg}"/><circle cx="${CX + CW - 150}" cy="${CY}" r="16" fill="${COL.bg}"/>`;
    // the header: the month on its word, the year added on its word (the whole header is measured first so the month does not jump when the year arrives)
    const full = W(o.month + ' ' + o.year, 76, { w: 700 }), wm = W(o.month + ' ', 76, { w: 700 }), hx = 540 - full / 2;
    s += G(clamp(kc * 2), T(hx, CY + 96, o.month, 76, COL.dark, { w: 700 }), { s: lerp(.9, 1, clamp(kc)), cx: 540, cy: CY + 70 });
    s += G(clamp(ky * 2), T(hx + wm, CY + 96, o.year, 76, COL.dark, { w: 700 }), { s: lerp(.9, 1, clamp(ky)), cx: 540, cy: CY + 70 });
    // the day slams in on its word, then a ring pulses from it every 1.1 s, so the card (one of the longer holds) keeps moving between its cues
    const [dx, dy] = shakeAt(t, o.cDay, 10);
    s += G(clamp(kd * 2), T(540, CY + 480, o.day, 380, COL.white, { a: 'middle', w: 700 }), { s: lerp(1.35, 1, clamp(kd)), cx: 540, cy: CY + 360, dx, dy });
    if (t >= o.cDay) { const rk = cyc(t, o.cDay, 1.1); s += ring(540, CY + 360, 110 + 120 * ease.o3(rk), COL.lilac, 6, (1 - rk) * .7); }   // Why: the ring stops at r 230 so it never crosses the month header (bottom y 670) or the card's bottom edge
    const tw = W(o.tag, 48, { w: 600 }) + 44;
    s += G(clamp(kt * 2), tag(540 - tw / 2, 1168, o.tag, COL.indigo, COL.lilac, 48, { stroke: o.stroke || COL.coral }), { s: grow(kt), cx: 540, cy: 1209, dy: 24 * (1 - clamp(kt)) });
    // Why: the card sits 48 px lower so it is centred between the series tag and the caption pill (the lower third was empty); the tag still ends above y 1307
    return G(A, s, { s: lerp(.96, 1, clamp(kc)), cx: 540, cy: 840, dy: 48 });
  };

  // ================================================================ kinetic words (the beat's key words, huge, then gone)
  // A kinetic word slams in at a (a spring from large, fully opaque from its first frame), holds to b, then leaves in .1 s (3 frames).
  // Why: txt may be an array of lines (stacked upward from base) so long words (OUT OF / BOUNDS) stay huge; the size fits 740 px so the
  // slam and shake never reach the right 150 px.
  const kinetic = (t, txt, a, b, size, fill, base = 560, shk = 0, s0max = 1.35) => {
    if (t < a || t > b + .12) return '';
    const lines = Array.isArray(txt) ? txt : [txt], wm = Math.max(...lines.map(l => wpx(l, { w: 700 })));
    const k = pop(t, a, .38), out = P(t, b, .1, ease.io2), z = Math.min(size, 740 / wm), [dx, dy] = shakeAt(t, a, shk);
    const s0 = Math.min(s0max, 740 / (wm * z)), n = lines.length;
    const body = lines.map((l, i) => T(540, base - (n - 1 - i) * z * 1.02, l, z, fill, { a: 'middle', w: 700 })).join('');
    return G(1 - out, body, { s: lerp(s0, 1, k) * (1 - .3 * out), cx: 540, cy: base - z * .35 - (n - 1) * z * .5, dx, dy });
  };

  // ================================================================ series tag (top-left, the whole reel; replaces the topic chip)
  // Why: from frame 0 a viewer must know this is a series and which part (REEL-BRIEF lesson d, adapted by the PREPRODUCTION series rules);
  // lilac on a dark pill, 48 px (the size floor), under the top safe zone, hidden when the end card names the series in big type.
  const seriesTag = (part, hideAt) => {
    const el = S.mk(`BIGGEST OUTAGES EVER · ${part}/10`, 'z-index:25;white-space:nowrap;color:#E8D2FF;background:#181B2C;border:3px solid #7E86B8;font-weight:700;letter-spacing:.04em;font-size:48px;line-height:1.08;padding:.16em .5em .2em;border-radius:52px;left:60px;top:254px');
    S.each(t => { const o = 1 - clamp((t - (hideAt - .1)) / .12); el.style.opacity = o.toFixed(3); el.style.visibility = o < .004 ? 'hidden' : 'visible'; });
    return el;
  };

  // ================================================================ end card (the same on every reel; only the part, the teaser and the cue times change)
  // o: { part, next: [line, line], cEnd (card start), cPart (word "part"), cNext (word that shows the teaser), cFollow (word "Follow"), cUrl (optional: when the address lands), followText }
  // Why: the same card on every reel makes the channel recognisable and gives every viewer the same three asks: next part, follow, the address.
  const endCard = o => {
    const E = S.mk('', 'inset:0'); E.style.willChange = 'opacity';
    const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .3}px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 ${px * .64}px/1 var(--sans)">K</div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
    const row = (html, top, extra = '') => S.mk(html, `left:0;width:1080px;top:${top}px;text-align:center;${extra}`, E);
    const wm = row(mark(76, 56), 256, 'display:flex;justify-content:center;align-items:center;gap:20px');
    const title = row('<div style="font:700 104px/.98 var(--sans);letter-spacing:-.03em;color:#E8D2FF;white-space:nowrap">BIGGEST<br>OUTAGES EVER</div>', 360);
    const part = row(`<span style="display:inline-block;padding:10px 40px 14px;border-radius:999px;background:#2C3355;border:3px solid #7E86B8;color:#fff;font:700 64px/1 var(--sans);letter-spacing:.04em;white-space:nowrap">PART ${o.part}/10</span>`, 600);
    const nextEl = row(o.next.map(l => `<div style="font:700 54px/1.2 var(--sans);color:#fff;white-space:nowrap">${l}</div>`).join(''), 726);
    // Why: frame 0's hero returns small between the teaser and the Follow pill, so the loop from the last frame to frame 0 reads as the same picture coming back (o.hero is an svg string drawn in a 1080 x 150 box, centred on x 540)
    const hero = o.hero ? row(`<svg width="1080" height="150" viewBox="0 0 1080 150" style="display:block">${o.hero}</svg>`, 880) : null;
    const follow = row(`<span style="display:inline-flex;align-items:center;padding:14px 52px 16px;border-radius:999px;background:var(--light);color:var(--light-ink);font:700 60px/1 var(--sans);white-space:nowrap">${o.followText}</span>`, 1050);
    const url = row('<div style="font:600 84px/1 var(--sans);letter-spacing:-.04em;white-space:nowrap">tech.katta.cc</div>', 1180);
    // Why: the lines must fit 800 px (x 140-940), clear of the right 150 px, whatever the teaser's length
    nextEl.querySelectorAll('div').forEach(d => { d.style.display = 'inline-block'; const z = parseFloat(getComputedStyle(d).fontSize), tw = d.getBoundingClientRect().width; if (tw > 800) d.style.fontSize = Math.floor(z * 800 / tw) + 'px'; d.style.display = 'block'; });
    S.each(t => {
      const a = pop(t, o.cEnd, .5), op = clamp(a * 2);
      E.style.opacity = op.toFixed(3); E.style.visibility = op < .004 ? 'hidden' : 'visible';
      E.style.transform = `scale(${(.94 + .06 * a).toFixed(4)})`; E.style.transformOrigin = '540px 700px';
      // Why: each ask lands on its own spoken words (part, then the teaser, then Follow), so the card keeps changing while the voice runs
      const at = (el, c, rise = 28) => { const k = pop(t, c, .4); el.style.opacity = clamp(k).toFixed(3); el.style.transform = `translateY(${((1 - k) * rise).toFixed(1)}px)`; };
      at(title, o.cEnd + .1); at(part, o.cPart); at(nextEl, o.cNext); at(follow, o.cFollow);
      if (hero) at(hero, o.cEnd + .25, 20);   // Why: the hero lands right after the title, early enough that the card is never bare
      const k = pop(t, o.cUrl !== undefined ? o.cUrl : o.cEnd + .3, .4); url.style.opacity = clamp(k).toFixed(3);
      // a small bounce keeps the Follow pill alive for the last seconds
      follow.style.transform += ` scale(${(1 + .03 * Math.sin((t - o.cFollow) * 6) * clamp(pop(t, o.cFollow, .4))).toFixed(4)})`;
    });
    return E;
  };

  return { COL, springE, pop, wpx, shakeAt, span, cyc, grow, G, rnd, head, solid, check, cloud, cloudShape, shield, person, laptop, kinetic, dateCard, seriesTag, endCard };
};

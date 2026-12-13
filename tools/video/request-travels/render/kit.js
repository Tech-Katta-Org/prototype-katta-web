/* Shared drawing helpers for the scene files. Everything returns SVG markup in the 1280 x 720 space
   (the frame is shown at 1920 x 1080, so 19 units of text = 28 px). Colours come from common.css only. */
(() => {
  // the palette, read once from the CSS variables, so the scheme lives in one place (common.css)
  const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
  const C = {
    page: v('--page'), card: v('--card'), sunken: v('--sunken'), ink: v('--ink'), ink2: v('--ink-2'), ink3: v('--ink-3'),
    light: v('--light'), lightInk: v('--light-ink'), lightInk2: v('--light-ink-2'), lightLine: v('--light-line'), bezel: v('--bezel'),
    dns: v('--part-dns'), cdn: v('--part-cdn'), lb: v('--part-lb'), server: v('--part-server'), db: v('--part-db'),
    req: v('--fig-request'), ans: v('--fig-answer'), wait: v('--fig-wait'),
    sea1: v('--globe-sea-1'), sea2: v('--globe-sea-2'), land: v('--globe-land'), shade: v('--globe-shade'),
  };
  const f2 = n => (+n).toFixed(2);

  // text: o.a anchor, o.w weight, o.m mono (numbers and addresses), o.op opacity
  const T = (x, y, s, z = 24, f = C.ink, o = {}) => `<text x="${f2(x)}" y="${f2(y)}" font-size="${z}" fill="${f}" font-weight="${o.w || 500}" text-anchor="${o.a || 'start'}"${o.m ? ' class="m"' : ''}${o.op !== undefined ? ` opacity="${f2(o.op)}"` : ''}>${s}</text>`;
  const R = (x, y, w, h, r, f, e = '') => `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(Math.max(w, 0))}" height="${f2(Math.max(h, 0))}" rx="${f2(r)}" fill="${f}" ${e}/>`;
  // a point with a soft halo, for places on the globe
  const dot = (x, y, r, f, op = 1) => `<g opacity="${f2(op)}"><circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(r * 2.2)}" fill="${f}" opacity=".22"/><circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(r)}" fill="${f}"/></g>`;
  const ring = (x, y, r, f, w = 3, op = 1) => `<circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(r)}" fill="none" stroke="${f}" stroke-width="${w}" opacity="${f2(op)}"/>`;
  const path = (d, f, w = 5, e = '') => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`;
  // wrap markup with an opacity, a rise (dy) and a scale about (cx, cy): how everything fades in
  const g = (op, inner, o = {}) => {
    if (op < .004) return '';
    const { dy = 0, dx = 0, s = 1, cx = 0, cy = 0 } = o;
    const tf = (dy || dx || s !== 1) ? ` transform="translate(${f2(dx)} ${f2(dy)}) translate(${f2(cx)} ${f2(cy)}) scale(${s.toFixed(4)}) translate(${f2(-cx)} ${f2(-cy)})"` : '';
    return `<g opacity="${op.toFixed(3)}"${tf}>${inner}</g>`;
  };
  // an entrance: fade and rise 14 units over d seconds from time a
  const rv = (t, a, inner, o = {}) => { const k = P(t, a, o.d ?? .45, EASE.o3); return g(k, inner, { dy: (1 - k) * (o.dy ?? 14), ...o.g }); };

  // text width in units, measured with the real font, so tags and bars fit their words
  const ctx = document.createElement('canvas').getContext('2d');
  const W = (s, z, o = {}) => { ctx.font = `${o.w || 500} ${z}px ${o.m ? '"Geist Mono"' : '"Instrument Sans"'}`; return ctx.measureText(s).width; };
  // a rounded label that sits on top of the picture
  const tag = (x, y, s, f = C.ink, ink = C.lightInk, z = 22, o = {}) => { const w = W(s, z, { w: 600, m: o.m }) + 30; return R(x, y, w, z * 1.75, z * .87, f) + T(x + w / 2, y + z * 1.2, s, z, ink, { a: 'middle', w: 600, m: o.m }); };
  const tagW = (s, z = 22, o = {}) => W(s, z, { w: 600, m: o.m }) + 30;

  // ---------------------------------------------------------------- paths: lines that draw themselves and carry packets
  // a polyline sampled from a curve, with its length, the point at a fraction, the part up to a fraction and dots along it
  const bez = (a, c1, c2, b, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * c1[0] + 3 * w * u * u * c2[0] + u * u * u * b[0], w * w * w * a[1] + 3 * w * w * u * c1[1] + 3 * w * u * u * c2[1] + u * u * u * b[1]]; });
  const lineTo = (a, b) => [a, b];
  function Path(pts) {
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const len = cum[cum.length - 1] || 1;
    const at = k => { const d = clamp(k) * len; let i = 1; while (i < pts.length - 1 && cum[i] < d) i++; const u = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; };
    const part = (k0, k1) => { const out = [at(k0)]; for (let i = 0; i < pts.length; i++) if (cum[i] / len > k0 && cum[i] / len < k1) out.push(pts[i]); out.push(at(k1)); return out; };
    // the line drawn from fraction k0 to k1 as a solid stroke
    const solid = (k0, k1, f, w = 5, e = '') => k1 - k0 < .002 ? '' : path('M' + part(k0, k1).map(p => f2(p[0]) + ' ' + f2(p[1])).join('L'), f, w, e);
    // dots every `gap` units from the start up to fraction k1 (a dotted line that draws itself, or a trail)
    const dots = (k0, k1, f, r = 2.4, gap = 13, e = '') => { let s = ''; if ((k1 - k0) * len < 2) return ''; for (let d = Math.ceil(k0 * len / gap) * gap; d <= k1 * len; d += gap) { const p = at(d / len); s += `<circle cx="${f2(p[0])}" cy="${f2(p[1])}" r="${r}" fill="${f}" ${e}/>`; } return s; };
    // an arrow head at fraction k pointing along the line
    const head = (k, f, s = 11, w = 5) => { const a = at(Math.max(k - .012, 0)), b = at(k), d = Math.atan2(b[1] - a[1], b[0] - a[0]); const p = o => [b[0] - s * Math.cos(d + o), b[1] - s * Math.sin(d + o)]; const p1 = p(.5), p2 = p(-.5); return path(`M${f2(p1[0])} ${f2(p1[1])}L${f2(b[0])} ${f2(b[1])}L${f2(p2[0])} ${f2(p2[1])}`, f, w); };
    return { pts, len, at, part, solid, dots, head };
  }
  // a small packet that travels a path (the request or the answer)
  const packet = (p, k, f, r = 7, op = 1) => { const [x, y] = p.at(k); return dot(x, y, r, f, op); };

  // ---------------------------------------------------------------- icons drawn at a place, size s (a box of s x s)
  const lock = (x, y, s, f, k = 1) => { // k = 0 is open (the shackle lifted and swung aside), 1 is shut
    const sh = `M${f2(s * .22)} ${f2(s * .45)}V${f2(s * .3)}a${f2(s * .28)} ${f2(s * .28)} 0 0 1 ${f2(s * .56)} 0V${f2(s * .45)}`;
    return `<g transform="translate(${f2(x)} ${f2(y)})"><path d="${sh}" transform="rotate(${f2(-38 * (1 - k))} ${f2(s * .78)} ${f2(s * .45)})" fill="none" stroke="${f}" stroke-width="${f2(s * .13)}" stroke-linecap="round"/>${R(0, s * .45, s, s * .6, s * .14, f)}</g>`;
  };
  const check = (x, y, s, f, w = 5) => path(`M${f2(x)} ${f2(y + s * .5)}l${f2(s * .36)} ${f2(s * .36)} ${f2(s * .64)} ${f2(-s * .8)}`, f, w);
  const cross = (x, y, s, f, w = 7) => path(`M${f2(x)} ${f2(y)}l${f2(s)} ${f2(s)}m0 ${f2(-s)}l${f2(-s)} ${f2(s)}`, f, w);

  // ---------------------------------------------------------------- the parts, one shape each (guide 3.3)
  // a phone drawn in its own units, h units tall; body(x, y, w) draws what is on the screen
  const phone = (x, y, h, body) => { const w = h * .49; return R(x + 10 * h / 360, y + 16 * h / 360, w, h, h * .075, C.card, 'opacity=".4"') + R(x, y, w, h, h * .075, C.bezel) + R(x + h * .018, y + h * .018, w - h * .036, h * .964, h * .06, C.light) + R(x + w / 2 - h * .06, y + h * .035, h * .12, h * .026, h * .013, C.bezel) + (body ? body(x + h * .018, y + h * .018, w - h * .036) : ''); };
  // a stack of discs for the database
  const cyl = (x, y, w, n, f, stroke = C.page) => Array.from({ length: n }, (_, i) => `<path d="M${x} ${y + i * 46}v32a${w / 2} 13 0 0 0 ${w} 0v-32" fill="${f}"/><ellipse cx="${x + w / 2}" cy="${y + i * 46}" rx="${w / 2}" ry="13" fill="${f}" stroke="${stroke}" stroke-width="2"/>`).join('');
  // a flat box with a light: one app server
  const srv = (x, y, f, hot) => R(x, y, 150, 58, 12, f) + `<circle cx="${x + 24}" cy="${y + 29}" r="6" fill="${hot ? C.req : C.lightInk}"/>` + R(x + 44, y + 25, 84, 8, 4, C.lightInk, 'opacity=".35"');
  // a stack of pictures for the CDN
  const cdn = (x, y) => R(x + 26, y - 18, 124, 96, 14, C.cdn, 'opacity=".45"') + R(x + 13, y - 4, 124, 96, 14, C.cdn, 'opacity=".7"') + R(x, y + 10, 124, 96, 14, C.cdn) + `<path d="M${x + 18} ${y + 88}l28-36 20 22 14-14 26 28z" fill="${C.lightInk}" opacity=".75"/><circle cx="${x + 92}" cy="${y + 36}" r="8" fill="${C.lightInk}" opacity=".75"/>`;
  // a diamond with a fork for the load balancer
  const lb = (x, y) => `<path d="M${x} ${y}l62-62 62 62-62 62z" fill="${C.lb}" stroke="${C.lb}" stroke-width="14" stroke-linejoin="round"/><path d="M${x + 30} ${y}h26m0 0l26-26m-26 26h30m-30 0l26 26" stroke="${C.lightInk}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  // a rack of n servers for the data center; hot = the lit one
  const rack = (x, y, n, hot, scan) => R(x, y, 120, n * 40 + 20, 10, C.server) + Array.from({ length: n }, (_, i) => R(x + 12, y + 14 + i * 40, 96, 30, 5, i === hot ? C.req : C.lightInk) + `<circle cx="${x + 26}" cy="${y + 29 + i * 40}" r="4" fill="${i === hot ? C.lightInk : C.wait}"/>`).join('');

  // ---------------------------------------------------------------- the time bar at the bottom of every scene
  // Why: time is the thing the video is about, so it stays on screen and grows as each step finishes.
  const BAR = { x: 80, y: 694, w: 1120, h: 14 };
  function meterMarkup(m, lift) {
    if (m.op < .004) return '';
    const fill = [C.req, C.req, C.req, C.wait, C.ans];
    let s = R(BAR.x, BAR.y, BAR.w, BAR.h, 7, C.card);
    m.segs.forEach(sg => { if (sg.k > 0) s += R(sg.x + 1, BAR.y, (sg.w - 2) * sg.k, BAR.h, sg.i ? 3 : 7, fill[sg.i], `opacity="${f2(1 - lift)}"`); });
    s += T(BAR.x, 688, m.label, 22, C.ink3) + T(BAR.x + BAR.w, 690, m.ms + ' ms', 30, C.ink, { a: 'end', m: 1 });
    return `<g opacity="${m.op.toFixed(3)}">${s}</g>`;
  }
  window.K = { C, T, R, dot, ring, path, g, rv, W, tag, tagW, bez, lineTo, Path, packet, lock, check, cross, phone, cyl, srv, cdn, lb, rack, meterMarkup, BAR, f2 };
})();

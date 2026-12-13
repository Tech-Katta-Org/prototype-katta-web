/* Shared drawing helpers for the scene. Everything returns SVG markup in the 1080 x 1920 space (one unit is one pixel,
   so a font size is the size on screen). Colours come from common.css only. */
(() => {
  // the palette, read once from the CSS variables, so the scheme lives in one place (common.css)
  const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
  const C = {
    page: v('--page'), card: v('--card'), sunken: v('--sunken'), ink: v('--ink'), ink2: v('--ink-2'), ink3: v('--ink-3'),
    light: v('--light'), lightInk: v('--light-ink'), lb: v('--part-lb'), phone: v('--part-phone'), cache: v('--part-cache'), db: v('--part-db'),
    req: v('--fig-request'), ans: v('--fig-answer'), wait: v('--fig-wait'),
    sea1: v('--globe-sea-1'), sea2: v('--globe-sea-2'), land: v('--globe-land'), shade: v('--globe-shade'),
  };
  const f2 = n => (+n).toFixed(2);
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, k) => a + (b - a) * k;

  // text: o.a anchor, o.w weight, o.m mono (numbers), o.op opacity
  const T = (x, y, s, z = 40, f = C.ink, o = {}) => `<text x="${f2(x)}" y="${f2(y)}" font-size="${z}" fill="${f}" font-weight="${o.w || 600}" text-anchor="${o.a || 'start'}"${o.m ? ' class="m"' : ''}${o.op !== undefined ? ` opacity="${f2(o.op)}"` : ''}>${s}</text>`;
  const R = (x, y, w, h, r, f, e = '') => `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(Math.max(w, 0))}" height="${f2(Math.max(h, 0))}" rx="${f2(r)}" fill="${f}" ${e}/>`;
  // a point with a soft halo, for places on the globe
  const dot = (x, y, r, f, op = 1) => `<g opacity="${f2(op)}"><circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(r * 2.2)}" fill="${f}" opacity=".22"/><circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(r)}" fill="${f}"/></g>`;
  const ring = (x, y, r, f, w = 4, op = 1) => `<circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(Math.max(r, 0))}" fill="none" stroke="${f}" stroke-width="${f2(w)}" opacity="${f2(op)}"/>`;
  const path = (d, f, w = 5, e = '') => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`;
  // wrap markup with an opacity, a rise (dy) and a scale about (cx, cy): how everything fades in
  const g = (op, inner, o = {}) => {
    if (op < .004) return '';
    const { dy = 0, dx = 0, s = 1, cx = 0, cy = 0 } = o;
    const tf = (dy || dx || s !== 1) ? ` transform="translate(${f2(dx)} ${f2(dy)}) translate(${f2(cx)} ${f2(cy)}) scale(${s.toFixed(4)}) translate(${f2(-cx)} ${f2(-cy)})"` : '';
    return `<g opacity="${op.toFixed(3)}"${tf}>${inner}</g>`;
  };

  // text width in px, measured with the real font, so tags and numbers fit their words
  const ctx = document.createElement('canvas').getContext('2d');
  const W = (s, z, o = {}) => { ctx.font = `${o.w || 600} ${z}px ${o.m ? '"Geist Mono"' : '"Instrument Sans"'}`; return ctx.measureText(s).width; };
  // a rounded label that sits on the picture; x is its left edge (or its right edge with o.right); returns markup and width
  const tag = (x, y, s, f = C.ink, ink = C.lightInk, z = 40, o = {}) => {
    const w = W(s, z, { w: 600, m: o.m }) + 44, x0 = o.right ? x - w : o.mid ? x - w / 2 : x;
    return R(x0, y, w, z * 1.7, z * .85, f, o.stroke ? `stroke="${o.stroke}" stroke-width="2"` : '') + T(x0 + w / 2, y + z * 1.2, s, z, ink, { a: 'middle', w: 600, m: o.m });
  };

  // ---------------------------------------------------------------- paths: lines that draw themselves and carry packets
  const bez = (a, c1, c2, b, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * c1[0] + 3 * w * u * u * c2[0] + u * u * u * b[0], w * w * w * a[1] + 3 * w * w * u * c1[1] + 3 * w * u * u * c2[1] + u * u * u * b[1]]; });
  function Path(pts) {
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const len = cum[cum.length - 1] || 1;
    const at = k => { const d = clamp(k) * len; let i = 1; while (i < pts.length - 1 && cum[i] < d) i++; const u = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; };
    const part = (k0, k1) => { const out = [at(k0)]; for (let i = 0; i < pts.length; i++) if (cum[i] / len > k0 && cum[i] / len < k1) out.push(pts[i]); out.push(at(k1)); return out; };
    // the dashed line from fraction k0 to k1. The dash pattern is anchored at the path's own start (dashoffset = the
    // length before k0), so a white return drawn over a coral outward line falls exactly on the same dashes.
    const dashed = (k0, k1, f, w = 7, dash = [18, 14], e = '') => {
      if (k1 - k0 < .004) return '';
      return path('M' + part(k0, k1).map(p => f2(p[0]) + ' ' + f2(p[1])).join('L'), f, w, `stroke-dasharray="${dash[0]} ${dash[1]}" stroke-dashoffset="${f2(k0 * len)}" ${e}`);
    };
    return { pts, len, at, part, dashed };
  }
  // a small packet that travels a path (the request or the answer)
  const packet = (p, k, f, r = 11, op = 1) => { const [x, y] = p.at(k); return dot(x, y, r, f, op); };
  // a white cross: the sign of a broken trip (no red, guide 3.4)
  const cross = (x, y, s, f, w = 9) => path(`M${f2(x - s)} ${f2(y - s)}l${f2(2 * s)} ${f2(2 * s)}m0 ${f2(-2 * s)}l${f2(-2 * s)} ${f2(2 * s)}`, f, w);

  // ---------------------------------------------------------------- the front door (lilac, an arched doorway, guide 3.3)
  // (x, y) is the middle of its base, w wide, h tall; open 0 = shut, 1 = open (the leaf swings about its left hinge).
  // dashed draws only the outline: the question "who answered?" before the door is there.
  const door = (x, y, w, h, open = 1, dashed = false) => {
    const x0 = x - w / 2, r = w / 2, top = y - h, arch = `M${f2(x0)} ${f2(y)}V${f2(top + r)}a${f2(r)} ${f2(r)} 0 0 1 ${f2(w)} 0V${f2(y)}z`;
    if (dashed) return path(arch, C.lb, 6, 'stroke-dasharray="14 12"');
    const ins = w * .13, ix = x0 + ins, iw = w - 2 * ins, ir = iw / 2, ih = h - ins * 1.2, iy = y, itop = iy - ih;
    const inner = `M${f2(ix)} ${f2(iy)}V${f2(itop + ir)}a${f2(ir)} ${f2(ir)} 0 0 1 ${f2(iw)} 0V${f2(iy)}z`;
    const sx = Math.max(1 - .82 * open, .06);   // the leaf narrows as it swings open
    return `<path d="${arch}" fill="${C.lb}"/><path d="${inner}" fill="${C.sunken}"/>` +
      `<g transform="translate(${f2(ix)} 0) scale(${sx.toFixed(3)} 1) translate(${f2(-ix)} 0)"><path d="${inner}" fill="${C.lb}" opacity="${f2(1 - .15 * open)}"/><circle cx="${f2(ix + iw * .78)}" cy="${f2(iy - ih * .42)}" r="${f2(w * .05)}" fill="${C.sunken}"/></g>`;
  };

  window.K = { C, T, R, dot, ring, path, g, W, tag, bez, Path, packet, cross, door, f2, clamp, lerp };
})();

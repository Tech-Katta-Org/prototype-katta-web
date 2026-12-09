/* small shared helpers for the scene files */
(() => {
  const ICON = {
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.4"/><path d="M11 18.5h2"/>',
    server: '<rect x="3" y="4" width="18" height="6.5" rx="2"/><rect x="3" y="13.5" width="18" height="6.5" rx="2"/><path d="M7 7.2h.01M7 16.8h.01"/>',
    db: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/>',
    check: '<path d="M4.5 12.5l5 5 10-11"/>',
    cross: '<path d="M6 6l12 12M18 6L6 18"/>',
    bell: '<path d="M6 17V11a6 6 0 0112 0v6l1.5 2h-15z"/><path d="M10 21h4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4-6 8-6s7 1.5 8 6"/>',
    store: '<path d="M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9c0 2 3 2 4 0 1 2 3 2 4 0 1 2 3 2 4 0 1 2 4 2 4 0M9.5 20v-6h5v6"/>',
    doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M9 12h6M9 16h6"/>',
    clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4.5l3 1.5M9.5 2.5h5"/>',
    bolt: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/>',
    route: '<circle cx="6" cy="18" r="2.4"/><circle cx="18" cy="6" r="2.4"/><path d="M8.4 18H15a3 3 0 000-6H9a3 3 0 010-6h6.6"/>',
    scale: '<path d="M12 4v16M5 7h14M5 7l-3 7a3.2 3.2 0 006 0zM19 7l-3 7a3.2 3.2 0 006 0z"/>',
    shield: '<path d="M12 3l8 3v6c0 4.6-3.2 8-8 9-4.8-1-8-4.4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
    repeat: '<path d="M4 11V9a3 3 0 013-3h11l-3-3M20 13v2a3 3 0 01-3 3H6l3 3"/>',
    pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.4"/>',
    wifi: '<path d="M2.5 9a14 14 0 0119 0M5.5 12.5a9.5 9.5 0 0113 0M8.6 16a5 5 0 016.8 0M12 19.5h.01"/>',
  };
  const icon = (n, size = 40, color = 'currentColor', sw = 1.8) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" style="flex:none">${ICON[n]}</svg>`;
  const bez = (p0, c, p2, k) => [(1 - k) * (1 - k) * p0[0] + 2 * (1 - k) * k * c[0] + k * k * p2[0], (1 - k) * (1 - k) * p0[1] + 2 * (1 - k) * k * c[1] + k * k * p2[1]];
  const poly = (pts, k) => { // point at fraction k along a polyline
    let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    let r = clamp(k) * L; for (let i = 0; i < seg.length; i++) { if (r <= seg[i] || i === seg.length - 1) { const u = seg[i] ? r / seg[i] : 0; return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)]; } r -= seg[i]; }
  };
  const pill = (txt, color = 'var(--acc-edge)', bg = 'rgba(201,139,255,.14)', extra = '') => `<span style="display:inline-flex;align-items:center;gap:10px;padding:8px 20px;border-radius:999px;background:${bg};color:${color};font:500 28px/1.2 var(--mono);${extra}">${txt}</span>`;
  const node = (cx, cy, ic, label, sub, col = 'lilac', box = 130) => {
    const c = { lilac: ['rgba(201,139,255,.16)', 'var(--lilac)', 'var(--lilac-edge)'], sky: ['rgba(61,181,255,.14)', 'var(--sky)', 'var(--sky-edge)'], mint: ['rgba(61,220,151,.14)', 'var(--mint)', 'var(--mint-edge)'], rose: ['rgba(255,122,198,.14)', 'var(--rose)', 'var(--rose-edge)'], mist: ['rgba(255,255,255,.06)', 'rgba(255,255,255,.3)', 'var(--ink-2)'], alert: ['rgba(255,138,138,.14)', 'var(--alert)', 'var(--alert)'], warn: ['rgba(255,170,92,.14)', 'var(--warn)', 'var(--warn)'] }[col];
    return `<div style="position:absolute;left:${cx - 150}px;top:${cy - box / 2}px;width:300px;text-align:center"><div style="width:${box}px;height:${box}px;margin:0 auto 14px;border-radius:${box * .28}px;background:${c[0]};border:2px solid ${c[1]};display:flex;align-items:center;justify-content:center;color:${c[2]}">${icon(ic, box * .54)}</div><div style="font:600 36px/1.1 var(--sans);letter-spacing:-.02em">${label}</div>${sub ? `<div style="font:500 27px/1.25 var(--mono);color:var(--ink-3);margin-top:8px">${sub}</div>` : ''}</div>`;
  };
  window.K = { node, icon, bez, poly, pill, ICON };

  // ---- helpers for the chapters
  const COL = { lilac: '201,139,255', ok: '117,208,121', alert: '255,138,138', warn: '255,170,92', sky: '61,181,255', mist: '255,255,255' };
  // a child element fades and slides in at t0 (and out at o.out); all from seek(t)
  const show = (S, e, t0, o = {}) => { const d = o.d ?? .55, dx = o.dx ?? 0, dy = o.dy ?? 18, s0 = o.s ?? 1;
    S.each(t => { const a = P(t, t0, d, EASE.o4), b = o.out != null ? P(t, o.out, o.od ?? .35, EASE.io2) : 0, v = a * (1 - b);
      e.style.opacity = v.toFixed(3); e.style.transform = `translate(${(dx * (1 - a)).toFixed(1)}px,${(dy * (1 - a)).toFixed(1)}px) scale(${lerp(s0, 1, a).toFixed(4)})`; }); return e; };
  // light a box up between t0 and t1: a coloured border, a soft fill and a glow
  const lit = (S, e, t0, t1 = Infinity, col = 'lilac', o = {}) => { const c = COL[col], base = o.base ?? (e.style.borderColor || 'rgba(255,255,255,.14)'), bg = o.bg ?? e.style.background;
    S.each(t => { const k = P(t, t0, .4, EASE.o3) * (1 - P(t, t1, .4, EASE.io2));
      e.style.borderColor = k > .02 ? `rgba(${c},${(.35 + .65 * k).toFixed(3)})` : base;
      e.style.background = k > .02 ? `linear-gradient(rgba(${c},${(.16 * k).toFixed(3)}),rgba(${c},${(.16 * k).toFixed(3)})), ${bg || 'transparent'}` : bg;
      e.style.boxShadow = k > .02 ? `0 0 ${(34 * k).toFixed(1)}px -6px rgba(${c},${(.55 * k).toFixed(3)})` : 'none'; }); return e; };
  // dim an element to `to` opacity from t0 (for "earlier items drop back")
  const dim = (S, e, t0, to = .38, t1 = Infinity) => S.each(t => { const k = P(t, t0, .4, EASE.io2) * (1 - P(t, t1, .4, EASE.io2)); e.style.filter = `opacity(${(1 - (1 - to) * k).toFixed(3)})`; });
  // type text into an element from t0 at cps characters a second
  const type = (S, e, text, t0, cps = 38) => S.each(t => { const n = Math.max(0, Math.min(text.length, Math.round((t - t0) * cps))); e.textContent = text.slice(0, n); });
  // a sunken box with a title line and an optional mono sub line
  const box = (id, title, sub, style = '', fs = 38) => `<div id="${id}" style="position:absolute;border-radius:22px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;${style}"><div style="font:600 ${fs}px/1.1 var(--sans);letter-spacing:-.02em">${title}</div>${sub ? `<div style="font:500 28px/1.15 var(--mono);color:var(--ink-3)">${sub}</div>` : ''}</div>`;
  const mono = (txt, col = 'var(--ink-2)', fs = 32) => `<span style="font:500 ${fs}px/1.45 var(--mono);color:${col};white-space:pre">${txt}</span>`;
  const tick = (sz = 40) => `<span style="display:inline-flex;width:${sz}px;height:${sz}px;border-radius:50%;background:rgba(117,208,121,.18);color:var(--ok);align-items:center;justify-content:center;flex:none">${icon('check', sz * .62, 'currentColor', 2.8)}</span>`;
  const cross = (sz = 40) => `<span style="display:inline-flex;width:${sz}px;height:${sz}px;border-radius:50%;background:rgba(255,138,138,.18);color:var(--alert);align-items:center;justify-content:center;flex:none">${icon('cross', sz * .6, 'currentColor', 2.8)}</span>`;
  Object.assign(window.K, { COL, show, lit, dim, type, box, mono, tick, cross });

  // ---- chapter helpers
  // a small database table: a name tab, a column header and rows; each row gets id `${id}-r${i}`, each cell `${id}-r${i}c${j}`
  const tbl = (id, name, cols, rows, o = {}) => { const fs = o.fs ?? 30, w = o.w ?? cols.map(() => 180), rh = o.rh ?? fs * 1.7;
    const cell = (txt, j, st = '') => `<div style="width:${w[j]}px;flex:none;overflow:hidden;white-space:nowrap;${st}">${txt}</div>`;
    return `<div id="${id}" style="position:absolute;${o.style || ''};border-radius:20px;background:var(--sunken);border:2px solid rgba(255,255,255,.12);padding:16px 22px 14px">
      <div style="font:600 ${fs - 2}px/1 var(--mono);color:var(--lilac-edge);letter-spacing:.04em;margin-bottom:12px">${name}</div>
      <div style="display:flex;gap:16px;font:500 ${fs - 6}px/1.3 var(--mono);color:var(--ink-3);padding:0 8px 6px;border-bottom:1.5px solid rgba(255,255,255,.1)">${cols.map((c, j) => cell(c, j)).join('')}</div>
      ${rows.map((r, i) => `<div id="${id}-r${i}" style="display:flex;gap:16px;align-items:center;height:${rh}px;font:500 ${fs}px/1 var(--mono);color:#fff;padding:0 8px;border-radius:10px;border:2px solid transparent;margin-top:4px">${r.map((c, j) => `<div id="${id}-r${i}c${j}" style="width:${w[j]}px;flex:none;white-space:nowrap">${c}</div>`).join('')}</div>`).join('')}</div>`; };
  // a person: round icon, name, a short line under it
  const who = (id, name, sub, col = 'lilac', ic = 'user', style = '') => { const c = { lilac: ['rgba(201,139,255,.16)', 'var(--lilac-edge)'], sky: ['rgba(61,181,255,.16)', 'var(--sky-edge)'], rose: ['rgba(255,122,198,.16)', 'var(--rose-edge)'], lime: ['rgba(163,230,53,.16)', 'var(--lime-edge)'], mint: ['rgba(61,220,151,.16)', 'var(--mint-edge)'], mist: ['rgba(255,255,255,.08)', 'var(--mist-edge)'] }[col];
    return `<div id="${id}" style="position:absolute;${style};display:flex;align-items:center;gap:18px;padding:14px 26px 14px 16px;border-radius:999px;background:var(--sunken);border:2px solid transparent;white-space:nowrap">
      <div style="width:66px;height:66px;border-radius:50%;background:${c[0]};color:${c[1]};display:flex;align-items:center;justify-content:center;flex:none">${icon(ic, 36, 'currentColor', 1.9)}</div>
      <div><div style="font:600 36px/1.1 var(--sans);letter-spacing:-.02em">${name}</div>${sub ? `<div style="font:500 26px/1.2 var(--mono);color:var(--ink-3);margin-top:4px">${sub}</div>` : ''}</div></div>`; };
  // a numbered or plain label above a card area
  const kick = (txt, style = '') => `<div style="position:absolute;${style};font:500 28px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em">${txt}</div>`;
  // draw an svg path from t0 over d seconds (and fade it out at out)
  const draw = (S, path, t0, d = .6, out = Infinity) => { const L = path.getTotalLength();
    S.each(t => { const k = P(t, t0, d, EASE.io2), o = 1 - P(t, out, .35, EASE.io2); path.setAttribute('stroke-dasharray', `${(L * k).toFixed(1)} ${L + 1}`); path.style.opacity = (k > 0 ? 1 : 0) * o; }); return path; };
  Object.assign(window.K, { tbl, who, kick, draw });
})();


// ---- ring helpers (consistent hashing): positions run 0..100 clockwise from the top of a circle
(() => {
  const { P, EASE, lerp } = window, NSV = 'http://www.w3.org/2000/svg';
  const svgEl = (parent, tag, attrs = {}, style = '') => { const e = document.createElementNS(NSV, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (style) e.style.cssText = style; parent.appendChild(e); return e; };
  const rpt = (cx, cy, r, p) => { const a = p / 100 * 2 * Math.PI; return [cx + r * Math.sin(a), cy - r * Math.cos(a)]; };
  const arcD = (cx, cy, r, p1, p2) => { const q = p2 <= p1 ? p2 + 100 : p2, [x1, y1] = rpt(cx, cy, r, p1), [x2, y2] = rpt(cx, cy, r, Math.min(q, p1 + 99.9)); return `M${x1.toFixed(1)} ${y1.toFixed(1)}A${r} ${r} 0 ${q - p1 > 50 ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`; };
  // an svg element (or any element) visible between t0 and t1
  const fade = (S, e, t0, t1 = Infinity, d = .4) => { S.each(t => { const v = P(t, t0, d) * (1 - P(t, t1, .3, EASE.io2)); e.style.opacity = v.toFixed(3); e.style.visibility = v < .004 ? 'hidden' : 'visible'; }); return e; };
  // colours a node/arc can have; changes over .3 s at the listed times: states = [[t, 'plain'|'lilac'|...], ...]
  const RGB = { plain: [255, 255, 255], lilac: [201, 139, 255], alert: [255, 138, 138], ok: [117, 208, 121], dim: [120, 118, 134], sky: [61, 181, 255], mint: [61, 220, 151], rose: [255, 122, 198], lime: [163, 230, 53], mist: [207, 202, 219], warn: [255, 170, 92] };
  const colAt = (states, t) => { let a = RGB[states[0][1]], b = a, k = 1, last = -1e9; for (let i = 0; i < states.length; i++) { if (t >= states[i][0]) { b = RGB[states[i][1]]; a = i ? RGB[states[i - 1][1]] : b; k = P(t, states[i][0], .3, EASE.o2); } } return a.map((v, i) => Math.round(lerp(v, b[i], k))); };
  const paint = (S, e, states, attr = 'stroke', tint) => S.each(t => { const c = colAt(states, t); e.setAttribute(attr, `rgb(${c})`); if (tint) e.setAttribute(tint, `rgba(${c},.2)`); });
  // a node on the ring: a disc with its letter; g.x, g.y are its centre
  const rnode = (svg, cx, cy, r, p, letter, o = {}) => {
    const [x, y] = rpt(cx, cy, r, p), rad = o.rad ?? 36;
    const g = svgEl(svg, 'g', { transform: `translate(${x.toFixed(1)},${y.toFixed(1)})` });
    const c = svgEl(g, 'circle', { r: rad, fill: '#2A2736', stroke: '#fff', 'stroke-width': 3.5 });
    const tx = svgEl(g, 'text', { 'text-anchor': 'middle', y: rad * .34 }, `font:600 ${rad}px var(--sans);fill:#fff;letter-spacing:-.02em`); tx.textContent = letter;
    g.c = c; g.tx = tx; g.x = x; g.y = y; g.rad = rad; return g;
  };
  // a position label placed outside the ring
  const rlabel = (svg, cx, cy, r, p, text, o = {}) => {
    const [x, y] = rpt(cx, cy, r, p); const a = p / 100 * 2 * Math.PI, sx = Math.sin(a), anch = o.anchor ?? (sx > .3 ? 'start' : sx < -.3 ? 'end' : 'middle');
    const e = svgEl(svg, 'text', { x: x.toFixed(1), y: (y + (o.dy ?? 10)).toFixed(1), 'text-anchor': anch }, `font:500 ${o.fs ?? 28}px var(--mono);fill:${o.col ?? 'var(--ink-3)'}`); e.textContent = text; return e;
  };
  // horizontal bar rows: rows = [{label, col:'rgb triplet', f:t=>value, fmt:v=>text, tag}], max = the value that fills `w`
  const barRows = (S, parent, o) => {
    const rh = o.rh ?? 64, lw = o.lw ?? 60, w = o.w, bh = o.bh ?? 40;
    const wrap = S.mk('', `left:${o.x}px;top:${o.y}px;width:${w + lw + 230}px;height:${o.rows.length * rh}px`, parent);
    o.rows.forEach((r, i) => {
      const row = S.mk(`<div style="position:absolute;left:0;top:${(rh - bh) / 2}px;width:${lw}px;font:600 34px/${bh}px var(--sans)">${r.label}</div>
        <div style="position:absolute;left:${lw}px;top:${(rh - bh) / 2}px;width:${w}px;height:${bh}px;border-radius:12px;background:rgba(255,255,255,.06)"></div>
        <div class="f" style="position:absolute;left:${lw}px;top:${(rh - bh) / 2}px;height:${bh}px;border-radius:12px;width:0"></div>
        <div class="v" style="position:absolute;left:${lw + w + 18}px;top:${(rh - bh) / 2}px;font:500 30px/${bh}px var(--mono);white-space:nowrap"></div>`, `left:0;top:${i * rh}px;width:${w + lw + 230}px;height:${rh}px`, wrap);
      const f = row.querySelector('.f'), v = row.querySelector('.v');
      S.each(t => { const val = r.f(t), c = typeof r.col === 'function' ? r.col(t) : r.col; f.style.width = Math.max(0, Math.min(1, val / o.max) * w).toFixed(1) + 'px'; f.style.background = `rgba(${c},.34)`; f.style.border = `2px solid rgba(${c},.9)`; v.textContent = (r.fmt || (x => Math.round(x)))(val); v.style.color = `rgb(${typeof r.vcol === 'function' ? r.vcol(t) : (r.vcol ?? '217,213,230')})`; });
      r.el = row;
    });
    wrap.rows = o.rows; return wrap;
  };
  Object.assign(window.K, { svgEl, rpt, arcD, fade, paint, colAt, rnode, rlabel, barRows, RGB });
})();

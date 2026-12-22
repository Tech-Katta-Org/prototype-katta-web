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
    const c = { lilac: ['rgba(201,139,255,.16)', 'var(--lilac)', 'var(--lilac-edge)'], sky: ['rgba(61,181,255,.14)', 'var(--sky)', 'var(--sky-edge)'], rose: ['rgba(255,122,198,.14)', 'var(--rose)', 'var(--rose-edge)'], mist: ['rgba(255,255,255,.06)', 'rgba(255,255,255,.3)', 'var(--ink-2)'], alert: ['rgba(255,138,138,.14)', 'var(--alert)', 'var(--alert)'], warn: ['rgba(255,170,92,.14)', 'var(--warn)', 'var(--warn)'] }[col];
    return `<div style="position:absolute;left:${cx - 150}px;top:${cy - box / 2}px;width:300px;text-align:center"><div style="width:${box}px;height:${box}px;margin:0 auto 14px;border-radius:${box * .28}px;background:${c[0]};border:2px solid ${c[1]};display:flex;align-items:center;justify-content:center;color:${c[2]}">${icon(ic, box * .54)}</div><div style="font:600 36px/1.1 var(--sans);letter-spacing:-.02em">${label}</div>${sub ? `<div style="font:500 27px/1.25 var(--mono);color:var(--ink-3);margin-top:8px">${sub}</div>` : ''}</div>`;
  };
  window.K = { node, icon, bez, poly, pill, ICON };
  // ---- helpers added for the database-indexing video ------------------------------------------
  const RGB = { acc: '201,139,255', ok: '117,208,121', alert: '255,138,138', sky: '61,181,255', mute: '255,255,255', warn: '255,170,92' };
  const TXT = { acc: 'var(--acc-edge)', ok: 'var(--ok)', alert: 'var(--alert)', sky: 'var(--sky-edge)', mute: 'var(--ink-2)', warn: 'var(--warn)' };
  const rgba = (k, a) => `rgba(${RGB[k]},${a})`;
  const chip = (txt, k = 'mute', sz = 30, extra = '') => `<span style="display:inline-flex;align-items:center;gap:10px;padding:8px 22px;border-radius:999px;background:${rgba(k, k === 'mute' ? .07 : .14)};border:1.5px solid ${rgba(k, k === 'mute' ? .2 : .55)};color:${TXT[k]};font:500 ${sz}px/1.2 var(--mono);white-space:nowrap;${extra}">${txt}</span>`;
  // fade + rise in at a, fade out at b (children of a card: they follow the card's tilt)
  const show = (S, el, a, b = Infinity, o = {}) => {
    const { dy = 20, dx = 0, d = .45, od = .3, s = 1 } = o;
    S.each(t => {
      const i = P(t, a, d, EASE.o4), x = 1 - P(t, b, od, EASE.io2), v = i * x;
      el.style.opacity = v.toFixed(3); el.style.visibility = v < .004 ? 'hidden' : 'visible';
      if (v < .004) return;
      el.style.transform = `translate(${(dx * (1 - i)).toFixed(1)}px,${(dy * (1 - i)).toFixed(1)}px) scale(${(s + (1 - s) * i).toFixed(4)})`;
    });
    return el;
  };
  // headline above a card (child, so it follows the card)
  const above = (card, html, top = -76, sz = 52) => {
    const d = document.createElement('div');
    d.style.cssText = `position:absolute;left:-200px;right:-200px;top:${top}px;text-align:center;font:600 ${sz}px/1.1 var(--sans);letter-spacing:-.03em;white-space:nowrap`;
    d.innerHTML = html; card.appendChild(d); return d;
  };
  // a strip of big readable stats under a card: returns add(x, value, label, kind, at, out, w, vs)
  const under = (S, card, gap = 24) => {
    const cw = parseFloat(card.style.width), ch = card.getBoundingClientRect().height;
    const box = document.createElement('div');
    box.style.cssText = `position:absolute;left:${(cw - 1720) / 2}px;top:${ch + gap}px;width:1720px;height:110px`;
    card.appendChild(box);
    const add = (x, v, l, k, at, out, w = 400, vs = 60) => {
      const e = document.createElement('div');
      e.style.cssText = `position:absolute;left:${860 + x - w / 2}px;top:0;width:${w}px;text-align:center`;
      e.innerHTML = `<div style="font:600 ${vs}px/1 var(--mono);color:${k === 'mute' ? '#fff' : TXT[k]};letter-spacing:-.03em;white-space:nowrap">${v}</div>${l ? `<div style="font:500 28px/1.2 var(--mono);color:var(--ink-3);margin-top:10px;white-space:nowrap">${l}</div>` : ''}`;
      box.appendChild(e); show(S, e, at, out, { dy: 16 }); return e;
    };
    return add;
  };
  // deterministic pseudo-random (so every render draws the same frame)
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // a column of big readable stats beside a card (the card moves left so the pair is centred): add(y, value, label, kind, at, out, w)
  const beside = (S, card, w = 440, gap = 44) => {
    const cw = parseFloat(card.style.width), ch = card.getBoundingClientRect().height;
    card.style.left = ((1920 - (cw + gap + w)) / 2) + 'px';
    const box = document.createElement('div');
    box.style.cssText = `position:absolute;left:${cw + gap}px;top:0;width:${w}px;height:${ch}px`;
    card.appendChild(box);
    return (y, v, l, k, at, out, vs = 64) => {
      const e = document.createElement('div');
      e.style.cssText = `position:absolute;left:0;top:${y}px;width:${w}px`;
      e.innerHTML = `<div style="font:600 ${vs}px/1 var(--mono);color:${k === 'mute' ? '#fff' : TXT[k]};letter-spacing:-.03em">${v}</div>${l ? `<div style="font:500 30px/1.25 var(--mono);color:var(--ink-3);margin-top:10px">${l}</div>` : ''}`;
      box.appendChild(e); show(S, e, at, out, { dx: 30, dy: 0 }); return e;
    };
  };
  // map scene time -> figure clock: segs = [[sceneTime, step, seconds]] ascending; each step plays over its seconds, then holds
  const stepmap = segs => t => { let k = -1; for (let i = 0; i < segs.length; i++) if (t >= segs[i][0]) k = i; if (k < 0) return segs[0][1] * 2.45; const [t0, st, d] = segs[k]; return st * 2.45 + Math.min((t - t0) / d * 2.45, st === 3 ? 2.15 : 2.45 - .004); };
  Object.assign(window.K, { RGB, TXT, rgba, chip, show, above, under, beside, rng, stepmap });
})();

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
    chip: '<rect x="5" y="5" width="14" height="14" rx="2.5"/><path d="M9 9h6v6H9zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
    wifi: '<path d="M2.5 9a14 14 0 0119 0M5.5 12.5a9.5 9.5 0 0113 0M8.6 16a5 5 0 016.8 0M12 19.5h.01"/>',
  };
  const icon = (n, size = 40, color = 'currentColor', sw = 1.8) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" style="flex:none">${ICON[n]}</svg>`;
  const bez = (p0, c, p2, k) => [(1 - k) * (1 - k) * p0[0] + 2 * (1 - k) * k * c[0] + k * k * p2[0], (1 - k) * (1 - k) * p0[1] + 2 * (1 - k) * k * c[1] + k * k * p2[1]];
  const poly = (pts, k) => { // point at fraction k along a polyline
    let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    let r = clamp(k) * L; for (let i = 0; i < seg.length; i++) { if (r <= seg[i] || i === seg.length - 1) { const u = seg[i] ? r / seg[i] : 0; return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)]; } r -= seg[i]; }
  };
  const pill = (txt, color = 'var(--acc-edge)', bg = 'rgba(255,162,77,.14)', extra = '') => `<span style="display:inline-flex;align-items:center;gap:10px;padding:8px 20px;border-radius:999px;background:${bg};color:${color};font:500 28px/1.2 var(--mono);${extra}">${txt}</span>`;
  const node = (cx, cy, ic, label, sub, col = 'peach', box = 130) => {
    const c = { peach: ['rgba(255,162,77,.16)', 'var(--peach)', 'var(--peach-edge)'], lilac: ['rgba(201,139,255,.16)', 'var(--lilac)', 'var(--lilac-edge)'], sky: ['rgba(61,181,255,.14)', 'var(--sky)', 'var(--sky-edge)'], mint: ['rgba(61,220,151,.14)', 'var(--mint)', 'var(--mint-edge)'], rose: ['rgba(255,122,198,.14)', 'var(--rose)', 'var(--rose-edge)'], mist: ['rgba(255,255,255,.06)', 'rgba(255,255,255,.3)', 'var(--ink-2)'], alert: ['rgba(255,138,138,.14)', 'var(--alert)', 'var(--alert)'], warn: ['rgba(255,170,92,.14)', 'var(--warn)', 'var(--warn)'] }[col];
    return `<div style="position:absolute;left:${cx - 150}px;top:${cy - box / 2}px;width:300px;text-align:center"><div style="width:${box}px;height:${box}px;margin:0 auto 14px;border-radius:${box * .28}px;background:${c[0]};border:2px solid ${c[1]};display:flex;align-items:center;justify-content:center;color:${c[2]}">${icon(ic, box * .54)}</div><div style="font:600 36px/1.1 var(--sans);letter-spacing:-.02em">${label}</div>${sub ? `<div style="font:500 27px/1.25 var(--mono);color:var(--ink-3);margin-top:8px">${sub}</div>` : ''}</div>`;
  };
  // a figure clock for S.fig({map}) that holds each step while its caption still shows (the figures fade a step out in
  // its last 0.2 s), then plays that fade just before the next anchor. anchors = [[sceneTime, step], ...]
  const steps = (A, hold = 2.15, STEP = 2.45) => t => {
    let k = 0; for (let i = 0; i < A.length; i++) if (t >= A[i][0]) k = i;
    const [t0, st] = A[k], t1 = k + 1 < A.length ? A[k + 1][0] : Infinity, u = Math.max(0, t - t0);
    let x = Math.min(u, hold);
    if (t > t1 - .3) x = lerp(Math.min(t1 - .3 - t0, hold), STEP - .004, clamp((t - (t1 - .3)) / .3));
    return st * STEP + x;
  };
  // a command, in mono, on a sunken chip
  const cmd = (txt, size = 32, extra = '') => `<span style="display:inline-block;padding:12px 24px;border-radius:16px;background:var(--sunken);border:1px solid var(--line-2);font:500 ${size}px/1.2 var(--mono);color:var(--ink-2);white-space:nowrap;${extra}">${txt}</span>`;
  window.K = { node, icon, bez, poly, pill, ICON, steps, cmd };
})();

/* Frame engine: window.seek(t) sets the whole frame as a pure function of the scene time t (seconds). */
(() => {
  const LEAD = 0.6;
  // the chapter title holds big for HOLD seconds (a scene may set S.chapterHold), then docks top-left over DOCK
  const HOLD0 = 1.55, DOCK = .8;
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = {
    lin: x => x,
    o2: x => 1 - (1 - x) * (1 - x),
    o3: x => 1 - Math.pow(1 - x, 3),
    o4: x => 1 - Math.pow(1 - x, 4),
    io2: x => (x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2),
    io3: x => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    expo: x => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
    ioexpo: x => (x <= 0 ? 0 : x >= 1 ? 1 : x < .5 ? Math.pow(2, 20 * x - 10) / 2 : (2 - Math.pow(2, -20 * x + 10)) / 2),
  };
  const P = (t, a, d, f = ease.o3) => f(clamp((t - a) / d));
  const norm = w => w.toLowerCase().replace(/[^a-z0-9$]/g, '');
  window.EASE = ease; window.P = P; window.clamp = clamp; window.lerp = lerp;

  const params = new URLSearchParams(location.search);
  const D = window.DATA.scenes.find(s => s.id === params.get('scene'));
  const S = window.S = {
    D, LEAD, t: 0, fns: [], clamp, lerp, ease, P,
    // when the chapter title has docked top-left: the first panel waits for it (less a beat)
    docked() { return (S.chapterHold ?? HOLD0) + DOCK - .05; },
    main: document.getElementById('main'),
    stage: document.getElementById('stage'),
    cue(phrase, occ = 0, dt = 0) {
      const toks = phrase.split(/\s+/).map(norm).filter(Boolean);
      const W = D.words; let seen = 0;
      for (let i = 0; i + toks.length <= W.length; i++) {
        let ok = true;
        for (let j = 0; j < toks.length; j++) if (norm(W[i + j].text) !== toks[j]) { ok = false; break; }
        if (ok) { if (seen++ === occ) return W[i].start + LEAD + dt; }
      }
      throw new Error('cue not found: ' + phrase + ' in ' + D.id);
    },
    endOf(phrase, occ = 0) { // end time of the last word of the phrase
      const toks = phrase.split(/\s+/).map(norm).filter(Boolean);
      const W = D.words; let seen = 0;
      for (let i = 0; i + toks.length <= W.length; i++) {
        let ok = true;
        for (let j = 0; j < toks.length; j++) if (norm(W[i + j].text) !== toks[j]) { ok = false; break; }
        if (ok) { if (seen++ === occ) return W[i + toks.length - 1].end + LEAD; }
      }
      throw new Error('cue not found: ' + phrase);
    },
    each(fn) { S.fns.push(fn); },
    panels: [],
    mk(html, style = '', parent = S.main, cls = 'abs') {
      const e = document.createElement('div'); e.className = cls; if (style) e.style.cssText = style; e.innerHTML = html; parent.appendChild(e); return e;
    },
    // reveal an element: fade + rise in at tin, optional exit at out
    rv(el, tin, o = {}) {
      o = { ...o, tin, el };
      if (o.tilt || o.panel) S.panels.push(o);
      const dy = o.dy ?? 34, dx = o.dx ?? 0, s0 = o.s ?? .965, f = o.ease || ease.o4;
      const tilt = o.tilt, base = o.base || '', sx = o.so ?? 1, oy = o.oy ?? -20, ph = o.ph ?? ((S._rv = (S._rv || 0) + 1) * 2.399) % 6;
      el.style.willChange = 'transform, opacity';
      S.each(t => {
        const d = o.d ?? .7, out = o.out ?? Infinity, od = o.od ?? .5;
        const a = P(t, tin, d, f), b = P(t, out, od, ease.io2), v = a * (1 - b);
        el.style.opacity = v.toFixed(3);
        el.style.visibility = v < .004 ? 'hidden' : 'visible';
        if (v < .004) return;
        let tf = `translate3d(${(dx * (1 - a)).toFixed(2)}px,${(dy * (1 - a) + oy * b).toFixed(2)}px,0) scale(${(lerp(s0, 1, a) * lerp(1, sx, b)).toFixed(4)})`;
        if (tilt) {
          const dr = Math.sin(t * .55 + ph) * .55, dr2 = Math.cos(t * .43 + ph) * .7;
          tf = `perspective(2600px) ${tf} rotateX(${(lerp(9, 2.4, a) + dr).toFixed(3)}deg) rotateY(${(lerp(-7, -1.6, a) + dr2).toFixed(3)}deg)`;
        }
        el.style.transform = tf + ' ' + base;
      });
      return el;
    },
    // a card with a figure svg inside; anchors = [[sceneTime, step], ...]
    fig(id, o) {
      const f = window.DATA.figs[id]; if (!f) throw new Error('no fig ' + id);
      const pad = 26, maxH = o.maxH ?? 760, W = Math.min(o.maxW ?? 1800, maxH * f.ar), cy = o.cy ?? 522;
      const svgHtml = o.dup ? f.svg.split('-' + id).join('-' + id + '-b') : f.svg;
      const el = S.mk(`<div class="fig" style="width:${W}px">${svgHtml}</div>`,
        `left:${(1920 - W - 2 * pad) / 2}px;top:0;width:${W + 2 * pad}px;padding:${pad}px`, S.main, 'card');
      const svg = el.querySelector('svg'); svg.pauseAnimations();
      { const h = el.getBoundingClientRect().height; el.style.top = (cy - h / 2) + 'px'; }
      const A = o.anchors, map = o.map;
      const STEP = 2.45;
      // seconds into its step that each anchor starts at: a second anchor on the same step carries on from where the
      // first one had got to (it must not rewind the step, which would make it blink and restart)
      // a step held across two anchors on the same step stops .3 s short of its end, where its own fade-out begins
      const cap = k => A[k][1] >= 3 ? STEP - .45 : (k + 1 < A.length && A[k + 1][1] === A[k][1]) || (k > 0 && A[k - 1][1] === A[k][1]) ? STEP - .3 : STEP - .004;
      const spd = k => clamp(STEP / ((k + 1 < A.length ? A[k + 1][0] : A[k][0] + STEP) - A[k][0]), o.minSpeed ?? .55, 3);
      const off = []; if (A) for (let k = 0; k < A.length; k++)
        off[k] = k > 0 && A[k - 1][1] === A[k][1] ? Math.min(off[k - 1] + (A[k][0] - A[k - 1][0]) * spd(k - 1), cap(k - 1)) : 0;
      const ft = t => {
        if (map) return map(t);
        let k = -1; for (let i = 0; i < A.length; i++) if (t >= A[i][0]) k = i;
        if (k < 0) return A[0][1] * STEP;
        const [t0, st] = A[k];
        // the loop's last .4 s fades everything out for the restart: stay clear of it in the final step
        return st * STEP + Math.min(off[k] + (t - t0) * spd(k), cap(k));
      };
      S.rv(el, o.in, { tilt: o.tilt ?? true, ...o });
      S.each(t => { if (t >= o.in - .01 && t <= (o.out ?? 1e9) + .6) svg.setCurrentTime(Math.max(0, ft(t))); });
      el.svg = svg; return el;
    },
    // free-form svg overlay (lines, packets) over the whole stage
    svgLayer() {
      const NS = 'http://www.w3.org/2000/svg';
      const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 1920 1080'); s.setAttribute('width', 1920); s.setAttribute('height', 1080);
      s.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;overflow:visible'; S.main.appendChild(s); return s;
    },
  };

  // ------------------------------------------------------------------ chrome: bg, chapter, tip, captions
  const bg = S.mk('', 'inset:0', S.stage); bg.id = 'bg';
  const bgFn = t => {
    const a = Math.sin(t * .18) * 60, b = Math.cos(t * .14) * 50;
    bg.style.background =
      `radial-gradient(900px 520px at ${360 + a}px ${-60 + b * .4}px, rgba(201,139,255,.20), transparent 70%),` +
      `radial-gradient(820px 480px at ${1500 - a}px ${-80 - b * .4}px, rgba(61,181,255,.13), transparent 70%),` +
      `radial-gradient(700px 420px at ${960 + b}px 1180px, rgba(201,139,255,.07), transparent 70%),` +
      `radial-gradient(rgba(237,234,245,.075) 1px, transparent 1.3px) ${(t * 2) % 22}px ${(t * 1.2) % 22}px / 22px 22px, #121218`;
  };
  S.main.id = 'main';
  S.stage.appendChild(S.main); // keep main above bg

  // chapter card -> label
  const ch = document.createElement('div'); ch.id = 'chapter'; ch.style.cssText = 'position:absolute;left:0;top:0;white-space:nowrap;display:flex;align-items:baseline;gap:22px;z-index:20';
  ch.innerHTML = `<span class="num" style="font-family:var(--mono);font-weight:500;color:var(--acc-edge);letter-spacing:.08em">${D.num}</span><span class="ttl" style="font-family:var(--sans);font-weight:600;letter-spacing:-.01em;color:var(--ink)">${D.title}</span>`;
  S.stage.appendChild(ch);
  const dotEl = document.createElement('div'); dotEl.style.cssText = 'position:absolute;left:72px;top:60px;width:12px;height:12px;border-radius:50%;background:var(--acc);z-index:20'; S.stage.appendChild(dotEl);
  const chNum = ch.querySelector('.num'), chTtl = ch.querySelector('.ttl');
  function measure(fs1, fs2) { chNum.style.fontSize = fs1 + 'px'; chTtl.style.fontSize = fs2 + 'px'; ch.style.gap = (fs2 * .24) + 'px'; const r = ch.getBoundingClientRect(); return [r.width, r.height]; }
  let big, small, BIGF = 104;
  const chapterFn = (() => {
    const T0 = .0;
    return t => {
      const HOLD = S.chapterHold ?? HOLD0;
      const fi = P(t, T0 + .05, .55, ease.o4), k = P(t, HOLD, DOCK, ease.ioexpo);
      const n = lerp(36, 28, k), ttl = lerp(BIGF, 30, k);
      chNum.style.fontSize = n + 'px'; chTtl.style.fontSize = ttl + 'px'; ch.style.gap = (ttl * .2) + 'px';
      const w = lerp(big[0], small[0], k), h = lerp(big[1], small[1], k);
      const x0 = (1920 - big[0]) / 2, y0 = 430, x1 = 72 + 30, y1 = 46;
      ch.style.left = lerp(x0, x1, k) + 'px'; ch.style.top = lerp(y0, y1, k) + 'px';
      const hid = 1 - P(t, S.hideChapter ?? 1e9, .6, ease.io2);
      ch.style.opacity = (fi * hid).toFixed(3);
      ch.style.transform = `translateY(${(1 - fi) * 28}px)`;
      dotEl.style.opacity = (k * hid).toFixed(3);
      dotEl.style.top = (y1 + small[1] / 2 - 3) + 'px';
    };
  })();

  // tip / rule hero card
  let tipEl = null;
  S.tip = (at, text, label = 'IN THE INTERVIEW') => {
    tipEl = S.mk(`<div class="k"><i></i><span>${label}</span></div><div class="m">${text}</div>`, 'left:240px;width:1440px;top:0', S.stage, '');
    tipEl.id = 'tip'; tipEl.style.position = 'absolute'; tipEl.style.zIndex = 15;
    const h = tipEl.getBoundingClientRect().height; tipEl.style.top = (500 - h / 2) + 'px';
    const accent = tipEl.querySelector('i');
    S.tipAt = at;
    S.each(t => {
      const a = P(t, at, .45, ease.o4);
      tipEl.style.opacity = a.toFixed(3); tipEl.style.visibility = a < .004 ? 'hidden' : 'visible';
      const dr = Math.sin(t * .6) * .5, dr2 = Math.cos(t * .45) * .6;
      tipEl.style.transform = `perspective(2600px) translateY(${(1 - a) * 46}px) scale(${lerp(.95, 1, a)}) rotateX(${lerp(8, 2, a) + dr}deg) rotateY(${lerp(-6, -1.2, a) + dr2}deg)`;
      accent.style.opacity = .6 + .4 * Math.sin(t * 4);
      const m = tipEl.querySelector('.m'); m.style.opacity = P(t, at + .15, .5, ease.o3);
    });
  };
  // dim the main content when the hero card arrives (or at an explicit time)
  S.dimMain = (at, amt = 1) => S.each(t => {
    const k = P(t, at - .28, .25, ease.io2);
    S.main.style.opacity = (1 - amt * k).toFixed(3); S.main.style.visibility = k > .995 && amt >= 1 ? 'hidden' : 'visible'; S.main.style.transform = `scale(${1 - .035 * k})`;
  });

  // captions
  const capWrap = document.createElement('div'); capWrap.id = 'cap'; capWrap.innerHTML = '<span></span>'; S.stage.appendChild(capWrap);
  const capEl = capWrap.firstChild; let lastCap = -2;
  const capEnd = D.caps.map((c, i) => Math.min(c.end, i + 1 < D.caps.length ? D.caps[i + 1].start - .08 : c.end));
  const capFn = t => {
    const n = t - LEAD; let idx = -1;
    for (let i = 0; i < D.caps.length; i++) { const c = D.caps[i]; if (n >= c.start - .04 && n < capEnd[i]) { idx = i; break; } }
    if (idx < 0) { capEl.style.opacity = 0; return; }
    if (idx !== lastCap) { capEl.textContent = D.caps[idx].text; lastCap = idx; }
    const c = D.caps[idx];
    const a = clamp((n - (c.start - .04)) / .12), b = clamp((capEnd[idx] - n) / .1);
    capEl.style.opacity = Math.min(a, b).toFixed(3);
    capEl.style.transform = `translateY(${((1 - a) * 8).toFixed(2)}px)`;
  };

  // panels never overlap: the old one fades and lifts out (.25 s) before the next one comes in (.35 s)
  S.sequence = () => {
    const GAP = .25, ps = S.panels;
    for (const B of ps) for (const A of ps) {
      if (A === B || A.tin >= B.tin) continue;
      const ao = A.out ?? Infinity;
      if (ao < B.tin + .05) { A.out = Math.min(ao, B.tin - .02 - GAP); A.od = GAP; B.d = Math.min(B.d ?? .7, .35); }
    }
    if (S.tipAt !== undefined) for (const A of ps) {
      const ao = A.out ?? Infinity;
      if (ao < Infinity && ao + (A.od ?? .5) > S.tipAt - .3) { A.out = S.tipAt - .3 - GAP; A.od = GAP; }
    }
  };

  window.lint = () => {
    const res = [], dur = (D.audio || 0) + 1.2; const ps = S.panels;
    const vis = (o, t) => P(t, o.tin, o.d ?? .7, o.ease || ease.o4) * (1 - P(t, o.out ?? Infinity, o.od ?? .5, ease.io2));
    const tipA = t => S.tipAt === undefined ? 0 : P(t, S.tipAt, .45, ease.o4);
    const mainK = t => S.tipAt === undefined ? 0 : P(t, S.tipAt - .28, .25, ease.io2);
    let prev = null, start = 0;
    const name = o => (o.el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24) + '@' + o.tin.toFixed(1);
    for (let t = 0; t <= dur; t += .05) {
      const on = ps.filter(o => vis(o, t) * (1 - mainK(t)) > .1).map(name);
      if (tipA(t) > .1) on.push('TIP');
      const key = on.join('|');
      if (key !== prev) { if (prev !== null) res.push([+start.toFixed(2), +t.toFixed(2), prev]); prev = key; start = t; }
    }
    res.push([+start.toFixed(2), +dur.toFixed(2), prev]);
    return res;
  };
  window.seek = t => {
    S.t = t; bgFn(t); chapterFn(t);
    for (const f of S.fns) f(t);
    capFn(t);
  };
  window.initScene = async () => {
    await document.fonts.load('600 40px "Instrument Sans"'); await document.fonts.load('500 30px "Instrument Sans"'); await document.fonts.load('500 30px "Geist Mono"'); await document.fonts.ready;
    big = measure(36, 104); if (big[0] > 1760) { BIGF = Math.floor(104 * 1760 / big[0]); big = measure(36, BIGF); } small = measure(28, 30);
    const fn = window.SCENES[D.id]; if (!fn) throw new Error('no scene fn ' + D.id);
    fn(S); S.sequence();
    window.seek(0); window.__ready = true;
  };
})();

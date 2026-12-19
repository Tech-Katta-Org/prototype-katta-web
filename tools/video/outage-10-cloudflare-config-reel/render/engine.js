/* Frame engine for the reel: window.seek(t) sets the whole frame as a pure function of the time t (seconds).
   Layers, bottom to top: the page and its faint dot grid, the globe, the drawing layer (arcs, dots, door, numbers),
   the HTML layer (hook, end card), the caption pill. */
(() => {
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = {
    lin: x => x,
    o2: x => 1 - (1 - x) * (1 - x),
    o3: x => 1 - Math.pow(1 - x, 3),
    o4: x => 1 - Math.pow(1 - x, 4),
    io2: x => (x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2),
    io3: x => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  };
  // progress 0 to 1 of a tween that starts at a and lasts d seconds: the basis of all motion
  const P = (t, a, d, f = ease.o3) => f(clamp((t - a) / d));
  const norm = w => w.toLowerCase().replace(/[^a-z0-9$]/g, '');
  window.EASE = ease; window.P = P; window.clamp = clamp; window.lerp = lerp;

  // ---------------------------------------------------------------- Track: smooth keyframes for the globe
  // Why: the globe turns and zooms through every beat, so a monotone cubic through the keys keeps its speed continuous
  // across the joins (rest at a hold or a change of direction, no overshoot).
  class Track {
    constructor(init) { this.keys = [{ t: -1e9, v: { ...init } }]; }
    key(t, v) { this.keys.push({ t, v }); return this; }
    build() {
      this.keys.sort((a, b) => a.t - b.t);
      const K = this.keys, names = Object.keys(K[0].v);
      for (let i = 1; i < K.length; i++) K[i].v = { ...K[i - 1].v, ...K[i].v };   // a key keeps the fields it leaves out
      this.slopes = K.map(() => ({}));
      for (const n of names) {
        const d = [], h = [];
        for (let i = 0; i < K.length - 1; i++) { h.push(Math.max(K[i + 1].t - K[i].t, 1e-6)); d.push((K[i + 1].v[n] - K[i].v[n]) / h[i]); }
        for (let i = 0; i < K.length; i++) {
          let m;
          if (i === 0 || i === K.length - 1) m = 0;
          else if (d[i - 1] * d[i] <= 0) m = 0;
          else { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
          this.slopes[i][n] = m;
        }
      }
    }
    at(t) {
      const K = this.keys; let i = 0;
      while (i < K.length - 2 && t >= K[i + 1].t) i++;
      const a = K[i], b = K[i + 1], h = b.t - a.t, u = clamp((t - a.t) / h), out = {};
      const h00 = 2 * u * u * u - 3 * u * u + 1, h10 = u * u * u - 2 * u * u + u, h01 = -2 * u * u * u + 3 * u * u, h11 = u * u * u - u * u;
      for (const n in a.v) out[n] = h00 * a.v[n] + h10 * h * this.slopes[i][n] + h01 * b.v[n] + h11 * h * this.slopes[i + 1][n];
      return out;
    }
  }

  const D = window.DATA, NS = 'http://www.w3.org/2000/svg';
  const S = window.S = {
    D, t: 0, fns: [], draws: [], clamp, lerp, ease, P, Track,
    main: document.getElementById('main'), stage: document.getElementById('stage'),
    TOTAL: D.total, COVER: new URLSearchParams(location.search).has('cover'),
    // start time (s) of the first word of the phrase (occ = n-th occurrence), plus dt
    cue(phrase, occ = 0, dt = 0) { return find(phrase, occ, false) + dt; },
    // the time the last word of the phrase ends
    endOf(phrase, occ = 0) { return find(phrase, occ, true); },
    each(fn) { S.fns.push(fn); },
    // register what the drawing layer shows: fn(t, G) returns SVG markup in the 1080 x 1920 space
    draw(fn) { S.draws.push(fn); },
    mk(html, style = '', parent = S.main, cls = 'abs') {
      const e = document.createElement('div'); e.className = cls; if (style) e.style.cssText = style; e.innerHTML = html; parent.appendChild(e); return e;
    },
  };
  function find(phrase, occ, last) {
    const toks = phrase.split(/\s+/).map(norm).filter(Boolean), W = D.words; let seen = 0;
    for (let i = 0; i + toks.length <= W.length; i++) {
      let ok = true;
      for (let j = 0; j < toks.length; j++) if (norm(W[i + j].text) !== toks[j]) { ok = false; break; }
      if (ok && seen++ === occ) return last ? W[i + toks.length - 1].end : W[i].start;
    }
    throw new Error('cue not found: ' + phrase);
  }
  // the globe's place (cx, cy, r), its turn (lam, phi: d3's rotate) and its opacity; the scene adds the keys
  S.GLOBE = new Track({ cx: 540, cy: 1125, r: 335, lam: -165, phi: 22, op: 1 });

  // ---------------------------------------------------------------- layers
  const layer = id => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'layer'); s.setAttribute('viewBox', '0 0 1080 1920'); s.id = id; return s; };
  const bg = document.createElement('div'); bg.id = 'bg'; bg.style.cssText = 'position:absolute;inset:0';
  const gsvg = layer('gsvg'), fx = layer('fx');
  gsvg.innerHTML = '<defs></defs><g id="gg"></g>';
  S.stage.insertBefore(bg, S.main); S.stage.insertBefore(gsvg, S.main); S.stage.insertBefore(fx, S.main);
  // the page: plain colour and a very faint dot grid that drifts (no coloured glow, guide 3.5)
  S.each(t => { bg.style.background = `radial-gradient(rgba(237,234,245,.07) 1px, transparent 1.3px) ${(t * 3) % 24}px ${(t * 2) % 24}px / 24px 24px, #121218`; });

  // ---------------------------------------------------------------- the globe at time t
  // Why: this reel draws no globe, so d3/topojson are not loaded (less to ship, nothing to break); the guard keeps the engine shared with globe reels
  const HAS_GLOBE = typeof d3 !== 'undefined';
  const land = HAS_GLOBE ? topojson.feature(LAND_TOPO, LAND_TOPO.objects.land) : null, grat = HAS_GLOBE ? d3.geoGraticule10() : null;
  // Why: every beat places dots and arcs on the globe, so one object gives them the projection, a visibility test
  // (with a soft fade at the edge) and the globe's markup.
  function globeAt(t) {
    if (!HAS_GLOBE) return { op: 0, markup: '', vis: () => 0, at: () => [0, 0], arcPts: () => [] };   // Why: no globe, no work per frame
    const s = S.GLOBE.at(t);
    const cy = s.cy + (S.COVER ? 140 : 0);
    const p = d3.geoOrthographic().translate([s.cx, cy]).scale(s.r).rotate([s.lam, s.phi]).clipAngle(90).precision(.6);
    const path = d3.geoPath(p).digits(1), centre = [-s.lam, -s.phi];
    const vis = ll => clamp((Math.PI / 2 - d3.geoDistance(ll, centre) - .02) / .22);   // 1 on the near side, 0 at the edge
    const at = ll => p(ll);
    // an arc over the surface between two places, lifted off the globe by `lift` at its middle; n points
    const arcPts = (a, b, lift = .16, n = 60) => {
      const i = d3.geoInterpolate(a, b), pts = [];
      for (let k = 0; k <= n; k++) { const u = k / n, q = p(i(u)), h = 1 + lift * Math.sin(Math.PI * u); pts.push([s.cx + (q[0] - s.cx) * h, cy + (q[1] - cy) * h]); }
      return pts;
    };
    const markup = s.op < .004 ? '' :
      `<g opacity="${s.op.toFixed(3)}"><circle cx="${s.cx}" cy="${cy}" r="${(s.r * 1.03).toFixed(1)}" fill="#fff" opacity=".07"/>` +
      `<circle cx="${s.cx}" cy="${cy}" r="${s.r.toFixed(1)}" fill="url(#sea)"/><path d="${path(grat)}" fill="none" stroke="#fff" stroke-opacity=".1"/>` +
      `<path d="${path(land)}" fill="${K.C.land}"/><circle cx="${s.cx}" cy="${cy}" r="${s.r.toFixed(1)}" fill="url(#shade)"/></g>`;
    return { ...s, cy, p, at, vis, arcPts, markup, centre };
  }
  S.globeAt = globeAt;

  // ---------------------------------------------------------------- captions (spoken word highlighted)
  const capWrap = document.createElement('div'); capWrap.id = 'cap'; capWrap.innerHTML = '<div class="pill"></div>'; S.stage.appendChild(capWrap);
  const pill = capWrap.firstChild; let lastCap = -1, lastHi = -2, spans = [];
  S.capFrom = 2.4;   // the hook is its own caption, so captions start with the first word after it
  let caps = [], capEnd = [];
  const buildCaps = () => {
    caps = D.caps.filter(c => c.start >= S.capFrom - .3);
    capEnd = caps.map((c, i) => Math.min(c.end + .22, i + 1 < caps.length ? caps[i + 1].start - .03 : c.end + .22));
  };
  const capFn = t => {
    let idx = -1;
    // Why: a scene can hide the pill for a span (S.capHide) when its own big text carries the words
    if (!S.COVER && !(S.capHide || []).some(([a, b]) => t >= a && t < b)) for (let i = 0; i < caps.length; i++) if (t >= caps[i].start - .05 && t < capEnd[i]) { idx = i; break; }
    if (idx < 0) { capWrap.style.opacity = 0; return; }
    const c = caps[idx];
    if (idx !== lastCap) {
      pill.innerHTML = c.words.map((w, i) => (i && !w.glue ? ' ' : '') + `<b>${w.text.replace(/\.$/, '')}</b>`).join('').replace(/<b>\./g, '<b>.');
      pill.style.fontSize = '64px';
      const w = pill.getBoundingClientRect().width; if (w > 960) pill.style.fontSize = Math.floor(64 * 960 / w) + 'px';
      spans = [...pill.querySelectorAll('b')]; lastCap = idx; lastHi = -2;
    }
    let hi = 0; for (let i = 0; i < c.words.length; i++) if (t >= c.words[i].start - .02) hi = i;
    if (hi !== lastHi) { spans.forEach((s, i) => s.classList.toggle('on', i === hi)); lastHi = hi; }
    const a = clamp((t - (c.start - .05)) / .1), b = clamp((capEnd[idx] - t) / .08);
    capWrap.style.opacity = Math.min(a, b).toFixed(3);
    pill.style.transform = `translateY(${((1 - a) * 8).toFixed(2)}px)`;
  };

  // ---------------------------------------------------------------- audit: every visible text inside the safe area, at least 48 px (the phone-size rule)
  // Why: Instagram covers the top and the bottom of the frame; text there is lost. The check walks the whole timeline.
  window.audit = (t0 = 0, t1 = D.total, step = .1) => {
    const out = new Map();
    for (let t = t0; t <= t1 + 1e-6; t += step) {
      window.seek(t);
      const walker = document.createTreeWalker(S.stage, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walker.nextNode())) {
        const txt = n.nodeValue.trim(); if (!txt) continue;
        const el = n.parentElement; let op = 1, hidden = false;
        for (let e = el; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); op *= parseFloat(cs.opacity); if (cs.visibility === 'hidden' || cs.display === 'none') hidden = true; }
        if (hidden || op < .3) continue;
        const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (!b.width) continue;
        const fs = parseFloat(getComputedStyle(el).fontSize);
        const bad = [];
        if (b.left < 59 || b.right > 1021) bad.push('x ' + Math.round(b.left) + '-' + Math.round(b.right));
        if (b.top < 249 || b.bottom > 1481) bad.push('y ' + Math.round(b.top) + '-' + Math.round(b.bottom));
        if (fs < 48) bad.push('font ' + fs.toFixed(0));
        if (bad.length) { const key = txt.slice(0, 30) + ' :: ' + bad.join(', '); const o = out.get(key) || { first: t, last: t }; o.last = t; out.set(key, o); }
      }
      // Why: the same safe areas apply to the drawn art, not only to text: nothing in the right 150 px (x > 930), the top 250 px, or
      // within 24 px of the caption pill (top y 1381 in this reel, so art ends by y 1357). The globe layer is exempt (it has its own poses).
      for (const e of S.stage.querySelectorAll('#fx rect, #fx path, #fx circle, #fx line')) {
        let op = 1; for (let q = e; q && q.id !== 'fx'; q = q.parentElement) op *= parseFloat(getComputedStyle(q).opacity);
        if (op < .3 || e.getAttribute('opacity') && parseFloat(e.getAttribute('opacity')) < .3) continue;
        const b = e.getBoundingClientRect(); if (!b.width && !b.height) continue;
        const bad = [];
        if (b.right > 931) bad.push('right ' + Math.round(b.right));
        if (b.left < 59) bad.push('left ' + Math.round(b.left));
        if (b.bottom > 1357) bad.push('bottom ' + Math.round(b.bottom));   // Why (reel 7): the pill's top moved to y 1381, so art may end at y 1357
        if (b.top < 249 && b.bottom > 0) bad.push('top ' + Math.round(b.top));
        if (bad.length) { const key = 'ART ' + e.tagName + ' ' + Math.round(b.left) + ',' + Math.round(b.top) + ' :: ' + bad.join(', '); const o = out.get(key) || { first: t, last: t }; o.last = t; out.set(key, o); }
      }
    }
    return [...out].map(([k, v]) => `${v.first.toFixed(1)}-${v.last.toFixed(1)}  ${k}`);
  };

  // lint: which main graphics are on screen over time, so an empty or frozen moment shows up as a gap in the list
  window.lint = (step = .1) => {
    const res = []; let prev = null, from = 0;
    for (let t = 0; t <= D.total + 1e-6; t += step) {
      const on = (S.panels || []).filter(p => t >= p.a && t < p.b).map(p => p.name).join(' + ') || 'EMPTY';
      if (on !== prev) { if (prev !== null) res.push([+from.toFixed(2), +t.toFixed(2), prev]); prev = on; from = t; }
    }
    res.push([+from.toFixed(2), +D.total.toFixed(2), prev]);
    return res;
  };
  S.panels = []; S.panel = (name, a, b) => S.panels.push({ name, a, b });

  window.seek = t => {
    S.t = t; const G = S.G = globeAt(t);
    gsvg.querySelector('#gg').innerHTML = G.markup;
    fx.innerHTML = S.draws.map(f => f(t, G)).join('');
    for (const f of S.fns) f(t, G);
    capFn(t);
  };
  window.initScene = async () => {
    await document.fonts.load('600 40px "Instrument Sans"'); await document.fonts.load('700 40px "Instrument Sans"'); await document.fonts.load('500 30px "Instrument Sans"');
    await document.fonts.load('500 30px "Geist Mono"'); await document.fonts.load('700 30px "Geist Mono"'); await document.fonts.ready;
    // the sea and its shading are gradients: one definition for the whole reel
    gsvg.querySelector('defs').innerHTML = `<radialGradient id="sea" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${K.C.sea1}"/><stop offset="1" stop-color="${K.C.sea2}"/></radialGradient>` +
      `<radialGradient id="shade" cx=".35" cy=".3" r=".78"><stop offset=".55" stop-color="${K.C.shade}" stop-opacity="0"/><stop offset="1" stop-color="${K.C.shade}" stop-opacity=".62"/></radialGradient>`;
    const fn = window.SCENES.reel; if (!fn) throw new Error('no scene fn');
    fn(S); S.GLOBE.build(); buildCaps();
    window.seek(0); window.__ready = true;
  };
})();

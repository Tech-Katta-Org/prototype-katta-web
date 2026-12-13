/* Frame engine: window.seek(t) draws the whole frame as a pure function of the video time t (seconds).
   One page draws the whole video, because the globe and the time bar must carry on from scene to scene. */
(() => {
  const D = window.DATA, FPS = D.fps;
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

  // ---------------------------------------------------------------- tracks: smooth keyframes for the persistent objects
  // Why: the globe and the camera must move without a jerk where one scene hands over to the next. A monotone cubic
  // through the keys (zero speed at a hold, no overshoot) keeps the speed continuous across the join.
  class Track {
    constructor(init) { this.keys = [{ t: -1e9, v: { ...init } }]; }
    key(t, v) { this.keys.push({ t, v }); return this; }
    build() {
      this.keys.sort((a, b) => a.t - b.t);
      const K = this.keys, names = Object.keys(K[0].v);
      // a key that leaves a field out keeps the field's value from the key before it
      for (let i = 1; i < K.length; i++) K[i].v = { ...K[i - 1].v, ...K[i].v };
      this.slopes = K.map(() => ({}));
      for (const n of names) {
        const d = [], h = [];
        for (let i = 0; i < K.length - 1; i++) { h.push(Math.max(K[i + 1].t - K[i].t, 1e-6)); d.push((K[i + 1].v[n] - K[i].v[n]) / h[i]); }
        for (let i = 0; i < K.length; i++) {
          let m;
          if (i === 0 || i === K.length - 1) m = 0;                 // rest at the first and the last key
          else if (d[i - 1] * d[i] <= 0) m = 0;                     // a hold or a change of direction rests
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

  // ---------------------------------------------------------------- persistent objects: camera, globe, time bar
  // the camera starts on the big phone of scene 1 (scene 1 and 2 move it); every later scene is drawn at scale 1
  const CAM = new Track({ k: 1, tx: 0, ty: 0 });
  // the globe's place in the frame (cx, cy, r), its turn (lam, phi: d3's rotate) and its opacity
  const GLOBE = new Track({ cx: 820, cy: 300, r: 240, lam: -20, phi: 18, op: 1 });
  // the time bar: its opacity, and the runs of fills that scenes add with M.run / M.fill
  const MOP = new Track({ op: 0 });
  const STEPS = [['Find', 5], ['Connect', 7], ['Secure', 13], ['Wait for the answer', 110], ['Download', 11]];
  const M = { runs: [], lift: () => 0, steps: STEPS, geomTotal: 146 };
  M.run = t => { M.runs.push({ t, fills: [] }); };
  // a fill takes step i from level k0 to k1 (0 to 1 by default) between a and b; a later fill of the same step takes over
  // Why: scene 6 has to rewind the bar to 25 ms and the later scenes fill it again, so a step needs more than one fill.
  M.fill = (i, a, b, k0 = 0, k1 = 1) => { M.runs[M.runs.length - 1].fills.push({ i, a, b, k0, k1 }); };

  // ---------------------------------------------------------------- scenes
  const scenes = D.scenes.map(s => {
    const a0 = s.start + s.lead;
    const find = (phrase, occ, last) => {
      const toks = phrase.split(/\s+/).map(norm).filter(Boolean), W = s.words; let seen = 0;
      for (let i = 0; i + toks.length <= W.length; i++) {
        let ok = true;
        for (let j = 0; j < toks.length; j++) if (norm(W[i + j].text) !== toks[j]) { ok = false; break; }
        if (ok && seen++ === occ) return last ? W[i + toks.length - 1].end + a0 : W[i].start + a0;
      }
      throw new Error('cue not found: ' + phrase + ' in ' + s.id);
    };
    return {
      ...s, a0, draws: [], panels: [], fadeIn: true, fadeOut: true,
      // when this scene's content starts to fade, relative to its end, and how long it stays drawn after the end;
      // a scene can hold on longer when the next one has nothing on screen yet (scene 5, while scene 6's globe arrives)
      outAt: -.2, tail: .35,
      // the time the phrase starts being spoken (global seconds); occ picks the n-th time it is said, dt shifts it
      cue: (phrase, occ = 0, dt = 0) => find(phrase, occ, false) + dt,
      // the time the last word of the phrase ends
      endOf: (phrase, occ = 0) => find(phrase, occ, true),
      // register what this scene draws: fn(t) returns SVG markup in the 1280 x 720 space
      draw(fn) { this.draws.push(fn); },
      // how visible the scene's own things should be while the scene leaves (1 = fully there, 0 = gone)
      // a scene that fades as a whole (the usual case) needs no second fade of its items: fading twice made the end of the
      // scene vanish too fast and left the frame empty at the scene change. Only a hand-over scene (no fade of its own) uses it.
      exit(t, d = .5) { return this.fadeOut ? 1 : 1 - P(t, this.end + this.outAt, d, ease.o2); },
      // name a main element and when it is on screen, so lint.js can find empty moments
      panel(name, a, b) { this.panels.push({ name, a, b }); },
    };
  });

  const OV = .35;   // how long a scene's content stays on screen after its end and appears before its start (s)
  const svg = document.getElementById('svg'), NS = 'http://www.w3.org/2000/svg';
  svg.innerHTML = '<defs></defs><g id="dyn"></g>';
  const defs = svg.firstChild, dyn = svg.lastChild;

  // ---------------------------------------------------------------- frame state shared by every scene's draw
  const land = topojson.feature(LAND_TOPO, LAND_TOPO.objects.land), grat = d3.geoGraticule10();
  let frame = { t: -1 };
  // the globe as it is at time t: the projection p, helpers to place points and arcs on it, and its markup
  function globeAt(t) {
    const s = GLOBE.at(t), p = d3.geoOrthographic().translate([s.cx, s.cy]).scale(s.r).rotate([s.lam, s.phi]).clipAngle(90).precision(.6);
    const g = d3.geoPath(p).digits(1), centre = [-s.lam, -s.phi];
    const visible = ll => d3.geoDistance(ll, centre) < Math.PI / 2 - .02;   // is this place on the side facing us
    const at = ll => { const q = p(ll); return q; };
    // an arc over the surface between two places, lifted off the globe by `lift` at its middle; n points
    const arcPts = (a, b, lift = .16, n = 40) => {
      const i = d3.geoInterpolate(a, b), pts = [];
      for (let k = 0; k <= n; k++) { const u = k / n, [x, y] = p(i(u)), h = 1 + lift * Math.sin(Math.PI * u); pts.push([s.cx + (x - s.cx) * h, s.cy + (y - s.cy) * h]); }
      return pts;
    };
    const markup = s.op < .004 ? '' :
      `<g opacity="${s.op.toFixed(3)}"><circle cx="${s.cx}" cy="${s.cy}" r="${s.r * 1.07}" fill="#fff" opacity=".07"/>` +
      `<circle cx="${s.cx}" cy="${s.cy}" r="${s.r}" fill="url(#sea)"/><path d="${g(grat)}" fill="none" stroke="#fff" stroke-opacity=".1"/>` +
      `<path d="${g(land)}" fill="${K.C.land}"/><circle cx="${s.cx}" cy="${s.cy}" r="${s.r}" fill="url(#shade)"/></g>`;
    return { ...s, p, at, visible, arcPts, markup };
  }

  // ---------------------------------------------------------------- the time bar
  function meterAt(t) {
    const run = [...M.runs].reverse().find(r => t >= r.t) || { fills: [] };
    const prog = STEPS.map((_, i) => {
      // the latest fill of this step that has started; before any has started the step is empty
      let f = null; for (const x of run.fills) if (x.i === i && t >= x.a && (!f || x.a >= f.a)) f = x;
      return f ? f.k0 + (f.k1 - f.k0) * P(t, f.a, Math.max(f.b - f.a, .001), ease.lin) : 0;
    });
    let ms = 0, label = 'Timer ready';
    prog.forEach((k, i) => { ms += STEPS[i][1] * k; if (k > 0) label = STEPS[i][0]; });
    // geometry of every segment in the bar: where it sits, so scene 10 can lift the same segments into bars
    const X0 = 80, W = 1120; let x = X0; const segs = STEPS.map(([n, v], i) => { const w = v / M.geomTotal * W, o = { i, x, w, k: prog[i] }; x += w; return o; });
    return { ms: Math.round(ms), label, segs, op: MOP.at(t).op };
  }
  M.at = meterAt;

  // ---------------------------------------------------------------- captions
  const capEl = document.querySelector('#cap span'), caps = [];
  D.scenes.forEach(s => s.caps.forEach(c => caps.push({ a: s.start + s.lead + c.start, b: s.start + s.lead + c.end, text: c.text })));
  caps.sort((x, y) => x.a - y.a);
  for (let i = 0; i < caps.length - 1; i++) caps[i].b = Math.min(caps[i].b, caps[i + 1].a - .08);
  let lastCap = -2;
  function captionAt(t) {
    let idx = -1; for (let i = 0; i < caps.length; i++) if (t >= caps[i].a - .04 && t < caps[i].b) { idx = i; break; }
    if (idx < 0) { capEl.style.opacity = 0; return; }
    if (idx !== lastCap) { capEl.textContent = caps[idx].text; lastCap = idx; }
    const c = caps[idx], a = clamp((t - (c.a - .04)) / .12), b = clamp((c.b - t) / .1);
    capEl.style.opacity = Math.min(a, b).toFixed(3); capEl.style.transform = `translateY(${((1 - a) * 8).toFixed(2)}px)`;
  }

  // ---------------------------------------------------------------- the frame
  window.seek = t => {
    window.NOW = t;
    const g = globeAt(t), cam = CAM.at(t); frame = { t, g };
    let out = `<g transform="translate(${cam.tx.toFixed(2)} ${cam.ty.toFixed(2)}) scale(${cam.k.toFixed(4)})">${g.markup}`;
    for (const s of scenes) {
      // a scene that hands its phone or globe on (no fade of its own) is drawn only inside its own time, so the two copies never overlap
      if (t < (s.fadeIn ? s.start - OV : s.start) || (s.fadeOut ? t > s.end + s.tail : t >= s.end)) continue;
      // a scene's own content fades in just before it starts and out just after it ends, so the two cross-fade
      // and the frame is never empty at a scene change
      const vin = s.fadeIn ? P(t, s.start - OV, .6, ease.o2) : 1, vout = s.fadeOut ? 1 - P(t, s.end + s.outAt, .5, ease.o2) : 1, v = vin * vout;
      if (v < .004) continue;
      out += `<g opacity="${v.toFixed(3)}">${s.draws.map(f => f(t, g)).join('')}</g>`;
    }
    out += '</g>';
    // the bottom band crops anything that reaches under the caption and the bar, then the bar itself
    out += `<rect x="0" y="600" width="1280" height="120" fill="${K.C.page}"/>` + K.meterMarkup(meterAt(t), M.lift(t));
    dyn.innerHTML = out; captionAt(t);
  };

  // ---------------------------------------------------------------- checks
  // lint: the main elements on screen over time; EMPTY means a scene shows nothing but the bar (a dead moment)
  window.lint = () => {
    const res = [];
    for (const s of scenes) {
      let prev = null, from = s.start + .7;
      const ps = s.panels, end = s.end - .6;
      for (let t = from; t <= end; t += .05) {
        const on = ps.filter(p => t >= p.a && t < p.b).map(p => p.name);
        if (GLOBE.at(t).op > .1 && GLOBE.at(t).cx > -150 && GLOBE.at(t).cx < 1430) on.push('globe');
        const key = on.join('|');
        if (key !== prev) { if (prev !== null) res.push([s.id, +from.toFixed(2), +t.toFixed(2), prev]); prev = key; from = t; }
      }
      res.push([s.id, +from.toFixed(2), +end.toFixed(2), prev]);
    }
    return res;
  };
  // audit: text that leaves the frame, runs into the caption or the bar, or overlaps other text, at the current frame
  window.audit = () => {
    const bad = [], items = [], W = 1920, H = 1080;
    svg.querySelectorAll('text').forEach(e => {
      let op = 1, n = e; while (n && n !== svg) { const o = n.getAttribute && n.getAttribute('opacity'); if (o !== null && o !== undefined && o !== '') op *= parseFloat(o); n = n.parentNode; }
      if (op < .35 || !e.textContent.trim()) return;
      const r = e.getBoundingClientRect(); items.push({ s: e.textContent.trim(), x0: r.left, y0: r.top, x1: r.right, y1: r.bottom, px: parseFloat(e.getAttribute('font-size')) * 1.5 });
    });
    const capR = capEl.style.opacity > .3 ? capEl.getBoundingClientRect() : null;
    items.forEach((a, i) => {
      if (a.x0 < 0 || a.y0 < 0 || a.x1 > W || a.y1 > H) bad.push(`outside the frame: "${a.s}"`);
      if (a.px < 28 && a.s.length > 1) bad.push(`under 28 px (${a.px.toFixed(0)}): "${a.s}"`);
      if (capR && !(a.x1 < capR.left || a.x0 > capR.right || a.y1 < capR.top || a.y0 > capR.bottom) && a.y0 < 1030 && !/ms$/.test(a.s)) bad.push(`runs into the caption: "${a.s}"`);
      for (let j = i + 1; j < items.length; j++) { const b = items[j]; const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0); if (w > 3 && h > 3) bad.push(`text overlaps: "${a.s}" and "${b.s}"`); }
    });
    return bad;
  };

  window.initScene = async () => {
    await document.fonts.load('600 40px "Instrument Sans"'); await document.fonts.load('500 30px "Instrument Sans"'); await document.fonts.load('500 30px "Geist Mono"'); await document.fonts.ready;
    // the sea and its shading are gradients: one definition for the whole video
    defs.innerHTML = `<radialGradient id="sea" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${K.C.sea1}"/><stop offset="1" stop-color="${K.C.sea2}"/></radialGradient>` +
      `<radialGradient id="shade" cx=".35" cy=".3" r=".78"><stop offset=".55" stop-color="${K.C.shade}" stop-opacity="0"/><stop offset="1" stop-color="${K.C.shade}" stop-opacity=".62"/></radialGradient>`;
    const api = { P, ease, lerp, clamp, K: window.K, CAM, GLOBE, M, MOP, FPS };
    for (const s of scenes) { const fn = window.SCENES[s.id]; if (!fn) throw new Error('no scene fn ' + s.id); fn(Object.assign(s, api, { all: scenes, g: () => frame.g })); }
    CAM.build(); GLOBE.build(); MOP.build();
    window.seek(0); window.__ready = true;
  };
  window.S_ALL = scenes;
})();

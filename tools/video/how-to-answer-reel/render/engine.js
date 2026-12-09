/* Frame engine for the reel: window.seek(t) sets the whole frame as a pure function of the time t (seconds). */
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
  const P = (t, a, d, f = ease.o3) => f(clamp((t - a) / d));
  const norm = w => w.toLowerCase().replace(/[^a-z0-9$]/g, '');
  window.EASE = ease; window.P = P; window.clamp = clamp; window.lerp = lerp;

  const D = window.DATA;
  const S = window.S = {
    D, t: 0, fns: [], clamp, lerp, ease, P,
    main: document.getElementById('main'), stage: document.getElementById('stage'),
    TOTAL: D.total,
    // start time (s) of the first word of the phrase (occ = n-th occurrence), plus dt
    cue(phrase, occ = 0, dt = 0) {
      const toks = phrase.split(/\s+/).map(norm).filter(Boolean), W = D.words; let seen = 0;
      for (let i = 0; i + toks.length <= W.length; i++) {
        let ok = true;
        for (let j = 0; j < toks.length; j++) if (norm(W[i + j].text) !== toks[j]) { ok = false; break; }
        if (ok && seen++ === occ) return W[i].start + dt;
      }
      throw new Error('cue not found: ' + phrase);
    },
    each(fn) { S.fns.push(fn); },
    mk(html, style = '', parent = S.main, cls = 'abs') {
      const e = document.createElement('div'); e.className = cls; if (style) e.style.cssText = style; e.innerHTML = html; parent.appendChild(e); return e;
    },
    // show an element from tin (fade + rise), optionally hide it from `out`
    vis(el, tin, o = {}) {
      const dy = o.dy ?? 30, dx = o.dx ?? 0, s0 = o.s ?? .97, f = o.ease || ease.o4, d = o.d ?? .35, od = o.od ?? .3, out = o.out ?? Infinity;
      const oy = o.oy ?? -24, sx = o.so ?? 1, base = o.base || '';
      el.style.willChange = 'transform, opacity';
      S.each(t => {
        const a = P(t, tin, d, f), b = P(t, out, od, ease.io2), v = a * (1 - b) * (o.max ?? 1);
        el.style.opacity = v.toFixed(3);
        el.style.visibility = v < .004 ? 'hidden' : 'visible';
        if (v < .004) return;
        el.style.transform = `translate3d(${(dx * (1 - a)).toFixed(2)}px,${(dy * (1 - a) + oy * b).toFixed(2)}px,0) scale(${(lerp(s0, 1, a) * lerp(1, sx, b)).toFixed(4)}) ${base}`;
      });
      return el;
    },
  };

  // ---------------------------------------------------------------- background: page colour, drifting mint glow, faint dot grid
  const bg = S.mk('', 'inset:0', S.stage); bg.id = 'bg';
  S.stage.appendChild(S.main);
  S.each(t => {
    const a = Math.sin(t * .35) * 70, b = Math.cos(t * .27) * 60;
    bg.style.background =
      `radial-gradient(900px 700px at ${300 + a}px ${80 + b * .5}px, rgba(61,220,151,.19), transparent 70%),` +
      `radial-gradient(800px 640px at ${900 - a}px ${1750 - b}px, rgba(61,181,255,.10), transparent 70%),` +
      `radial-gradient(rgba(237,234,245,.07) 1px, transparent 1.3px) ${(t * 3) % 24}px ${(t * 2) % 24}px / 24px 24px, #121218`;
  });

  // ---------------------------------------------------------------- captions (word highlight)
  const capWrap = document.createElement('div'); capWrap.id = 'cap'; capWrap.innerHTML = '<div class="pill"></div>'; S.stage.appendChild(capWrap);
  const pill = capWrap.firstChild; let lastCap = -1, lastHi = -2, spans = [];
  // the hook is its own caption: the scene sets S.capFrom from a word cue (the first word after the hook); the
  // caption chunks are picked once the scene has run (initScene), so no time is written here
  let caps = [], capEnd = [];
  const pickCaps = () => {
    if (!(S.capFrom >= 0)) throw new Error('the scene must set S.capFrom from a cue');
    caps = D.caps.filter(c => c.start >= S.capFrom - .05);
    capEnd = caps.map((c, i) => Math.min(c.end + .22, i + 1 < caps.length ? caps[i + 1].start - .03 : c.end + .22));
  };
  const capFn = t => {
    let idx = -1;
    for (let i = 0; i < caps.length; i++) if (t >= caps[i].start - .05 && t < capEnd[i]) { idx = i; break; }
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

  // ---------------------------------------------------------------- audit: every visible text must sit in the safe area and be >= 40 px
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
        const fs = parseFloat(getComputedStyle(el).fontSize), isCap = !!el.closest('#cap');
        const bad = [];
        if (b.left < 59 || b.right > 1021) bad.push('x ' + Math.round(b.left) + '-' + Math.round(b.right));
        if (b.top < 249 || b.bottom > 1481) bad.push('y ' + Math.round(b.top) + '-' + Math.round(b.bottom));
        if (fs < 40) bad.push('font ' + fs.toFixed(0));
        if (bad.length) { const key = txt.slice(0, 30) + ' :: ' + bad.join(', '); const o = out.get(key) || { first: t, last: t }; o.last = t; out.set(key, o); }
      }
    }
    return [...out].map(([k, v]) => `${v.first.toFixed(1)}-${v.last.toFixed(1)}  ${k}`);
  };

  window.seek = t => {
    S.t = t;
    for (const f of S.fns) f(t);
    capFn(t);
  };
  window.initScene = async () => {
    await document.fonts.load('600 40px "Instrument Sans"'); await document.fonts.load('700 40px "Instrument Sans"'); await document.fonts.load('500 30px "Instrument Sans"');
    await document.fonts.load('500 30px "Geist Mono"'); await document.fonts.load('700 30px "Geist Mono"'); await document.fonts.ready;
    const fn = window.SCENES.reel; if (!fn) throw new Error('no scene fn');
    fn(S); pickCaps();
    window.seek(0); window.__ready = true;
  };
})();

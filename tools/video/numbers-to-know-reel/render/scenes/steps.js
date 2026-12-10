/* Numbers to know reel, step format: a progress header, a big two-line headline per section, one recognisable
   mock-up, a running rate number and a two-line sentence caption lit as it is spoken. Every time is a word cue
   from audio/reel.words.json (spoken forms are shown as digits by prep_data.js: 10, 50, 192, 768 GiB, 350,000,
   tech.katta.cc). The numbers all come from the article concepts/numbers-to-know. */
SCENES.steps = S => {
  const { P, ease, lerp, clamp } = S;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);
  const COVER = new URLSearchParams(location.search).has('cover');
  const mono = 'var(--mono)', sans = 'var(--sans)';
  const ACC = 'var(--lilac)', ALERT = 'var(--alert)', OK = 'var(--ok)';
  S.ownCaptions = true;
  if (COVER) S.main.style.transform = 'translateY(120px)';   // the hook sits in the middle of the profile grid's crop

  // ---------------------------------------------------------------- the sections, each from a word cue
  const T = {
    hook: 0, s1: cue('Uber') - .25, s2: cue('One machine') - .25, s3: cue('One database') - .25, s4: cue('One cache') - .25,
    s5: cue('Orders data') - .25, end: cue('The full') - .25, total: S.TOTAL + 1,
  };
  const ORDER = ['hook', 's1', 's2', 's3', 's4', 's5', 'end'];
  const next = k => T[ORDER[ORDER.indexOf(k) + 1] || 'total'];

  const section = (k, headline, o = {}) => {
    const g = S.mk('', 'inset:0');
    const h = S.mk(`<div style="font:600 ${o.size || 96}px/1.04 ${sans};letter-spacing:-.035em;white-space:nowrap">${headline}</div>`, `left:60px;top:372px;width:960px`, g);
    const line = h.firstChild; let fs = o.size || 96; while (line.scrollWidth > 960 && fs > 60) { fs -= 2; line.style.fontSize = fs + 'px'; }
    S.vis(g, k === 'hook' ? -1 : T[k], { out: next(k) - .12, od: .22, d: .4, dy: 40, oy: -30, s: 1 });
    return g;
  };
  const card = (g, style, html = '') => S.mk(html, `background:var(--card);border-radius:36px;border:1px solid rgba(237,234,245,.08);box-shadow:var(--shadow-lg);${style}`, g);
  const acc = s => `<span style="color:${ACC}">${s}</span>`;
  const commas = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const wordmark = (size = 56) => `<div style="display:flex;align-items:center;gap:${size * .35}px"><div style="width:${size}px;height:${size}px;border-radius:${size * .3}px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 ${size}px/1 ${sans};letter-spacing:-.03em">Tech Katta</span></div>`;

  // ---------------------------------------------------------------- the peak's rates (step 1), used by the header number too
  const RATES = [['Orders', 50], ['My orders', 500], ['Tablets', 4000], ['Rider pings', 12500], ['Menu pages', 30000], ['Link opens', 350000]];
  const c50 = cue('50'), c350 = cue('350,000');
  const TROW = [c50 - .05, c50 + .38, c50 + .66, c50 + .94, c50 + 1.22, c350 - .15];
  const cFew = cue('few'), cWrites = cue('writes'), cL4 = cue('Link opens', 1), cL4n = cue('350,000', 1);

  // ---------------------------------------------------------------- the progress header (persistent)
  const STEPS = ['s1', 's2', 's3', 's4', 's5'];
  const LABEL = { hook: 'NUMBERS TO KNOW', s5: 'THE VERDICT' };
  const head = S.mk(`<div style="display:flex;justify-content:space-between;align-items:baseline"><span id="lab" style="font:500 40px/1 ${mono};letter-spacing:.06em;color:var(--ink-2)"></span><span><span id="num" style="font:600 40px/1 ${mono}"></span><span id="unit" style="font:500 40px/1 ${mono};color:var(--ink-3)"></span></span></div>
    <div style="display:flex;gap:12px;margin-top:22px">${STEPS.map(() => '<div style="flex:1;height:14px;border-radius:7px;background:rgba(255,255,255,.1);overflow:hidden"><div class="fill" style="height:100%;width:0;border-radius:7px"></div></div>').join('')}</div>`, 'left:60px;top:262px;width:960px');
  const lab = head.querySelector('#lab'), num = head.querySelector('#num'), unit = head.querySelector('#unit'), segs = [...head.querySelectorAll('.fill')];
  let lastLab = '', lastUnit = '';
  S.each(t => {
    const k = [...ORDER].reverse().find(x => t >= T[x]) || 'hook', si = STEPS.indexOf(k);
    const txt = k === 's5' ? LABEL.s5 : si >= 0 ? `STEP 0${si + 1} OF 05` : LABEL[k] || '';
    if (txt !== lastLab) { lab.textContent = txt; lastLab = txt; }
    lab.style.color = k === 's5' ? OK : si >= 0 ? 'var(--lilac-edge)' : 'var(--ink-2)';
    head.style.opacity = (1 - P(t, T.end - .15, .2)).toFixed(3);
    segs.forEach((s, i) => {
      const t0 = T[STEPS[i]], f = P(t, t0, Math.max(.05, Math.min(1.1, next(STEPS[i]) - t0 - .2)), ease.io2);
      s.style.width = (t >= T.s5 ? 100 : f * 100) + '%';
      s.style.background = t >= T.s5 ? OK : ACC;
    });
    // the running number: the rate in focus. Step 1 steps up through the six rates to 350,000; step 3 the writes (green); step 4 the link opens (green)
    let v = null, col = 'var(--ink)', u = '';
    if (k === 's1' && t >= TROW[0]) {
      let i = 0; TROW.forEach((x, j) => { if (t >= x) i = j; });
      v = i === 5 ? lerp(30000, 350000, P(t, TROW[5], .5, ease.o3)) : RATES[i][1]; u = ' a second';
    } else if (k === 's3' && t >= cFew - .05) { v = 450 * P(t, cFew - .05, cWrites + .15 - cFew, ease.o2); col = OK; u = ' writes/s'; }
    else if (k === 's4' && t >= cL4 - .1) { v = 350000 * P(t, cL4 - .1, cL4n + .4 - cL4, ease.o2); col = OK; u = ' opens/s'; }
    num.textContent = v === null ? '' : commas(v); num.style.color = col;
    if (u !== lastUnit) { unit.textContent = u; lastUnit = u; }
  });

  // ================================================================ 0. hook (frame 1 already shows it): sharded ten ways, dinner fits on one
  {
    const g = S.mk('', 'inset:0');
    const glow = S.mk('', 'left:-60px;top:380px;width:1200px;height:1000px', g);
    const inner = S.mk('', 'inset:0', g); inner.style.transformOrigin = '540px 700px';
    S.mk(`<div style="font:600 104px/1.04 ${sans};letter-spacing:-.035em">You sharded the<br>database 10 ways.<br>Dinner fits<br>${acc('on one.')}</div>`, 'left:80px;top:372px;width:940px', inner);
    const tiles = Array.from({ length: 10 }, () => `<div class="tl" style="height:90px;border-radius:22px;border:2px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);display:flex;align-items:center;justify-content:center;color:var(--ink-3)">${K.icon('db', 56, 'currentColor', 1.8)}</div>`).join('');
    const c = card(inner, 'left:80px;top:870px;width:920px;height:400px;padding:36px 48px', `
      <div style="font:500 40px/1 ${mono};color:var(--ink-2);margin-bottom:20px">10 shards?</div>
      <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:16px">${tiles}</div>
      <div style="font:500 40px/1 ${mono};color:var(--ink-3);margin-top:26px">Our own estimates, not Uber's.</div>`);
    const tl = [...c.querySelectorAll('.tl')];
    S.mk(wordmark(56), 'left:80px;top:1320px', inner).style.opacity = .95;
    const cOne = cue('on one') - .1;
    S.each(t => {
      const o = 1 - P(t, T.s1 - .12, .22, ease.io2);
      g.style.opacity = o.toFixed(3); g.style.visibility = o < .004 ? 'hidden' : 'visible';
      inner.style.transform = `scale(${(1.04 - .04 * P(t, 0, 3.0, ease.io2)).toFixed(4)})`;
      glow.style.background = `radial-gradient(closest-side, rgba(201,139,255,${(.30 + .10 * Math.sin(t * 2.6)).toFixed(3)}), transparent 72%)`;
      const k = P(t, cOne, .45, ease.io2);                 // 9 of the 10 shards fade away, one is left lit
      tl.forEach((e, i) => {
        if (i === 0) { e.style.opacity = 1; e.style.color = k > .5 ? 'var(--lilac)' : 'var(--ink-3)'; e.style.borderColor = k > .5 ? 'var(--lilac)' : 'rgba(255,255,255,.14)'; e.style.background = `rgba(201,139,255,${(.05 + .15 * k).toFixed(3)})`; e.style.boxShadow = `0 0 ${Math.round(30 * k)}px rgba(201,139,255,${(.55 * k).toFixed(2)})`; }
        else { e.style.opacity = (1 - .88 * k).toFixed(3); }
      });
    });
  }

  // ================================================================ 1. STEP 01: the peak's rates, 50 orders to 350,000 link opens (log scale)
  {
    const g = section('s1', `From 50 orders<br>to ${acc('350,000')} opens`);
    const c = card(g, 'left:60px;top:650px;width:960px;height:600px');
    const LO = 1, HI = 6, BW = 400, rows = RATES.map(([name, v], i) => {
      const y = 36 + i * 92, last = i === 5, f = (Math.log10(v) - LO) / (HI - LO);
      const lbl = S.mk(name, `left:36px;top:${y}px;width:250px;height:64px;display:flex;align-items:center;font:600 40px/1 ${sans};letter-spacing:-.02em`, c);
      const bar = S.mk('', `left:300px;top:${y + 8}px;width:${Math.round(BW * f)}px;height:48px;border-radius:14px;background:${last ? ACC : 'rgba(201,139,255,.5)'};box-shadow:${last ? '0 0 26px rgba(201,139,255,.55)' : 'none'};transform-origin:0 50%`, c);
      const val = S.mk(commas(v), `left:704px;top:${y}px;width:220px;height:64px;display:flex;align-items:center;justify-content:flex-end;font:600 40px/1 ${mono}`, c);
      return { lbl, bar, val, last };
    });
    S.each(t => rows.forEach((r, i) => {
      const a = P(t, TROW[i], .3, ease.o3), b = P(t, TROW[i] + .05, .4, ease.o3), dim = r.last ? 1 : .6 + .4 * (1 - P(t, TROW[i] + .4, .3));
      r.lbl.style.opacity = r.val.style.opacity = (a * dim).toFixed(3); r.bar.style.opacity = (a * dim).toFixed(3); r.bar.style.transform = `scaleX(${b.toFixed(3)})`;
      r.lbl.style.color = r.val.style.color = r.last ? 'var(--lilac-edge)' : '#fff';
    }));
  }

  // ================================================================ 2. STEP 02: one machine today, 192 vCPUs and 768 GiB
  {
    const g = section('s2', `One machine<br>holds ${acc('a lot')}`);
    const c = card(g, 'left:60px;top:650px;width:960px;height:520px');
    S.mk(`<span style="display:inline-flex;align-items:center;gap:14px;font:500 40px/1 ${mono};color:var(--ink-3)">${K.icon('server', 44, 'var(--ink-3)')}m7i.48xlarge, AWS</span>`, 'left:36px;top:34px', c);
    const tile = (x, id, big, sub) => S.mk(`<div id="${id}" style="font:700 170px/1 ${sans};letter-spacing:-.05em">0</div><div style="font:500 44px/1.2 ${mono};margin-top:20px">${sub}</div>`, `left:${x}px;top:112px;width:432px;height:370px;border-radius:30px;border:3px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);padding:60px 0 0;text-align:center`, c);
    const t1 = tile(36, 'n1', 192, 'vCPUs'), t2 = tile(492, 'n2', 768, 'GiB of memory');
    const n1 = t1.querySelector('#n1'), n2 = t2.querySelector('#n2'), c1 = cue('192'), c2 = cue('768');
    S.each(t => {
      const a = P(t, c1 - .1, .7, ease.o3), b = P(t, c2 - .1, .7, ease.o3), la = P(t, c1 - .1, .2), lb = P(t, c2 - .1, .2);
      n1.textContent = String(Math.round(192 * a)); n2.textContent = String(Math.round(768 * b));
      [[t1, la, a], [t2, lb, b]].forEach(([e, l, p]) => {
        e.style.borderColor = `rgba(201,139,255,${(.14 + .86 * l).toFixed(3)})`; e.style.background = `rgba(201,139,255,${(.05 + .11 * l).toFixed(3)})`;
        e.style.color = l > .5 ? '#fff' : 'rgba(255,255,255,.4)'; e.style.boxShadow = `0 0 ${Math.round(34 * l)}px rgba(201,139,255,${(.3 * l).toFixed(2)})`;
      });
    });
  }

  // ---------------------------------------------------------------- the capacity-against-load block, shared by steps 3 and 4
  const block = (c, y, name, value) => {
    const l = S.mk(name, `left:36px;top:${y}px;width:888px;font:600 52px/1.1 ${sans};letter-spacing:-.025em`, c);
    const v = S.mk(value, `left:36px;top:${y + 62}px;width:888px;font:500 40px/1.1 ${mono};color:var(--ink-3)`, c);
    const track = S.mk('', `left:36px;top:${y + 118}px;width:888px;height:56px;border-radius:16px;background:rgba(255,255,255,.07)`, c);
    return { l, v, track, y };
  };

  // ================================================================ 3. STEP 03: one primary takes tens of thousands; dinner needs a few hundred writes
  {
    const g = section('s3', `One primary:<br>${acc('tens of thousands')}`);
    const c = card(g, 'left:60px;top:650px;width:960px;height:520px');
    const A = block(c, 40, 'One primary', 'tens of thousands of queries a second'), B = block(c, 280, "Dinner's writes", 'a few hundred a second');
    const fillA = S.mk('', `left:0;top:0;width:888px;height:56px;border-radius:16px;background:linear-gradient(90deg,var(--lilac) 0%,var(--lilac) 62%,rgba(201,139,255,.0) 100%);transform-origin:0 50%`, A.track);
    const fillB = S.mk('', `left:0;top:0;width:34px;height:56px;border-radius:16px;background:${OK};box-shadow:0 0 24px rgba(117,208,121,.6);transform-origin:0 50%`, B.track);
    const cPrim = cue('primary'), cDin = cue('Dinner needs');
    S.each(t => {
      const a = P(t, T.s3 + .15, .35), ga = P(t, cPrim, .9, ease.io2), b = P(t, cDin - .1, .3), gb = P(t, cFew - .1, .35, ease.o4);
      [A.l, A.v, A.track].forEach(e => e.style.opacity = a.toFixed(3));
      fillA.style.transform = `scaleX(${ga.toFixed(3)})`; fillA.style.opacity = ga > .01 ? 1 : 0;
      [B.l, B.v, B.track].forEach(e => e.style.opacity = b.toFixed(3));
      fillB.style.transform = `scaleX(${gb.toFixed(3)})`; fillB.style.opacity = gb > .01 ? 1 : 0;
      B.l.style.color = gb > .5 ? '#E6F7E7' : '#fff';
    });
  }

  // ================================================================ 4. STEP 04: one cache node takes about a million a second; the link opens are 350,000
  {
    const g = section('s4', `One cache node:<br>${acc('about a million')}`);
    const c = card(g, 'left:60px;top:650px;width:960px;height:520px');
    const A = block(c, 40, 'One cache node', 'about 1,000,000 requests a second'), B = block(c, 280, 'Link opens', '350,000 a second');
    const fillA = S.mk('', `left:0;top:0;width:888px;height:56px;border-radius:16px;background:var(--lilac);transform-origin:0 50%`, A.track);
    const wB = Math.round(888 * .35);
    const fillB = S.mk('', `left:0;top:0;width:${wB}px;height:56px;border-radius:16px;background:${OK};box-shadow:0 0 24px rgba(117,208,121,.6);transform-origin:0 50%`, B.track);
    const third = S.mk('a third of a node', `left:${wB + 20}px;top:0;height:56px;display:flex;align-items:center;font:500 40px/1 ${mono};color:#E6F7E7;white-space:nowrap`, B.track);
    const cNode = cue('about');
    S.each(t => {
      const a = P(t, T.s4 + .15, .35), ga = P(t, cNode - .1, .9, ease.io2), b = P(t, cL4 - .15, .3), gb = P(t, cL4 - .1, cL4n + .3 - cL4, ease.o3), th = P(t, cL4n + .3, .3);
      [A.l, A.v, A.track].forEach(e => e.style.opacity = a.toFixed(3));
      fillA.style.transform = `scaleX(${ga.toFixed(3)})`; fillA.style.opacity = ga > .01 ? 1 : 0;
      [B.l, B.v, B.track].forEach(e => e.style.opacity = b.toFixed(3));
      fillB.style.transform = `scaleX(${gb.toFixed(3)})`; fillB.style.opacity = gb > .01 ? 1 : 0; third.style.opacity = th.toFixed(3);
      B.l.style.color = gb > .5 ? '#E6F7E7' : '#fff';
    });
  }

  // ================================================================ 5. THE VERDICT: the data, the database and the cache fit; do the arithmetic before you shard
  {
    const g = section('s5', `Orders fit<br>on ${acc('one machine')}`);
    const c = card(g, 'left:60px;top:650px;width:960px;height:600px');
    const ROWS = [['Orders data', '365 GB a year', cue('Orders data')], ['Database', 'about 5,500 a second', cue('database and')], ['Cache', 'a third of a node', cue('cache fit')], ['App servers', 'add more', cue('App servers')]];
    const rows = ROWS.map(([n, v, tc], i) => {
      const y = 30 + i * 96;
      const r = S.mk(`<span class="ck" style="width:56px;display:flex">${K.icon('check', 56, OK, 2.6)}</span><span class="nm" style="font:600 52px/1 ${sans};letter-spacing:-.025em;margin-left:16px">${n}</span><span class="vl" style="margin-left:auto;font:500 40px/1 ${mono};color:var(--ink-3)">${v}</span>`, `left:36px;top:${y}px;width:888px;height:82px;display:flex;align-items:center;padding:0 24px;border-radius:26px;border:2px solid rgba(255,255,255,.1)`, c);
      return { r, tc, ck: r.querySelector('.ck'), nm: r.querySelector('.nm') };
    });
    S.mk('', 'left:36px;top:420px;width:888px;height:3px;background:rgba(255,255,255,.1)', c);
    const foot = S.mk(`<div style="font:600 60px/1.1 ${sans};letter-spacing:-.03em">Do the arithmetic<br>${acc('before you shard.')}</div>`, 'left:36px;top:446px;width:888px', c);
    const cDo = cue('Do');
    S.each(t => {
      rows.forEach(({ r, tc, ck, nm }) => {
        const a = P(t, tc - .12, .3, ease.o3);
        r.style.borderColor = `rgba(117,208,121,${(.1 + .75 * a).toFixed(3)})`; r.style.background = `rgba(117,208,121,${(.12 * a).toFixed(3)})`;
        ck.style.opacity = a.toFixed(3); nm.style.color = a > .5 ? '#fff' : 'rgba(255,255,255,.4)';
        r.style.opacity = (.55 + .45 * P(t, T.s5 + .1, .3)).toFixed(3);
      });
      const f = P(t, cDo - .1, .35, ease.o4); foot.style.opacity = f.toFixed(3); foot.style.transform = `translateY(${((1 - f) * 18).toFixed(1)}px)`;
    });
  }

  // ================================================================ 6. end card: the full lesson
  {
    const g = S.mk('', 'inset:0'); S.vis(g, T.end, { d: .4, dy: 30, s: 1 });
    S.mk(`<div style="display:flex;justify-content:center">${wordmark(64)}</div>`, 'left:0;width:1080px;top:340px', g);
    const dom = S.mk(`<span id="d1">tech</span><span id="d2">.katta</span><span id="d3">.cc</span>`, `left:0;width:1080px;top:520px;text-align:center;white-space:nowrap;font:600 150px/1 ${sans};letter-spacing:-.04em`, g);
    // fit tech.katta.cc to 940 px
    { const probe = S.mk('tech.katta.cc', `visibility:hidden;white-space:nowrap;font:600 150px/1 ${sans};letter-spacing:-.04em`, g); const pw = probe.getBoundingClientRect().width; dom.style.fontSize = Math.floor(150 * 940 / pw) + 'px'; probe.remove(); }
    const parts = ['d1', 'd2', 'd3'].map(id => dom.querySelector('#' + id));
    const cs = [cue('tech'), cue('katta') - .15, cue('cc') - .1];
    S.mk(`<div style="display:flex;justify-content:center"><div style="width:360px;height:8px;border-radius:4px;background:var(--lilac)"></div></div>`, 'left:0;width:1080px;top:700px', g);
    S.mk(`<div style="font:500 40px/1 ${mono};letter-spacing:.08em;color:var(--lilac-edge)">THE FULL LESSON</div><div style="font:600 84px/1.05 ${sans};letter-spacing:-.035em;margin-top:26px">Numbers to know</div>`, 'left:0;width:1080px;top:790px;text-align:center', g);
    S.mk(`<span style="display:inline-flex;align-items:center;gap:14px;padding:14px 38px 16px;border-radius:999px;background:rgba(201,139,255,.16);border:2px solid var(--lilac);color:var(--lilac-edge);font:600 48px/1.1 ${sans}">${K.icon('link', 48, 'var(--lilac-edge)', 2)}link in bio</span>`, 'left:0;width:1080px;top:1050px;text-align:center', g);
    S.each(t => parts.forEach((p, i) => { const on = t >= cs[i], now = on && (i === 2 || t < cs[i + 1]); p.style.color = now ? 'var(--lilac)' : on ? '#fff' : 'rgba(255,255,255,.28)'; }));
  }

  // ---------------------------------------------------------------- the caption: the whole sentence on two lines, lit as spoken (none during the hook)
  const words = S.D.caps.flatMap(c => c.words);
  const sents = []; let cur = [];
  words.forEach((w, i) => {
    cur.push(w);
    const len = cur.reduce((a, x) => a + x.text.length + 1, 0), nx = words[i + 1];
    if (/[.?]$/.test(w.text) && !(nx && nx.glue) || (/,$/.test(w.text) && len >= 28 && nx)) { sents.push(cur); cur = []; }
  });
  if (cur.length) sents.push(cur);
  const capEl = S.mk('', `left:60px;top:1290px;width:960px;height:180px;display:flex;align-items:center;justify-content:center;text-align:center;font:700 58px/1.2 ${sans};letter-spacing:-.015em`);
  let lastS = -1, spans = [];
  S.each(t => {
    if (COVER) { capEl.style.display = 'none'; return; }
    let si = -1; for (let i = 0; i < sents.length; i++) if (t >= sents[i][0].start - .08) si = i;
    if (si < 0 || sents[si][0].start < T.s1 - .2) { capEl.style.opacity = 0; return; }
    if (si !== lastS) {
      capEl.innerHTML = `<div style="text-wrap:balance">${sents[si].map((w, i) => (i && !w.glue ? ' ' : '') + `<b style="font-weight:700">${w.text}</b>`).join('')}</div>`;
      let fs = 58; capEl.style.fontSize = fs + 'px'; while (capEl.firstChild.offsetHeight > 150 && fs > 44) { fs -= 2; capEl.style.fontSize = fs + 'px'; }
      spans = [...capEl.querySelectorAll('b')]; lastS = si;
    }
    const sw = sents[si];
    spans.forEach((s, i) => { const on = t >= sw[i].start - .02, now = on && (i + 1 >= sw.length || t < sw[i + 1].start - .02); s.style.color = now ? 'var(--lilac)' : on ? '#fff' : 'rgba(255,255,255,.34)'; });
    capEl.style.opacity = clamp((t - (sw[0].start - .08)) / .12).toFixed(3);
  });
};

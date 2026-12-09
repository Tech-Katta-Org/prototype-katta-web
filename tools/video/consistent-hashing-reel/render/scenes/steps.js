/* Consistent hashing reel, step format: a progress header with a running number, a big two-line headline per section,
   one recognisable mock-up per step (cache nodes, twenty hash values, a bar against the database's limit, a hash ring),
   and a two-line sentence caption lit as it is spoken. Every time is a word cue from audio/reel.words.json (spoken
   forms are shown as digits by prep_data.js: 80%, 5 pm, 40 million, 32 million, 40,000, 20,000, 8 million, 10,000,
   tech.katta.cc; a cue is written the way it is shown, e.g. cue('40,000')). All numbers are our own estimates. */
SCENES.steps = S => {
  const { P, ease, lerp, clamp } = S;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);
  const COVER = new URLSearchParams(location.search).has('cover');
  const mono = 'var(--mono)', sans = 'var(--sans)';
  const ACC = 'var(--lilac)', ALERT = 'var(--alert)', OK = 'var(--ok)';
  const PEACH = '#FFA24D', PEACH_EDGE = '#FFD7B0';           // a cache node is peach in the site's legend (KIND_PASTEL)
  S.ownCaptions = true;
  if (COVER) S.main.style.transform = 'translateY(120px)';   // the hook sits in the middle of the profile grid's crop

  // ---------------------------------------------------------------- the sections, each from a word cue
  const T = {
    hook: 0, setup: cue('5pm') - .3, s1: cue('With') - .25, s2: cue("That's") - .25,
    fix: cue('On') - .2, tip: cue('Before') - .25, end: cue('The full') - .25, total: S.TOTAL + 1,
  };
  const ORDER = ['hook', 'setup', 's1', 's2', 'fix', 'tip', 'end'];
  const next = k => T[ORDER[ORDER.indexOf(k) + 1] || 'total'];

  const section = (k, headline) => {
    const g = S.mk('', 'inset:0');
    const h = S.mk(`<div style="font:600 96px/1.04 ${sans};letter-spacing:-.035em">${headline}</div>`, 'left:60px;top:372px;width:960px', g);
    const line = h.firstChild; let fs = 96; while (line.scrollWidth > 960 && fs > 60) { fs -= 2; line.style.fontSize = fs + 'px'; }
    S.vis(g, k === 'hook' ? -1 : T[k], { out: next(k) - .12, od: .22, d: .4, dy: 40, oy: -30, s: 1 });
    return g;
  };
  const card = (g, style, html = '') => S.mk(html, `background:var(--card);border-radius:36px;border:1px solid rgba(237,234,245,.08);box-shadow:var(--shadow-lg);${style}`, g);
  const acc = s => `<span style="color:${ACC}">${s}</span>`;
  const commas = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const wordmark = (size = 56) => `<div style="display:flex;align-items:center;gap:${size * .35}px"><div style="width:${size}px;height:${size}px;border-radius:${size * .3}px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 ${size}px/1 ${sans};letter-spacing:-.03em">Tech Katta</span></div>`;
  // a cache node tile: peach (an existing node) or lilac, dashed (the new node E)
  const tile = (letter, sub, o = {}) => {
    const c = o.neu ? [ACC, 'var(--lilac-edge)', 'rgba(201,139,255,.14)'] : [PEACH, PEACH_EDGE, 'rgba(255,162,77,.14)'];
    return `<div style="flex:1;height:${o.h || 190}px;border-radius:28px;background:${c[2]};border:3px ${o.neu ? 'dashed' : 'solid'} ${c[0]};color:${c[1]};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px"><div style="font:600 ${o.fs || 64}px/1 ${sans};letter-spacing:-.02em">${letter}</div>${sub ? `<div style="font:500 40px/1 ${mono};color:var(--ink-2)">${sub}</div>` : ''}</div>`;
  };

  // ---------------------------------------------------------------- the progress header (persistent)
  const STEPS = ['s1', 's2'];
  const LABEL = { hook: 'CONSISTENT HASHING', setup: 'THE SETUP', fix: 'THE FIX', tip: 'IN THE INTERVIEW' };
  const head = S.mk(`<div style="display:flex;justify-content:space-between;align-items:baseline"><span id="lab" style="font:500 40px/1 ${mono};letter-spacing:.06em;color:var(--ink-2)"></span><span><span id="num" style="font:600 40px/1 ${mono}"></span><span id="unit" style="font:500 40px/1 ${mono};color:var(--ink-3)"></span></span></div>
    <div style="display:flex;gap:14px;margin-top:22px">${STEPS.map(() => '<div style="flex:1;height:14px;border-radius:7px;background:rgba(255,255,255,.1);overflow:hidden"><div class="fill" style="height:100%;width:0;border-radius:7px"></div></div>').join('')}</div>`, 'left:60px;top:262px;width:960px');
  const lab = head.querySelector('#lab'), num = head.querySelector('#num'), unit = head.querySelector('#unit'), segs = [...head.querySelectorAll('.fill')];
  const cK40 = cue('40million'), cK32 = cue('32million'), cM40 = cue('40,000'), cK8 = cue('8million'), cM10 = cue('10,000');
  let lastLab = '', lastUnit = '';
  S.each(t => {
    const k = [...ORDER].reverse().find(x => t >= T[x]) || 'hook', si = STEPS.indexOf(k);
    const txt = si >= 0 ? `STEP 0${si + 1} OF 02` : LABEL[k] || '';
    if (txt !== lastLab) { lab.textContent = txt; lastLab = txt; }
    lab.style.color = si >= 0 ? 'var(--lilac-edge)' : k === 'fix' ? OK : 'var(--ink-2)';
    head.style.opacity = (1 - P(t, T.end - .15, .2)).toFixed(3);
    segs.forEach((s, i) => {
      const t0 = T[STEPS[i]], f = P(t, t0, Math.max(.05, Math.min(1.1, next(STEPS[i]) - t0 - .2)), ease.io2);
      s.style.width = (t >= T.fix ? 100 : f * 100) + '%';
      s.style.background = t >= T.fix && t < T.tip ? OK : t < T.fix && i === 1 && t >= cM40 ? ALERT : ACC;
    });
    // the running number: keys at 5 pm (40 M), keys moved (to 32 M, red), misses a second (to 40,000, red), then the ring: 8 M keys, 10,000 misses a second (green)
    let v = null, col = 'var(--ink)', u = '', shown = null;
    if (k === 'setup' && t >= cK40 - .4) { v = 40 * P(t, cK40 - .4, .8, ease.o2); u = ' M keys'; shown = Math.round(v); }
    else if (k === 's1' && t >= cK32 - .3) { v = 32 * P(t, cK32 - .3, 1.0, ease.o2); u = ' M keys moved'; col = ALERT; shown = Math.round(v); }
    else if (k === 's2' && t >= cM40 - .05) { v = 40000 * P(t, cM40 - .05, .9, ease.o2); u = ' misses/s'; col = ALERT; shown = commas(v); }
    else if (k === 'fix' && t >= cK8 - .1 && t < cM10 - .1) { v = 8 * P(t, cK8 - .1, .5, ease.o2); u = ' M keys moved'; col = OK; shown = Math.round(v); }
    else if (k === 'fix' && t >= cM10 - .1) { v = 10000 * P(t, cM10 - .1, .5, ease.o2); u = ' misses/s'; col = OK; shown = commas(v); }
    num.textContent = v === null ? '' : shown; num.style.color = col;
    if (u !== lastUnit) { unit.textContent = u; lastUnit = u; }
  });

  // ================================================================ 0. hook (frame 1 already shows it)
  {
    const g = S.mk('', 'inset:0');
    const glow = S.mk('', 'left:-60px;top:380px;width:1200px;height:1000px', g);
    const inner = S.mk('', 'inset:0', g); inner.style.transformOrigin = '540px 700px';
    S.mk(`<div style="font:600 100px/1.04 ${sans};letter-spacing:-.035em">Add one cache node,<br>and ${acc('80%')} of<br>your keys move.</div>`, 'left:80px;top:372px;width:940px', inner);
    const c = card(inner, 'left:80px;top:790px;width:920px;height:430px;padding:36px 48px', `
      <div style="font:500 40px/1 ${mono};color:var(--ink-3);margin-bottom:26px">Uber Eats cache · Virginia</div>
      <div style="display:flex;gap:16px">${['A', 'B', 'C', 'D'].map(l => tile(l, '', { h: 130, fs: 56 })).join('')}<div id="e">${tile('E', '', { neu: true, h: 130, fs: 56 })}</div></div>
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:40px"><span style="font:500 40px/1 ${mono};color:var(--ink-3)">keys that move</span><span id="pc" style="font:600 56px/1 ${sans};color:${ALERT}">0%</span></div>
      <div style="height:22px;border-radius:11px;background:rgba(255,255,255,.08);margin-top:20px;overflow:hidden"><div id="bar" style="height:100%;width:0;border-radius:11px;background:${ALERT}"></div></div>`);
    const eT = c.querySelector('#e'), eTile = eT.firstChild, pc = c.querySelector('#pc'), bar = c.querySelector('#bar');
    eT.style.flex = '1'; eT.style.display = 'flex';
    S.mk(wordmark(56), 'left:80px;top:1290px', inner).style.opacity = .95;
    S.mk('Our own estimates, not Uber’s.', `left:80px;top:1378px;font:500 40px/1 ${mono};color:var(--ink-3)`, inner);
    S.each(t => {
      const o = 1 - P(t, T.setup - .12, .22, ease.io2);
      g.style.opacity = o.toFixed(3); g.style.visibility = o < .004 ? 'hidden' : 'visible';
      inner.style.transform = `scale(${(1.04 - .04 * P(t, 0, 3.0, ease.io2)).toFixed(4)})`;
      glow.style.background = `radial-gradient(closest-side, rgba(201,139,255,${(.30 + .10 * Math.sin(t * 2.6)).toFixed(3)}), transparent 72%)`;
      bar.style.width = (80 + 1.5 * Math.sin(t * 3)) + '%'; pc.textContent = '80%';
      eTile.style.boxShadow = `0 0 ${(18 + 14 * Math.sin(t * 5)).toFixed(1)}px rgba(201,139,255,.55)`;
    });
  }

  // ================================================================ 1. the setup: 5 pm, four Redis nodes, 40 million keys
  {
    const g = section('setup', `Four nodes,<br>${acc('40 million keys')}`);
    const c = card(g, 'left:60px;top:650px;width:960px;height:590px;padding:36px 48px', `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span style="display:inline-flex;align-items:center;gap:12px;padding:8px 22px;border-radius:999px;background:rgba(255,255,255,.07);font:500 40px/1.1 ${mono};color:var(--ink)">${K.icon('clock', 40, 'var(--ink-2)')}5 pm</span>
        <span style="display:inline-flex;align-items:center;gap:10px;padding:8px 22px;border-radius:999px;background:rgba(61,181,255,.14);font:500 40px/1.1 ${mono};color:var(--sky-edge)">${K.icon('pin', 40, 'var(--sky-edge)')}Virginia</span></div>
      <div id="tiles" style="display:flex;gap:24px;margin-top:40px">${['A', 'B', 'C', 'D'].map(l => `<div class="t" style="flex:1;display:flex">${tile(l, '10 M', { h: 200 })}</div>`).join('')}</div>
      <div id="promo" style="margin-top:46px;font:500 44px/1.2 ${mono};color:var(--ink-2)">promo at 6 pm → add node <span style="color:var(--lilac-edge)">E</span></div>
      <div style="margin-top:30px;font:500 40px/1.2 ${mono};color:var(--ink-3)">Our own estimates, not Uber’s.</div>`);
    const ts = [...c.querySelectorAll('.t')], promo = c.querySelector('#promo');
    S.each(t => {
      ts.forEach((el, i) => { const a = P(t, T.setup + .25 + i * .2, .3, ease.o4); el.style.opacity = a; el.style.transform = `translateY(${(1 - a) * 26}px) scale(${lerp(.92, 1, a)})`; });
      promo.style.opacity = P(t, cue('hold') + .1, .3);
    });
  }

  // ================================================================ 2. STEP 01: hash % N, a fifth node moves 80%
  {
    const g = section('s1', `A fifth node<br>moves ${acc('80%')}`);
    const c = card(g, 'left:60px;top:650px;width:960px;height:520px;padding:36px 48px', `
      <div style="font:500 52px/1 ${mono};color:var(--ink-2);margin-bottom:34px">hash(key) % <span id="n" style="color:#fff;font-weight:700">4</span></div>
      <div id="grid" style="display:grid;grid-template-columns:repeat(10,1fr);gap:8px 8px">${Array.from({ length: 20 }, (_, i) => `<div class="cell" style="height:84px;border-radius:18px;border:2px solid rgba(255,255,255,.4);display:flex;align-items:center;justify-content:center;font:600 40px/1 ${mono};color:#fff">${i}</div>`).join('')}</div>
      <div id="res" style="margin-top:34px"><div style="font:600 56px/1.1 ${sans};letter-spacing:-.02em;color:${ALERT}">16 of 20 keys move</div><div style="font:500 40px/1.2 ${mono};color:var(--ink-3);margin-top:14px">4 stay · 80% of 40 M = 32 M</div></div>`);
    const nEl = c.querySelector('#n'), cells = [...c.querySelectorAll('.cell')], res = c.querySelector('#res'), cFifth = cue('fifth');
    S.each(t => {
      const sw = t >= cFifth;
      nEl.textContent = sw ? '5' : '4'; nEl.style.color = sw ? 'var(--lilac)' : '#fff';
      cells.forEach((el, i) => {
        const on = sw && i >= 4 && t >= cFifth + .35 + (i - 4) * .045;
        el.style.borderColor = on ? ALERT : i < 4 && t >= cFifth + .35 ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,.3)';
        el.style.background = on ? 'rgba(255,138,138,.2)' : 'transparent';
        el.style.color = on ? '#FFD0D0' : i >= 4 || t < cFifth + .35 ? 'rgba(255,255,255,.85)' : '#fff';
      });
      res.style.opacity = P(t, cK32 - .3, .3);
    });
  }

  // ================================================================ 3. STEP 02: 40,000 misses a second against a database that takes 20,000
  {
    const g = section('s2', `${acc('40,000')} misses<br>a second`);
    const BW = 864, LIM = BW / 2;
    const c = card(g, 'left:60px;top:650px;width:960px;height:560px');
    const row = (y, name, val, col) => S.mk(`<div style="display:flex;justify-content:space-between;align-items:baseline;font:600 46px/1 ${sans};letter-spacing:-.02em"><span>${name}</span><span style="font:600 44px/1 ${mono};color:${col}">${val}</span></div><div style="height:64px;border-radius:18px;background:rgba(255,255,255,.07);margin-top:22px;position:relative;overflow:hidden"><div class="f" style="position:absolute;left:0;top:0;height:100%;width:0"></div></div>`, `left:48px;top:${y}px;width:${BW}px`, c);
    const r1 = row(44, 'After hash % N', '40,000 /s', ALERT), r2 = row(246, 'Database can take', '20,000 /s', 'var(--ink-2)');
    const f1 = r1.querySelector('.f'), f2 = r2.querySelector('.f');
    f1.style.background = `linear-gradient(90deg,rgba(255,138,138,.55) ${LIM}px,${ALERT} ${LIM}px)`; f2.style.background = 'rgba(217,213,230,.55)';
    S.mk(`<div style="position:absolute;left:0;top:0;width:0;height:100%;border-left:4px dashed rgba(255,255,255,.7)"></div>`, `left:${48 + LIM}px;top:100px;height:236px;width:4px`, c);
    const lim = c.lastElementChild;
    const over = S.mk(`<div style="font:600 56px/1.1 ${sans};letter-spacing:-.02em;color:${ALERT}">2× what it can take</div><div style="font:500 40px/1.2 ${mono};color:var(--ink-3);margin-top:14px">reads queue, retries add load</div>`, 'left:48px;top:408px;width:864px', c);
    const cDb = cue('database'), cTw = cue('20,000');
    S.each(t => {
      f1.style.width = (BW * P(t, cM40 - .05, .9, ease.o3)) + 'px';
      const a = P(t, cDb - .2, .4); r2.style.opacity = a; f2.style.width = (LIM * P(t, cTw - .1, .6, ease.o3)) + 'px';
      lim.style.opacity = P(t, cDb, .4); over.style.opacity = P(t, cTw + .35, .3);
    });
  }

  // ================================================================ 4. THE FIX: a hash ring, only the new node's arc moves
  {
    const g = section('fix', `On a ${acc('ring')}, only<br>one arc moves`);
    const c = card(g, 'left:60px;top:650px;width:960px;height:560px');
    const CX = 270, CY = 292, R = 190, RD = 132, NR = 36, NS = 'http://www.w3.org/2000/svg';
    const pt = (a, r) => [CX + r * Math.cos(a * Math.PI / 180), CY + r * Math.sin(a * Math.PI / 180)];
    // A to D evenly spaced, E 72 degrees (a fifth of the ring) clockwise of D, so its arc, D to E, holds a fifth of the keys
    const NODES = [['A', 290], ['B', 16.7], ['C', 103.3], ['D', 190]], E_AT = 262, ARC0 = 190;
    const [ax, ay] = pt(ARC0, R), [bx, by] = pt(E_AT, R);
    const svg = S.mk(`<svg width="540" height="560" viewBox="0 0 540 560" style="position:absolute;left:0;top:0;overflow:visible">
      <circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="8"/>
      <path id="arc" d="M${ax.toFixed(1)} ${ay.toFixed(1)}A${R} ${R} 0 0 1 ${bx.toFixed(1)} ${by.toFixed(1)}" fill="none" stroke="var(--lilac)" stroke-width="16" stroke-linecap="round" pathLength="1" stroke-dasharray="0 1"/></svg>`, 'inset:0', c);
    const arc = svg.querySelector('#arc');
    const dots = Array.from({ length: 20 }, (_, i) => { const a = 9 + 18 * i, [x, y] = pt(a, RD), moves = a > ARC0 && a <= E_AT; return { el: S.mk('', `left:${x - 11}px;top:${y - 11}px;width:22px;height:22px;border-radius:50%;background:rgba(255,255,255,.5)`, c), moves, a }; });
    const nodeEl = (l, a, neu) => { const [x, y] = pt(a, R); return S.mk(`<div style="width:${NR * 2}px;height:${NR * 2}px;border-radius:50%;background:${neu ? '#2A2038' : '#2B2127'};border:3px solid ${neu ? ACC : PEACH};color:${neu ? 'var(--lilac-edge)' : PEACH_EDGE};display:flex;align-items:center;justify-content:center;font:700 44px/1 ${sans}">${l}</div>`, `left:${x - NR}px;top:${y - NR}px;width:${NR * 2}px;height:${NR * 2}px`, c); };
    NODES.forEach(([l, a]) => nodeEl(l, a, false));
    const eN = nodeEl('E', E_AT, true);
    const mid = S.mk(`<div style="font:600 64px/1 ${sans};letter-spacing:-.03em;color:var(--lilac-edge)">1/5</div><div style="font:500 40px/1.1 ${mono};color:var(--ink-3);margin-top:10px">of keys</div>`, `left:${CX - 110}px;top:${CY - 50}px;width:220px;text-align:center`, c);
    const stat = (y, big, small, col) => S.mk(`<div style="font:600 92px/1 ${sans};letter-spacing:-.04em;color:${col}">${big}</div><div style="font:500 40px/1.2 ${mono};color:var(--ink-3);margin-top:12px">${small}</div>`, `left:540px;top:${y}px;width:390px`, c);
    const s1 = stat(60, '8 M', 'keys move', '#fff'), s2 = stat(222, '10,000', 'misses a second', OK);
    const s3 = S.mk(`<span style="display:inline-flex;align-items:center;gap:14px;padding:10px 28px 12px;border-radius:999px;background:rgba(117,208,121,.14);border:2px solid ${OK};color:#E6F7E7;font:600 52px/1.1 ${sans}">${K.icon('check', 52, OK, 2.6)}It fits</span><div style="font:500 40px/1.2 ${mono};color:var(--ink-3);margin-top:14px">limit 20,000</div>`, 'left:540px;top:392px;width:400px', c);
    const cNew = cue('new'), cArc = cue('arc'), cMoves = cue('moves', 1), cFits = cue('fits');
    S.each(t => {
      const ea = P(t, cNew - .1, .35, ease.o4); eN.style.opacity = ea; eN.style.transform = `scale(${lerp(.4, 1, ea)})`;
      eN.style.boxShadow = ea > .99 ? `0 0 ${(14 + 10 * Math.sin(t * 5)).toFixed(1)}px rgba(201,139,255,.6)` : 'none';
      arc.setAttribute('stroke-dasharray', `${P(t, cArc - .1, .5, ease.o3).toFixed(3)} 1`);
      const dm = P(t, cMoves - .05, .3);
      dots.forEach(d => { d.el.style.background = d.moves && dm > 0 ? `rgb(${Math.round(lerp(150, 201, dm))},${Math.round(lerp(150, 139, dm))},${Math.round(lerp(150, 255, dm))})` : t >= cMoves && !d.moves ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.5)'; if (d.moves) d.el.style.transform = `scale(${(1 + .35 * dm).toFixed(3)})`; });
      mid.style.opacity = P(t, cArc, .3);
      s1.style.opacity = P(t, cK8 - .2, .3); s2.style.opacity = P(t, cM10 - .2, .3); s3.style.opacity = P(t, cFits - .15, .3);
      s3.style.transform = `scale(${lerp(.9, 1, P(t, cFits - .15, .3, ease.o4))})`;
    });
  }

  // ================================================================ 5. in the interview: two questions before any resize
  {
    const g = section('tip', `Before any resize,<br>ask ${acc('two things')}`);
    const c = card(g, 'left:60px;top:650px;width:960px;height:520px;padding:40px 48px;border:2px solid var(--lilac);box-shadow:0 0 0 1px rgba(201,139,255,.25),0 0 60px -14px rgba(201,139,255,.45)', `
      <div id="q1" style="display:flex;align-items:center;gap:22px;font:600 52px/1.15 ${sans};letter-spacing:-.02em"><span style="font:600 44px/1 ${mono};color:var(--lilac-edge)">1</span>How many keys move?</div>
      <div id="q2" style="display:flex;align-items:center;gap:22px;margin-top:34px;font:600 52px/1.15 ${sans};letter-spacing:-.02em"><span style="font:600 44px/1 ${mono};color:var(--lilac-edge)">2</span><span>Can the database<br>take their misses?</span></div>
      <div id="ans" style="margin-top:38px;padding-top:30px;border-top:2px solid rgba(255,255,255,.1);font:500 44px/1.5 ${mono}">
        <div><span style="color:var(--ink-2)">hash % N</span> <span style="color:${ALERT}">80% · no ${K.icon('cross', 40, ALERT, 2.6)}</span></div>
        <div><span style="color:var(--ink-2)">ring</span> <span style="color:${OK}">a fifth · yes ${K.icon('check', 40, OK, 2.6)}</span></div></div>`);
    const q1 = c.querySelector('#q1'), q2 = c.querySelector('#q2'), ans = c.querySelector('#ans');
    const cMany = cue('how'), cCan = cue('can'), cDb2 = cue('database', 1);
    S.each(t => {
      // both questions are there, dimmed, as the sentence starts; each lights up on its words
      q1.style.opacity = (lerp(P(t, T.tip + .3, .3) * .3, 1, P(t, cMany - .15, .3))).toFixed(3); q2.style.opacity = (lerp(P(t, T.tip + .6, .3) * .3, 1, P(t, cCan - .15, .3))).toFixed(3);
      ans.style.opacity = P(t, cDb2 - .1, .35);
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
    S.mk(`<div style="font:500 40px/1 ${mono};letter-spacing:.08em;color:var(--lilac-edge)">THE FULL LESSON</div><div style="font:600 84px/1.05 ${sans};letter-spacing:-.035em;margin-top:26px">Consistent hashing</div>`, 'left:0;width:1080px;top:790px;text-align:center', g);
    S.mk(`<span style="display:inline-flex;align-items:center;gap:14px;padding:14px 38px 16px;border-radius:999px;background:rgba(201,139,255,.16);border:2px solid var(--lilac);color:var(--lilac-edge);font:600 48px/1.1 ${sans}">${K.icon('link', 48, 'var(--lilac-edge)', 2)}link in bio</span>`, 'left:0;width:1080px;top:1050px;text-align:center', g);
    S.each(t => parts.forEach((p, i) => { const on = t >= cs[i], now = on && (i === 2 || t < cs[i + 1]); p.style.color = now ? 'var(--lilac)' : on ? '#fff' : 'rgba(255,255,255,.28)'; }));
  }

  // ---------------------------------------------------------------- the caption: the whole sentence on two lines, lit as spoken (none during the hook)
  const words = S.D.caps.flatMap(c => c.words);
  const sents = []; let cur = [];
  words.forEach((w, i) => {
    cur.push(w);
    const len = cur.reduce((a, x) => a + x.text.length + 1, 0), nx = words[i + 1];
    if (/[.?]$/.test(w.text) && !(nx && nx.glue) || (/[,:]$/.test(w.text) && len >= 28 && nx)) { sents.push(cur); cur = []; }
  });
  if (cur.length) sents.push(cur);
  const capEl = S.mk('', `left:60px;top:1290px;width:960px;height:180px;display:flex;align-items:center;justify-content:center;text-align:center;font:700 58px/1.2 ${sans};letter-spacing:-.015em`);
  let lastS = -1, spans = [];
  S.each(t => {
    if (COVER) { capEl.style.display = 'none'; return; }
    let si = -1; for (let i = 0; i < sents.length; i++) if (t >= sents[i][0].start - .08) si = i;
    if (si < 0 || sents[si][0].start < T.setup - .2) { capEl.style.opacity = 0; return; }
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

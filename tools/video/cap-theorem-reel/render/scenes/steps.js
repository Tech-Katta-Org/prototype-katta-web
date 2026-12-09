/* The CAP theorem reel in the step format: a progress bar on top, a big headline per step, one recognisable mock-up per
   step, and a two-line sentence caption lit as it is spoken. Every time is a word cue from audio/reel.words.json.
   Colours: lilac is the accent; red only for the cut link and the double sale; green only for the fix and what stays right. */
SCENES.steps = S => {
  const { P, ease, lerp, clamp } = S;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);
  const COVER = new URLSearchParams(location.search).has('cover');
  const mono = 'var(--mono)', sans = 'var(--sans)';
  const ACC = 'var(--lilac)', ALERT = 'var(--alert)', OK = 'var(--ok)';
  S.ownCaptions = true;
  if (COVER) S.main.style.transform = 'translateY(70px)';   // the cover's profile-grid crop starts lower: bring the header into it

  // ---------------------------------------------------------------- the sections, each from a word cue
  const T = {
    hook: 0, link: cue('At seven') - .25, writes: cue('Priya buys') - .25, refuse: cue('Refuse Frankfurt') - .25,
    accept: cue('Accept both') - .25, fix: cue('Choose per') - .25, tip: cue('In a system') - .25, end: cue('The full') - .25, total: S.TOTAL + 1,
  };
  const ORDER = ['hook', 'link', 'writes', 'refuse', 'accept', 'fix', 'tip', 'end'];
  const next = k => T[ORDER[ORDER.indexOf(k) + 1] || 'total'];

  // a section: its own layer, faded and lifted in at its cue and out just before the next one
  const section = (k, headline) => {
    const g = S.mk('', 'inset:0');
    const h = S.mk(`<div style="font:600 96px/1.04 ${sans};letter-spacing:-.035em">${headline}</div>`, 'left:60px;top:372px;width:960px', g);
    const line = h.firstChild; let fs = 96; while (line.scrollWidth > 960 && fs > 60) { fs -= 2; line.style.fontSize = fs + 'px'; }
    const first = k === 'hook';
    S.vis(g, first ? -1 : T[k], { out: next(k) - .12, od: .22, d: .4, dy: 40, oy: -30, s: 1 });
    return g;
  };
  const card = (g, style, html = '') => S.mk(html, `background:var(--card);border-radius:36px;border:1px solid rgba(237,234,245,.08);box-shadow:var(--shadow-lg);${style}`, g);
  const chip = (txt, col = ACC, bg = 'rgba(201,139,255,.16)') => `<span style="display:inline-flex;align-items:center;gap:12px;padding:10px 26px 12px;border-radius:999px;background:${bg};color:${col};font:500 40px/1.1 ${mono}">${txt}</span>`;
  const acc = s => `<span style="color:${ACC}">${s}</span>`;
  const wordmark = size => `<div style="display:flex;align-items:center;gap:20px"><div style="width:${size}px;height:${size}px;border-radius:${size * .31}px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 ${size * .875}px/1 ${sans};letter-spacing:-.03em">Tech Katta</span></div>`;

  // ---------------------------------------------------------------- the progress header (persistent)
  const STEP_KEYS = ['link', 'writes', 'refuse', 'accept'];
  const LABEL = { hook: 'CAP · SYSTEM DESIGN', fix: 'THE FIX', tip: 'INTERVIEW TIP', end: 'SAVE THIS' };
  const head = S.mk(`<div style="display:flex;justify-content:space-between;align-items:baseline"><span id="lab" style="font:500 40px/1 ${mono};letter-spacing:.06em;color:var(--ink-2)"></span><span id="ms" style="font:600 40px/1 ${mono};color:var(--ink-3)"></span></div>
    <div style="display:flex;gap:14px;margin-top:22px">${STEP_KEYS.map(() => '<div style="flex:1;height:14px;border-radius:7px;background:rgba(255,255,255,.1);overflow:hidden"><div class="fill" style="height:100%;width:0;border-radius:7px"></div></div>').join('')}</div>`, 'left:60px;top:262px;width:960px');
  const lab = head.querySelector('#lab'), num = head.querySelector('#ms'), segs = [...head.querySelectorAll('.fill')];
  let lastLab = '', lastNum = '';
  S.each(t => {
    const k = [...ORDER].reverse().find(x => t >= T[x]) || 'hook', si = STEP_KEYS.indexOf(k);
    const txt = si >= 0 ? `STEP 0${si + 1} OF 04` : LABEL[k];
    if (txt !== lastLab) { lab.textContent = txt; lastLab = txt; }
    lab.style.color = si >= 0 ? 'var(--lilac-edge)' : 'var(--ink-2)';
    // each step's segment fills while it is on screen; from the fix on all four are complete (green)
    const fixed = t >= T.fix;
    segs.forEach((s, i) => {
      const t0 = T[STEP_KEYS[i]], f = P(t, t0, Math.max(.05, Math.min(1.1, next(STEP_KEYS[i]) - t0 - .2)), ease.io2);
      s.style.width = (fixed ? 100 : f * 100) + '%';
      s.style.background = fixed ? OK : ACC;
    });
    // the running number: the risotto count
    const n = k === 'link' || k === 'writes' ? ['1 LEFT', 'var(--ink-2)'] : k === 'refuse' || k === 'fix' ? ['1 SOLD', OK] : k === 'accept' ? ['SOLD 2 OF 1', ALERT] : ['', 'var(--ink-3)'];
    if (n[0] !== lastNum) { num.textContent = n[0]; lastNum = n[0]; }
    num.style.color = n[1];
  });

  // ================================================================ 0. hook (frame 1 already shows it): two regions, one link
  {
    const g = section('hook', `When two data<br>centres can't talk,<br>your database must<br>${acc('say no, or be wrong.')}`);
    const c = card(g, 'left:60px;top:860px;width:960px;height:300px');
    const box = (x, name) => S.mk(`<div style="display:flex;align-items:center;gap:10px;margin-bottom:14px">${K.icon('db', 44, 'var(--lilac-edge)')}<span style="font:600 42px/1 ${sans}">${name}</span></div>
      <div style="font:500 44px/1 ${mono};color:var(--ink-2)">stock: 1</div>`, `left:${x}px;top:50px;width:300px;height:200px;padding:36px 28px;background:var(--sunken);border-radius:28px;border:1px solid rgba(201,139,255,.3)`, c);
    box(36, 'Virginia'); box(624, 'Frankfurt');
    const line = S.mk('', 'left:348px;top:146px;width:264px;height:8px;border-radius:4px;background:var(--lilac)', c);
    const pk = S.mk('', 'left:0;top:131px;width:38px;height:38px;border-radius:50%;background:var(--lilac-edge);box-shadow:0 0 30px var(--lilac)', c);
    S.each(t => { const k = (t * .7) % 1, x = k < .5 ? k * 2 : 2 - k * 2; pk.style.left = (330 + 264 * ease.io2(x)) + 'px'; line.style.opacity = (.55 + .3 * Math.sin(t * 5)).toFixed(2); });
    S.mk(wordmark(56), 'left:60px;top:1196px;width:600px', g);
  }

  // ================================================================ 1. the link drops: a two-region map
  {
    const g = section('link', `The ${acc('link')} between<br>regions drops`);
    const cCut = cue('lose') - .05;
    const c = card(g, 'left:60px;top:640px;width:960px;height:520px');
    S.mk(`<div style="text-align:center">${chip('19:30', 'var(--lilac-edge)')}</div>`, 'left:0;top:40px;width:960px', c);
    const box = (x, name, sub) => S.mk(`<div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">${K.icon('db', 44, 'var(--lilac-edge)')}<span style="font:600 42px/1 ${sans}">${name}</span></div>
      <div style="font:500 40px/1 ${mono};color:var(--ink-3);margin-bottom:22px">${sub}</div><div style="font:500 44px/1 ${mono};color:var(--ink-2)">stock: 1</div>`, `left:${x}px;top:150px;width:300px;height:250px;padding:34px 28px;background:var(--sunken);border-radius:28px;border:1px solid rgba(201,139,255,.3)`, c);
    box(36, 'Virginia', 'US East'); box(624, 'Frankfurt', 'Europe');
    const mid = 150 + 125;   // the link's y
    const pieces = [[348, 80], [532, 80]].map(([x, w]) => S.mk('', `left:${x}px;top:${mid - 4}px;width:${w}px;height:8px;border-radius:4px;background:var(--lilac)`, c));
    const gapPiece = S.mk('', `left:428px;top:${mid - 4}px;width:104px;height:8px;background:var(--lilac)`, c);
    const pk = S.mk('', `left:0;top:${mid - 19}px;width:38px;height:38px;border-radius:50%;background:var(--lilac-edge);box-shadow:0 0 30px var(--lilac)`, c);
    const x = S.mk(`<div style="width:104px;height:104px;border-radius:50%;background:rgba(255,138,138,.18);border:3px solid var(--alert);display:flex;align-items:center;justify-content:center">${K.icon('cross', 60, ALERT, 2.4)}</div>`, `left:428px;top:${mid - 52}px`, c);
    const lbl = S.mk('', `left:336px;top:${mid + 70}px;width:288px;text-align:center;font:500 40px/1 ${mono}`, c);
    S.mk(`<div style="font:500 40px/1.3 ${mono};color:var(--ink-3);text-align:center">messages between them are lost</div>`, 'left:0;top:440px;width:960px', c);
    S.each(t => {
      const cut = P(t, cCut, .25, ease.o4), colour = cut > .01 ? ALERT : 'var(--lilac)';
      pieces.forEach(p => p.style.background = colour);
      gapPiece.style.opacity = 1 - cut;
      const k = (t - T.link) * .8 % 1, px = k < .5 ? k * 2 : 2 - k * 2;
      pk.style.left = (329 + 264 * ease.io2(px)) + 'px'; pk.style.opacity = t < cCut ? 1 : 0;
      x.style.opacity = cut; x.style.transform = `scale(${lerp(1.6, 1, cut)}) rotate(${((1 - cut) * -20).toFixed(1)}deg)`;
      lbl.textContent = t < cCut ? '~80 ms' : 'link lost'; lbl.style.color = t < cCut ? 'var(--ink-3)' : ALERT;
    });
  }

  // ================================================================ 2. two writes, one portion: both cards go 1 -> 0
  {
    const g = section('writes', `${acc('Two writes')},<br>one portion`);
    const row = (top, ic, name, sub, at) => {
      const el = card(g, `left:60px;top:${top}px;width:960px;height:230px;padding:36px 44px;display:flex;align-items:center;justify-content:space-between`, `
        <div style="display:flex;align-items:center;gap:26px"><div style="width:96px;height:96px;border-radius:28px;background:rgba(201,139,255,.16);display:flex;align-items:center;justify-content:center">${K.icon(ic, 56, 'var(--lilac-edge)')}</div>
          <div><div style="font:600 46px/1.1 ${sans};letter-spacing:-.02em;margin-bottom:10px">${name}</div><div style="font:500 40px/1.1 ${mono};color:var(--ink-3)">${sub}</div></div></div>
        <div style="font:600 80px/1 ${mono};letter-spacing:-.03em;white-space:nowrap;flex:none"><span>1</span><span class="to" style="color:var(--lilac)"> → 0</span></div>`);
      S.vis(el, at, { dy: 40 });
      const to = el.querySelector('.to');
      S.each(t => { to.style.opacity = P(t, at + .45, .2); });
      return el;
    };
    row(640, 'phone', 'Priya, in London', 'Frankfurt', cue('Priya buys') - .1);
    row(900, 'store', 'The restaurant', 'Virginia · till', cue('The restaurant') - .1);
    const sold = S.mk(`<span style="color:var(--alert)">One portion. Two buyers.</span>`, `left:60px;top:1170px;width:960px;text-align:center;font:600 50px/1 ${mono}`, g);
    S.vis(sold, cue('The restaurant') + .9, { dy: 20 });
  }

  // ================================================================ 3. refuse: Priya's app shows an error, the data stays right
  {
    const g = section('refuse', `${acc('Refuse')}:<br>stay correct`);
    const cTry = cue('try again'), cData = cue('The data');
    const c = card(g, 'left:140px;top:620px;width:800px;height:560px;padding:40px 48px', `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:30px"><div style="display:flex;align-items:center;gap:18px"><div style="width:56px;height:56px;border-radius:18px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><div style="font:600 50px/1 ${sans};letter-spacing:-.03em">Uber Eats</div></div>
        <div style="display:flex;align-items:center;gap:10px;font:500 40px/1 ${mono};color:var(--sky-edge)">${K.icon('pin', 40, 'var(--sky-edge)')}London</div></div>
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:36px"><span style="font:600 50px/1.1 ${sans};letter-spacing:-.02em">Mushroom risotto</span><span style="font:600 50px/1 ${mono}">$18.40</span></div>
      <div id="btn" style="height:100px;border-radius:30px;background:var(--lilac);color:#1A1226;display:flex;align-items:center;justify-content:center;font:600 50px/1 ${sans};margin-bottom:36px">Place order</div>
      <div id="toast" style="border-radius:26px;background:var(--sunken);border:2px solid var(--lilac);padding:22px 30px;font:600 44px/1.25 ${sans};letter-spacing:-.01em">Can't place your order right now. Try again.</div>`);
    const btn = c.querySelector('#btn'), toast = c.querySelector('#toast');
    const ok = S.mk(chip(`${K.icon('check', 40, OK, 2.4)}1 sale only · data stays right`, OK, 'rgba(117,208,121,.14)'), 'left:0;top:1200px;width:1080px;text-align:center', g);
    S.vis(ok, cData - .05, { dy: 20 });
    S.each(t => {
      const a = P(t, cTry - .45, .35, ease.o4); toast.style.opacity = a; toast.style.transform = `translateY(${(1 - a) * 30}px)`;
      btn.style.opacity = 1 - .55 * a; btn.style.transform = `scale(${1 - .03 * a})`;
    });
  }

  // ================================================================ 4. accept: two receipts for one risotto, then a refund
  {
    const g = section('accept', `${acc('Accept')}: stay up,<br>fix it later`);
    const row = (top, name, sub, at, edge, bg, right) => {
      const el = card(g, `left:60px;top:${top}px;width:960px;height:156px;padding:28px 44px;display:flex;align-items:center;justify-content:space-between;border:2px solid ${edge};background:${bg}`, `
        <div><div style="font:600 46px/1.1 ${sans};letter-spacing:-.02em;margin-bottom:8px">${name}</div><div style="font:500 40px/1.1 ${mono};color:var(--ink-3)">${sub}</div></div>
        <div style="font:600 56px/1 ${mono}">${right}</div>`);
      S.vis(el, at, { dy: 40 }); return el;
    };
    const tick = K.icon('check', 64, ALERT, 2.6);
    row(620, 'Priya', 'Frankfurt · risotto $18.40', cue('both') - .1, ALERT, 'rgba(255,138,138,.10)', tick);
    row(796, 'Walk-in diner', 'Virginia · risotto', cue('sales') - .1, ALERT, 'rgba(255,138,138,.10)', tick);
    row(972, 'Refund', 'the business fixes it', cue('refund') - .25, 'var(--lilac)', 'var(--card)', `<span style="color:var(--lilac-edge)">−$18.40</span>`);
    const sold = S.mk(`<span style="color:var(--alert)">One portion. Two buyers.</span>`, 'left:60px;top:1160px;width:960px;text-align:center;font:600 50px/1 var(--mono)', g);
    S.vis(sold, cue('sales') + .25, { dy: 20, out: cue('refund') - .4, od: .25 });
  }

  // ================================================================ 5. the fix: choose per feature
  {
    const g = section('fix', `Choose ${acc('per feature')}`);
    const col = (x, title, ic, items) => {
      const el = card(g, `left:${x}px;top:620px;width:465px;height:400px;padding:40px 36px;border:2px solid var(--lilac)`, `
        <div style="display:flex;align-items:center;gap:16px;margin-bottom:34px">${K.icon(ic, 56, 'var(--lilac-edge)')}<span style="font:600 50px/1 ${mono};color:var(--lilac-edge)">${title}</span></div>
        ${items.map(([n]) => `<div class="it" style="font:600 52px/1 ${sans};letter-spacing:-.02em;margin-bottom:38px;padding:20px 24px;border-radius:22px;background:var(--sunken)">${n}</div>`).join('')}`);
      return [...el.querySelectorAll('.it')].map((e, i) => ({ e, at: items[i][1] }));
    };
    const rows = [...col(60, 'REFUSE', 'lock', [['Payments', cue('payments')], ['Stock', cue('stock')]]), ...col(555, 'ACCEPT', 'bolt', [['Menus', cue('menus')], ['Order status', cue('status')]])];
    S.each(t => rows.forEach(r => { const a = P(t, r.at - .15, .3, ease.o4); r.e.style.opacity = a; r.e.style.transform = `translateX(${(1 - a) * -24}px)`; }));
    const ft = S.mk(`<span style="color:var(--ink-2)">One question per feature, not per system.</span>`, 'left:60px;top:1060px;width:960px;text-align:center;font:500 40px/1.3 var(--mono)', g);
    S.vis(ft, cue('status accept', 0, .5), { dy: 20 });
  }

  // ================================================================ 6. interview tip: the one question
  {
    const g = section('tip', `In the interview,<br>${acc('ask this')}`);
    const c = card(g, 'left:60px;top:620px;width:960px;height:520px;padding:44px 48px', `
      <div style="font:600 60px/1.25 ${sans};letter-spacing:-.02em"><div id="q1" style="color:var(--ink-2)">If the regions<br>can't talk,</div><div id="q2">should this refuse<br>or accept?</div></div>
      <div style="display:flex;gap:24px;margin-top:40px"><span id="c1">${chip(`${K.icon('lock', 40)}REFUSE`)}</span><span id="c2">${chip(`${K.icon('bolt', 40)}ACCEPT`)}</span></div>`);
    const q1 = c.querySelector('#q1'), q2 = c.querySelector('#q2'), c1 = c.querySelector('#c1'), c2 = c.querySelector('#c2');
    S.each(t => {
      q1.style.opacity = P(t, T.tip + .3, .3); q2.style.opacity = P(t, cue('should this') - .15, .3);
      c1.style.opacity = P(t, cue('this refuse', 0, .3), .25); c2.style.opacity = P(t, cue('or accept') - .05, .25);
    });
  }

  // ================================================================ 7. end card: the full lesson
  {
    const g = section('end', `Save this for<br>your ${acc('interview')}`);
    const cTech = cue('tech'), cKatta = cue('katta'), cCC = cue('cc');
    S.mk(`<div style="display:flex;justify-content:center">${wordmark(64)}</div>`, 'left:0;width:1080px;top:610px', g);
    const lesson = S.mk(`<div style="text-align:center">${chip('THE FULL LESSON')}</div>
      <div style="text-align:center;margin:30px auto 0;width:900px;font:600 52px/1.15 ${sans};letter-spacing:-.025em">CAP theorem:<br>when two copies can't talk</div>`, 'left:0;width:1080px;top:730px', g);
    const dom = S.mk(`<span id="d1">tech</span><span id="d2">.katta</span><span id="d3">.cc</span>`, `left:0;width:1080px;top:990px;text-align:center;font:600 100px/1 ${mono};letter-spacing:-.04em;white-space:nowrap`, g);
    const parts = [...dom.querySelectorAll('span')];
    S.mk(`<div style="display:flex;justify-content:center">${chip(`${K.icon('link', 40)}link in bio`)}</div>`, 'left:0;width:1080px;top:1140px', g);
    S.each(t => {
      [cTech, cKatta, cCC].forEach((c, i) => { parts[i].style.color = t >= c - .02 ? '#fff' : 'rgba(255,255,255,.3)'; });
      const k = P(t, T.end + .2, .5, ease.o4); lesson.style.transform = `scale(${lerp(.94, 1, k)})`;
    });
  }

  // ---------------------------------------------------------------- the caption: the whole sentence on two lines, lit as spoken
  const words = S.D.caps.flatMap(c => c.words);
  const sents = []; let cur = [];
  words.forEach((w, i) => {
    cur.push(w);
    const len = cur.reduce((a, x) => a + x.text.length + 1, 0), nx = words[i + 1];
    if (/[.?]$/.test(w.text) && !(nx && nx.glue) || (/,$/.test(w.text) && len > 40 && nx && len + nx.text.length > 50)) { sents.push(cur); cur = []; }
  });
  if (cur.length) sents.push(cur);
  const capEl = S.mk('', `left:60px;top:1290px;width:960px;height:180px;display:flex;align-items:center;justify-content:center;text-align:center;font:700 58px/1.2 ${sans};letter-spacing:-.015em`);
  let lastS = -1, spans = [];
  S.each(t => {
    if (COVER) { capEl.style.display = 'none'; return; }
    let si = -1; for (let i = 0; i < sents.length; i++) if (t >= sents[i][0].start - .08) si = i;
    if (si < 0) { capEl.style.opacity = 0; return; }
    if (si !== lastS) {
      capEl.innerHTML = `<div>${sents[si].map((w, i) => (i && !w.glue ? ' ' : '') + `<b style="font-weight:700">${w.text}</b>`).join('')}</div>`;
      let fs = 58; capEl.style.fontSize = fs + 'px'; while (capEl.firstChild.offsetHeight > 150 && fs > 44) { fs -= 2; capEl.style.fontSize = fs + 'px'; }
      spans = [...capEl.querySelectorAll('b')]; lastS = si;
    }
    const sw = sents[si];
    spans.forEach((s, i) => { const on = t >= sw[i].start - .02, now = on && (i + 1 >= sw.length || t < sw[i + 1].start - .02); s.style.color = now ? 'var(--lilac)' : on ? '#fff' : 'rgba(255,255,255,.34)'; });
    const a = clamp((t - (sw[0].start - .08)) / .12); capEl.style.opacity = a.toFixed(3);
  });
};

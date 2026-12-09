SCENES['s00-open'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  S.chapterHold = 0.9;
  S.hideChapter = C('Priya', 0, .3);
  const tCard = C('Priya') + .35, tNY = C('New York') - .2, tClock = C('seven thirty') - .1, tTap = C('taps') + .1;
  const tList = C('In a blink') - .05, tGrid = C('last twenty') - .1, tFound = C('They were found') - .1;
  const tBig = C('four hundred million') - .1, tTitle = C('This video') - .1;

  // ---------------------------------------------------------------- one card: the phone (sky) and the table
  const card = S.mk(`
    <div id="ph" style="position:absolute;left:60px;top:25px;width:440px;height:740px">
      <div style="position:absolute;inset:0;border-radius:64px;background:#0B0B11;border:2px solid rgba(255,255,255,.13);box-shadow:var(--shadow-lg)"></div>
      <div style="position:absolute;inset:14px;border-radius:50px;background:#17161F;overflow:hidden">
        <div id="clock" style="position:absolute;left:28px;top:26px;font:600 34px/1 var(--mono);color:#fff;transform-origin:0 50%">7:30 pm</div>
        <div id="ny" style="position:absolute;right:24px;top:20px">${K.chip('New York', 'sky', 28)}</div>
        <div id="home" style="position:absolute;inset:0">
          <div style="position:absolute;left:28px;top:96px;font:600 46px/1 var(--sans);letter-spacing:-.03em">Uber Eats</div>
          <div id="btn" style="position:absolute;left:26px;top:170px;width:356px;height:92px;border-radius:26px;background:rgba(61,181,255,.22);border:2px solid var(--sky);display:flex;align-items:center;justify-content:center;font:600 38px/1 var(--sans);color:var(--sky-edge)">My orders</div>
          <div style="position:absolute;left:26px;top:300px;width:356px;height:70px;border-radius:22px;background:rgba(255,255,255,.05)"></div>
          <div style="position:absolute;left:26px;top:390px;width:356px;height:70px;border-radius:22px;background:rgba(255,255,255,.05)"></div>
        </div>
        <div id="orders" style="position:absolute;inset:0;opacity:0">
          <div style="position:absolute;left:28px;top:96px;font:600 46px/1 var(--sans);letter-spacing:-.03em">My orders</div>
          <div id="spin" style="position:absolute;left:150px;top:300px;width:108px;height:108px;border-radius:50%;border:10px solid rgba(255,255,255,.1);border-top-color:var(--sky)"></div>
          <div id="rows"></div>
          <div id="fast" style="position:absolute;left:26px;top:632px">${K.chip('< 1 s', 'ok', 34)}</div>
        </div>
        <div id="touch" style="position:absolute;width:84px;height:84px;border-radius:50%;border:3px solid rgba(255,255,255,.85);background:rgba(255,255,255,.18);left:160px;top:170px;opacity:0"></div>
      </div>
    </div>
    <div id="big" style="position:absolute;left:590px;top:44px;font:600 88px/1 var(--mono);letter-spacing:-.04em;white-space:nowrap">0 rows</div>
    <div id="sub" style="position:absolute;left:592px;top:150px;font:500 36px/1 var(--sans);color:var(--ink-3)">Uber Eats' orders table</div>
    <div id="grid" style="position:absolute;left:590px;top:222px;width:936px;height:416px"></div>
    <svg id="ln" width="1540" height="790" style="position:absolute;left:0;top:0;overflow:visible;pointer-events:none"></svg>
    <div id="red" style="position:absolute;left:590px;top:674px">${K.chip('read every row: about 15 s', 'alert', 34)}</div>
    <div id="her" style="position:absolute;left:1200px;top:674px">${K.chip('her 20 orders', 'acc', 34)}</div>`,
    'left:190px;top:140px;width:1540px;height:790px', S.main, 'card');
  S.rv(card, tCard, { tilt: true, dy: 50, d: .9, out: tTitle - .3, od: .6 });
  const $ = id => card.querySelector('#' + id);

  // table grid: 36 x 16 cells, 20 of them are hers (fixed, seeded)
  const grid = $('grid'), R = K.rng(7), N = 36 * 16, hers = new Set();
  while (hers.size < 20) hers.add(Math.floor(R() * N));
  const cells = [];
  for (let i = 0; i < N; i++) {
    const c = document.createElement('div');
    c.style.cssText = `position:absolute;left:${(i % 36) * 26}px;top:${Math.floor(i / 36) * 26}px;width:20px;height:20px;border-radius:5px;background:rgba(255,255,255,.11)`;
    grid.appendChild(c); cells.push({ el: c, mine: hers.has(i), d: ((i % 36) + Math.floor(i / 36)) * .012 });
  }
  const mine = cells.filter(c => c.mine);
  // thin line from her list to one of her cells
  const tgt = mine.reduce((a, c) => (c.el.offsetLeft > a.el.offsetLeft ? c : a));
  const x1 = 60 + 440 - 14, y1 = 25 + 14 + 250, x2 = 590 + tgt.el.offsetLeft + 10, y2 = 222 + tgt.el.offsetTop + 10;
  $('ln').innerHTML = `<path id="lp" d="M${x1} ${y1} C ${x1 + 160} ${y1}, ${x2 - 200} ${y2}, ${x2} ${y2}" fill="none" stroke="var(--acc)" stroke-width="3" stroke-linecap="round" stroke-dasharray="1200" stroke-dashoffset="1200"/>`;
  const lp = $('lp');

  // my orders: rows slide in
  const rowsEl = $('rows'), names = ['#9101 · on its way', '#9033 · delivered', '#9012 · cancelled', '#8977 · delivered', '#8950 · delivered'];
  const rows = names.map((n, i) => {
    const r = document.createElement('div');
    r.style.cssText = `position:absolute;left:26px;top:${176 + i * 78}px;width:356px;height:66px;border-radius:20px;background:${i ? 'rgba(255,255,255,.06)' : 'rgba(61,181,255,.2)'};border:${i ? '0' : '2px solid var(--sky)'};display:flex;align-items:center;padding:0 22px;font:500 30px/1 var(--mono);color:${i ? 'var(--ink-2)' : 'var(--sky-edge)'};white-space:nowrap`;
    r.textContent = n; rowsEl.appendChild(r); return r;
  });
  const more = document.createElement('div');
  more.style.cssText = 'position:absolute;left:30px;top:570px;font:500 30px/1 var(--mono);color:var(--ink-3)'; more.textContent = '+ 15 more · 20 in all'; rowsEl.appendChild(more);

  const ph = $('ph'), clock = $('clock'), ny = $('ny'), btn = $('btn'), touch = $('touch'), home = $('home'), orders = $('orders'), spin = $('spin'), fast = $('fast');
  const big = $('big'), sub = $('sub'), red = $('red'), her = $('her');
  S.each(t => {
    ph.style.left = lerp(550, 60, P(t, tList - .35, .9, ease.io2)) + 'px';
    // status line
    ny.style.opacity = P(t, tNY, .4); ny.style.transform = `translateY(${(1 - P(t, tNY, .4)) * -10}px)`;
    clock.style.transform = `scale(${1 + .14 * Math.sin(P(t, tClock, .7, ease.lin) * Math.PI)})`;
    // tap
    const tk = P(t, tTap - .7, .6, ease.io2), pr = P(t, tTap, .12, ease.lin) * (1 - P(t, tTap + .12, .3, ease.o2));
    touch.style.opacity = tk * (1 - P(t, tTap + .6, .3));
    touch.style.transform = `translate(${lerp(110, 0, tk)}px,${lerp(220, 0, tk)}px) scale(${1 - .2 * pr})`;
    const glow = P(t, tTap - 1.0, 1.0) * (1 - P(t, tTap, .1));
    btn.style.boxShadow = `0 0 ${(36 * glow * (.6 + .4 * Math.sin(t * 6))).toFixed(0)}px rgba(61,181,255,${(.5 * glow).toFixed(2)})`;
    btn.style.transform = `scale(${1 - .05 * pr})`;
    btn.style.background = `rgba(61,181,255,${(.22 + .4 * pr).toFixed(2)})`;
    // home -> orders (spinner, then rows)
    const sw = P(t, tTap + .3, .35);
    home.style.opacity = 1 - sw; orders.style.opacity = sw;
    const lst = P(t, tList, .3), spOn = sw * (1 - lst);
    spin.style.opacity = spOn; spin.style.transform = `rotate(${(t * 520) % 360}deg)`;
    rows.forEach((r, i) => { const a = P(t, tList + i * .1, .45, ease.o4); r.style.opacity = a; r.style.transform = `translateX(${(1 - a) * 50}px)`; });
    more.style.opacity = P(t, tList + .6, .4);
    fast.style.opacity = P(t, tList + .8, .4); fast.style.transform = `translateY(${(1 - P(t, tList + .8, .4)) * 14}px)`;
    // the table
    const g = P(t, tGrid, .5);
    cells.forEach(c => {
      const a = P(t, tGrid + c.d, .5, ease.o3), m = c.mine ? P(t, tFound + .1, .5, ease.o3) : 0;
      c.el.style.opacity = a;
      if (c.mine) { c.el.style.background = `rgba(201,139,255,${(.11 + .89 * m).toFixed(3)})`; c.el.style.transform = `scale(${1 + .35 * m})`; c.el.style.boxShadow = m > .3 ? `0 0 ${(18 * m).toFixed(0)}px rgba(201,139,255,${(.8 * m).toFixed(2)})` : 'none'; }
    });
    sub.style.opacity = g;
    const nb = P(t, tBig, 1.0, ease.o3);
    big.style.opacity = P(t, tGrid, .4);
    big.textContent = Math.round(400000000 * nb).toLocaleString('en-US') + ' rows';
    big.style.color = nb > .99 ? '#fff' : 'var(--ink-2)';
    lp.style.strokeDashoffset = (1200 * (1 - P(t, tFound, 1.0, ease.io2))).toFixed(1);
    her.style.opacity = P(t, tFound + .9, .4); her.style.transform = `translateY(${(1 - P(t, tFound + .9, .4)) * 14}px)`;
    red.style.opacity = P(t, tBig + .55, .45); red.style.transform = `translateY(${(1 - P(t, tBig + .55, .45)) * 14}px)`;
    sub.style.opacity = P(t, tGrid, .5);
  });

  // ---------------------------------------------------------------- title card
  const ttl = S.mk('Database indexing', 'left:0;width:1920px;top:310px;text-align:center;font:600 136px/1.05 var(--sans);letter-spacing:-.045em');
  S.rv(ttl, tTitle, { d: .9, dy: 44, s: .98 });
  const sub2 = S.mk('one order history among 400 million rows', 'left:0;width:1920px;top:510px;text-align:center;font:500 50px/1 var(--mono);color:var(--acc-edge);letter-spacing:-.01em');
  S.rv(sub2, tTitle + .45, { d: .9, dy: 24 });
  const mark = S.mk(`<div style="width:50px;height:50px;border-radius:16px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 48px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`, 'left:0;width:1920px;top:690px;display:flex;justify-content:center;align-items:center;gap:20px');
  S.rv(mark, tTitle + .9, { d: 1, dy: 20 });
  const line = S.mk('', 'left:560px;width:800px;top:476px;height:4px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--acc),transparent);transform-origin:50% 50%');
  S.each(t => {
    const a = P(t, tTitle + .3, 1.1, ease.o4); line.style.opacity = a * (.75 + .25 * Math.sin(t * 2.2)); line.style.transform = `scaleX(${a})`;
    ttl.style.transform = `scale(${1 + .012 * P(t, tTitle, 6, ease.lin)})`;
  });
};

SCENES['s05-cache'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tB = C('Does one node') - .25, tC = C('Link opens are') - .3, tD = C('And the database sees') - .2;
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const rise = (el, a, d = .5, dy = 18) => { const k = P(S.t, a, d, ease.o4); el.style.opacity = k; el.style.transform = `translateY(${((1 - k) * dy).toFixed(1)}px)`; return k; };
  // a stream of dots along a horizontal line: n dots, speed in lengths a second, visible between a and b
  const stream = (svg, x0, x1, y, n, col, r = 7) => {
    const NS = 'http://www.w3.org/2000/svg', dots = [];
    for (let i = 0; i < n; i++) { const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', r); c.setAttribute('cy', y); c.setAttribute('fill', col); c.setAttribute('opacity', 0); svg.appendChild(c); dots.push(c); }
    return (t, on, speed) => dots.forEach((c, i) => { const k = ((t * speed + i / n) % 1); c.setAttribute('cx', x0 + (x1 - x0) * k); c.setAttribute('opacity', (on * Math.min(1, k * 8, (1 - k) * 8)).toFixed(2)); });
  };

  // ============================================================ A: the menu page, Redis in front of the database
  {
    const tUsers = C('about thirty thousand') - .4, tRedis = C('So it lives in Redis') - .2, tDb = C('with the database') - .15, tChg = C('for data that changes') - .1;
    const html = `<div style="position:absolute;left:40px;top:24px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">THE MENU PAGE · UBER EATS' BUSIEST READ</div>
      <div id="nu" style="position:absolute;left:0;top:0">${K.node(190, 330, 'user', 'menu page', 'opens', 'sky', 130)}</div>
      <div id="nr" style="position:absolute;left:640px;top:150px;width:300px;height:360px;border-radius:30px;background:rgba(201,139,255,.12);border:3px solid var(--acc);padding:28px;text-align:center">
        <div style="font:600 46px/1 var(--sans);letter-spacing:-.02em;color:var(--acc-edge)">Redis</div>
        <div style="margin-top:34px;height:110px;border-radius:20px;background:#17101F;border:2px solid rgba(232,210,255,.5);display:flex;align-items:center;justify-content:center;font:600 44px/1 var(--mono)">menu:42</div>
        <div style="font:500 30px/1.2 var(--mono);color:var(--ink-3);margin-top:30px">the cache</div></div>
      <div id="nd" style="position:absolute;left:0;top:0">${K.node(1330, 330, 'db', 'database', 'source of truth', 'mist', 130)}</div>
      <svg id="sv" width="1560" height="700" style="position:absolute;left:0;top:0;overflow:visible">
        <path d="M290 330 H630" stroke="rgba(61,181,255,.45)" stroke-width="5" stroke-linecap="round" fill="none"/>
        <path d="M950 330 H1220" stroke="rgba(255,255,255,.22)" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 12" fill="none"/>
      </svg>
      <div id="r1" style="position:absolute;left:260px;top:210px;width:400px;text-align:center"><div style="font:600 60px/1 var(--mono);letter-spacing:-.04em">30,000</div><div style="font:500 30px/1.2 var(--mono);color:var(--ink-3);margin-top:8px">reads a second</div></div>
      <div id="r2" style="position:absolute;left:930px;top:230px;width:310px;text-align:center"><div style="font:500 32px/1.2 var(--mono);color:var(--ink-3)">almost nothing<br>flows on</div></div>
      <div id="ch" style="position:absolute;left:1110px;top:560px;width:430px;text-align:center">${K.chip('changes a few times a day', 'mute', 28)}</div>`;
    const card = S.mk(html, 'left:180px;top:200px;width:1560px;height:680px', S.main, 'card');
    S.rv(card, 2.0, { tilt: true, d: .8, out: tB - .3, od: .4 });
    const $ = id => card.querySelector('#' + id), sv = $('sv');
    const s1 = stream(sv, 300, 630, 330, 14, 'var(--sky)'), s2 = stream(sv, 960, 1220, 330, 1, 'var(--ink-2)', 7);
    S.each(t => {
      const a = P(t, 1.8, .6, ease.o4); $('nu').style.opacity = a; $('nu').style.transform = `translateY(${(1 - a) * 24}px)`;
      const r = P(t, tRedis, .6, ease.o4), rr = P(t, 1.9, .6, ease.o4); $('nr').style.opacity = rr; $('nr').style.transform = `translateY(${(1 - rr) * 24}px)`;
      $('nr').style.boxShadow = `0 0 ${(44 * r * (.5 + .5 * Math.sin(t * 3))).toFixed(0)}px rgba(201,139,255,.5)`;
      const d = P(t, 2.1, .6, ease.o4); $('nd').style.opacity = d * lerp(.5, 1, P(t, tDb, .5)); $('nd').style.transform = `translateY(${(1 - d) * 24}px)`;
      s1(t, P(t, tUsers + .1, .4), 1.1); s2(t, P(t, tUsers + .6, .4), .12);
      rise($('r1'), tUsers, .5); rise($('r2'), tUsers + .9, .5); rise($('ch'), tChg, .5);
    });
  }

  // ============================================================ B: does one node have room? the sources
  {
    const tR = C("Redis's own") - .2, tA = C('AWS says') - .2, tS = C('Thirty thousand is') - .2;
    const src = (id, left, who, big, sub, sub2) => `<div id="${id}" style="position:absolute;left:${left}px;top:150px;width:720px;height:290px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.16);padding:30px 34px">
        <div style="font:500 30px/1.2 var(--mono);color:var(--ink-3)">${who}</div>
        <div style="font:600 70px/1 var(--mono);letter-spacing:-.04em;margin-top:22px;white-space:nowrap">${big}</div>
        <div style="font:500 32px/1.25 var(--mono);color:var(--ink-2);margin-top:12px">${sub}</div>
        <div style="font:500 30px/1.25 var(--mono);color:var(--ink-3);margin-top:8px">${sub2}</div></div>`;
    const html = `<div id="rm" style="position:absolute;left:40px;top:28px">${K.chip('room? 100,000 menus × 20 KB = 2 GB', 'mute', 32)}</div>
      ${src('s1', 40, 'Redis docs', '180,180', 'SET commands a second', 'or 1.5 million with pipelining')}
      ${src('s2', 800, 'AWS ElastiCache', 'over 1 million', 'requests a second per node', 'for one node')}
      <div id="lb" style="position:absolute;left:40px;top:480px;font:600 38px/1 var(--sans)">the lowest figure: 180,000</div>
      <div style="position:absolute;left:40px;top:540px;width:1440px;height:88px;border-radius:18px;background:rgba(255,255,255,.14);overflow:hidden" id="bb"><div id="bf" style="position:absolute;left:0;top:0;height:100%;width:${1440 / 6}px;background:var(--acc);transform-origin:0 50%;display:flex;align-items:center;padding-left:24px;font:600 40px/1 var(--mono);color:#17101F;white-space:nowrap">30,000</div></div>
      <div id="sx" style="position:absolute;left:${40 + 1440 / 6 + 28}px;top:550px;height:68px;display:flex;align-items:center;font:600 50px/1 var(--sans);letter-spacing:-.02em;color:var(--acc-edge);white-space:nowrap">one sixth of it</div>`;
    const card = S.mk(html, 'left:180px;top:190px;width:1560px;height:700px', S.main, 'card');
    S.rv(card, tB, { tilt: true, d: .8, out: tC - .3, od: .4 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      rise($('rm'), tB + .2, .5);
      rise($('s1'), tR, .6, 30); rise($('s2'), tA, .6, 30);
      const k = P(t, tS, .6); $('lb').style.opacity = k; $('bb').style.opacity = k;
      $('bf').style.transform = `scaleX(${P(t, tS + .1, .9, ease.o3)})`; rise($('sx'), tS + .8, .5);
      $('s1').style.borderColor = `rgba(201,139,255,${(.7 * P(t, tR, .3) * (1 - P(t, tA, .4))).toFixed(2)})`;
      $('s2').style.borderColor = `rgba(201,139,255,${(.7 * P(t, tA, .3) * (1 - P(t, tS, .4))).toFixed(2)})`;
    });
  }

  // ============================================================ C: link opens: one node, a third full, plus a replica
  {
    const tN = C('three hundred fifty thousand') - .2, tThird = C('about a third') - .15, tNet = C('That leaves little room') - .2, tRep = C('so Uber Eats adds') - .2, tFail = C('if the first node fails') - .25;
    const gauge = (id, left, title, col) => `<div id="${id}" style="position:absolute;left:${left}px;top:30px;width:690px;height:340px;border-radius:28px;background:var(--sunken);border:3px solid ${col};padding:30px 34px">
        <div class="tt" style="font:600 42px/1 var(--sans);letter-spacing:-.02em">${title}</div>
        <div style="margin-top:34px;height:80px;border-radius:16px;background:rgba(255,255,255,.12);position:relative;overflow:hidden"><div class="gf" style="position:absolute;left:0;top:0;height:100%;width:35%;background:var(--acc);transform-origin:0 50%"></div></div>
        <div style="display:flex;justify-content:space-between;margin-top:14px;font:500 28px/1 var(--mono);color:var(--ink-3)"><span>0</span><span>1,000,000 a second</span></div>
        <div class="gv" style="font:600 56px/1 var(--mono);letter-spacing:-.04em;margin-top:22px;white-space:nowrap">0</div></div>`;
    const html = gauge('n1', 40, 'cache node', 'rgba(255,255,255,.3)') + gauge('n2', 830, 'replica', 'rgba(201,139,255,.6)')
      + `<div id="th" style="position:absolute;left:40px;top:392px;width:690px;text-align:center;font:600 54px/1 var(--sans);letter-spacing:-.03em;color:var(--acc-edge)">about a third full</div>
      <div id="tk" style="position:absolute;left:830px;top:392px;width:690px;text-align:center;font:500 36px/1.2 var(--sans);color:var(--ink-2)">takes over if the first node fails</div>
      <div id="nt" style="position:absolute;left:40px;top:480px;width:1480px;height:190px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);padding:26px 34px">
        <div style="font:600 44px/1 var(--mono);letter-spacing:-.03em;white-space:nowrap">350,000 × 500 B ≈ 175 MB/s ≈ 1.4 Gbit/s</div>
        <div style="margin-top:28px;display:flex;align-items:center;gap:22px"><div style="flex:1;height:34px;border-radius:12px;background:rgba(255,255,255,.12);position:relative;overflow:hidden"><div id="nb" style="position:absolute;left:0;top:0;height:100%;width:${(1.4 / 50 * 100).toFixed(1)}%;min-width:8px;background:var(--acc);transform-origin:0 50%"></div></div><div style="font:500 32px/1 var(--mono);color:var(--ink-2);white-space:nowrap">of 50 Gbit/s: a sliver</div></div></div>`;
    const card = S.mk(html, 'left:180px;top:200px;width:1560px;height:700px', S.main, 'card');
    S.rv(card, tC, { tilt: true, d: .8, out: tD - .3, od: .4 });
    const $ = id => card.querySelector('#' + id), n1 = $('n1'), n2 = $('n2');
    S.each(t => {
      const a = P(t, tN - .1, .6, ease.o4); n1.style.opacity = a; n1.style.transform = `translateY(${(1 - a) * 30}px)`;
      const g = P(t, tN, 1.4, ease.o3), gf = n1.querySelector('.gf'), failed = P(t, tFail, .4);
      gf.style.transform = `scaleX(${g * (1 - failed)})`; n1.querySelector('.gv').textContent = fmt(350000 * g * (1 - failed)) + ' a second';
      n1.style.borderColor = failed > .5 ? 'var(--alert)' : lerp(0, 1, P(t, tThird, .4)) > .5 ? 'rgba(201,139,255,.8)' : 'rgba(255,255,255,.3)';
      n1.querySelector('.tt').textContent = failed > .5 ? 'cache node: down' : 'cache node'; n1.querySelector('.tt').style.color = failed > .5 ? 'var(--alert)' : '#fff';
      rise($('th'), tThird, .5); $('th').style.opacity = (parseFloat($('th').style.opacity) * (1 - failed)).toFixed(3);
      const r = P(t, tRep, .6, ease.o4); n2.style.opacity = r; n2.style.transform = `translateY(${(1 - r) * 30}px)`;
      const take = P(t, tFail + .1, 1.0, ease.o3); n2.querySelector('.gf').style.transform = `scaleX(${take})`; n2.querySelector('.gv').textContent = fmt(350000 * take) + ' a second';
      n2.querySelector('.tt').style.color = take > .3 ? 'var(--acc-edge)' : '#fff';
      rise($('tk'), tRep + .7, .5);
      rise($('nt'), tNet, .5); $('nb').style.transform = `scaleX(${P(t, tNet + .2, .8, ease.o3)})`;
    });
  }

  // ============================================================ D: the miss funnel
  {
    const tIn = C('the database sees') - .1, t99 = C('ninety-nine opens') - .2, t1 = C('the table sees') - .3;
    const html = `<div style="position:absolute;left:40px;top:24px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">LINK OPENS, A SECOND</div>
      <div id="u" style="position:absolute;left:40px;top:160px;width:360px"><div style="font:600 70px/1 var(--mono);letter-spacing:-.04em">350,000</div><div style="font:500 30px/1.2 var(--mono);color:var(--ink-3);margin-top:10px">in</div></div>
      <div id="c" style="position:absolute;left:560px;top:110px;width:420px;height:340px;border-radius:30px;background:rgba(201,139,255,.12);border:3px solid var(--acc);text-align:center;padding:34px 20px">
        <div style="font:600 44px/1 var(--sans);color:var(--acc-edge)">the cache</div>
        <div id="c99" style="font:600 84px/1 var(--mono);letter-spacing:-.04em;margin-top:42px">99%</div>
        <div style="font:500 32px/1.2 var(--mono);color:var(--ink-3);margin-top:12px">answered here</div></div>
      <div id="d" style="position:absolute;left:1140px;top:110px;width:380px;height:340px;border-radius:30px;background:var(--sunken);border:3px solid var(--alert);text-align:center;padding:34px 20px">
        <div style="font:600 44px/1 var(--sans)">the database</div>
        <div style="font:600 84px/1 var(--mono);letter-spacing:-.04em;margin-top:42px;color:var(--alert)">3,500</div>
        <div style="font:500 32px/1.2 var(--mono);color:var(--ink-3);margin-top:12px">reads a second</div></div>
      <svg id="sv" width="1560" height="700" style="position:absolute;left:0;top:0;overflow:visible"><path d="M410 280 H550" stroke="rgba(255,255,255,.3)" stroke-width="4" fill="none"/><path d="M990 280 H1130" stroke="rgba(255,138,138,.6)" stroke-width="4" fill="none"/></svg>
      <div id="eq" style="position:absolute;left:40px;top:560px;width:1480px;text-align:center;font:600 64px/1.1 var(--mono);letter-spacing:-.03em;white-space:nowrap"><span style="color:var(--ink-2)">1% of 350,000</span> <span style="color:var(--ink-3)">=</span> <span style="color:var(--alert)">3,500 a second</span></div>
      <div id="m" style="position:absolute;left:40px;top:480px;width:1480px;text-align:center">${K.chip('99 opens in 100 hit the cache', 'mute', 34)}</div>`;
    const card = S.mk(html, 'left:180px;top:200px;width:1560px;height:680px', S.main, 'card');
    S.rv(card, tD, { tilt: true, d: .8, out: tipAt - .5, od: .4 });
    const $ = id => card.querySelector('#' + id), sv = $('sv');
    const s1 = stream(sv, 420, 540, 280, 6, 'var(--sky)', 8), s2 = stream(sv, 1000, 1120, 280, 1, 'var(--alert)', 8);
    S.each(t => {
      rise($('u'), tD + .2, .5); rise($('c'), tD + .3, .5); rise($('d'), tD + .45, .5);
      s1(t, P(t, tD + .6, .4), 1.6); s2(t, P(t, tIn + .6, .4), .35);
      rise($('m'), t99, .5); rise($('eq'), t1, .6);
      $('c99').style.transform = `scale(${1 + .05 * P(t, t99, .4) * Math.sin(t * 3)})`;
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Cache numbers:<br>reads in, misses through.');
};

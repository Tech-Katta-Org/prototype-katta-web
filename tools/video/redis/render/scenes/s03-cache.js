SCENES['s03-cache'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tPat = C('The usual pattern'), tRace = C("Delete the key, don't overwrite"), tTrap = C('One more trap');

  // ================================================== A: building the menu costs joins and milliseconds
  {
    const tJoin = C('Building it takes'), tMs = C('several milliseconds');
    const tabs = ['restaurants', 'dishes', 'prices'];
    const card = S.mk(`
      <div style="position:absolute;left:70px;top:56px;display:flex;align-items:center;gap:22px;color:var(--ink-2)">${K.icon('db', 60, 'currentColor', 1.5)}<span style="font:600 52px/1 var(--sans);letter-spacing:-.03em;color:#fff">Uber Eats' database</span></div>
      ${tabs.map((n, i) => `<div class="tb" style="position:absolute;left:70px;top:${180 + i * 120}px;width:330px;height:96px;border-radius:20px;background:var(--sunken);border:1px solid var(--line-2);display:flex;align-items:center;justify-content:center;font:500 32px/1 var(--mono);color:var(--ink-2)">${n}</div>`).join('')}
      <svg width="1400" height="620" style="position:absolute;left:0;top:0;overflow:visible">${tabs.map((n, i) => `<path class="jl" d="M400 ${228 + i * 120} C 560 ${228 + i * 120}, 560 348, 760 348" fill="none" stroke="var(--ink-3)" stroke-width="3" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`).join('')}</svg>
      <div style="position:absolute;left:560px;top:250px;font:500 28px/1 var(--mono);color:var(--ink-3)" id="jn">JOIN</div>
      <div id="res" style="position:absolute;left:770px;top:260px;width:560px;height:180px;border-radius:24px;background:rgba(255,255,255,.05);border:2px solid rgba(255,255,255,.25);padding:28px 32px">
        <div style="font:600 40px/1 var(--sans)">Restaurant 42's menu</div>
        <div style="font:500 30px/1.4 var(--mono);color:var(--ink-2);margin-top:16px">{ "dishes": [ … ] }</div></div>
      <div id="ms" style="position:absolute;left:770px;top:470px;display:flex;align-items:center;gap:16px;font:600 40px/1 var(--mono);color:var(--alert)">${K.icon('clock', 44, 'currentColor')}several ms, every time</div>`,
      'left:260px;top:210px;width:1400px;height:620px', S.main, 'card');
    S.rv(card, 2.0, { tilt: true, out: tPat - .3, od: .5, d: .8 });
    const tb = [...card.querySelectorAll('.tb')], jl = [...card.querySelectorAll('.jl')], $ = q => card.querySelector(q);
    S.each(t => {
      tb.forEach((e, i) => e.style.opacity = P(t, 2.4 + i * .2, .4));
      jl.forEach((e, i) => e.style.strokeDashoffset = 1 - P(t, tJoin + i * .2, .8, ease.io2));
      $('#jn').style.opacity = P(t, tJoin + .3, .4);
      const r = P(t, tJoin + 1.0, .5); $('#res').style.opacity = r; $('#res').style.transform = `scale(${lerp(.94, 1, r)})`;
      $('#ms').style.opacity = P(t, tMs, .5);
    });
  }

  // ================================================== B: cache-aside (the article's figure)
  S.fig('redis-cache', { in: tPat - .2, out: tRace - .3, maxW: 1640, cy: 525, od: .5,
    map: K.steps([[tPat - .2, 0], [C('On a miss') - .1, 1], [C('Everyone after that') - .2, 2], [C('And when the restaurant') - .2, 3]]) });

  // ================================================== C: two writers racing to overwrite
  {
    const tW = C('two writers'), tBeh = C('leave the older value');
    const lane = (id, who, what, y) => `<div id="${id}" style="position:absolute;left:70px;top:${y}px;display:flex;align-items:center;gap:22px">
      <div style="width:480px;font:600 36px/1.1 var(--sans);white-space:nowrap">${who}<div style="font:500 28px/1.2 var(--mono);color:var(--ink-3);margin-top:8px">${what}</div></div></div>`;
    const card = S.mk(`
      <div style="position:absolute;left:70px;top:50px;font:600 52px/1 var(--sans);letter-spacing:-.03em">Overwrite: two writers race</div>
      ${lane('wa', 'Writer A', 'built v1, before the change', 170)}${lane('wb', 'Writer B', 'built v2, after it', 330)}
      <div id="pa" style="position:absolute;top:186px">${K.cmd('SET menu:42 v1', 30)}</div>
      <div id="pb" style="position:absolute;top:346px">${K.cmd('SET menu:42 v2', 30)}</div>
      <div id="rv" style="position:absolute;left:1040px;top:200px;width:290px;height:200px;border-radius:26px;background:rgba(255,162,77,.12);border:2px solid var(--peach);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px">
        <div style="font:500 28px/1 var(--mono);color:var(--ink-3)">Redis: menu:42</div><div id="val" style="font:600 72px/1 var(--mono)">v0</div></div>
      <div id="bad" style="position:absolute;left:70px;top:480px;font:600 38px/1.2 var(--sans);color:var(--alert)">B landed first, A last: the old menu stays</div>
      <div id="fix" style="position:absolute;left:70px;top:540px;font:500 32px/1.2 var(--mono);color:var(--ok)">DEL instead: the next read loads the new menu</div>`,
      'left:260px;top:210px;width:1400px;height:620px', S.main, 'card');
    S.rv(card, tRace - .2, { tilt: true, out: tTrap - .3, od: .5, d: .8 });
    const $ = q => card.querySelector(q);
    const tb = tW + .3, ta = tW + 1.3; // B arrives first, A second
    S.each(t => {
      $('#wa').style.opacity = P(t, tRace + .2, .4); $('#wb').style.opacity = P(t, tRace + .4, .4);
      const kb = P(t, tb - .9, .9, ease.io2), ka = P(t, ta - 1.5, 1.5, ease.io2);
      $('#pb').style.left = lerp(560, 700, kb) + 'px'; $('#pa').style.left = lerp(560, 700, ka) + 'px';
      $('#pb').style.opacity = P(t, tRace + .4, .4) * (1 - P(t, tb, .3)); $('#pa').style.opacity = P(t, tRace + .2, .4) * (1 - P(t, ta, .3));
      const v = t < tb ? 'v0' : t < ta ? 'v2' : 'v1'; $('#val').textContent = v;
      $('#val').style.color = v === 'v1' ? 'var(--alert)' : '#fff';
      $('#rv').style.borderColor = v === 'v1' ? 'var(--alert)' : 'var(--peach)';
      $('#bad').style.opacity = P(t, tBeh, .5); $('#fix').style.opacity = P(t, tBeh + 1.2, .5);
    });
  }

  // ================================================== D: a popular key expires: the stampede, and two fixes
  {
    const tExp = C('expires, hundreds'), tAll = C('hit the database at once'), tRand = C('Add a little randomness'), tOne = C('let one request refill');
    const N = 14, AX = 120, RX = 560, DX = 1120, Y = 230;
    let dots = ''; for (let i = 0; i < N; i++) dots += `<circle class="rq" r="11" fill="#fff"/>`;
    const card = S.mk(`
      <div style="position:absolute;left:70px;top:50px;font:600 52px/1 var(--sans);letter-spacing:-.03em">A popular key expires</div>
      <svg width="1400" height="620" style="position:absolute;left:0;top:0;overflow:visible"><line x1="${AX + 70}" y1="${Y}" x2="${DX - 110}" y2="${Y}" stroke="rgba(255,255,255,.14)" stroke-width="3" stroke-dasharray="3 12"/>${dots}</svg>
      <div style="position:absolute;left:${AX - 70}px;top:${Y - 60}px;width:140px;height:120px;border-radius:30px;background:rgba(61,181,255,.14);border:2px solid var(--sky);display:flex;align-items:center;justify-content:center;color:var(--sky-edge)">${K.icon('server', 60)}</div>
      <div style="position:absolute;left:${AX - 110}px;top:${Y + 72}px;width:220px;text-align:center;font:500 28px/1 var(--mono);color:var(--ink-3)">API servers</div>
      <div id="rd" style="position:absolute;left:${RX - 120}px;top:${Y - 70}px;width:240px;height:140px;border-radius:26px;background:color-mix(in srgb, var(--peach) 14%, var(--card));border:2px solid var(--peach);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px"><div style="font:600 36px/1 var(--sans)">Redis</div><div id="rk" style="font:500 28px/1 var(--mono);color:var(--ink-2)">menu:42</div></div>
      <div id="db" style="position:absolute;left:${DX - 110}px;top:${Y - 70}px;width:240px;height:140px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.25);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:var(--ink-2)">${K.icon('db', 46, 'currentColor', 1.5)}<div style="font:600 34px/1 var(--sans);color:#fff">Database</div></div>
      <div id="ov" style="position:absolute;left:${DX - 110}px;top:${Y + 84}px;width:240px;text-align:center;font:600 32px/1 var(--mono);color:var(--alert)">overloaded</div>
      <div id="f1" style="position:absolute;left:70px;top:430px;display:flex;align-items:center;gap:20px;font:500 34px/1.2 var(--sans);color:var(--ink-2)">${K.icon('check', 40, 'var(--ok)', 2.4)}Spread the expiries:&nbsp;<span style="font:500 32px/1 var(--mono);color:#fff">EX 300 + a few random seconds</span></div>
      <div id="f2" style="position:absolute;left:70px;top:510px;display:flex;align-items:center;gap:20px;font:500 34px/1.2 var(--sans);color:var(--ink-2)">${K.icon('check', 40, 'var(--ok)', 2.4)}One request refills the key; the others wait for it</div>`,
      'left:260px;top:210px;width:1400px;height:620px', S.main, 'card');
    S.rv(card, tTrap - .2, { tilt: true, out: tipAt - .3, od: .5, d: .8 });
    const rq = [...card.querySelectorAll('.rq')], $ = q => card.querySelector(q);
    S.each(t => {
      const ex = P(t, tExp - .3, .3); $('#rk').textContent = ex > .5 ? 'expired' : 'menu:42'; $('#rk').style.color = ex > .5 ? 'var(--alert)' : '';
      const one = t >= tOne;
      rq.forEach((e, i) => {
        const t0 = (one ? tOne + .2 : tExp + .2) + (i % 7) * .16 + Math.floor(i / 7) * .08, u = (t - t0) / 1.4;
        const go = one ? i === 0 : true; // with the fix, only one request goes on to the database
        const end = go ? DX - 110 : RX - 130;
        const x = lerp(AX + 70, end, ease.io2(clamp(u))), y = Y + ((i % 7) - 3) * 9;
        e.setAttribute('cx', x); e.setAttribute('cy', y);
        e.style.opacity = u < 0 || (u > 1.05 && go) ? 0 : 1;
        e.setAttribute('fill', one ? (go ? 'var(--peach)' : 'var(--warn)') : '#fff');
      });
      const load = P(t, tAll - .6, .6) * (1 - P(t, tRand, .6)); $('#db').style.borderColor = load > .5 ? 'var(--alert)' : 'rgba(255,255,255,.25)';
      $('#db').style.boxShadow = `0 0 0 ${(load * 14).toFixed(1)}px rgba(255,138,138,${(load * .25).toFixed(3)})`; $('#ov').style.opacity = load;
      $('#f1').style.opacity = P(t, tRand, .5); $('#f2').style.opacity = P(t, tOne, .5);
    });
  }

  S.dimMain(tipAt);
  S.tip(tipAt, 'Say cache-aside, and say<br>how a change reaches the cache.');
};

SCENES['s01-fast'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tMem = C('Memory is why'), tBig = C('Here is the other big idea');

  // ================================================== A: in memory, as data structures
  {
    const tIn = 2.0, tRows = C("It doesn't store rows"), tCmd = C('And each command');
    const tiles = [
      ['String', 'orders:today', '<span id="ctr">41</span>', C('strings')],
      ['Hash', 'cart:77', 'dish:9 → 1<br>dish:4 → 1', C('hashes')],
      ['Sorted set', 'top:nyc', 'r42 · r7 · r19', C('sorted sets')],
      ['Stream', 'rider:leo', 'pos · pos · pos', C('streams')],
    ];
    let g = '';
    tiles.forEach(([n, k, v], i) => {
      const x = 640 + (i % 2) * 350, y = 120 + Math.floor(i / 2) * 230;
      g += `<div class="tl" style="position:absolute;left:${x}px;top:${y}px;width:330px;height:206px;border-radius:24px;background:var(--sunken);border:2px solid rgba(255,162,77,.45);padding:22px 26px">
        <div style="font:600 36px/1 var(--sans);letter-spacing:-.02em">${n}</div>
        <div style="font:500 28px/1.2 var(--mono);color:var(--peach-edge);margin-top:12px">${k}</div>
        <div style="font:500 28px/1.3 var(--mono);color:var(--ink-2);margin-top:10px">${v}</div></div>`;
    });
    const card = S.mk(`
      <div style="position:absolute;left:640px;top:40px;font:500 28px/1 var(--mono);color:var(--ink-3);display:flex;align-items:center;gap:12px">${K.icon('chip', 34, 'var(--peach-edge)')}REDIS · ALL IN MEMORY</div>
      ${g}
      <div id="rows" style="position:absolute;left:60px;top:120px;width:480px">
        <div style="font:500 28px/1 var(--mono);color:var(--ink-3);margin-bottom:16px">rows and columns</div>
        ${[0, 1, 2].map(() => `<div style="display:flex;gap:10px;margin-bottom:10px">${[150, 150, 150].map(w => `<div style="width:${w}px;height:44px;border-radius:10px;background:rgba(255,255,255,.07)"></div>`).join('')}</div>`).join('')}
        <div id="strike" style="position:absolute;left:-10px;top:110px;height:5px;width:500px;border-radius:3px;background:var(--alert);transform-origin:0 50%"></div>
        <div id="norows" style="font:600 36px/1 var(--sans);color:var(--alert);margin-top:18px">not rows</div>
      </div>
      <div id="cmd" style="position:absolute;left:60px;top:450px">${K.cmd('INCR orders:today', 34, 'color:#fff;border-color:var(--peach)')}<div style="font:500 28px/1.3 var(--mono);color:var(--ink-3);margin-top:16px">runs on the server</div></div>
      <svg width="1400" height="640" style="position:absolute;left:0;top:0;overflow:visible"><path id="arr" d="M450 482 C 560 482, 560 230, 630 230" fill="none" stroke="var(--peach)" stroke-width="4" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg>`,
      'left:260px;top:200px;width:1400px;height:640px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tMem - .3, od: .6, d: .9 });
    const tl = [...card.querySelectorAll('.tl')], $ = q => card.querySelector(q);
    S.each(t => {
      tl.forEach((e, i) => { const a = P(t, tiles[i][3] - .1, .45); e.style.opacity = a; e.style.transform = `scale(${lerp(.9, 1, a)})`; });
      $('#rows').style.opacity = P(t, tIn + .3, .5);
      const s = P(t, tRows + .2, .4, ease.io2); $('#strike').style.transform = `scaleX(${s})`; $('#norows').style.opacity = s;
      const c = P(t, tCmd, .5); $('#cmd').style.opacity = c; $('#cmd').style.transform = `translateY(${(1 - c) * 20}px)`;
      $('#arr').style.strokeDashoffset = 1 - P(t, tCmd + .5, .7, ease.io2);
      const hit = P(t, tCmd + 1.2, .3);
      $('#ctr').textContent = hit > .5 ? '42' : '41'; $('#ctr').style.color = hit > .5 ? '#fff' : '';
      tl[0].style.boxShadow = `0 0 0 ${(Math.sin(hit * Math.PI) * 12).toFixed(1)}px rgba(255,162,77,.3)`;
    });
  }

  // ================================================== B: where a call's time goes; RAM is the limit
  {
    const tNet = C("so almost all of a call's time"), tExp = C('Memory is also why'), tRam = C('one server holds only');
    const card = S.mk(`
      <div style="position:absolute;left:70px;top:56px;font:600 52px/1 var(--sans);letter-spacing:-.03em">Where one call's time goes</div>
      <div style="position:absolute;left:70px;top:160px;width:1260px;height:84px;border-radius:18px;background:rgba(255,255,255,.04);overflow:hidden">
        <div id="mem" style="position:absolute;left:0;top:0;height:100%;width:10px;background:var(--peach)"></div>
        <div id="net" style="position:absolute;left:10px;top:0;height:100%;width:0;background:rgba(61,181,255,.5)"></div></div>
      <div id="memL" style="position:absolute;left:70px;top:262px;font:500 30px/1.3 var(--mono);color:var(--peach-edge)">▲ reading memory: nanoseconds</div>
      <div id="netL" style="position:absolute;right:100px;top:183px;text-align:right;font:500 32px/1.2 var(--mono);color:#fff">the network: under 1 ms in one data centre</div>
      <div id="ram" style="position:absolute;left:70px;top:380px;width:1260px">
        <div style="display:flex;align-items:center;gap:24px">${K.icon('chip', 64, 'var(--peach-edge)', 1.5)}<div style="font:600 44px/1 var(--sans);letter-spacing:-.02em">Memory is also the limit</div></div>
        <div style="margin-top:26px;height:56px;border-radius:14px;background:rgba(255,255,255,.06);overflow:hidden"><div id="fill" style="height:100%;width:0;background:linear-gradient(90deg,var(--peach),var(--alert))"></div></div>
        <div id="ramL" style="margin-top:14px;font:500 30px/1.3 var(--mono);color:var(--ink-2)">one server holds only as much as its RAM</div></div>`,
      'left:260px;top:210px;width:1400px;height:620px', S.main, 'card');
    S.rv(card, tMem - .2, { tilt: true, out: tBig - .3, od: .6, d: .8 });
    const $ = q => card.querySelector(q);
    S.each(t => {
      $('#memL').style.opacity = P(t, C('Reading memory'), .5);
      const n = P(t, tNet, 1.4, ease.o3); $('#net').style.width = (n * 1250) + 'px'; $('#netL').style.opacity = n;
      const r = P(t, tExp, .6); $('#ram').style.opacity = r; $('#ram').style.transform = `translateY(${(1 - r) * 24}px)`;
      $('#fill').style.width = (P(t, tExp + .4, 2.4, ease.io2) * 100) + '%';
      $('#ramL').style.opacity = P(t, tRam - .1, .5);
    });
  }

  // ================================================== C: one thread (the article's figure)
  S.fig('redis-onethread', { in: tBig - .2, out: tipAt - .3, maxW: 1640, cy: 530, od: .6,
    map: K.steps([[tBig - .2, 0], [C('So when two servers') - .2, 1], [C('The flip side') - .2, 2], [C('Use the scan command') - .2, 3]]) });

  S.dimMain(tipAt);
  S.tip(tipAt, 'Memory, simple commands,<br>one command at a time.');
};

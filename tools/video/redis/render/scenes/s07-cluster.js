SCENES['s07-cluster'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tSlots = C('Every key belongs'), tMulti = C('A command that touches'), tHot = C('And watch for hot keys');
  const pbox = (x, y, w, name, sub, id = '') => `<div ${id ? `id="${id}"` : ''} style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:150px;border-radius:26px;background:color-mix(in srgb, var(--peach) 14%, var(--card));border:2px solid var(--peach);padding:22px 26px">
    <div style="font:600 38px/1 var(--sans)">${name}</div><div style="font:500 28px/1.3 var(--mono);color:var(--ink-2);margin-top:10px">${sub}</div></div>`;

  // ================================================== A: one primary's limits, then several primaries
  {
    const tCore = C('and runs commands on one core'), tSplit = C('splits the keys');
    const card = S.mk(`
      <div id="one" style="position:absolute;left:0;top:0;width:1400px;height:620px">
        <div style="position:absolute;left:70px;top:50px;font:600 52px/1 var(--sans);letter-spacing:-.03em">One primary</div>
        <div style="position:absolute;left:70px;top:170px;width:1260px">
          <div style="font:500 30px/1 var(--mono);color:var(--ink-2);margin-bottom:16px">memory: what fits in one machine</div>
          <div style="height:64px;border-radius:16px;background:rgba(255,255,255,.06);overflow:hidden"><div id="mf" style="height:100%;width:0;background:linear-gradient(90deg,var(--peach),var(--alert))"></div></div></div>
        <div id="cpu" style="position:absolute;left:70px;top:360px;width:1260px">
          <div style="font:500 30px/1 var(--mono);color:var(--ink-2);margin-bottom:16px">commands: one core</div>
          <div style="display:flex;gap:18px">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<div style="width:120px;height:96px;border-radius:16px;${i ? 'background:rgba(255,255,255,.05);border:2px solid var(--line)' : 'background:color-mix(in srgb, var(--peach) 30%, var(--card));border:2px solid var(--peach)'}"></div>`).join('')}</div></div></div>
      <div id="many" style="position:absolute;left:0;top:0;width:1400px;height:620px">
        <div style="position:absolute;left:70px;top:50px;font:600 52px/1 var(--sans);letter-spacing:-.03em">Redis Cluster: several primaries</div>
        ${['A', 'B', 'C'].map((n, i) => `<div class="pm" style="position:absolute;left:${70 + i * 430}px;top:200px;width:400px">${pbox(0, 0, 400, 'Primary ' + n, 'a third of the slots')}
          <div style="position:absolute;left:0;top:180px;width:400px;height:40px;border-radius:12px;background:rgba(255,255,255,.06);overflow:hidden"><div style="height:100%;width:40%;background:var(--peach)"></div></div>
          <div style="position:absolute;left:0;top:240px;font:500 28px/1 var(--mono);color:var(--ink-3)">own memory, own core</div></div>`).join('')}</div>`,
      'left:260px;top:210px;width:1400px;height:620px', S.main, 'card');
    S.rv(card, 1.0, { tilt: true, out: tSlots - .3, od: .5, d: .8 });
    const $ = q => card.querySelector(q), pm = [...card.querySelectorAll('.pm')];
    S.each(t => {
      $('#mf').style.width = (P(t, 1.4, 1.8, ease.io2) * 100) + '%';
      $('#cpu').style.opacity = P(t, tCore, .5);
      const m = P(t, tSplit - .2, .6); $('#one').style.opacity = 1 - m; $('#many').style.opacity = m;
      pm.forEach((e, i) => { const a = P(t, tSplit + i * .25, .5); e.style.opacity = a; e.style.transform = `translateY(${(1 - a) * 30}px)`; });
    });
  }

  // ================================================== B: slots and routing (the article's figure)
  S.fig('redis-slots', { in: tSlots - .2, out: tMulti - .3, maxW: 1640, cy: 525, od: .5,
    map: K.steps([[tSlots - .2, 0], [C('Each primary owns') - .2, 1], [C('If a slot has moved') - .2, 3]]) });

  // ================================================== C: several keys need one slot: hash tags
  {
    const tTag = C('A hash tag does that'), tBr = C('only the part in braces'), tTog = C('land together');
    const line = (id, y, cmd, a, b, verdict, col) => `<div id="${id}" style="position:absolute;left:70px;top:${y}px;width:1260px">
      <div>${K.cmd(cmd, 32)}</div>
      <div style="display:flex;align-items:center;gap:22px;margin-top:20px;font:500 30px/1.2 var(--mono);color:var(--ink-2)">${a}<span style="color:var(--ink-3)">·</span>${b}<span class="v" style="margin-left:auto">${K.pill(verdict, col, col === 'var(--ok)' ? 'rgba(117,208,121,.12)' : 'rgba(255,138,138,.12)')}</span></div></div>`;
    const card = S.mk(`
      <div style="position:absolute;left:70px;top:50px;font:600 52px/1 var(--sans);letter-spacing:-.03em">Several keys, one slot</div>
      ${line('l1', 160, 'MGET cart:77 profile:77', 'cart:77 → slot 14,451', 'profile:77 → slot 3,120', 'CROSSSLOT error', 'var(--alert)')}
      ${line('l2', 380, 'MGET {user:77}:cart {user:77}:profile', 'hashes <b style="color:var(--peach-edge)">user:77</b> → slot 15,358', 'the same slot', 'one node: OK', 'var(--ok)')}`,
      'left:260px;top:210px;width:1400px;height:620px', S.main, 'card');
    S.rv(card, tMulti - .2, { tilt: true, out: tHot - .3, od: .5, d: .8 });
    const $ = q => card.querySelector(q);
    S.each(t => {
      $('#l1').style.opacity = P(t, tMulti + .2, .5); $('#l1 .v').style.opacity = P(t, C('all in one slot'), .4);
      $('#l2').style.opacity = P(t, tTag, .5); $('#l2 .v').style.opacity = P(t, tTog - .3, .4);
      $('#l1').style.filter = t > tTag ? `opacity(${lerp(1, .5, P(t, tTag, .5))})` : '';
    });
  }

  // ================================================== D: hot keys: splitting spreads keys, not traffic
  {
    const tSpread = C('Splitting spreads keys'), tMenu = C('If one menu gets');
    const col = (i, n) => `<div class="hc" style="position:absolute;left:${280 + i * 360}px;top:0;width:300px;height:470px">
      <div class="kb" style="position:absolute;left:30px;bottom:110px;width:100px;height:120px;border-radius:12px 12px 0 0;background:rgba(255,255,255,.18)"></div>
      <div class="tb" style="position:absolute;left:160px;bottom:110px;width:100px;height:60px;border-radius:12px 12px 0 0;background:var(--peach)"></div>
      <div style="position:absolute;left:0;bottom:30px;width:300px;text-align:center;font:600 36px/1 var(--sans)">Primary ${n}</div></div>`;
    const card = S.mk(`
      <div style="position:absolute;left:70px;top:50px;font:600 52px/1 var(--sans);letter-spacing:-.03em">Spread keys are not spread traffic</div>
      <div style="position:absolute;left:0;top:130px;width:1400px;height:470px">${['A', 'B', 'C'].map((n, i) => col(i, n)).join('')}
        <div style="position:absolute;left:70px;top:230px;display:flex;flex-direction:column;gap:22px;font:500 28px/1 var(--mono)">
          <span style="display:flex;align-items:center;gap:12px;color:var(--ink-2)"><i style="width:22px;height:22px;border-radius:6px;background:rgba(255,255,255,.3)"></i>keys</span>
          <span style="display:flex;align-items:center;gap:12px;color:var(--peach-edge)"><i style="width:22px;height:22px;border-radius:6px;background:var(--peach)"></i>reads</span></div>
        <div id="hot" style="position:absolute;left:${280 + 2 * 360 + 300 - 20}px;top:0;white-space:nowrap;transform:translateX(-100%)">${K.pill('menu:42: 50,000 reads/s', 'var(--alert)', 'rgba(255,138,138,.14)', 'font-size:30px')}</div></div>`,
      'left:260px;top:210px;width:1400px;height:620px', S.main, 'card');
    S.rv(card, tHot - .2, { tilt: true, out: tipAt - .3, od: .5, d: .8 });
    const $ = q => card.querySelector(q), tb = [...card.querySelectorAll('.tb')], kb = [...card.querySelectorAll('.kb')];
    S.each(t => {
      kb.forEach(e => e.style.opacity = P(t, tSpread, .5));
      const h = P(t, tMenu + .3, 1.6, ease.o3);
      tb.forEach((e, i) => { e.style.opacity = P(t, tSpread + .8, .5); e.style.height = (i === 2 ? lerp(60, 260, h) : 60) + 'px'; e.style.background = i === 2 && h > .6 ? 'var(--alert)' : 'var(--peach)'; });
      $('#hot').style.opacity = P(t, tMenu + .6, .5);
    });
  }

  S.dimMain(tipAt);
  S.tip(tipAt, '16,384 slots; clients route by slot.<br>Name your hot keys.');
};

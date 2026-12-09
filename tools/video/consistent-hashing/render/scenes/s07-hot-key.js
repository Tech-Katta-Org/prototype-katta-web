SCENES['s07-hot-key'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview'), tIn = S.docked();
  const tUneven = C('It does not'), tSix = C('At six'), tKey = C('The key menu'), t64 = C('sixty-four thousand'), t16 = C('one point six'), tMore = C('More nodes'), tVirt = C('virtual nodes and'), tCop = C('copies do'),
    tHash = C('Hashing places'), tF1 = C('First fix'), t50 = C('Redis sees'), tCost1 = C('The cost'), tF2 = C('Second fix'), tPick = C('let each reader'), tEach = C('Each copy'), tCost2 = C('The cost', 1);
  const NODES = 'ABCDE', COLN = { A: '61,181,255', B: '61,220,151', C: '207,202,219', D: '255,122,198', E: '201,139,255' };

  // ================================================== A: one key, one node
  {
    const SC = 800 / 70000, X0 = 110, RH = 92;
    let h = `<div id="hd" style="position:absolute;left:50px;top:30px;white-space:nowrap">${K.pill('18:00 · Casa Verde · restaurant 42 · menu:42', 'var(--lilac-edge)', 'rgba(201,139,255,.16)', 'font-size:32px;padding:10px 28px')}</div>
      ${K.kick('READS A SECOND, PER NODE', 'left:50px;top:116px')}`;
    NODES.split('').forEach((l, i) => {
      const y = 180 + i * RH;
      h += `<div style="position:absolute;left:50px;top:${y}px;font:600 44px/64px var(--sans)">${l}</div>
        <div style="position:absolute;left:${X0}px;top:${y}px;width:${34000 * SC}px;height:64px;border-radius:14px;background:rgba(255,255,255,.18);border:2px solid rgba(255,255,255,.55)" id="o${i}"></div><div id="ol${i}" style="position:absolute;left:${X0 + 34000 * SC + 18}px;top:${y}px;font:500 30px/64px var(--mono);color:var(--ink-3)">34,000</div>`;
    });
    h += `<div id="hot" style="position:absolute;left:${X0 + 34000 * SC}px;top:${180 + RH}px;height:64px;width:0;border-radius:0 14px 14px 0;background:rgba(255,138,138,.3);border:2px solid var(--alert)"></div>
      <div id="hotl" style="position:absolute;left:${X0 + 34000 * SC + 12}px;top:${180 + RH}px;font:600 30px/64px var(--mono);color:var(--alert);white-space:nowrap">+ 30,000 menu:42</div>
      <div id="tv" style="position:absolute;left:${X0 + 64000 * SC + 20}px;top:${180 + RH}px;font:600 40px/64px var(--mono);white-space:nowrap">64,000</div>
      <div id="ev" style="position:absolute;left:${X0 + 40000 * SC}px;top:160px;width:0;height:470px;border-left:4px dashed var(--ok)"></div>
      <div id="evl" style="position:absolute;left:${X0 + 40000 * SC + 14}px;top:638px;font:500 28px/1 var(--mono);color:var(--ok);white-space:nowrap">even share: 40,000</div>
      <div id="x16" style="position:absolute;left:1120px;top:300px;font:600 130px/1 var(--sans);letter-spacing:-.04em;color:var(--alert)">1.6×</div>
      <div id="x16s" style="position:absolute;left:1124px;top:440px;font:500 32px/1.3 var(--mono);color:var(--ink-3)">an even share</div>
      <div id="no" style="position:absolute;left:1120px;top:520px;width:500px"></div>
      <div id="cant" style="position:absolute;left:50px;top:690px;font:600 46px/1 var(--sans);letter-spacing:-.02em;white-space:nowrap">Hashing places a key. It cannot split one.</div>`;
    const card = S.mk(h, 'left:130px;top:150px;width:1660px;height:770px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .8, out: tF1 - .5 });
    const $ = id => card.querySelector('#' + id);
    for (let i = 0; i < 5; i++) { const e = $('o' + i), w = 34000 * SC; K.show(S, e, tIn + .4 + i * .1, { dy: 0 }); S.each(t => { e.style.width = (w * P(t, tIn + .4 + i * .1, .7, ease.o3)) + 'px'; }); }
    K.show(S, $('hd'), tSix - .1, { dy: 10 });
    for (let i = 0; i < 5; i++) { K.show(S, $('ol' + i), tIn + 1.0 + i * .1, { dy: 0, out: i === 1 ? tKey + .2 : undefined }); }
    const hot = $('hot'); K.show(S, hot, tKey, { dy: 0 }); K.show(S, $('hotl'), tKey + .6, { dy: 0 });
    S.each(t => { hot.style.width = (30000 * SC * P(t, tKey + .3, .9, ease.o3)) + 'px'; $('hotl').style.opacity = P(t, tKey + .6, .4) * (1 - P(t, t64 - .1, .3)); });
    K.show(S, $('tv'), t64 - .1, { dy: 0 });
    K.show(S, $('ev'), t64 - .2, { dy: 0 }); K.show(S, $('evl'), t64 - .2, { dy: 0 });
    S.each(t => { $('ev').style.width = '4px'; });
    K.show(S, $('x16'), t16 - .1, { dy: 12 }); K.show(S, $('x16s'), t16 + .2, { dy: 8 });
    $('no').innerHTML = ['more nodes', 'virtual nodes', 'copies'].map(x => `<div class="n" style="display:flex;align-items:center;gap:16px;margin-bottom:16px;font:600 36px/1 var(--sans)">${K.cross(40)}<span>${x}</span><span style="font:500 28px/1 var(--mono);color:var(--ink-3)">no change</span></div>`).join('');
    [...$('no').children].forEach((c, i) => K.show(S, c, [tMore, tVirt, tCop][i] - .1, { dy: 8 }));
    K.show(S, $('cant'), tHash - .1, { dy: 10 });
  }

  // ================================================== B: fix 1, a copy in each app server
  {
    let h = `${K.kick('FIX 1 · A COPY IN EACH APP SERVER', 'left:50px;top:40px')}`;
    for (let i = 0; i < 12; i++) h += `<div class="as" style="position:absolute;left:${50 + (i % 4) * 190}px;top:${130 + (i / 4 | 0) * 150}px;width:170px;height:130px;border-radius:22px;background:rgba(61,181,255,.12);border:2px solid var(--sky);text-align:center">
        <div style="margin-top:14px;color:var(--sky-edge)">${K.icon('server', 40, 'currentColor', 1.8)}</div><div style="font:600 26px/1 var(--mono);margin-top:10px;color:var(--lilac-edge)">menu:42</div><div style="font:500 24px/1 var(--mono);color:var(--ink-3);margin-top:8px">2 s</div></div>`;
    h += `<div id="n100" style="position:absolute;left:50px;top:590px;font:500 30px/1 var(--mono);color:var(--ink-3)">100 app servers, 12 shown</div>
      <div id="rn" style="position:absolute;left:960px;top:150px;width:280px;height:160px;border-radius:26px;background:var(--sunken);border:2px solid var(--mint);padding:22px 26px"><div style="font:600 44px/1 var(--sans)">Redis</div><div style="font:500 30px/1.3 var(--mono);color:var(--ink-3);margin-top:12px">menu:42</div></div>
      <div id="r1" style="position:absolute;left:960px;top:360px;font:500 28px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em">READS A SECOND</div>
      <div id="r30" style="position:absolute;left:960px;top:410px;font:600 76px/1 var(--mono);letter-spacing:-.03em;color:var(--alert)">30,000</div>
      <div id="r50" style="position:absolute;left:960px;top:410px;font:600 76px/1 var(--mono);letter-spacing:-.03em;color:var(--ok)">about 50</div>
      <div id="c1" style="position:absolute;left:960px;top:560px;width:640px">${K.pill('a menu change shows up 2 s late', 'var(--warn)', 'rgba(255,170,92,.14)', 'font-size:32px;padding:10px 26px')}</div>
      <svg width="1660" height="700" style="position:absolute;left:0;top:0;overflow:visible"><path id="ar" d="M800 340 C880 340 880 230 950 230" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="4" stroke-dasharray="4 10"/></svg>`;
    const card = S.mk(h, 'left:130px;top:190px;width:1660px;height:710px', S.main, 'card');
    S.rv(card, tF1 - .15, { tilt: true, d: .8, out: tF2 - .45 });
    const $ = id => card.querySelector('#' + id);
    [...card.querySelectorAll('.as')].forEach((e, i) => K.show(S, e, tF1 + .3 + i * .06, { dy: 0, s: .9 }));
    K.show(S, $('n100'), tF1 + .8, { dy: 0 }); K.show(S, $('rn'), tF1 + .4, { dx: 20, dy: 0 }); K.show(S, $('r1'), tF1 + .6, { dy: 0 });
    S.each(t => { $('ar').style.opacity = P(t, tF1 + .8, .4); $('ar').setAttribute('stroke-dashoffset', (-t * 30) % 14); });
    K.show(S, $('r30'), tF1 + .7, { dy: 8, out: t50 });
    K.show(S, $('r50'), t50, { dy: 8 });
    S.each(t => { $('r30').style.textDecoration = t > t50 - 1 && t < t50 ? 'line-through' : 'none'; });
    K.show(S, $('c1'), tCost1 - .1, { dy: 10 });
  }

  // ================================================== C: fix 2, eight copies of the key
  {
    const NX = i => 70 + i * 305;
    let h = `${K.kick('FIX 2 · EIGHT KEYS, EIGHT PLACES', 'left:50px;top:40px')}`;
    const PL = [0, 1, 2, 2, 3, 4, 0, 4]; // which node each copy lands on (two share one by chance)
    NODES.split('').forEach((l, i) => { h += `<div id="nd${i}" style="position:absolute;left:${NX(i)}px;top:130px;width:270px;height:310px;border-radius:26px;background:var(--sunken);border:2px solid rgba(${COLN[l]},.7)"><div style="position:absolute;left:24px;top:18px;font:600 50px/1 var(--sans);color:rgb(${COLN[l]})">${l}</div></div>`; });
    const slot = [0, 0, 0, 0, 0];
    PL.forEach((n, k) => { const j = slot[n]++; h += `<div id="k${k}" style="position:absolute;left:${NX(n) + 18}px;top:${200 + j * 110}px;width:234px;height:96px;border-radius:18px;background:rgba(201,139,255,.14);border:2px solid var(--lilac);padding:12px 16px"><div style="font:600 28px/1 var(--mono)">menu:42#${k}</div><div class="rt" style="font:500 28px/1 var(--mono);color:var(--lilac-edge);margin-top:14px">3,750/s</div></div>`; });
    h += `<div id="rd" style="position:absolute;left:50px;top:480px;font:600 44px/1.1 var(--sans);letter-spacing:-.02em">30,000 ÷ 8 = <span style="color:var(--ok)">3,750</span> reads/s each</div>
      <div id="pk" style="position:absolute;left:50px;top:560px">${K.pill('each reader picks one suffix at random', 'var(--ink-2)', 'rgba(255,255,255,.08)', 'font-size:32px;padding:10px 26px')}</div>
      <div id="c2" style="position:absolute;left:50px;top:630px">${K.pill('a change must be written to all 8', 'var(--warn)', 'rgba(255,170,92,.14)', 'font-size:32px;padding:10px 26px')}</div>`;
    const card = S.mk(h, 'left:130px;top:190px;width:1660px;height:710px', S.main, 'card');
    S.rv(card, tF2 - .15, { tilt: true, d: .8, out: tipAt - .5 });
    const $ = id => card.querySelector('#' + id);
    NODES.split('').forEach((l, i) => K.show(S, $('nd' + i), tF2 + .2 + i * .08, { dy: 0 }));
    for (let k = 0; k < 8; k++) { K.show(S, $('k' + k), C('store the value') + k * .25, { dy: 8, s: .92 }); const rt = $('k' + k).querySelector('.rt'); S.each(t => { rt.style.opacity = P(t, tEach, .4); }); }
    // a reader picking: a lilac glow cycles through the copies
    S.each(t => { for (let k = 0; k < 8; k++) { const on = t > tPick && t < tEach + 3 && Math.floor((t - tPick) / .42 + k * 0 ) % 8 === k; $('k' + k).style.boxShadow = on ? '0 0 26px -2px rgba(201,139,255,.85)' : 'none'; } });
    K.show(S, $('pk'), tPick - .1, { dy: 10 }); K.show(S, $('rd'), tEach - .1, { dy: 10 }); K.show(S, $('c2'), tCost2 - .1, { dy: 10 });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Hashing balances keys, not reads. Ask how stale the value may be.');
};

SCENES['s08-slots'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview'), tIn = S.docked();
  const tFixed = C('Redis Cluster uses'), tSplit = C('It splits'), tKey = C("A key's slot"), tRange = C('Each node serves'), tOwners = C('The slots are fixed'), tAdd = C('Add E'), tFifth = C('a fifth of the slots'),
    tOne = C('a slot at a time'), t8m = C('Again about'), tMoved = C('A client that asks'), tTag = C('Put braces'), tShare = C('so related keys'), tRest = C('Do not tag'), tCass = C('Cassandra keeps'), tChoose = C('To choose');
  const COLN = { A: '61,181,255', B: '61,220,151', C: '207,202,219', D: '255,122,198', E: '201,139,255' };

  // ================================================== A: 16,384 slots, and moving a fifth of them
  {
    const SX = 60, SW = 1540, SY = 130, SH = 84, seg = SW / 4, blk = SW * 819 / 16384;
    let h = `${K.kick('REDIS CLUSTER · FIXED HASH SLOTS', 'left:60px;top:40px')}
      <div id="sl" style="position:absolute;left:${SX}px;top:${SY - 6}px;font:600 46px/1 var(--mono);letter-spacing:-.03em;white-space:nowrap"></div>`;
    'ABCD'.split('').forEach((l, i) => {
      h += `<div id="s${l}" style="position:absolute;left:${SX + i * seg + (i ? 3 : 0)}px;top:${SY + 50}px;width:${seg - (i ? 3 : 0) - (i < 3 ? 3 : 0)}px;height:${SH}px;border-radius:14px;background:rgba(${COLN[l]},.28);border:2px solid rgb(${COLN[l]})"></div>
        <div id="t${l}" style="position:absolute;left:${SX + i * seg + 8}px;top:${SY + 50 + SH + 14}px;font:500 28px/1.25 var(--mono);color:rgb(${COLN[l]});white-space:nowrap"><b style="font:600 36px var(--sans)">${l}</b>  ${(i * 4096).toLocaleString('en-US')}–${((i + 1) * 4096 - 1).toLocaleString('en-US')}</div>
        <div id="m${l}" style="position:absolute;left:${SX + (i + 1) * seg - blk - (i < 3 ? 3 : 0)}px;top:${SY + 50}px;width:${blk}px;height:${SH}px;border-radius:12px;background:rgba(201,139,255,.55);border:2px solid var(--lilac)"></div>`;
    });
    h += `<div id="f" style="position:absolute;left:60px;top:370px;width:1000px;padding:26px 34px;border-radius:24px;background:var(--sunken);border:2px solid rgba(255,255,255,.14)"><div style="font:500 28px/1 var(--mono);color:var(--ink-3);margin-bottom:14px">THE SLOT OF A KEY</div><div style="font:600 52px/1.1 var(--mono);letter-spacing:-.03em">CRC16(key) <span style="color:var(--lilac-edge)">mod</span> 16384</div></div>
      <div id="fx" style="position:absolute;left:60px;top:560px;width:900px">${K.pill('slots are fixed · only the owners change', 'var(--lilac-edge)', 'rgba(201,139,255,.16)', 'font-size:34px;padding:12px 30px')}</div>
      <div id="er" style="position:absolute;left:60px;top:352px;width:${blk * 4 + 20}px;height:${SH + 6}px"></div>
      <div id="el" style="position:absolute;left:${blk * 4 + 90}px;top:366px;font:600 40px/1.2 var(--sans)"></div>
      <div id="mv" style="position:absolute;left:60px;top:500px;width:1500px"></div>`;
    const card = S.mk(h, 'left:130px;top:190px;width:1660px;height:710px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .8, out: tTag - .5 });
    const $ = id => card.querySelector('#' + id);
    // the whole strip as one bar first
    const sl = $('sl'); S.each(t => { sl.textContent = t < tSplit ? '' : '16,384 slots'; sl.style.opacity = P(t, tSplit, .5); });
    'ABCD'.split('').forEach((l, i) => { K.show(S, $('s' + l), tSplit + .3 + i * .18, { dy: 0, s: .98 }); K.show(S, $('t' + l), tRange - .1 + i * .3, { dy: 6 }); K.show(S, $('m' + l), tFifth - .1 + i * .25, { dy: 0 }); });
    // the formula
    K.show(S, $('f'), tKey - .15, { dy: 12, out: tRange - .3 });
    K.show(S, $('fx'), tOwners - .1, { dy: 10, out: tAdd - .4 });
    // blocks move down into E's row, one by one
    const eblocks = [0, 1, 2, 3].map(i => { const b = S.mk('', `left:${60 + i * blk}px;top:352px;width:${blk - 4}px;height:${SH}px;border-radius:12px;background:rgba(201,139,255,.55);border:2px solid var(--lilac)`, card); return b; });
    'ABCD'.split('').forEach((l, i) => { const at = tOne - .6 + i * .45; S.each(t => { const k = P(t, at, .8, ease.io2), m = $('m' + l); const x0 = parseFloat(m.style.left), y0 = SY + 50, x1 = 60 + i * blk, y1 = 352; m.style.opacity = (P(t, tFifth - .1 + i * .25, .4) * (1 - (k > 0 ? 1 : 0))).toFixed(3); const b = eblocks[i]; b.style.opacity = k > 0 ? 1 : 0; b.style.left = lerp(x0, x1, k) + 'px'; b.style.top = lerp(y0, y1, k) + 'px'; }); });
    const el = $('el'); K.show(S, el, tOne + 1.0, { dx: -12, dy: 0 });
    el.innerHTML = `<span style="color:var(--lilac-edge);font:600 50px var(--sans)">E</span> <span style="font:500 32px var(--mono)">about 3,277 slots</span><div style="font:500 30px/1.3 var(--mono);color:var(--ink-3);margin-top:8px">≈ 819 from each node</div>`;
    const pm = S.mk(`${K.pill('about 8 million keys: a fifth', 'var(--ok)', 'rgba(117,208,121,.14)', 'font-size:34px;padding:10px 28px')}`, 'left:60px;top:470px', card);
    K.show(S, pm, t8m - .1, { dy: 10, out: tMoved - .3 });
    // MOVED
    const mv = $('mv');
    mv.innerHTML = `<div style="display:flex;align-items:center;gap:22px;flex-wrap:nowrap">
      <div style="padding:16px 26px;border-radius:20px;background:var(--sunken);border:2px solid rgba(255,255,255,.18);font:600 34px/1 var(--sans)">client</div>
      <div style="font:500 30px/1 var(--mono);color:var(--ink-2);white-space:nowrap">GET order:9101 →</div>
      <div style="padding:16px 26px;border-radius:20px;background:rgba(61,181,255,.14);border:2px solid var(--sky);font:600 34px/1 var(--sans)">A</div>
      <div id="rp" style="font:600 32px/1 var(--mono);color:var(--lilac-edge);white-space:nowrap">← -MOVED slot, address of the right node</div></div>`;
    K.show(S, mv, tMoved - .1, { dy: 12, out: tTag - .6 });
    K.show(S, mv.querySelector('#rp'), C('gets MOVED') - .1, { dx: 20, dy: 0 });
  }

  // ================================================== B: hash tags
  {
    let h = `${K.kick('HASH TAGS · ONLY THE PART IN BRACES IS HASHED', 'left:60px;top:40px')}
      <div id="k1" style="position:absolute;left:60px;top:130px;font:600 44px/1 var(--mono)"><span style="color:var(--ink-3)">{</span><span style="color:var(--lilac-edge)">order:9101</span><span style="color:var(--ink-3)">}</span>.status</div>
      <div id="k2" style="position:absolute;left:60px;top:210px;font:600 44px/1 var(--mono)"><span style="color:var(--ink-3)">{</span><span style="color:var(--lilac-edge)">order:9101</span><span style="color:var(--ink-3)">}</span>.items</div>
      <div id="ar" style="position:absolute;left:760px;top:152px;font:600 52px/1 var(--sans);color:var(--ink-3)">→</div>
      <div id="sl1" style="position:absolute;left:850px;top:120px;width:620px;height:160px;border-radius:26px;background:rgba(201,139,255,.14);border:2px solid var(--lilac);padding:26px 32px"><div style="font:500 28px/1 var(--mono);color:var(--ink-3)">ONE SLOT · ONE NODE</div><div style="font:600 46px/1.1 var(--sans);margin-top:16px;color:var(--lilac-edge)">related keys share a slot</div></div>
      <div id="rk" style="position:absolute;left:60px;top:370px;width:1500px;height:300px;border-radius:26px;background:var(--sunken);border:2px solid var(--alert);padding:30px 36px">
        <div style="font:600 44px/1 var(--mono)"><span style="color:var(--ink-3)">{</span><span style="color:var(--alert)">restaurant:42</span><span style="color:var(--ink-3)">}</span>.<span style="color:var(--ink-3)">everything</span></div>
        <div style="display:flex;align-items:center;gap:26px;margin-top:34px"><div style="font:600 40px/1.15 var(--sans);letter-spacing:-.02em">one slot, one node: <span style="color:var(--alert)">a hot spot</span></div></div>
        <div style="margin-top:24px;font:500 30px/1.3 var(--mono);color:var(--ink-3)">a busy restaurant keeps one node busy</div></div>`;
    const card = S.mk(h, 'left:130px;top:190px;width:1660px;height:710px', S.main, 'card');
    S.rv(card, tTag - .15, { tilt: true, d: .8, out: tCass - .5 });
    const $ = id => card.querySelector('#' + id);
    K.show(S, $('k1'), tTag + .2, { dy: 10 }); K.show(S, $('k2'), tTag + .9, { dy: 10 }); K.show(S, $('ar'), tShare - .1, { dx: -10, dy: 0 }); K.show(S, $('sl1'), tShare, { dx: 20, dy: 0 });
    K.show(S, $('rk'), tRest - .1, { dy: 14 });
  }

  // ================================================== C: Cassandra, and how to choose
  {
    const html = `${K.kick('CASSANDRA · A REAL RING WITH TOKENS', 'left:60px;top:40px')}
      <svg width="1660" height="710" style="position:absolute;left:0;top:0;overflow:visible"><circle id="cr" cx="300" cy="300" r="170" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="5"/><g id="tk"></g></svg>
      <div id="nt" style="position:absolute;left:640px;top:160px;width:900px"><div style="font:600 44px/1.15 var(--sans);letter-spacing:-.02em">a node with several tokens<br>is a node with several virtual nodes</div>
        <div style="margin-top:34px;font:600 56px/1 var(--mono);letter-spacing:-.03em"><span style="color:var(--ink-3)">num_tokens:</span> <span style="color:var(--lilac-edge)">16</span></div><div style="margin-top:14px;font:500 30px/1 var(--mono);color:var(--ink-3)">the default now · 256 before 4.0</div></div>
      <div id="q" style="position:absolute;left:60px;top:560px;width:1540px;display:flex;gap:26px"></div>`;
    const card = S.mk(html, 'left:130px;top:190px;width:1660px;height:710px', S.main, 'card');
    S.rv(card, tCass - .15, { tilt: true, d: .8, out: tipAt - .5 });
    const $ = id => card.querySelector('#' + id);
    const tg = $('tk'); const cols = ['61,181,255', '61,220,151', '207,202,219', '255,122,198', '201,139,255'];
    for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * Math.PI, c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', 300 + 170 * Math.sin(a)); c.setAttribute('cy', 300 - 170 * Math.cos(a)); c.setAttribute('r', 15); c.setAttribute('fill', '#1C1B24'); c.setAttribute('stroke', `rgb(${cols[(i * 3) % 5]})`); c.setAttribute('stroke-width', 5); tg.appendChild(c); K.fade(S, c, C('with tokens') + i * .08, Infinity, .3); }
    K.show(S, $('nt'), C('sixteen per') - .6, { dy: 12 });
    const qs = ['How often do the nodes change?', 'Who computes the node?'];
    $('q').innerHTML = qs.map(x => K.pill(x, 'var(--lilac-edge)', 'rgba(201,139,255,.16)', 'font-size:34px;padding:14px 32px')).join('');
    [...$('q').children].forEach((e, i) => K.show(S, e, [C('how often'), C('who computes')][i] - .1, { dy: 12 }));
    K.show(S, S.mk(`<div style="font:500 28px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em">TO CHOOSE, ASK</div>`, 'left:60px;top:516px', card), tChoose - .1, { dy: 8 });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Redis Cluster is not a ring: fixed slots, and a resize moves slots.');
};

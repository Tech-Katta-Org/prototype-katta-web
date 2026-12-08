SCENES['s09-results'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  S.chapterHold = 0.9;
  const tipAt = C('In the interview');
  const t177 = C('One hundred seventy-seven'), t72 = C('seventy-two'), t9 = C('nine terabytes'), t4 = C('up from about four');
  const tRead = C('Reading old messages'), tR40 = C('of forty'), tR15 = C('a steady fifteen'), tIns = C('Inserting a message'), tI5 = C('from five'), tI5b = C('a steady five'), tOn = C('The on-call load');
  const tWC = C('During the'), tGoal = C('every goal'), tSpike = C('a spike'), tTook = C('the database took'), tTrouble = C('without trouble');

  // ============================================================ A: big numbers
  {
    const tIn = 1.75, tOut = tRead - .3;
    const W = 1500, H = 640;
    const row = (id, y, from, to, unit, sub) => `<div id="${id}" style="position:absolute;left:70px;top:${y}px;width:1360px;height:230px;border-radius:26px;background:var(--sunken);display:flex;align-items:center;padding:0 50px;gap:34px">
      <span class="fr" style="font:600 120px/1 var(--mono);letter-spacing:-.05em;color:var(--ink-3)">${from}</span>
      <span class="ar" style="font:500 80px/1 var(--sans);color:var(--ink-3)">→</span>
      <span class="to" style="font:600 120px/1 var(--mono);letter-spacing:-.05em;color:var(--acc-edge)">${to}</span>
      <span class="un" style="display:flex;flex-direction:column;gap:12px"><span style="font:600 46px/1 var(--sans)">${unit}</span><span style="font:500 30px/1 var(--mono);color:var(--ink-3)">${sub}</span></span></div>`;
    const html = row('r1', 60, '177', '72', 'nodes', 'Cassandra → ScyllaDB') + row('r2', 340, '~4', '9', 'TB per node', 'disk on each node');
    const card = S.mk(html, `left:210px;top:210px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, d: .9 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      [[$('r1'), t177, t72], [$('r2'), t9, t4]].forEach(([r, a, b], i) => {
        K.fx(r, P(t, a - .4, .5), 30);
        const fr = r.querySelector('.fr'), to = r.querySelector('.to'), ar = r.querySelector('.ar'), un = r.querySelector('.un');
        // row 1: 177 first, then 72. row 2: spoken "nine terabytes ... up from about four": show 9 first, then ~4 slides in
        if (i === 0) { fr.style.opacity = P(t, Math.max(a - .3, 1.85), .4); const k = P(t, b - .3, .5); ar.style.opacity = k; K.fx(to, k, 0, -30); un.style.opacity = P(t, b + .2, .5); }
        else { const k = P(t, b - .3, .5); fr.style.opacity = k; ar.style.opacity = k; K.fx(to, P(t, a - .3, .5), 0, -30); un.style.opacity = P(t, a + .3, .5); }
      });
      $('r1').style.opacity *= lerp(1, .45, P(t, t9 - .4, .5));
    });
  }

  // ============================================================ B: p99 latency bars
  {
    const tIn = tRead - .1, tOut = tWC - .3;
    const W = 1640, H = 740, X0 = 520, SC = 7.6; // px per ms
    const x = ms => X0 + ms * SC;
    let ticks = '';
    for (const g of [0, 25, 50, 75, 100, 125]) ticks += `<div style="position:absolute;left:${x(g)}px;top:120px;width:2px;height:480px;background:rgba(255,255,255,.07)"></div><div style="position:absolute;left:${x(g) - 50}px;top:612px;width:100px;text-align:center;font:500 28px/1 var(--mono);color:var(--ink-3)">${g}</div>`;
    const rowH = (id, y, title, sub) => `<div id="${id}" style="position:absolute;left:60px;top:${y}px;width:440px"><div style="font:600 42px/1.1 var(--sans);letter-spacing:-.02em">${title}</div><div style="font:500 28px/1.2 var(--mono);color:var(--ink-3);margin-top:8px">${sub}</div></div>`;
    const bar = (id, y, a, b, kind, label) => `<div id="${id}" style="position:absolute;left:${x(a)}px;top:${y}px;width:${Math.max(10, (b - a) * SC)}px;height:52px;border-radius:14px;background:${kind === 'alert' ? 'rgba(255,138,138,.35)' : 'var(--acc)'};border:${kind === 'alert' ? '2px solid var(--alert)' : 'none'};transform-origin:0 50%"></div><div id="${id}l" style="position:absolute;left:${x(b) + 20}px;top:${y + 8}px;font:600 34px/1 var(--mono);white-space:nowrap;color:${kind === 'alert' ? 'var(--alert)' : 'var(--acc-edge)'}">${label}</div>`;
    const html = `<div id="hd" style="position:absolute;left:60px;top:40px;display:flex;align-items:baseline;gap:20px"><span style="font:600 56px/1 var(--sans);letter-spacing:-.03em">p99 latency</span><span style="font:500 30px/1 var(--mono);color:var(--ink-3)">in ms · the slow tail</span></div>
      ${ticks}<div style="position:absolute;left:${x(125) + 60}px;top:612px;font:500 28px/1 var(--mono);color:var(--ink-3)">ms</div>
      ${rowH('h1', 160, 'read, old messages', '')}
      ${bar('b1c', 150, 40, 125, 'alert', '')}${bar('b1s', 222, 0, 15, 'acc', '15 ms')}
      ${rowH('h2', 380, 'insert a message', '')}
      ${bar('b2c', 370, 5, 70, 'alert', '')}${bar('b2s', 442, 0, 5, 'acc', '5 ms')}
      <div id="lg" style="position:absolute;left:60px;top:660px;display:flex;gap:40px;font:500 28px/1 var(--mono);color:var(--ink-2)"><span style="display:flex;align-items:center;gap:12px"><i style="width:26px;height:18px;border-radius:5px;background:rgba(255,138,138,.35);border:2px solid var(--alert)"></i>Cassandra: a range</span><span style="display:flex;align-items:center;gap:12px"><i style="width:26px;height:18px;border-radius:5px;background:var(--acc)"></i>ScyllaDB: steady</span></div>
      <div id="oc" style="position:absolute;right:60px;top:648px">${K.chip(K.icon('bell', 30, 'currentColor', 2) + 'on-call load fell', 'ok')}</div>
      <div id="r1v" style="position:absolute;left:${x(40)}px;top:106px;width:${85 * SC}px;text-align:center;font:600 30px/1 var(--mono);color:var(--alert)">40–125 ms</div>
      <div id="r2v" style="position:absolute;left:${x(70) + 20}px;top:378px;font:600 30px/1 var(--mono);color:var(--alert);white-space:nowrap">5–70 ms</div>`;
    const card = S.mk(html, `left:140px;top:150px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, d: .9 });
    const $ = id => card.querySelector('#' + id);
    const sx = (id, k) => { const e = $(id); e.style.transform = `scaleX(${k.toFixed(4)})`; e.style.opacity = k > .01 ? 1 : 0; };
    S.each(t => {
      K.fx($('hd'), P(t, tRead - .1, .5));
      K.fx($('h1'), P(t, tRead, .5), 0, -20); K.fx($('h2'), P(t, tIns - .2, .5), 0, -20);
      sx('b1c', P(t, tR40 - .3, .9, ease.io3)); $('r1v').style.opacity = P(t, tR40 + .4, .5);
      sx('b1s', P(t, tR15 - .3, .6, ease.io3)); $('b1sl').style.opacity = P(t, tR15 + .1, .4);
      sx('b2c', P(t, tI5 - .3, .9, ease.io3)); $('r2v').style.opacity = P(t, tI5 + .4, .5);
      sx('b2s', P(t, tI5b - .3, .6, ease.io3)); $('b2sl').style.opacity = P(t, tI5b + .1, .4);
      $('lg').style.opacity = P(t, tR15 + .4, .5);
      K.fx($('oc'), P(t, tOn - .3, .5), 0, 20);
    });
  }

  // ============================================================ C: World Cup final, schematic
  {
    const tIn = tWC - .1;
    const W = 1640, H = 720, GX = 80, GW = 1460, GY = 180, GH = 380, N = 240;
    const goals = [.18, .3, .52, .68, .8, .9];
    const msg = u => { let v = .14 + .03 * Math.sin(u * 37) + .02 * Math.sin(u * 91); for (const g of goals) v += .7 * Math.exp(-Math.pow((u - g) / .012, 2)) + .12 * Math.exp(-Math.pow((u - g - .02) / .03, 2)); return v; };
    let pts = [];
    for (let i = 0; i <= N; i++) { const u = i / N; pts.push([GX + u * GW, GY + GH - msg(u) * GH * .95]); }
    const html = `<div id="hd" style="position:absolute;left:70px;top:44px;display:flex;align-items:center;gap:26px"><span style="font:600 56px/1 var(--sans);letter-spacing:-.03em">World Cup final, 2022</span><span style="font:500 30px/1 var(--mono);color:var(--ink-3)">messages sent, over the match</span></div>
      <svg width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible">
        <line x1="${GX}" y1="${GY + GH}" x2="${GX + GW}" y2="${GY + GH}" stroke="rgba(255,255,255,.3)" stroke-width="3"/>
        <line x1="${GX}" y1="${GY - 10}" x2="${GX}" y2="${GY + GH}" stroke="rgba(255,255,255,.3)" stroke-width="3"/>
        <clipPath id="s9c"><rect id="clip" x="${GX}" y="0" width="0" height="${H}"/></clipPath>
        <g clip-path="url(#s9c)"><polyline points="${pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="var(--acc)" stroke-width="5" stroke-linejoin="round"/></g>
        <g id="gm"></g></svg>
      <div id="sp" style="position:absolute;left:${GX + goals[2] * GW + 30}px;top:${GY - 40}px">${K.chip('each goal: a spike', 'acc')}</div>
      <div id="db" style="position:absolute;left:${GX}px;top:${GY + GH + 40}px;display:flex;align-items:center;gap:20px">${K.chip(K.icon('check', 30, 'currentColor', 2.6) + 'the database took each one without trouble', 'ok', 'font-size:32px')}</div>`;
    const card = S.mk(html, `left:140px;top:170px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .9 });
    const $ = id => card.querySelector('#' + id), clip = $('clip'), gm = $('gm');
    goals.forEach(g => gm.insertAdjacentHTML('beforeend', `<circle cx="${(GX + g * GW).toFixed(1)}" cy="${(GY + GH - msg(g) * GH * .95).toFixed(1)}" r="12" fill="var(--acc-edge)"/>`));
    const gms = [...gm.children];
    const tDraw0 = tWC + .3, tDraw1 = tTook;
    S.each(t => {
      K.fx($('hd'), P(t, tWC - .1, .5));
      const k = clamp((t - tDraw0) / (tDraw1 - tDraw0));
      clip.setAttribute('width', (k * GW).toFixed(1));
      gms.forEach((c, i) => { const on = k > goals[i] + .005; c.style.opacity = on ? 1 : 0; c.setAttribute('r', on ? (10 + 4 * Math.max(0, 1 - (k - goals[i]) * 20)).toFixed(1) : 0); });
      K.fx($('sp'), P(t, tSpike - .3, .5), 0, -20);
      K.fx($('db'), P(t, tTrouble - .5, .5), 20);
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Quote the tail, not the average.');
};

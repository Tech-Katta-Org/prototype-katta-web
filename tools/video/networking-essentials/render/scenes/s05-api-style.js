SCENES['s05-api-style'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const W = 1500, H = 600, CX = 210, CY = 250;
  const tRest = C('If the callers are outside'), tGrpc = C('If the callers are your own'), tGql = C('If many app screens'), tTable = tGql + 5.6;
  // ---------- question
  {
    const q = S.mk('Who is calling?', 'left:0;width:1920px;top:340px;text-align:center;font:600 170px/1 var(--sans);letter-spacing:-.05em');
    S.rv(q, C('Ask one question') - .2, { panel: true, out: tRest - .3, od: .5, d: .9, dy: 40 });
  }
  // ---------- tabs
  {
    const tabs = [['REST', 'outside callers', tRest, 560], ['gRPC', 'your own services', tGrpc, 960], ['GraphQL', 'changing screens', tGql, 1360]];
    const row = S.mk('', 'left:0;top:0;width:1920px;height:1080px');
    tabs.forEach((tb, i) => {
      const e = S.mk(`<div style="font:600 46px/1 var(--mono);letter-spacing:-.02em">${tb[0]}</div>`, `left:${tb[3] - 170}px;top:125px;width:340px;height:76px;border-radius:999px;display:flex;align-items:center;justify-content:center;border:2px solid rgba(255,255,255,.2);color:var(--ink-3)`, row);
      S.rv(e, C('who is calling') + i * .12, { out: tTable - .3, od: .5, d: .6, dy: 16 });
      S.each(t => { const k = P(t, tb[2] - .05, .5), off = i < 2 && t >= tabs[i + 1][2] ? 1 : 0; const act = k * (1 - P(t, i < 2 ? tabs[i + 1][2] : 1e9, .4)); e.style.background = `rgba(201,139,255,${(act * .95).toFixed(3)})`; e.style.color = act > .5 ? '#1A1226' : 'var(--ink-3)'; e.style.borderColor = act > .5 ? 'var(--lilac)' : 'rgba(255,255,255,.2)'; });
    });
  }
  // ---------- REST
  {
    const tIn = tRest - .1, tOut = tGrpc - .3;
    const callers = [['store', 'Restaurants', C('restaurants')], ['user', 'Partners', C('partners')], ['globe', 'The website', C('website')]];
    let html = '';
    callers.forEach((c, i) => { html += `<div id="c${i}" style="position:absolute;left:44px;top:${52 + i * 150}px;width:420px;height:122px;border-radius:26px;background:var(--sunken);display:flex;align-items:center;gap:22px;padding:0 28px;font:600 40px/1.1 var(--sans)"><div style="color:var(--lilac-edge)">${K.icon(c[0], 54)}</div>${c[1]}</div>`; });
    const lines = [['GET  ', '/restaurants/42/menu'], ['POST ', '/orders'], ['GET  ', '/orders/9101']];
    html += `<div id="code" style="position:absolute;left:530px;top:52px;width:${W - 530 - 44}px;height:290px;border-radius:26px;background:#14131B;border:1px solid rgba(255,255,255,.08);padding:34px 36px;font:500 42px/1.55 var(--mono)">`;
    lines.forEach((l, i) => { html += `<div id="l${i}" style="white-space:pre"><span style="color:var(--lilac-edge)">${l[0]}</span><span id="lt${i}" style="color:#fff">${l[1]}</span></div>`; });
    html += `</div>`;
    const bul = [['A URL for every thing', C('Every thing has a URL')], ['Works from any language', C('it works from any language')], ['Reads can be cached', C('reads can be cached')]];
    bul.forEach((b, i) => { html += `<div id="bl${i}" style="position:absolute;left:530px;top:${372 + i * 70}px;display:flex;align-items:center;gap:18px;font:600 40px/1 var(--sans)"><div style="width:44px;height:44px;border-radius:50%;background:rgba(61,220,151,.16);display:flex;align-items:center;justify-content:center;color:var(--mint)">${K.icon('check', 28, 'currentColor', 2.8)}</div>${b[0]}</div>`; });
    const card = S.mk(html, `left:${CX}px;top:${CY}px;width:${W}px;height:${H - 20}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const $ = id => card.querySelector('#' + id);
    callers.forEach((c, i) => { const e = $('c' + i); S.each(t => { const a = P(t, (i === 0 ? Math.min(c[2], tRest + .4) : c[2]) - .15, .6, ease.o4); e.style.opacity = a; e.style.transform = `translateX(${(1 - a) * -40}px)`; }); });
    const tU = C('Every thing has a URL');
    S.each(t => { $('code').style.opacity = P(t, tU - .5, .5); });
    lines.forEach((l, i) => { const e = $('lt' + i), ln = $('l' + i); S.each(t => { const k = clamp((t - (tU - .2 + i * .7)) / .65); e.textContent = l[1].slice(0, Math.round(k * l[1].length)); ln.style.opacity = k > 0 ? 1 : 0; }); });
    bul.forEach((b, i) => { const e = $('bl' + i); S.each(t => { const a = P(t, b[1] - .1, .6, ease.o4); e.style.opacity = a; e.style.transform = `translateX(${(1 - a) * 30}px)`; }); });
  }
  // ---------- gRPC
  {
    const tIn = tGrpc - .1, tOut = tGql - .3;
    const RS = [['Payments', 130], ['Dispatch', 280], ['Menu', 430]];
    let html = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0;overflow:visible"><defs><marker id="ga" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="11" markerHeight="11" orient="auto"><path d="M0 0L10 5L0 10z" fill="#E8D2FF"/></marker></defs>`;
    RS.forEach((r, i) => { html += `<line x1="440" y1="285" x2="690" y2="${r[1] + 30}" stroke="#E8D2FF" stroke-width="3.5" marker-end="url(#ga)" opacity=".7"/>`; });
    html += `<circle id="gp" r="11" fill="#fff"/></svg>`;
    html += K.node(250, 285, 'server', 'Orders service', '', 'lilac', 130);
    RS.forEach((r, i) => { html += `<div id="rs${i}" style="position:absolute;left:700px;top:${r[1]}px;width:270px;height:60px;border-radius:18px;background:var(--sunken);border:2px solid rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center;font:600 34px/1 var(--sans)">${r[0]}</div>`; });
    html += `<div id="sch" style="position:absolute;left:44px;top:480px">${K.pill(K.icon('doc', 32, 'currentColor', 2) + ' one shared schema', 'var(--lilac-edge)', 'rgba(201,139,255,.16)')}</div>`;
    html += `<div id="rate" style="position:absolute;left:700px;top:520px;font:500 30px/1 var(--mono);color:var(--ink-3)">thousands of calls a second</div>`;
    html += `<div id="bytes" style="position:absolute;left:1040px;top:70px;width:416px;height:450px;border-radius:26px;background:#14131B;border:1px solid rgba(255,255,255,.08);padding:30px 32px">
      <div style="font:500 28px/1 var(--mono);color:var(--ink-3);margin-bottom:22px">the same order</div>
      <div style="font:600 36px/1 var(--sans);margin-bottom:14px">JSON</div><div style="height:46px;position:relative"><div id="bj" style="position:absolute;left:0;top:0;height:46px;width:${51 * 5}px;border-radius:12px;background:#BDE6FF;transform-origin:0 50%"></div></div><div id="vj" style="font:600 40px/1 var(--mono);margin:12px 0 34px">51 B</div>
      <div style="font:600 36px/1 var(--sans);margin-bottom:14px">protobuf</div><div style="height:46px;position:relative"><div id="bp" style="position:absolute;left:0;top:0;height:46px;width:${19 * 5}px;border-radius:12px;background:#E8D2FF;transform-origin:0 50%"></div></div><div id="vp" style="font:600 40px/1 var(--mono);margin-top:12px">19 B</div></div>`;
    const card = S.mk(html, `left:${CX}px;top:${CY}px;width:${W}px;height:${H - 20}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const $ = id => card.querySelector('#' + id);
    const gp = $('gp'), sch = $('sch'), rate = $('rate'), bytes = $('bytes');
    const tRate = C('thousands of times'), tSch = C('a shared schema'), tBin = C('small binary messages');
    S.each(t => {
      let on = 0; const tt = t - tIn - .5;
      if (tt > 0) { const k = (tt % 1.2) / 1.2, i = Math.floor(tt / 1.2) % 3; const y = RS[i][1] + 30; gp.setAttribute('cx', lerp(440, 690, ease.io2(k))); gp.setAttribute('cy', lerp(285, y, ease.io2(k))); on = 1; }
      gp.style.opacity = on;
      RS.forEach((r, i) => { const a = P(t, tIn + .4 + i * .15, .6); const e = $('rs' + i); e.style.opacity = a; e.style.transform = `translateX(${(1 - a) * 24}px)`; });
      rate.style.opacity = P(t, tRate, .6); sch.style.opacity = P(t, tSch, .6); sch.style.transform = `translateY(${(1 - P(t, tSch, .6)) * 12}px)`;
      const b = P(t, tBin - .2, .6); bytes.style.opacity = b; bytes.style.transform = `translateY(${(1 - b) * 20}px)`;
      $('bj').style.transform = `scaleX(${P(t, tBin + .1, .9, ease.io3)})`; $('bp').style.transform = `scaleX(${P(t, tBin + .5, .9, ease.io3)})`;
      $('vj').style.opacity = P(t, tBin + .7, .4); $('vp').style.opacity = P(t, tBin + 1.1, .4);
    });
  }
  // ---------- GraphQL (figure)
  S.fig('nw-underfetch', { in: tGql - .1, out: tTable - .35, maxH: 640, cy: 590, od: .6,
    anchors: [[tGql, 0], [C('change every week') - .3, 1], [C('GraphQL lets') - 1.0, 2], [C('GraphQL lets each') - .1, 3]] });
  // ---------- table
  {
    const tIn = tTable - .2;
    const cols = ['REST', 'gRPC', 'GraphQL'], rows = [['Best caller', ['outside callers', 'your own services', 'changing screens'], tTable], ['Format', ['JSON', 'binary protobuf', 'JSON, only the fields asked'], tTable + .8], ['HTTP caching', ['easy', 'not built in', 'harder'], C('caching gets harder') - .3]];
    const cx = [360, 740, 1120], cw = 360;
    let html = '';
    cols.forEach((c, i) => { html += `<div style="position:absolute;left:${cx[i] + 30}px;top:44px;width:${cw - 20}px;font:600 44px/1 var(--mono);color:var(--lilac-edge)">${c}</div>`; });
    rows.forEach((r, ri) => {
      const y = 140 + ri * 135;
      html += `<div id="tr${ri}" style="position:absolute;left:0;top:${y}px;width:${W}px;height:116px"><div style="position:absolute;left:44px;top:0;height:116px;display:flex;align-items:center;font:600 36px/1.1 var(--sans);color:var(--ink-2);width:320px">${r[0]}</div>`;
      r[1].forEach((v, i) => { const col = ri === 2 ? (i === 0 ? 'var(--ok)' : 'var(--warn)') : '#fff'; html += `<div style="position:absolute;left:${cx[i]}px;top:0;width:${cw - 20}px;height:116px;border-radius:22px;background:var(--sunken);display:flex;align-items:center;padding:0 26px;font:600 34px/1.15 var(--sans);color:${col}">${v}</div>`; });
      html += '</div>';
    });
    const card = S.mk(html, `left:${CX}px;top:${CY - 20}px;width:${W}px;height:${H - 50}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .9 });
    rows.forEach((r, i) => { const e = card.querySelector('#tr' + i); S.each(t => { const a = P(t, r[2], .7, ease.o4); e.style.opacity = a; e.style.transform = `translateY(${(1 - a) * 22}px)`; }); });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Start with REST. Fewer calls save more than a faster format.');
};

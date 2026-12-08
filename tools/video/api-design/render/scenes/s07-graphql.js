SCENES['s07-graphql'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tA = Math.max(C("Priya's home screen") - .2, 2.0), tB = C('With GraphQL, the app'), tT = C("The restaurant's tablet"), tN = C('But there is a catch');
  const code = (id, txt, fs = 28, col = 'var(--ink-2)') => `<div id="${id}" style="font:500 ${fs}px/1.5 var(--mono);color:${col};white-space:pre;border-radius:10px;padding:0 10px;margin-left:-12px;border:2px solid transparent">${txt}</div>`;

  // ================================================== A: four REST calls in a chain
  {
    const ws = [['store', 'Nearby restaurants', C('nearby restaurants')], ['bolt', "Today's offers", C("today's offers")], ['doc', 'Your last order', C('her last order')], ['pin', 'Rider: Leo', C('and its rider')]];
    const calls = [['GET /restaurants?near=…', 0], ['GET /offers/today', 1], ['GET /orders?last=1', 2], ['GET /riders/7', 3]];
    const X0 = 860, PX = 2.4; // 60 ms = 144 px
    let html = `<div id="ph" style="position:absolute;left:40px;top:40px;width:330px;height:540px;border-radius:44px;background:#0B0B11;border:2px solid rgba(255,255,255,.13);padding:14px">
      <div style="width:100%;height:100%;border-radius:32px;background:#17161F;padding:26px 18px;display:flex;flex-direction:column;gap:14px">
      <div style="font:600 32px/1 var(--sans);letter-spacing:-.02em;margin:0 0 8px 6px">Home</div>
      ${ws.map((w, i) => `<div id="w${i}" style="height:92px;border-radius:18px;background:rgba(255,255,255,.05);border:2px solid transparent;display:flex;align-items:center;gap:14px;padding:0 16px;font:600 26px/1.15 var(--sans)">${K.icon(w[0], 34, 'var(--lilac-edge)')}${w[1]}</div>`).join('')}</div></div>
      <div id="hd" style="position:absolute;left:420px;top:44px;font:600 40px/1 var(--sans);letter-spacing:-.02em">REST: four requests</div>`;
    calls.forEach((c, i) => { html += `<div id="c${i}" style="position:absolute;left:420px;top:${110 + i * 86}px;width:1040px;height:70px">
        <div style="position:absolute;left:0;top:18px;font:500 28px/1 var(--mono);color:#fff;white-space:nowrap">${c[0]}</div>
        <div id="b${i}" style="position:absolute;left:${X0 - 420 + i * 60 * PX}px;top:8px;width:${60 * PX - 8}px;height:54px;border-radius:14px;background:rgba(201,139,255,.22);border:2px solid var(--lilac);display:flex;align-items:center;justify-content:center;font:500 26px/1 var(--mono);color:var(--lilac-edge)">60 ms</div></div>`; });
    html += `<div id="ax" style="position:absolute;left:${X0}px;top:456px;width:${240 * PX}px;height:2px;background:rgba(255,255,255,.3)"></div>
      <div id="tot" style="position:absolute;left:${X0}px;top:470px;width:${240 * PX}px;text-align:right;font:600 36px/1 var(--mono);color:var(--warn)">≈ 240 ms on 4G</div>
      <div id="dep" style="position:absolute;left:420px;top:472px;font:500 28px/1 var(--sans);color:var(--ink-3)">the rider waits for the order</div>
      <div id="fx" style="position:absolute;left:420px;top:528px;display:flex;gap:12px;white-space:nowrap">${[['status', 1], ['eta', 1], ['name', 1], ['payment', 0], ['address', 0], ['created_at', 0], ['vehicle', 0]].map(([f, u], j) => `<span id="f${j}" data-u="${u}" style="padding:8px 16px;border-radius:12px;background:rgba(255,255,255,.07);font:500 26px/1.2 var(--mono);color:#fff">${f}</span>`).join('')}</div>`;
    const card = S.mk(html, 'left:210px;top:200px;width:1500px;height:620px', S.main, 'card');
    S.rv(card, tA, { tilt: true, out: tB - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    ws.forEach((w, i) => { K.show(S, $('w' + i), w[2] - .15, { dx: -16, dy: 0 }); });
    const tR = C('that is four requests'), tRid = C('the rider can only'), tG = C('On 4G'), tF = C('each response carries'), tNv = C('the screen never shows');
    K.show(S, $('hd'), C('With REST') - .1, { dy: 10 });
    calls.forEach((c, i) => { K.show(S, $('c' + i), tR + i * .3, { dx: -20, dy: 0 }); K.lit(S, $('w' + i), tR + i * .3, tF, 'lilac', { base: 'transparent' }); });
    K.lit(S, $('b3'), tRid - .1, tG, 'warn'); K.show(S, $('dep'), tRid, { dy: 10, out: tF - .2 });
    K.show(S, $('ax'), tG - .1, { dy: 0 }); K.show(S, $('tot'), C('a quarter of a second') - .2, { dx: 20, dy: 0 });
    K.show(S, $('fx'), tF - .1, { dy: 14 });
    S.each(t => { const k = P(t, tNv - .1, .5); card.querySelectorAll('#fx span').forEach(e => { if (e.dataset.u === '0') { e.style.opacity = (1 - .65 * k).toFixed(3); e.style.textDecoration = k > .5 ? 'line-through' : 'none'; } }); });
  }

  // ================================================== B: one query, one answer of the same shape
  {
    const Q = [['q0', 'query HomeScreen {', '#fff'], ['q1', '  nearby(first: 5) { name }'], ['q2', '  offers { title }'], ['q3', '  lastOrder {'], ['q4', '    status'], ['q5', '    eta'], ['q6', '    rider { name }'], ['q7', '  }'], ['q8', '}']];
    const A = [['a0', '{"data": {', '#fff'], ['a1', '  "nearby": [{"name": "Casa Verde"}, …],'], ['a2', '  "offers": [{"title": "Free delivery"}],'], ['a3', '  "lastOrder": {'], ['a4', '    "status": "COOKING",'], ['a5', '    "eta": "7:45 pm",'], ['a6', '    "rider": {"name": "Leo"}'], ['a7', '  }'], ['a8', '}}']];
    const html = `
      <div id="hd" style="position:absolute;left:0;width:1500px;top:22px;text-align:center;white-space:nowrap">${K.pill(K.icon('route', 30, 'currentColor', 2) + ' one request: POST /graphql', 'var(--lilac-edge)', 'rgba(201,139,255,.16)', 'font-size:32px;padding:12px 26px')}</div>
      <div id="ql" style="position:absolute;left:40px;top:96px;width:600px;height:496px;border-radius:24px;background:#14131B;border:1px solid rgba(255,255,255,.08);padding:28px 32px">
        <div style="font:500 26px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em;margin-bottom:18px">THE APP ASKS</div>${Q.map(l => code(l[0], l[1], 28, l[2])).join('')}</div>
      <div id="ar" style="position:absolute;left:652px;top:320px;color:var(--lilac-edge)">${K.icon('route', 60, 'currentColor', 1.6)}</div>
      <div id="an" style="position:absolute;left:730px;top:96px;width:730px;height:496px;border-radius:24px;background:#14131B;border:1px solid rgba(255,255,255,.08);padding:28px 30px">
        <div style="font:500 26px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em;margin-bottom:18px">IT GETS BACK</div>${A.map(l => code(l[0], l[1], 26, l[2])).join('')}</div>`;
    const card = S.mk(html, 'left:210px;top:200px;width:1500px;height:620px', S.main, 'card');
    S.rv(card, tB - .1, { tilt: true, out: tT - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tQ = C('sends one query'), tNm = C('naming exactly'), tBk = C('gets back JSON'), tSh = C('the same shape');
    K.show(S, $('hd'), tQ - .2, { dy: 10 }); K.show(S, $('ql'), tB + .2, { dx: -20, dy: 0 });
    ['q4', 'q5', 'q6'].forEach((id, i) => K.lit(S, $(id), tNm + i * .25, tBk, 'lilac', { base: 'transparent' }));
    K.show(S, $('ar'), tBk - .3, { dx: -14, dy: 0 }); K.show(S, $('an'), tBk - .1, { dx: 20, dy: 0 });
    [3, 4, 5, 6].forEach((n, i) => { K.lit(S, $('q' + n), tSh + i * .15, Infinity, 'ok', { base: 'transparent' }); K.lit(S, $('a' + n), tSh + i * .15, Infinity, 'ok', { base: 'transparent' }); });
  }

  // ================================================== C: the tablet asks its own question
  {
    const html = `
      <div style="position:absolute;left:40px;top:40px;width:400px;height:380px;border-radius:30px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px">
        <div style="color:var(--lilac-edge)">${K.icon('store', 84)}</div><div style="font:600 40px/1.1 var(--sans);letter-spacing:-.02em">Casa Verde</div><div style="font:500 28px/1 var(--mono);color:var(--ink-3)">kitchen tablet</div></div>
      <div id="tq" style="position:absolute;left:490px;top:40px;width:970px;height:380px;border-radius:24px;background:#14131B;border:1px solid rgba(255,255,255,.08);padding:30px 36px">
        ${code('t0', 'query Kitchen {', 32, '#fff')}${code('t1', '  order(id: 9101) {', 32)}${code('t2', '    items { name qty notes }', 32)}${code('t3', '    prepMinutes', 32)}${code('t4', '  }', 32)}${code('t5', '}', 32)}</div>`;
    const card = S.mk(html, 'left:210px;top:290px;width:1500px;height:460px', S.main, 'card');
    S.rv(card, tT - .1, { tilt: true, out: tN - .3, d: .7 });
    const $ = id => card.querySelector('#' + id);
    K.lit(S, $('t1'), C('the same order') - .1, tN, 'lilac', { base: 'transparent' });
    K.lit(S, $('t2'), C('its own query') - .1, tN, 'lilac', { base: 'transparent' }); K.lit(S, $('t3'), C('its own query') + .1, tN, 'lilac', { base: 'transparent' });
  }

  // ================================================== D: N+1, and the loader
  {
    let sq = ''; for (let i = 0; i < 51; i++) sq += `<div id="s${i}" style="width:42px;height:42px;border-radius:10px;background:${i ? 'rgba(255,138,138,.28)' : 'rgba(201,139,255,.4)'};border:2px solid ${i ? 'var(--alert)' : 'var(--lilac)'}"></div>`;
    const html = `
      <div id="qq" style="position:absolute;left:28px;top:28px;font:500 32px/1 var(--mono);color:#fff;white-space:pre;border-radius:12px;padding:8px 12px;border:2px solid transparent">orders(first: 50) { restaurant { name } }</div>
      <div id="rs" style="position:absolute;right:40px;top:30px;white-space:nowrap">${K.pill('each field: a resolver', 'var(--lilac-edge)', 'rgba(201,139,255,.16)')}</div>
      <div id="L" style="position:absolute;left:40px;top:110px;width:690px;height:400px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);padding:26px 30px">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><span style="font:600 36px/1 var(--sans);letter-spacing:-.02em">Naive server</span><span id="n" style="font:600 56px/1 var(--mono);color:var(--alert)">0</span></div>
        <div style="font:500 26px/1 var(--mono);color:var(--ink-3);margin:10px 0 24px">1 for the orders + 1 per order</div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;width:580px">${sq}</div></div>
      <div id="R" style="position:absolute;left:770px;top:110px;width:690px;height:400px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);padding:26px 30px">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><span style="font:600 36px/1 var(--sans);letter-spacing:-.02em">Batching loader</span><span id="m" style="font:600 56px/1 var(--mono);color:var(--ok)">2</span></div>
        <div id="ids" style="font:500 26px/1 var(--mono);color:var(--ink-3);margin:10px 0 24px">collects ids: 42, 17, 8, …</div>
        <div id="k0" style="height:84px;border-radius:18px;border:2px solid var(--ok);background:rgba(117,208,121,.1);display:flex;align-items:center;padding:0 22px;font:500 28px/1 var(--mono);color:#fff;margin-bottom:16px;white-space:nowrap">SELECT … FROM orders LIMIT 50</div>
        <div id="k1" style="height:84px;border-radius:18px;border:2px solid var(--ok);background:rgba(117,208,121,.1);display:flex;align-items:center;padding:0 22px;font:500 28px/1 var(--mono);color:#fff;white-space:nowrap">… FROM restaurants WHERE id IN (…)</div></div>
      <div id="p0" style="position:absolute;left:40px;top:540px">${K.pill(K.icon('lock', 30, 'currentColor', 2) + ' a permission check per field', 'var(--ink-2)', 'rgba(255,255,255,.08)', 'font-size:30px;padding:10px 24px')}</div>
      <div id="p1" style="position:absolute;left:770px;top:540px">${K.pill(K.icon('scale', 30, 'currentColor', 2) + ' limits on depth and cost', 'var(--ink-2)', 'rgba(255,255,255,.08)', 'font-size:30px;padding:10px 24px')}</div>`;
    const card = S.mk(html, 'left:210px;top:190px;width:1500px;height:640px', S.main, 'card');
    S.rv(card, tN - .1, { tilt: true, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tRes = C('Behind each field'), tAsk = C('Ask for fifty orders'), tNaive = C('a naive server'), t51 = C('fifty-one queries'), tLd = C('A batching loader'), tTwo = C('and runs two'), tPerm = C('own permission check'), tLim = C('need limits');
    K.show(S, $('rs'), tRes - .1, { dx: 20, dy: 0 }); K.show(S, $('qq'), tN + .3, { dx: -20, dy: 0 }); K.lit(S, $('qq'), tAsk - .1, C('A batching loader') - .2, 'lilac', { base: 'transparent' });
    K.show(S, $('L'), C("each order's restaurant") - .3, { dy: 24 });
    const t0 = tNaive - .2, t1 = t51 + .3;
    S.each(t => { const k = P(t, t0, t1 - t0, ease.lin), n = t < t0 ? 0 : Math.max(1, Math.round(51 * k)); $('n').textContent = n;
      for (let i = 0; i < 51; i++) $('s' + i).style.opacity = i < n ? 1 : .08; });
    K.show(S, $('R'), tLd - .1, { dx: 20, dy: 0 }); K.show(S, $('ids'), C('collects the restaurant') - .1, { dy: 8 });
    K.show(S, $('k0'), C('collects the restaurant') + .3, { dy: 10 }); K.show(S, $('k1'), tTwo - .2, { dy: 10 }); K.show(S, $('m'), tTwo - .1, { s: .6, dy: 0 });
    K.lit(S, $('R'), tTwo, tPerm - .1, 'ok'); K.dim(S, $('L'), tTwo, .55);
    K.show(S, $('p0'), tPerm - .2, { dy: 12 }); K.show(S, $('p1'), tLim - .5, { dy: 12 });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'GraphQL when screens need different shapes. Name N+1 and its fix.');
};

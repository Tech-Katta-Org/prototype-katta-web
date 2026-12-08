SCENES['s04-request'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tA = Math.max(C('Look at one request') - .2, 2.3), tB = C('The answer starts'), tL = C('The first digit'), tE = C('Errors share one shape');
  // a line of code that can be lit up: a rounded highlight behind it
  const ln = (id, txt, fs = 34) => `<div id="${id}" style="position:relative;font:500 ${fs}px/1.5 var(--mono);color:var(--ink-2);white-space:pre;border-radius:12px;padding:0 14px;margin-left:-14px;border:2px solid transparent">${txt}</div>`;

  // ================================================== A: one request, four places for input
  {
    const html = `
      <div style="position:absolute;left:44px;top:40px;display:flex;gap:12px;font:500 42px/1 var(--mono)">
        <span style="padding:16px 20px;border-radius:16px;background:var(--sunken);color:var(--lilac-edge)">GET</span>
        <span id="pa" style="padding:16px 20px;border-radius:16px;background:var(--sunken);border:2px solid transparent">/v1/restaurants/42/menu</span>
        <span id="qu" style="padding:16px 20px;border-radius:16px;background:var(--sunken);border:2px solid transparent">?veg=true</span></div>
      <div id="lpa" style="position:absolute;left:300px;top:130px;font:500 30px/1 var(--mono);color:var(--lilac-edge)">path: which resource</div>
      <div id="lqu" style="position:absolute;left:900px;top:130px;font:500 30px/1 var(--mono);color:var(--lilac-edge)">query: narrows the answer</div>
      <div id="post" style="position:absolute;left:44px;top:196px;width:1050px;height:370px;border-radius:24px;background:#14131B;border:1px solid rgba(255,255,255,.08);padding:22px 36px">
        ${ln('c0', '<span style="color:var(--lilac-edge)">POST</span> <span style="color:#fff">/v1/orders</span>')}
        ${ln('h1', 'Authorization: Bearer eyJhbGciOi…')}
        ${ln('h2', 'Idempotency-Key: 5d2e8a10-7f3c-…')}
        <div style="height:14px"></div>
        <div id="bd" style="border-radius:12px;border:2px solid transparent;padding:0 14px;margin-left:-14px">
        ${ln('b0', '{"restaurant_id": 42,')}${ln('b1', ' "items": [{"dish_id": 9, "qty": 2}, …],')}${ln('b2', ' "address_id": 3}')}</div></div>
      <div id="lbd" style="position:absolute;left:1130px;top:420px;width:330px;font:600 36px/1.2 var(--sans)">body<div style="font:500 30px/1.3 var(--sans);color:var(--ink-2);margin-top:8px">the data being created</div></div>
      <div id="lhd" style="position:absolute;left:1130px;top:226px;width:330px;font:600 36px/1.2 var(--sans)">headers<div style="font:500 30px/1.3 var(--sans);color:var(--ink-2);margin-top:8px">who is asking, and which attempt</div></div>`;
    const card = S.mk(html, 'left:210px;top:195px;width:1500px;height:610px', S.main, 'card');
    S.rv(card, tA, { tilt: true, out: tB - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tP = C('The path picks'), tQ = C('The query narrows'), tBd = C('The body carries'), tH = C('And headers say');
    K.lit(S, $('pa'), tP - .1, tQ - .1); K.show(S, $('lpa'), tP - .1, { dy: 10 }); K.lit(S, $('qu'), tQ - .1, tBd - .1); K.show(S, $('lqu'), tQ - .1, { dy: 10 });
    K.show(S, $('post'), tBd - .4, { dy: 24 });
    K.lit(S, $('bd'), tBd, tH - .1); K.show(S, $('lbd'), tBd, { dx: 20, dy: 0 });
    [['b0', C('the restaurant')], ['b1', C('the dishes')], ['b2', C('the address')]].forEach(([id, at], i, a) => S.each(t => { const k = P(t, at - .1, .3) * (1 - P(t, i < 2 ? a[i + 1][1] - .1 : tH, .3)); $(id).style.color = k > .5 ? '#fff' : 'var(--ink-2)'; }));
    K.show(S, $('lhd'), tH, { dx: 20, dy: 0 });
    K.lit(S, $('h1'), C('with a token') - .1, C('and which attempt') - .1); K.lit(S, $('h2'), C('with an idempotency key') - .1, tB);
  }

  // ================================================== B: what comes back
  {
    const html = `
      <div style="position:absolute;left:44px;top:44px;width:920px;height:480px;border-radius:24px;background:#14131B;border:1px solid rgba(255,255,255,.08);padding:26px 36px">
        ${ln('s', '<span style="color:#fff">HTTP/1.1 201 Created</span>', 38)}${ln('l', 'Location: /v1/orders/9101')}${ln('c', 'Content-Type: application/json')}
        <div style="height:14px"></div>
        ${ln('j0', '{"id": 9101, "status": "placed",')}${ln('j1', ' "total_cents": 2490,')}${ln('j2', ' "currency": "USD"}')}</div>
      <div id="m" style="position:absolute;left:1010px;top:110px;width:450px">
        <div style="font:500 28px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em;margin-bottom:22px">MONEY</div>
        <div style="font:600 64px/1 var(--mono);letter-spacing:-.02em">$24.90</div>
        <div style="color:var(--lilac-edge);margin:18px 0">${K.icon('route', 46, 'currentColor', 1.8)}</div>
        <div style="font:600 64px/1 var(--mono);letter-spacing:-.02em;color:var(--lilac-edge)">2490 <span style="font-size:36px;color:var(--ink-2)">cents</span></div>
        <div id="dec" style="margin-top:36px;display:flex;align-items:center;gap:16px">${K.cross(44)}<span style="font:500 40px/1 var(--mono);color:var(--alert);text-decoration:line-through">24.9</span><span style="font:500 28px/1.2 var(--sans);color:var(--ink-3)">never a decimal</span></div></div>`;
    const card = S.mk(html, 'left:210px;top:215px;width:1500px;height:570px', S.main, 'card');
    S.rv(card, tB - .1, { tilt: true, out: tL - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    K.lit(S, $('s'), C('Two oh one') - .1, C('with a Location') - .1); K.lit(S, $('l'), C('with a Location') - .1, C('Money travels') - .1);
    K.lit(S, $('j1'), C('Money travels') - .1); K.show(S, $('m'), C('Money travels') - .1, { dx: 24, dy: 0 }); K.show(S, $('dec'), C('never as a decimal') - .1);
  }

  // ================================================== C: the first digit
  {
    const rows = [['2xx', 'it worked', '', 'ok', C('The first digit')], ['4xx', 'change the request', 'repeating it won’t help', 'mist', C('Four hundreds')], ['5xx', 'the server failed', 'a retry might work', 'alert', C('Five hundreds')]];
    let html = '';
    rows.forEach((r, i) => { const c = { ok: 'var(--ok)', mist: '#fff', alert: 'var(--alert)' }[r[3]];
      html += `<div id="r${i}" style="position:absolute;left:44px;top:${40 + i * 170}px;width:1412px;height:146px;border-radius:26px;background:var(--sunken);border:2px solid transparent">
        <div style="position:absolute;left:40px;top:34px;font:600 76px/1 var(--mono);color:${c}">${r[0]}</div>
        <div style="position:absolute;left:300px;top:${r[2] ? 26 : 46}px;font:600 48px/1.1 var(--sans);letter-spacing:-.02em">${r[1]}</div>
        ${r[2] ? `<div style="position:absolute;left:300px;top:90px;font:500 32px/1 var(--sans);color:var(--ink-2)">${r[2]}</div>` : ''}
        ${i === 1 ? `<div id="w" style="position:absolute;right:36px;top:44px">${K.pill(K.icon('clock', 30, 'currentColor', 2) + ' 429: wait, then retry', 'var(--warn)', 'rgba(255,170,92,.13)', 'font-size:32px;padding:12px 24px')}</div>` : ''}</div>`; });
    const card = S.mk(html, 'left:210px;top:220px;width:1500px;height:560px', S.main, 'card');
    S.rv(card, tL - .1, { tilt: true, out: tE - .3, d: .8 });
    rows.forEach((r, i) => { const e = card.querySelector('#r' + i); K.show(S, e, r[4] - .2, { dx: -30, dy: 0 }); K.lit(S, e, r[4], i < 2 ? rows[i + 1][4] - .1 : tE, r[3] === 'mist' ? 'lilac' : r[3]); });
    K.show(S, card.querySelector('#w'), C('except four twenty-nine') - .1, { dx: 20, dy: 0 });
  }

  // ================================================== D: one error shape, a stable code
  {
    const html = `
      <div style="position:absolute;left:44px;top:44px;width:1000px;height:470px;border-radius:24px;background:#14131B;border:1px solid rgba(255,255,255,.08);padding:26px 36px">
        ${ln('s', '<span style="color:#fff">HTTP/1.1 409 Conflict</span>', 36)}${ln('ct', 'Content-Type: application/problem+json', 30)}
        <div style="height:10px"></div>
        ${ln('e0', '{', 32)}${ln('e1', '  "status": 409,', 32)}${ln('cd', '  "code": "RESTAURANT_CLOSED",', 32)}
        <div id="dt" style="position:relative;font:500 32px/1.5 var(--mono);color:var(--ink-2);white-space:pre;border-radius:12px;padding:0 14px;margin-left:-14px;border:2px solid transparent">  "detail": "<span id="msg">Casa Verde closed at 10:30 pm.</span>"</div>
        ${ln('e3', '}', 32)}</div>
      <svg width="1500" height="560" style="position:absolute;left:0;top:0;overflow:visible"><path id="ar" d="M1008 302 C 1060 302, 1050 250, 1108 250" stroke="var(--lilac-edge)" stroke-width="4" fill="none"/></svg>
      <div id="ph" style="position:absolute;left:1110px;top:60px;width:350px;height:440px;border-radius:44px;background:#0B0B11;border:2px solid rgba(255,255,255,.13);padding:14px">
        <div style="width:100%;height:100%;border-radius:32px;background:#17161F;padding:30px 24px">
          <div style="font:600 34px/1.15 var(--sans);letter-spacing:-.02em">Casa Verde is closed</div>
          <div style="font:500 28px/1.3 var(--sans);color:var(--ink-3);margin:16px 0 30px">opens at 11 am</div>
          <div style="height:74px;border-radius:20px;background:var(--lilac);color:#1A1226;display:flex;align-items:center;justify-content:center;font:600 30px/1 var(--sans)">Places open now</div></div></div>`;
    const card = S.mk(html, 'left:210px;top:215px;width:1500px;height:560px', S.main, 'card');
    S.rv(card, tE - .1, { tilt: true, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tCode = C('with a stable code'), tBr = C('The app branches'), tTr = C('be translated');
    K.lit(S, $('cd'), tCode - .1); K.show(S, $('ph'), tBr - .1, { dx: 30, dy: 0 });
    const ar = $('ar'), L = ar.getTotalLength(), msg = $('msg');
    S.each(t => { const k = P(t, tBr - .2, .6, ease.io2); ar.setAttribute('stroke-dasharray', `${(L * k).toFixed(1)} ${L}`); ar.style.opacity = k > 0 ? 1 : 0;
      msg.textContent = t < tTr ? 'Casa Verde closed at 10:30 pm.' : 'Casa Verde a fermé à 22 h 30.'; });
    K.lit(S, $('dt'), C('the message can change') - .1, Infinity, 'mist');
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Each endpoint: its success code, and the errors that matter.');
};

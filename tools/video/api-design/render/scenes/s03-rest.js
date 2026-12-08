SCENES['s03-rest'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tA = Math.max(C('REST starts with the nouns') - .2, 2.3), tB = C('A required link'), tM = C('Now the methods');

  // ================================================== A: nouns become URLs
  {
    const nouns = [['store', 'restaurants', C('Restaurants')], ['doc', 'menus', C('menus')], ['layers', 'orders', C('orders')], ['pin', 'deliveries', C('deliveries')]];
    let html = nouns.map((n, i) => `<div id="n${i}" style="position:absolute;left:${44 + i * 352}px;top:40px;width:330px;height:96px;border-radius:24px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);display:flex;align-items:center;justify-content:center;gap:16px;font:600 40px/1 var(--sans);color:#fff">${K.icon(n[0], 40, 'var(--lilac-edge)')}${n[1]}</div>`).join('');
    html += `<div id="m" style="position:absolute;left:44px;top:184px;display:flex;gap:14px">${['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map(m => `<span style="padding:10px 20px;border-radius:14px;background:rgba(201,139,255,.14);font:600 32px/1 var(--mono);color:var(--lilac-edge)">${m}</span>`).join('')}</div>`;
    html += `<div id="u0" style="position:absolute;left:44px;top:262px;display:flex;align-items:baseline;gap:30px"><span style="font:500 48px/1 var(--mono);color:#fff">/v1/orders</span><span style="font:500 30px/1 var(--mono);color:var(--ink-3)">collection: all orders</span></div>`;
    html += `<div id="u1" style="position:absolute;left:44px;top:336px;display:flex;align-items:baseline;gap:30px"><span style="font:500 48px/1 var(--mono);color:#fff">/v1/orders/9101</span><span style="font:500 30px/1 var(--mono);color:var(--ink-3)">item: one order</span></div>`;
    html += `<div id="ok" style="position:absolute;left:44px;top:440px;width:640px;height:100px;border-radius:22px;background:rgba(117,208,121,.10);border:2px solid rgba(117,208,121,.5);display:flex;align-items:center;gap:20px;padding:0 28px">${K.tick(48)}<span style="font:500 44px/1 var(--mono);color:#fff">POST /v1/orders</span></div>`;
    html += `<div id="no" style="position:absolute;left:740px;top:440px;width:716px;height:100px;border-radius:22px;background:rgba(255,138,138,.08);border:2px solid rgba(255,138,138,.45);display:flex;align-items:center;gap:20px;padding:0 28px">${K.cross(48)}<span style="font:500 44px/1 var(--mono);color:var(--ink-3);text-decoration:line-through;text-decoration-color:var(--alert)">POST /v1/placeOrder</span></div>`;
    const card = S.mk(html, 'left:210px;top:220px;width:1500px;height:580px', S.main, 'card');
    S.rv(card, tA, { tilt: true, out: tB - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    nouns.forEach((n, i) => { K.show(S, $('n' + i), Math.max(n[2] - .2, tA + .2), { dy: 24 }); K.lit(S, $('n' + i), n[2] - .05, i < 3 ? nouns[i + 1][2] - .05 : C('Each gets') - .1); });
    K.show(S, $('u0'), C('Each gets a collection') - .1, { dx: -20, dy: 0 }); K.show(S, $('u1'), C('and an item') - .1, { dx: -20, dy: 0 });
    K.show(S, $('m'), C('the HTTP method') - .1, { dy: 14 });
    K.show(S, $('ok'), C('Placing an order is') - .1); K.show(S, $('no'), C('not a URL called') - .1);
  }

  // ================================================== B: path or query
  {
    const html = `
      <div id="a" style="position:absolute;left:60px;top:60px">
        <div style="font:500 60px/1 var(--mono);color:#fff;white-space:pre">/v1/restaurants/<span id="h0" style="border-radius:12px;padding:0 6px">42</span>/menu</div>
        <div style="margin-top:26px;display:flex;align-items:center;gap:18px">${K.pill('path', 'var(--lilac-edge)', 'rgba(201,139,255,.16)')}<span style="font:500 36px/1.2 var(--sans);color:var(--ink-2)">required: it picks the resource</span></div></div>
      <div id="b" style="position:absolute;left:60px;top:300px">
        <div style="font:500 60px/1 var(--mono);color:#fff;white-space:pre">/v1/orders<span id="h1" style="border-radius:12px;padding:0 6px">?status=cooking</span></div>
        <div style="margin-top:26px;display:flex;align-items:center;gap:18px">${K.pill('query', 'var(--lilac-edge)', 'rgba(201,139,255,.16)')}<span style="font:500 36px/1.2 var(--sans);color:var(--ink-2)">optional: it narrows the list</span></div></div>`;
    const card = S.mk(html, 'left:210px;top:250px;width:1500px;height:520px', S.main, 'card');
    S.rv(card, tB - .1, { tilt: true, out: tM - .3, d: .8 });
    const tQ = C('An optional filter');
    K.show(S, card.querySelector('#a'), tB, { dx: -24, dy: 0 }); K.show(S, card.querySelector('#b'), tQ - .1, { dx: -24, dy: 0 });
    const h0 = card.querySelector('#h0'), h1 = card.querySelector('#h1');
    S.each(t => { const a = P(t, C("restaurant forty-two's") - .1, .4), b = P(t, C('with status cooking') - .1, .4);
      h0.style.background = `rgba(201,139,255,${(.35 * a).toFixed(3)})`; h0.style.color = a > .5 ? 'var(--lilac-edge)' : '#fff';
      h1.style.background = `rgba(201,139,255,${(.35 * b).toFixed(3)})`; h1.style.color = b > .5 ? 'var(--lilac-edge)' : '#fff'; });
  }

  // ================================================== C: methods sent twice
  {
    const rows = [['GET', '/v1/orders/9101', 'order shown, twice', 0, C('GET reads'), 'safe'],
      ['PUT', '/v1/users/77/address', 'address = Apt 4B', 0, C('PUT replaces'), 'idempotent'],
      ['DELETE', '/v1/cart/items/3', 'item gone', 0, C('DELETE removes'), 'idempotent'],
      ['POST', '/v1/orders', 'orders 9101 and 9102', 1, C('POST is not'), ''],
      ['PATCH', 'cart: add 1 pizza', '2 pizzas', 1, C('A PATCH that adds'), '']];
    let html = `<div style="position:absolute;left:44px;top:30px;font:500 28px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em">SENT TWICE</div><div style="position:absolute;left:954px;top:30px;font:500 28px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em">END STATE</div>`;
    rows.forEach((r, i) => {
      html += `<div id="r${i}" style="position:absolute;left:24px;top:${78 + i * 100}px;width:1452px;height:86px;border-radius:20px;background:var(--sunken);border:2px solid transparent">
        <span style="position:absolute;left:24px;top:24px;font:600 36px/1 var(--mono);color:var(--lilac-edge)">${r[0]}</span>
        <span style="position:absolute;left:190px;top:24px;font:500 36px/1 var(--mono);color:#fff;white-space:nowrap">${r[1]}</span>
        <span id="b${i}" style="position:absolute;left:690px;top:22px">${r[5] ? K.pill(r[5], 'var(--ink-2)', 'rgba(255,255,255,.08)') : i === 3 ? K.pill(K.icon('repeat', 28, 'currentColor', 2) + ' retried', 'var(--warn)', 'rgba(255,170,92,.12)') : ''}</span>
        <span id="e${i}" style="position:absolute;left:930px;top:19px;display:flex;align-items:center;gap:18px;font:600 36px/48px var(--sans);color:${r[3] ? 'var(--alert)' : '#fff'};white-space:nowrap">${r[3] ? K.cross(46) : K.tick(46)}${r[2]}</span></div>`;
    });
        const card = S.mk(html, 'left:210px;top:190px;width:1500px;height:620px', S.main, 'card');
    S.rv(card, tM - .1, { tilt: true, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tIdem = C('both are idempotent');
    rows.forEach((r, i) => {
      K.show(S, $('r' + i), Math.max(r[4] - .25, tM + .1), { dx: -24, dy: 0 });
      K.show(S, $('e' + i), r[4] + .5, { dx: 16, dy: 0 });
      if (r[5]) K.show(S, $('b' + i), i === 0 ? r[4] + .8 : tIdem, { dy: 10 });
      if (r[3]) K.lit(S, $('r' + i), r[4] + .4, Infinity, 'alert', { base: 'transparent' });
    });
    // the retry: the phone sends the POST again
    K.show(S, $('b3'), C('so it retries') - .1, { dy: 10 });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Say which writes are safe to retry, and which need a key.');
};

SCENES['s01-contract'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tA = Math.max(C('An API is a contract') - .2, 2.2), tB = C('So start with the callers'), tC = C('Then turn each requirement');

  // ================================================== A: the contract, and what depends on it
  {
    const html = `
      <div id="ct" style="position:absolute;left:50px;top:44px;width:1400px;height:250px;border-radius:26px;border:2px solid var(--lilac);background:rgba(201,139,255,.07)">
        <div style="position:absolute;left:26px;top:-20px;padding:0 14px;background:var(--card);font:600 30px/40px var(--mono);letter-spacing:.12em;color:var(--lilac-edge)">THE CONTRACT</div>
        <div id="snd" style="position:absolute;left:50px;top:50px;width:560px">
          <div style="font:500 28px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em;margin-bottom:22px">YOU SEND</div>
          <div style="font:500 40px/1.4 var(--mono);color:#fff">POST /v1/orders</div>
          <div style="font:500 34px/1.4 var(--mono);color:var(--ink-2)">{items, address}</div></div>
        <div id="arr" style="position:absolute;left:640px;top:118px;color:var(--lilac-edge)">${K.icon('route', 70, 'currentColor', 1.6)}</div>
        <div id="get" style="position:absolute;left:800px;top:50px;width:560px">
          <div style="font:500 28px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em;margin-bottom:22px">YOU GET BACK</div>
          <div style="font:500 40px/1.4 var(--mono);color:#fff">201 Created</div>
          <div style="font:500 34px/1.4 var(--mono);color:var(--ink-2)">{id: 9101, status: placed}</div></div>
      </div>
      <div id="code" style="position:absolute;left:50px;top:340px;width:560px;height:180px;border-radius:24px;background:var(--sunken);padding:28px 32px">
        <div style="font:600 36px/1.1 var(--sans)">The code behind it</div>
        <div style="display:flex;align-items:baseline;gap:18px;margin-top:22px"><span style="font:500 30px/1 var(--mono);color:var(--ink-3)">release</span><span id="rel" style="font:600 56px/1 var(--mono);color:#fff">41</span><span style="font:500 28px/1 var(--mono);color:var(--ink-3)">changes weekly</span></div></div>
      <div id="dep" style="position:absolute;left:690px;top:340px;width:760px;height:180px">
        <div style="font:500 28px/1 var(--mono);color:var(--ink-3);margin-bottom:24px">DEPENDS ON THE CONTRACT</div>
        <div style="display:flex;gap:14px;white-space:nowrap">
          <div id="d0" style="padding:16px 22px;border-radius:18px;border:2px solid transparent;background:var(--sunken);font:600 32px/1 var(--sans);display:flex;gap:12px;align-items:center">${K.icon('phone', 34, 'var(--sky)')}apps</div>
          <div id="d1" style="padding:16px 22px;border-radius:18px;border:2px solid transparent;background:var(--sunken);font:600 32px/1 var(--sans);display:flex;gap:12px;align-items:center">${K.icon('store', 34, 'var(--ink-2)')}partners</div>
          <div id="d2" style="padding:16px 22px;border-radius:18px;border:2px solid transparent;background:var(--sunken);font:600 32px/1 var(--sans);display:flex;gap:12px;align-items:center">${K.icon('clock', 34, 'var(--ink-2)')}old app versions</div></div></div>`;
    const card = S.mk(html, 'left:210px;top:220px;width:1500px;height:570px', S.main, 'card');
    S.rv(card, tA, { tilt: true, out: tB - .3, d: .9 });
    const $ = id => card.querySelector('#' + id);
    K.show(S, $('snd'), C('These are the requests') - .2, { dx: -20, dy: 0 });
    K.show(S, $('arr'), C('and this is what comes back') - .3, { dy: 0, dx: -16 });
    K.show(S, $('get'), C('and this is what comes back') - .1, { dx: 20, dy: 0 });
    const tCode = C('The code behind it'), tHard = C('much harder to change');
    K.show(S, $('code'), tCode - .2);
    const rel = $('rel');
    S.each(t => { const n = t < tCode ? 41 : 41 + Math.floor((t - tCode) / .7); rel.textContent = n; rel.style.opacity = t > tCode ? (.55 + .45 * Math.min(1, ((t - tCode) % .7) / .25)) : 1; });
    K.show(S, $('dep'), tHard - .2);
    [['d0', C('because apps')], ['d1', C('partners')], ['d2', C('and old versions')]].forEach(([id, at]) => K.lit(S, $(id), at - .1, Infinity, 'lilac', { base: 'transparent' }));
    S.each(t => { const k = P(t, tHard, .5); $('ct').style.boxShadow = `0 0 ${50 * k}px -10px rgba(201,139,255,${(.6 * k).toFixed(3)})`; });
  }

  // ================================================== B: the four callers
  {
    const cs = [['phone', 'Customer app', 'Priya: browse, order, pay, track', C("Priya's customer app"), 'sky'],
      ['store', 'Restaurant tablet', 'Casa Verde: accept, mark ready', C("the restaurant's tablet"), 'lilac'],
      ['pin', 'Rider app', 'Leo: pick up, deliver', C('the rider app'), 'lilac'],
      ['server', 'Partners', 'their own code, written against yours', C('and partners'), 'lilac']];
    let html = `<div style="position:absolute;left:44px;top:34px;font:600 44px/1 var(--sans);letter-spacing:-.02em">Uber Eats has four callers</div>`;
    cs.forEach((c, i) => { html += `<div id="c${i}" style="position:absolute;left:${44 + i * 356}px;top:120px;width:332px;height:380px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);padding:34px 28px">
      <div style="width:96px;height:96px;border-radius:26px;background:rgba(${c[4] === 'sky' ? '61,181,255' : '201,139,255'},.14);display:flex;align-items:center;justify-content:center;color:var(--${c[4]}-edge);margin-bottom:28px">${K.icon(c[0], 54)}</div>
      <div style="font:600 40px/1.1 var(--sans);letter-spacing:-.02em;margin-bottom:16px">${c[1]}</div>
      <div style="font:500 30px/1.3 var(--sans);color:var(--ink-2)">${c[2]}</div></div>`; });
    html += `<div id="nv" style="position:absolute;left:1060px;top:522px;width:392px;text-align:right;white-space:nowrap">${K.pill('never see your code', 'var(--lilac-edge)', 'rgba(201,139,255,.14)')}</div>`;
    const card = S.mk(html, 'left:210px;top:200px;width:1500px;height:600px', S.main, 'card');
    S.rv(card, tB - .1, { tilt: true, out: tC - .3, d: .8 });
    cs.forEach((c, i) => { const e = card.querySelector('#c' + i); K.show(S, e, c[3] - .2, { dy: 30 }); K.lit(S, e, c[3] - .05, i < 3 ? cs[i + 1][3] - .1 : Infinity, c[4]); });
    K.show(S, card.querySelector('#nv'), C('without ever seeing yours') - .1);
  }

  // ================================================== C: requirements become endpoints
  {
    const rows = [['List restaurants', 'GET', '/v1/restaurants?near=…', C('List restaurants')], ['Read a menu', 'GET', '/v1/restaurants/42/menu', C('Read a menu')],
      ['Place an order', 'POST', '/v1/orders', C('Place an order')], ['Read the order', 'GET', '/v1/orders/9101', C('Read the order')],
      ['Cancel it', 'POST', '/v1/orders/9101/cancellation', C('Cancel it')], ['Leo: delivered', 'PATCH', '/v1/deliveries/9101', C('Let Leo')]];
    let html = `<div style="position:absolute;left:44px;top:30px;font:500 28px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em">REQUIREMENT</div><div style="position:absolute;left:500px;top:30px;font:500 28px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em">ENDPOINT</div>`;
    rows.forEach((r, i) => { html += `<div id="r${i}" style="position:absolute;left:24px;top:${82 + i * 72}px;width:1452px;height:62px;border-radius:16px;border:2px solid transparent;display:flex;align-items:center">
      <div style="position:absolute;left:20px;font:600 36px/1 var(--sans);color:#fff">${r[0]}</div>
      <div style="position:absolute;left:476px;font:500 34px/1 var(--mono);color:var(--lilac-edge);width:130px">${r[1]}</div>
      <div id="p${i}" style="position:absolute;left:606px;font:500 34px/1 var(--mono);color:#fff;white-space:pre"></div></div>`; });
    html += `<div id="f0" style="position:absolute;left:44px;top:534px">${K.pill(K.icon('lock', 30, 'currentColor', 2) + ' every request carries a token', 'var(--ink-2)', 'rgba(255,255,255,.07)')}</div>
      <div id="f1" style="position:absolute;left:640px;top:534px">${K.pill(K.icon('key', 30, 'currentColor', 2) + ' POST /v1/orders takes an Idempotency-Key', 'var(--ink-2)', 'rgba(255,255,255,.07)')}</div>`;
    const card = S.mk(html, 'left:210px;top:190px;width:1500px;height:620px', S.main, 'card');
    S.rv(card, tC - .1, { tilt: true, d: .8 });
    rows.forEach((r, i) => { const e = card.querySelector('#r' + i); K.show(S, e, r[3] - .2, { dx: -24, dy: 0 }); K.type(S, card.querySelector('#p' + i), r[2], r[3] + .1, 40);
      K.lit(S, e, r[3] - .05, i < 5 ? rows[i + 1][3] - .1 : C('Add one line') - .2, 'lilac', { base: 'transparent' }); });
    K.show(S, card.querySelector('#f0'), C('who may call') - .3); K.show(S, card.querySelector('#f1'), C('and one on retries') - .1);
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Five minutes. Every endpoint traces back to a requirement.');
};

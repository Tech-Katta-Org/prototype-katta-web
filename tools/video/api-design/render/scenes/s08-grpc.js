SCENES['s08-grpc'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tA = Math.max(C('think in actions') - .3, 2.0), tB = C('With gRPC'), tC = C('Both stubs come'), tD = C('And deadlines travel');
  const code = (id, txt, fs = 30, col = 'var(--ink-2)') => `<div id="${id}" style="font:500 ${fs}px/1.5 var(--mono);color:${col};white-space:pre;border-radius:10px;padding:0 10px;margin-left:-12px;border:2px solid transparent">${txt}</div>`;

  // ================================================== A: an action, not a resource
  {
    const html = `
      <div id="r0" style="position:absolute;left:40px;top:50px;width:1420px;height:150px;border-radius:26px;background:var(--sunken);border:2px solid transparent;display:flex;align-items:center;gap:30px;padding:0 40px">
        ${K.cross(64)}<div><div style="font:500 46px/1.1 var(--mono);color:var(--ink-3);text-decoration:line-through;text-decoration-color:var(--alert)">POST /v1/orders/9101/payments</div>
        <div style="font:500 30px/1.2 var(--sans);color:var(--ink-3);margin-top:12px">a resource to create</div></div></div>
      <div id="r1" style="position:absolute;left:40px;top:240px;width:1420px;height:150px;border-radius:26px;background:var(--sunken);border:2px solid transparent;display:flex;align-items:center;gap:30px;padding:0 40px">
        ${K.tick(64)}<div><div style="font:600 52px/1.1 var(--mono);color:var(--lilac-edge)">Payments.ChargeOrder(9101, 2490)</div>
        <div style="font:500 30px/1.2 var(--sans);color:var(--ink-2);margin-top:12px">an action to call</div></div></div>`;
    const card = S.mk(html, 'left:210px;top:310px;width:1500px;height:440px', S.main, 'card');
    S.rv(card, tA, { tilt: true, out: tB - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    K.show(S, $('r0'), C("Orders doesn't want") - .1, { dx: -24, dy: 0 }); K.lit(S, $('r0'), C('a charge resource') - .1, C('It wants Payments') - .1, 'alert', { base: 'transparent' });
    K.show(S, $('r1'), C('It wants Payments') - .1, { dx: -24, dy: 0 }); K.lit(S, $('r1'), C('charge order') - .1, Infinity, 'lilac', { base: 'transparent' });
  }

  // ================================================== B: stubs, 6 bytes, HTTP/2
  {
    const bx = [['o', 'Orders', 'your code', 40], ['cs', 'client stub', 'generated', 320], ['ss', 'server stub', 'generated', 940], ['p', 'Payments', 'the real code', 1220]];
    let html = bx.map(b => K.box(b[0], b[1], b[2], `left:${b[3]}px;top:120px;width:240px;height:150px`, 36)).join('');
    html += `<svg width="1500" height="620" style="position:absolute;left:0;top:0;overflow:visible">
        <line id="ln" x1="560" y1="195" x2="940" y2="195" stroke="var(--lilac-edge)" stroke-width="4" stroke-dasharray="6 10"/>
        <line id="l0" x1="280" y1="195" x2="320" y2="195" stroke="rgba(255,255,255,.3)" stroke-width="4"/><line id="l1" x1="1180" y1="195" x2="1220" y2="195" stroke="rgba(255,255,255,.3)" stroke-width="4"/></svg>
      <div id="h2" style="position:absolute;left:560px;width:380px;top:130px;text-align:center;font:600 34px/1 var(--mono);color:var(--lilac-edge)">HTTP/2</div>
      <div id="pk" style="position:absolute;left:0;top:216px;white-space:nowrap">${K.pill('6 bytes', '#1A1226', 'var(--lilac)', 'font-weight:600')}</div>
      <div id="call" style="position:absolute;left:40px;top:40px;font:500 32px/1 var(--mono);color:#fff;white-space:nowrap">charge(9101, 2490) <span style="font:500 28px/1 var(--sans);color:var(--ink-3)">looks like a local function</span></div>
      <div id="by" style="position:absolute;left:40px;top:330px;width:1420px;height:250px;border-radius:24px;background:#14131B;border:1px solid rgba(255,255,255,.08);padding:26px 34px">
        <div style="font:500 26px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em">THE PROTOBUF MESSAGE</div>
        <div style="display:flex;gap:16px;margin-top:26px">${['08', '8D', '47', '10', 'BA', '13'].map((b, i) => `<div id="y${i}" style="width:120px;height:96px;border-radius:18px;background:${i < 3 ? 'rgba(201,139,255,.14)' : 'rgba(61,181,255,.12)'};display:flex;align-items:center;justify-content:center;font:600 48px/1 var(--mono);color:${i < 3 ? 'var(--lilac-edge)' : 'var(--sky-edge)'}">${b}</div>`).join('')}
          <div style="margin-left:30px;display:flex;flex-direction:column;justify-content:center;gap:14px">
            <div id="f1" style="font:500 30px/1 var(--mono);color:var(--lilac-edge);white-space:nowrap">field 1 = 9101</div>
            <div id="f2" style="font:500 30px/1 var(--mono);color:var(--sky-edge);white-space:nowrap">field 2 = 2490</div></div></div></div>`;
    const card = S.mk(html, 'left:210px;top:200px;width:1500px;height:620px', S.main, 'card');
    S.rv(card, tB - .1, { tilt: true, out: tC - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tCall = C('Orders calls what'), tStub = C('A generated stub'), tMsg = C('protobuf message'), tSix = C('six bytes'), tSend = C('sends it over'), tUn = C("The server's stub"), tReal = C('calls the real code');
    K.show(S, $('call'), tCall - .1, { dy: 10 }); K.lit(S, $('o'), tCall, tStub, 'lilac');
    K.lit(S, $('cs'), tStub, tSend, 'lilac'); K.show(S, $('by'), tMsg - .3, { dy: 20 });
    [0, 1, 2, 3, 4, 5].forEach(i => K.show(S, $('y' + i), tMsg + i * .1, { dy: 14 })); K.show(S, $('f1'), tSix - .2, { dx: -10, dy: 0 }); K.show(S, $('f2'), tSix + .1, { dx: -10, dy: 0 });
    K.show(S, $('h2'), tSend + .3, { dy: 8 });
    K.lit(S, $('ss'), tUn - .1, tReal, 'lilac'); K.lit(S, $('p'), tReal - .1, Infinity, 'ok');
    S.each(t => { const k = P(t, tSend, 1.2, ease.io2); const pk = $('pk'); pk.style.opacity = (P(t, tSix, .3) * (1 - P(t, tUn + .3, .3))).toFixed(3);
      pk.style.left = lerp(574, 800, k).toFixed(1) + 'px'; $('ln').style.opacity = P(t, tSend - .2, .4); });
  }

  // ================================================== C: one definition file, fields by number
  {
    const L = [['c0', 'service Payments {', '#fff'], ['c1', '  rpc ChargeOrder(ChargeRequest) returns (Charge);'], ['c2', '}'], ['c3', 'message ChargeRequest {', '#fff'],
      ['c4', '  int64  order_id        = <b>1</b>;'], ['c5', '  int64  amount_cents    = <b>2</b>;'], ['c6', '  string currency        = <b>3</b>;'], ['c7', '  string idempotency_key = <b>4</b>;'], ['c8', '  int64  tip_cents       = <b>5</b>;  // new', 'var(--ok)'], ['c9', '}']];
    const html = `
      <div id="pf" style="position:absolute;left:40px;top:40px;width:900px;height:540px;border-radius:24px;background:#14131B;border:1px solid rgba(255,255,255,.08);padding:26px 34px">
        <div style="font:500 26px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em;margin-bottom:16px">payments.proto</div>${L.map(l => code(l[0], l[1], 27, l[2])).join('')}</div>
      ${K.box('g0', 'client stub', 'in Orders', 'left:980px;top:40px;width:480px;height:110px', 34)}
      ${K.box('g1', 'server stub', 'in Payments', 'left:980px;top:170px;width:480px;height:110px', 34)}
      <div id="er" style="position:absolute;left:980px;top:320px;width:480px;height:170px;border-radius:22px;background:rgba(255,138,138,.07);border:2px solid rgba(255,138,138,.45);padding:24px 26px">
        <div style="font:500 28px/1.3 var(--mono);color:#fff;white-space:nowrap">ChargeOrder(9101, "24.90")</div>
        <div style="display:flex;align-items:center;gap:14px;margin-top:22px">${K.cross(44)}<span style="font:600 32px/1.15 var(--sans);color:var(--alert)">fails at build time</span></div></div>
      <div id="sf" style="position:absolute;left:980px;top:516px;display:flex;align-items:center;gap:14px;white-space:nowrap">${K.tick(46)}<span style="font:600 32px/1 var(--sans)">old code skips field 5</span></div>`;
    const card = S.mk(html, 'left:210px;top:200px;width:1500px;height:620px', S.main, 'card');
    S.rv(card, tC - .1, { tilt: true, out: tD - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tOne = C('one definition file'), tMis = C('a mistake fails'), tNum = C('Fields travel by number'), tAdd = C('adding a field');
    K.show(S, $('g0'), tOne - .1, { dx: 20, dy: 0 }); K.show(S, $('g1'), tOne + .2, { dx: 20, dy: 0 });
    K.lit(S, $('pf'), tOne - .1, tMis, 'lilac', { base: 'rgba(255,255,255,.08)' });
    K.show(S, $('er'), tMis - .2, { dy: 16 }); K.lit(S, $('c5'), tMis, tNum - .1, 'alert', { base: 'transparent' });
    S.each(t => { const k = P(t, tNum - .1, .4); card.querySelectorAll('#pf b').forEach(b => { b.style.color = k > .5 ? 'var(--lilac-edge)' : 'inherit'; b.style.fontWeight = 700; b.style.textShadow = k > .5 ? '0 0 14px rgba(201,139,255,.8)' : 'none'; }); });
    K.show(S, $('c8'), tAdd - .1, { dx: -20, dy: 0 }); K.lit(S, $('c8'), tAdd + .1, Infinity, 'ok', { base: 'transparent' }); K.show(S, $('sf'), C('is safe') - .1, { dy: 12 });
  }

  // ================================================== D: deadlines travel; browsers stay outside
  {
    const html = `
      <div id="top" style="position:absolute;left:0;top:0;width:1500px;height:330px">
        ${K.box('d0', 'API gateway', 'Frankfurt', 'left:40px;top:40px;width:420px;height:120px', 36)}
        ${K.box('d1', 'Orders', '', 'left:540px;top:40px;width:420px;height:120px', 36)}
        ${K.box('d2', 'Payments', '', 'left:1040px;top:40px;width:420px;height:120px', 36)}
        <div style="position:absolute;left:40px;top:196px;width:1420px;height:70px;border-radius:18px;background:rgba(255,255,255,.05);overflow:hidden">
          <div id="bar" style="position:absolute;left:0;top:0;bottom:0;width:100%;background:linear-gradient(90deg,rgba(201,139,255,.45),rgba(201,139,255,.2))"></div>
          <div style="position:absolute;left:24px;top:18px;font:600 34px/1 var(--mono);color:#fff;white-space:nowrap">deadline: <span id="ms">800</span> ms left</div></div>
        <div id="stop" style="position:absolute;left:1040px;top:282px;white-space:nowrap">${K.pill('knows when to stop', 'var(--ok)', 'rgba(117,208,121,.12)')}</div></div>
      <div id="bot" style="position:absolute;left:0;top:340px;width:1500px;height:270px">
        <svg width="1500" height="270" style="position:absolute;left:0;top:0;overflow:visible">
          <line x1="340" y1="90" x2="600" y2="90" stroke="var(--ok)" stroke-width="4"/>
          <line x1="900" y1="90" x2="1160" y2="90" stroke="var(--lilac-edge)" stroke-width="4"/>
          <line x1="340" y1="200" x2="1160" y2="200" stroke="var(--alert)" stroke-width="4" stroke-dasharray="10 12"/></svg>
        ${K.box('b0', 'Browser', '', 'left:40px;top:30px;width:300px;height:120px', 36)}
        ${K.box('b1', 'API gateway', '', 'left:600px;top:30px;width:300px;height:120px', 36)}
        ${K.box('b2', 'Services', '', 'left:1160px;top:30px;width:300px;height:120px', 36)}
        <div style="position:absolute;left:340px;width:260px;top:110px;text-align:center;font:600 30px/1 var(--mono);color:var(--ok)">REST</div>
        <div style="position:absolute;left:900px;width:260px;top:110px;text-align:center;font:600 30px/1 var(--mono);color:var(--lilac-edge)">gRPC</div>
        <div style="position:absolute;left:600px;width:300px;top:176px;display:flex;justify-content:center;align-items:center;gap:14px;background:var(--card);font:600 30px/48px var(--mono);color:var(--alert)">${K.cross(46)}gRPC, direct</div></div>`;
    const card = S.mk(html, 'left:210px;top:200px;width:1500px;height:620px', S.main, 'card');
    S.rv(card, tD - .1, { tilt: true, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const t800 = C('eight hundred milliseconds'), tKn = C('Payments knows'), tBr = C("Browsers can't");
    K.show(S, $('top'), tD, { dy: 16 });
    ['d0', 'd1', 'd2'].forEach((id, i) => K.lit(S, $(id), t800 + i * 1.0, t800 + i * 1.0 + 1.0 + (i === 2 ? 2 : 0), 'lilac'));
    S.each(t => { const k = P(t, t800, 2.8, ease.lin), v = Math.round(800 - 230 * k); $('ms').textContent = v; $('bar').style.width = (100 * v / 800).toFixed(1) + '%'; });
    K.show(S, $('stop'), tKn - .1, { dy: 10 });
    K.dim(S, $('top'), tBr - .2, .4); K.show(S, $('bot'), tBr - .2, { dy: 20 });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Services talk over gRPC: typed contracts and speed.');
};

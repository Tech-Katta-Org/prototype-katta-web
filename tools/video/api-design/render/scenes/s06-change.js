SCENES['s06-change'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tA = Math.max(C('Old apps keep calling') - .2, 2.3), tR = C('Uber Eats also deploys'), tV = C('When you truly must');

  // ================================================== A + B: old callers, add or rename
  {
    const callers = [['phone', 'app 3.1', 'never updated', C('older ones stay'), 1], ['phone', 'app 4.0', 'never updated', C('older ones stay') + .3, 1],
      ['phone', 'app 5.2', 'the latest', C('ships a new version'), 0], ['server', 'Partner', '2-year-old code', C("a partner's code"), 1]];
    let html = `<div id="js" style="position:absolute;left:40px;top:40px;width:700px;height:540px;border-radius:24px;background:#14131B;border:1px solid rgba(255,255,255,.08);padding:30px 34px">
        <div style="font:500 36px/1.5 var(--mono);color:#fff;margin-bottom:18px">GET /v1/orders/9101</div>
        <div id="body">
          <div style="font:500 32px/1.6 var(--mono);color:var(--ink-2);white-space:pre">{"id": 9101,</div>
          <div style="font:500 32px/1.6 var(--mono);color:var(--ink-2);white-space:pre"> "status": "cooking",</div>
          <div id="eta" style="font:500 32px/1.6 var(--mono);color:var(--ink-2);white-space:pre;border-radius:12px;padding:0 12px;margin-left:-14px;border:2px solid transparent"> "<span id="ek">eta</span>": "7:45 pm",</div>
          <div id="er" style="font:500 32px/1.6 var(--mono);color:var(--ink-2);white-space:pre;border-radius:12px;padding:0 12px;margin-left:-14px;border:2px solid transparent"> "eta_range": "7:40-7:50 pm"</div>
          <div style="font:500 32px/1.6 var(--mono);color:var(--ink-2)">}</div></div>
        <div id="nw" style="position:absolute;left:34px;bottom:30px;display:flex;gap:16px">${K.pill('+ new optional field', 'var(--ok)', 'rgba(117,208,121,.12)')}</div>
        <div id="rn" style="position:absolute;left:34px;bottom:30px;display:flex;gap:16px">${K.pill('renamed: eta → arrival', 'var(--alert)', 'rgba(255,138,138,.12)')}</div></div>`;
    callers.forEach((c, i) => { const x = 790 + (i % 2) * 345, y = 40 + Math.floor(i / 2) * 280;
      html += `<div id="c${i}" style="position:absolute;left:${x}px;top:${y}px;width:325px;height:260px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);padding:30px 28px">
        <div style="width:80px;height:80px;border-radius:22px;background:rgba(${i === 2 ? '61,181,255' : '255,255,255'},.08);color:${i === 2 ? 'var(--sky-edge)' : 'var(--ink-2)'};display:flex;align-items:center;justify-content:center">${K.icon(c[0], 46)}</div>
        <div style="font:600 40px/1.1 var(--sans);letter-spacing:-.02em;margin-top:24px">${c[1]}</div>
        <div style="font:500 28px/1.25 var(--sans);color:var(--ink-3);margin-top:8px;white-space:nowrap">${c[2]}</div>
        <div id="ok${i}" style="position:absolute;right:24px;top:24px">${K.tick(54)}</div>${c[4] ? `<div id="no${i}" style="position:absolute;right:24px;top:24px">${K.cross(54)}</div>` : ''}</div>`; });
    const card = S.mk(html, 'left:210px;top:200px;width:1500px;height:620px', S.main, 'card');
    S.rv(card, tA, { tilt: true, out: tR - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tAdd = C('So add'), tNew = C('A new optional field'), tInv = C('is invisible'), tRen = C('Renaming a field'), tBrk = C('breaks every phone');
    K.show(S, $('js'), tA + .3, { dx: -20, dy: 0 }); K.show(S, $('body'), tAdd - .1, { dy: 14 });
    callers.forEach((c, i) => { K.show(S, $('c' + i), Math.max(c[3] - .2, tA + .3), { dy: 24 }); K.show(S, $('ok' + i), tInv + i * .12, { s: .5, dy: 0, out: c[4] ? tBrk + i * .1 : undefined }); if (c[4]) K.show(S, $('no' + i), tBrk + i * .1 + .2, { s: .5, dy: 0 }); else K.lit(S, $('c' + i), tBrk, Infinity, 'ok'); });
    callers.forEach((c, i) => { if (c[4]) K.lit(S, $('c' + i), tBrk + i * .1, Infinity, 'alert'); });
    K.show(S, $('er'), tNew - .1, { dx: -16, dy: 0 }); K.lit(S, $('er'), tNew, tRen - .1, 'ok', { base: 'transparent' });
    K.show(S, $('nw'), tNew + .2, { out: tRen - .2 }); K.show(S, $('rn'), tRen + .2);
    K.lit(S, $('eta'), tRen, Infinity, 'alert', { base: 'transparent' });
    S.each(t => { $('ek').textContent = t > tRen + .3 ? 'arrival' : 'eta'; $('ek').style.color = t > tRen + .3 ? 'var(--alert)' : ''; });
  }

  // ================================================== C: region by region
  {
    const regs = [['Virginia', C('Virginia')], ['Frankfurt', C('then Frankfurt')], ['Mumbai', C('then Mumbai')]];
    let html = regs.map((r, i) => `<div id="g${i}" style="position:absolute;left:${40 + i * 480}px;top:40px;width:460px;height:200px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);overflow:hidden">
        <div id="f${i}" style="position:absolute;left:0;top:0;bottom:0;width:0;background:rgba(201,139,255,.16)"></div>
        <div style="position:absolute;left:30px;top:30px;display:flex;align-items:center;gap:14px;font:600 42px/1 var(--sans);letter-spacing:-.02em">${K.icon('pin', 40, 'var(--lilac-edge)')}${r[0]}</div>
        <div style="position:absolute;left:30px;top:116px;display:flex;align-items:baseline;gap:16px"><span style="font:500 30px/1 var(--mono);color:var(--ink-3)">release</span><span id="v${i}" style="font:600 52px/1 var(--mono)">41</span></div></div>`).join('');
    html += `<div id="hr" style="position:absolute;left:0;width:1500px;top:274px;text-align:center;white-space:nowrap">${K.pill(K.icon('clock', 30, 'currentColor', 2) + ' for an hour, 41 and 42 both serve traffic', 'var(--warn)', 'rgba(255,170,92,.12)', 'font-size:32px;padding:12px 26px')}</div>`;
    html += [['old app, new server', 0], ['new app, old server', 1]].map(([s, i]) => `<div id="b${i}" style="position:absolute;left:${40 + i * 720}px;top:370px;width:700px;height:96px;border-radius:22px;background:var(--sunken);border:2px solid transparent;display:flex;align-items:center;gap:20px;padding:0 30px">${K.tick(50)}<span style="font:600 38px/1 var(--sans);letter-spacing:-.02em">${s}</span></div>`).join('');
    html += `<div id="st" style="position:absolute;left:40px;top:506px;display:flex;align-items:center;gap:24px;white-space:nowrap">
        <span style="font:600 36px/1 var(--sans)">1. servers add the field</span><span style="color:var(--lilac-edge)">${K.icon('route', 44, 'currentColor', 1.8)}</span>
        <span id="st2" style="font:600 36px/1 var(--sans)">2. apps use it later</span></div>`;
    const card = S.mk(html, 'left:210px;top:200px;width:1500px;height:620px', S.main, 'card');
    S.rv(card, tR - .1, { tilt: true, out: tV - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    regs.forEach((r, i) => {
      K.show(S, $('g' + i), Math.max(C('region by region') - .2 + i * .15, tR + .2), { dy: 24 });
      S.each(t => { const k = P(t, r[1] - .1, 2.4, ease.io2); $('f' + i).style.width = (100 * k).toFixed(1) + '%'; $('v' + i).textContent = k > .97 ? '42' : '41'; $('v' + i).style.color = k > .97 ? 'var(--lilac-edge)' : '#fff'; });
    });
    K.show(S, $('hr'), C('For an hour') - .1, { dy: 12 });
    K.show(S, $('b0'), C('work in both directions') - .2, { dx: -20, dy: 0 }); K.show(S, $('b1'), C('both directions') + .1, { dx: 20, dy: 0 });
    K.lit(S, $('b0'), C('both directions'), C('Add the field first') - .1, 'ok', { base: 'transparent' }); K.lit(S, $('b1'), C('both directions') + .3, C('Add the field first') - .1, 'ok', { base: 'transparent' });
    K.show(S, $('st'), C('Add the field first') - .1, { dx: -20, dy: 0 }); K.show(S, $('st2'), C('use it in the apps') - .1, { dx: -14, dy: 0 });
  }

  // ================================================== D: /v1 and /v2
  {
    const html = `
      <div id="a" style="position:absolute;left:40px;top:40px;width:690px;height:480px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);padding:34px 34px">
        <div style="font:600 60px/1 var(--mono);letter-spacing:-.02em">/v1/orders</div>
        <div id="ak" style="display:flex;align-items:center;gap:16px;margin-top:22px;font:500 32px/1 var(--sans);color:var(--ink-2)">${K.tick(44)}keeps running for old apps</div>
        <div id="sn" style="position:absolute;left:24px;right:24px;top:250px;height:180px;border-radius:20px;background:#14131B;padding:22px 22px">
          <div style="font:500 28px/1.6 var(--mono);color:var(--ink-2)">HTTP/1.1 200 OK</div>
          <div id="sh" style="font:500 25px/1.6 var(--mono);color:#fff;white-space:nowrap;border-radius:10px;padding:0 8px;margin-left:-10px;border:2px solid transparent">Sunset: Sat, 01 May 2027 00:00:00 GMT</div>
          <div style="font:500 28px/1.6 var(--sans);color:var(--ink-3)">the date version one ends</div></div></div>
      <div id="b" style="position:absolute;left:770px;top:40px;width:690px;height:480px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);padding:34px 34px">
        <div style="font:600 60px/1 var(--mono);letter-spacing:-.02em;color:var(--lilac-edge)">/v2/orders</div>
        <div style="margin-top:22px;font:500 32px/1 var(--sans);color:var(--ink-2)">the breaking change lives here</div>
        <div style="position:absolute;left:34px;right:34px;top:250px;height:180px;border-radius:20px;background:#14131B;padding:22px 26px">
          <div style="font:500 28px/1.6 var(--mono);color:var(--ink-2)">{"id": 9101,</div>
          <div style="font:500 28px/1.6 var(--mono);color:#fff"> "arrival": "7:45 pm"}</div></div></div>`;
    const card = S.mk(html, 'left:210px;top:240px;width:1500px;height:560px', S.main, 'card');
    S.rv(card, tV - .1, { tilt: true, d: .8 });
    const $ = id => card.querySelector('#' + id);
    K.show(S, $('a'), tV + .1, { dx: -20, dy: 0 }); K.show(S, $('b'), C('start version two') - .1, { dx: 20, dy: 0 });
    K.lit(S, $('b'), C('start version two'), C('keep version one') - .1, 'lilac');
    K.show(S, $('ak'), C('keep version one') - .1, { dy: 10 }); K.lit(S, $('a'), C('keep version one'), C('announce the date') - .1, 'ok');
    K.show(S, $('sn'), C('announce the date') - .1, { dy: 16 }); K.lit(S, $('sh'), C('Sunset header') - .1, Infinity, 'warn', { base: 'transparent' });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, '/v1/ in the URL. Add; never rename.');
};

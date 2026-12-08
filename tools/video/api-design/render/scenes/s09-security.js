SCENES['s09-security'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tA = Math.max(C('Every request answers') - .2, 2.2), tT = C('People use signed tokens'), tM = C("Here's why that matters"), tO = C('Then check ownership'), tR = C('Finally, rate limits');

  // ================================================== A: two questions, and partner keys
  {
    const q = (id, x, ic, big, small) => `<div id="${id}" style="position:absolute;left:${x}px;top:40px;width:690px;height:170px;border-radius:26px;background:var(--sunken);border:2px solid transparent;display:flex;align-items:center;gap:26px;padding:0 34px">
        <div style="width:92px;height:92px;border-radius:24px;background:rgba(201,139,255,.14);color:var(--lilac-edge);display:flex;align-items:center;justify-content:center;flex:none">${K.icon(ic, 52)}</div>
        <div><div style="font:600 48px/1.1 var(--sans);letter-spacing:-.02em">${big}</div><div style="font:500 28px/1 var(--mono);color:var(--ink-3);margin-top:12px">${small}</div></div></div>`;
    const html = q('q0', 40, 'user', 'Who is this?', 'authentication') + q('q1', 770, 'shield', 'May they do this?', 'authorisation') + `
      <div id="pk" style="position:absolute;left:40px;top:260px;width:1420px;height:300px;border-radius:26px;background:#14131B;border:1px solid rgba(255,255,255,.08);padding:30px 40px">
        <div style="font:500 26px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em">PARTNERS' PROGRAMS: AN API KEY</div>
        <div style="display:flex;align-items:center;gap:22px;margin-top:30px">${K.icon('key', 56, 'var(--lilac-edge)')}<span style="font:600 52px/1 var(--mono);color:#fff">zk_live_…</span></div>
        <div style="display:flex;gap:18px;margin-top:40px;white-space:nowrap">
          <span id="k0">${K.pill('one per partner', 'var(--ink-2)', 'rgba(255,255,255,.08)', 'font-size:30px;padding:10px 24px')}</span>
          <span id="k1">${K.pill(K.icon('lock', 28, 'currentColor', 2) + ' stored as a hash', 'var(--ink-2)', 'rgba(255,255,255,.08)', 'font-size:30px;padding:10px 24px')}</span>
          <span id="k2">${K.pill(K.icon('cross', 28, 'currentColor', 2) + ' easy to revoke', 'var(--ink-2)', 'rgba(255,255,255,.08)', 'font-size:30px;padding:10px 24px')}</span></div></div>`;
    const card = S.mk(html, 'left:210px;top:210px;width:1500px;height:600px', S.main, 'card');
    S.rv(card, tA, { tilt: true, out: tT - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tW = C('Who is this'), tMay = C('And may they do this'), tP = C("Partners' programs");
    K.show(S, $('q0'), tW - .2, { dx: -20, dy: 0 }); K.lit(S, $('q0'), tW, tMay - .1, 'lilac', { base: 'transparent' });
    K.show(S, $('q1'), tMay - .2, { dx: 20, dy: 0 }); K.lit(S, $('q1'), tMay, tP - .1, 'lilac', { base: 'transparent' });
    K.show(S, $('pk'), tP - .1, { dy: 24 });
    K.show(S, $('k0'), C('one per partner') - .1, { dy: 10 }); K.show(S, $('k1'), C('stored as a hash') - .1, { dy: 10 }); K.show(S, $('k2'), C('easy to revoke') - .1, { dy: 10 });
  }

  // ================================================== B: Priya's signed token
  {
    const html = `
      ${K.box('ph', 'Priya', 'signs in', 'left:40px;top:50px;width:340px;height:150px', 40)}
      ${K.box('au', 'Auth service', 'Virginia', 'left:40px;top:330px;width:340px;height:150px', 38)}
      <svg width="1500" height="560" style="position:absolute;left:0;top:0;overflow:visible">
        <path id="a0" d="M210 200 L210 330" stroke="rgba(255,255,255,.35)" stroke-width="4" fill="none"/>
        <path id="a1" d="M380 405 C 500 405, 520 280, 640 280" stroke="var(--lilac-edge)" stroke-width="4" fill="none"/></svg>
      <div id="tk" style="position:absolute;left:660px;top:50px;width:800px;height:440px;border-radius:24px;background:#14131B;border:2px solid rgba(255,255,255,.1);padding:30px 38px">
        <div style="font:500 26px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em;margin-bottom:22px">PRIYA'S TOKEN</div>
        <div style="font:500 34px/1.55 var(--mono);color:var(--ink-2);white-space:pre">{</div>
        <div id="c0" style="font:500 34px/1.55 var(--mono);color:#fff;white-space:pre;border-radius:10px;padding:0 10px;margin-left:-12px;border:2px solid transparent">  "sub": "user_77",</div>
        <div id="c1" style="font:500 34px/1.55 var(--mono);color:#fff;white-space:pre;border-radius:10px;padding:0 10px;margin-left:-12px;border:2px solid transparent">  "role": "customer",</div>
        <div style="font:500 34px/1.55 var(--mono);color:var(--ink-2);white-space:pre">  "exp": 1796691600</div>
        <div style="font:500 34px/1.55 var(--mono);color:var(--ink-2);white-space:pre">}</div>
        <div id="sg" style="position:absolute;left:38px;bottom:28px;display:flex;align-items:center;gap:14px;white-space:nowrap">${K.pill(K.icon('lock', 28, 'currentColor', 2) + ' signed by the auth service', 'var(--ok)', 'rgba(117,208,121,.12)', 'font-size:30px;padding:10px 24px')}</div></div>`;
    const card = S.mk(html, 'left:210px;top:240px;width:1500px;height:560px', S.main, 'card');
    S.rv(card, tT - .1, { tilt: true, out: tM + .1, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tS = C('When Priya signs in'), tG = C('gives her a token'), tU = C('her user id'), tRo = C('and role'), tSg = C('and signs it');
    K.show(S, $('ph'), tS - .2, { dy: 16 }); K.show(S, $('au'), tS + .6, { dy: 16 }); K.show(S, $('a0'), tS + .6, { dy: 0 });
    K.lit(S, $('au'), C('the auth service') - .1, tG + 1, 'lilac');
    K.show(S, $('a1'), tG - .1, { dy: 0 }); K.show(S, $('tk'), tG, { dx: 24, dy: 0 });
    K.lit(S, $('c0'), tU - .1, tRo + .6, 'lilac', { base: 'transparent' }); K.lit(S, $('c1'), tRo - .1, tSg + .6, 'lilac', { base: 'transparent' });
    K.show(S, $('sg'), tSg - .1, { dy: 10 }); K.lit(S, $('tk'), tSg, Infinity, 'ok', { base: 'rgba(255,255,255,.1)' });
  }

  // ================================================== C: checked right there, in Frankfurt
  {
    const html = `
      <svg width="1500" height="620" style="position:absolute;left:0;top:0;overflow:visible">
        <path id="pf" d="M1030 190 L1200 320" stroke="var(--sky-edge)" stroke-width="4" fill="none"/>
        <path id="dt" d="M1100 400 C 900 560, 600 560, 400 400" stroke="var(--alert)" stroke-width="4" stroke-dasharray="12 12" fill="none"/>
        <g id="x" transform="translate(750 520)"><circle r="32" fill="#3A1B1E" stroke="var(--alert)" stroke-width="3"/><path d="M-12 -12L12 12M12 -12L-12 12" stroke="var(--alert)" stroke-width="5" stroke-linecap="round"/></g></svg>
      ${K.box('va', 'Virginia', "Priya's account", 'left:60px;top:250px;width:340px;height:150px', 42)}
      ${K.box('lo', 'Priya', 'in London', 'left:770px;top:60px;width:260px;height:130px', 38)}
      ${K.box('fr', 'Frankfurt', 'API gateway', 'left:1100px;top:320px;width:340px;height:150px', 42)}
      <div id="ms" style="position:absolute;left:560px;top:430px;width:380px;text-align:center;font:600 34px/1 var(--mono);color:var(--alert)">+80 ms per request</div>
      <div id="ok" style="position:absolute;left:1100px;top:490px;width:340px;display:flex;justify-content:center;white-space:nowrap">${K.pill(K.icon('lock', 28, 'currentColor', 2) + ' token checked here', 'var(--ok)', 'rgba(117,208,121,.12)')}</div>
      <div id="sl" style="position:absolute;left:60px;top:50px;white-space:nowrap">${K.pill(K.icon('clock', 28, 'currentColor', 2) + ' short-lived, then refreshed', 'var(--lilac-edge)', 'rgba(201,139,255,.16)', 'font-size:30px;padding:10px 24px')}</div>`;
    const card = S.mk(html, 'left:210px;top:200px;width:1500px;height:620px', S.main, 'card');
    S.rv(card, tM + .4, { tilt: true, out: tO - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tL = C('Priya is in London'), tF = C('talks to Frankfurt'), tV = C('lives in Virginia'), tCk = C('Checking a session'), t80 = C('eighty milliseconds'), tSig = C('A signed token is checked'), tHere = C('right there'), tK = C('Keep tokens');
    K.show(S, $('lo'), tL - .1, { dy: 16 }); K.lit(S, $('lo'), tL, tF, 'sky');
    K.show(S, $('fr'), tF - .2, { dx: 20, dy: 0 }); K.show(S, $('pf'), tF, { dy: 0 });
    K.show(S, $('va'), tV - .2, { dx: -20, dy: 0 });
    const dt = $('dt'), Ld = dt.getTotalLength(), x = $('x');
    S.each(t => { const k = P(t, tCk, 1.2, ease.io2), out = P(t, tSig, .5); dt.setAttribute('stroke-dasharray', k < 1 ? `${(Ld * k).toFixed(1)} ${Ld}` : '12 12'); dt.style.opacity = (k > 0 ? 1 - .7 * out : 0).toFixed(3);
      const xk = P(t, tSig, .35, ease.o4); x.style.opacity = xk; x.setAttribute('transform', `translate(750 520) scale(${lerp(.6, 1, xk).toFixed(3)})`); });
    K.show(S, $('ms'), t80 - .1, { dy: 10 }); S.each(t => { $('ms').style.textDecoration = t > tSig ? 'line-through' : 'none'; });
    K.lit(S, $('fr'), tHere - .2, Infinity, 'ok'); K.show(S, $('ok'), tHere - .1, { dy: 10 });
    K.show(S, $('sl'), tK - .1, { dx: -16, dy: 0 });
  }

  // ================================================== D: ownership
  {
    const rows = [['user 77', 'the owner', '200 OK', 'ok', 0], ['user 88', 'another user', '403 Forbidden', 'alert', 1]];
    let html = `<div id="hd" style="position:absolute;left:40px;top:40px;display:flex;align-items:center;gap:20px;font:500 36px/1 var(--mono);color:#fff;white-space:nowrap">${K.icon('doc', 40, 'var(--lilac-edge)')}order 9101 <span style="color:var(--ink-3)">· owner:</span> <span id="ow" style="border-radius:10px;padding:2px 10px;border:2px solid transparent">user 77</span></div>`;
    rows.forEach((r, i) => { html += `<div id="r${i}" style="position:absolute;left:40px;top:${120 + i * 190}px;width:1420px;height:160px;border-radius:26px;background:var(--sunken);border:2px solid transparent">
        <div style="position:absolute;left:30px;top:34px;width:84px;height:84px;border-radius:22px;background:rgba(255,255,255,.08);color:var(--ink-2);display:flex;align-items:center;justify-content:center">${K.icon('user', 48)}</div>
        <div style="position:absolute;left:140px;top:38px;font:600 40px/1 var(--sans);letter-spacing:-.02em">${r[0]}</div><div style="position:absolute;left:140px;top:90px;font:500 28px/1 var(--sans);color:var(--ink-3)">${r[1]}</div>
        <div style="position:absolute;left:360px;top:38px;font:500 32px/1 var(--mono);color:#fff;white-space:nowrap">POST /v1/orders/9101/cancellation</div>
        <div id="tv${i}" style="position:absolute;left:360px;top:86px;white-space:nowrap">${K.pill(K.icon('check', 26, 'currentColor', 2.4) + ' valid token', 'var(--ok)', 'rgba(117,208,121,.12)')}</div>
        <div id="st${i}" style="position:absolute;left:1050px;top:54px;display:flex;align-items:center;gap:14px;white-space:nowrap">${r[4] ? K.cross(48) : K.tick(48)}<span style="font:600 36px/1 var(--mono);color:var(--${r[3]})">${r[2]}</span></div></div>`; });
    html += `<div id="mm" style="position:absolute;left:40px;top:526px;font:500 32px/1 var(--sans);color:var(--ink-2);white-space:nowrap">The token says <b style="color:#fff">user 88</b>. The order belongs to <b style="color:#fff">user 77</b>.</div>`;
    const card = S.mk(html, 'left:210px;top:200px;width:1500px;height:600px', S.main, 'card');
    S.rv(card, tO - .1, { tilt: true, out: tR + .1, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tAn = C('Another user sends'), tVal = C('a valid token'), tNot = C("the order isn't his"), t403 = C('four oh three');
    K.show(S, $('hd'), tO + .1, { dy: 12 });
    K.show(S, $('r0'), C('check ownership') - .1, { dx: -20, dy: 0 }); K.show(S, $('tv0'), C('check ownership') + .3, { dy: 8 }); K.show(S, $('st0'), C('check ownership') + .7, { dx: 16, dy: 0 });
    K.show(S, $('r1'), tAn - .1, { dx: -20, dy: 0 }); K.show(S, $('tv1'), tVal - .1, { dy: 8 }); K.dim(S, $('r0'), tAn, .5);
    K.show(S, $('mm'), tNot - .2, { dy: 12 }); K.lit(S, $('ow'), tNot, Infinity, 'alert', { base: 'transparent' });
    K.show(S, $('st1'), t403 - .2, { dx: 16, dy: 0 }); K.lit(S, $('r1'), t403 - .1, Infinity, 'alert', { base: 'transparent' });
  }

  // ================================================== E: rate limits
  {
    const rows = [['Per user', 'signed in', '600 / min', C('per user'), .55], ['Per IP address', '203.0.113.7', '60 / min', C('per IP address'), .4], ['Sign-in codes', 'per phone number', '5 / 15 min', C('stricter on sign-in codes'), 0]];
    let html = '';
    rows.forEach((r, i) => { html += `<div id="r${i}" style="position:absolute;left:40px;top:${40 + i * 130}px;width:1420px;height:110px;border-radius:24px;background:var(--sunken);border:2px solid transparent">
        <div style="position:absolute;left:30px;top:20px;font:600 38px/1 var(--sans);letter-spacing:-.02em;white-space:nowrap">${r[0]}</div><div style="position:absolute;left:30px;top:68px;font:500 26px/1 var(--mono);color:var(--ink-3)">${r[1]}</div>
        ${i < 2 ? `<div style="position:absolute;left:470px;top:38px;width:640px;height:34px;border-radius:17px;background:rgba(255,255,255,.07);overflow:hidden"><div id="m${i}" style="height:100%;width:0;border-radius:17px;background:var(--lilac)"></div></div>`
        : `<div style="position:absolute;left:470px;top:27px;display:flex;gap:12px">${[0, 1, 2, 3, 4, 5].map(j => `<div id="q${j}" style="width:92px;height:56px;border-radius:14px;background:${j < 5 ? 'rgba(201,139,255,.3)' : 'rgba(255,138,138,.3)'};border:2px solid ${j < 5 ? 'var(--lilac)' : 'var(--alert)'};display:flex;align-items:center;justify-content:center;font:600 26px/1 var(--mono);color:${j < 5 ? 'var(--lilac-edge)' : 'var(--alert)'}">${j < 5 ? j + 1 : '6th'}</div>`).join('')}</div>`}
        <div style="position:absolute;right:34px;top:34px;font:600 40px/1 var(--mono);color:#fff;white-space:nowrap">${r[2]}</div></div>`; });
    html += `<div id="rs" style="position:absolute;left:40px;top:446px;width:1420px;height:130px;border-radius:24px;background:#14131B;border:2px solid rgba(255,138,138,.4);padding:20px 34px">
        <div style="font:500 34px/1.5 var(--mono);color:var(--alert)">HTTP/1.1 429 Too Many Requests</div>
        <div id="ra" style="font:500 34px/1.5 var(--mono);color:#fff;border-radius:10px;padding:0 10px;margin-left:-12px;border:2px solid transparent;display:inline-block">Retry-After: 30</div></div>`;
    const card = S.mk(html, 'left:210px;top:200px;width:1500px;height:620px', S.main, 'card');
    S.rv(card, tR + .4, { tilt: true, d: .8 });
    const $ = id => card.querySelector('#' + id);
    rows.forEach((r, i) => { K.show(S, $('r' + i), r[3] - .2, { dx: -20, dy: 0 }); });
    [0, 1].forEach(i => S.each(t => { $('m' + i).style.width = (100 * rows[i][4] * P(t, rows[i][3] + .1, 1.2, ease.o3)).toFixed(1) + '%'; }));
    const t429 = C('four twenty-nine'), tRA = C('a Retry-After header');
    [0, 1, 2, 3, 4].forEach(j => K.show(S, $('q' + j), rows[2][3] + .2 + j * .25, { s: .6, dy: 0 }));
    K.show(S, $('q5'), t429 - .4, { s: .6, dy: 0 }); K.lit(S, $('r2'), t429 - .3, Infinity, 'alert', { base: 'transparent' });
    K.show(S, $('rs'), t429 - .1, { dy: 16 }); K.lit(S, $('ra'), tRA - .1, Infinity, 'warn', { base: 'transparent' });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Say how callers prove who they are. Give one ownership check.');
};

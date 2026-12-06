SCENES['s04-http'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const W = 1500, H = 640;
  // ================================================== intro: two sides, one language
  {
    const tIn = 2.4, tOut = C('A request has') - .25;
    const card = S.mk(`${K.node(250, 300, 'phone', 'Phone', '', 'sky')}${K.node(1250, 300, 'server', 'Server', '', 'lilac')}
      <div style="position:absolute;left:0;top:70px;width:${W}px;text-align:center"><span style="font:600 150px/1 var(--mono);letter-spacing:-.05em;color:#fff">HTTP</span></div>
      <div id="b1" style="position:absolute;left:400px;top:330px;padding:14px 30px;border-radius:26px 26px 26px 6px;background:rgba(61,181,255,.16);border:2px solid var(--sky);font:600 34px/1.1 var(--mono);color:var(--sky-edge)">GET /orders/9101</div>
      <div id="b2" style="position:absolute;left:820px;top:430px;padding:14px 30px;border-radius:26px 26px 6px 26px;background:rgba(201,139,255,.16);border:2px solid var(--lilac);font:600 34px/1.1 var(--mono);color:var(--lilac-edge)">200 OK</div>
      <div style="position:absolute;left:0;top:520px;width:${W}px;text-align:center;font:500 34px/1.2 var(--sans);color:var(--ink-3)">plain text messages, over the open connection</div>`, `left:210px;top:210px;width:${W}px;height:${H - 40}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const b1 = card.querySelector('#b1'), b2 = card.querySelector('#b2');
    S.each(t => { const a = P(t, tIn + 1.4, .7), b = P(t, tIn + 2.4, .7); b1.style.opacity = a; b1.style.transform = `translateX(${(1 - a) * -40}px)`; b2.style.opacity = b; b2.style.transform = `translateX(${(1 - b) * 40}px)`; });
  }
  // ================================================== A: request and response
  S.fig('nw-http', { in: C('A request has') - .2, out: C('GET reads') - .3, w: 1560, cy: 500, od: .6,
    anchors: [[C('A request has'), 0], [C('and headers') + .1, 1], [C('A response has'), 2], [C('headers and a body'), 3]] });
  // ================================================== B: methods
  {
    const tIn = C('GET reads') - .3, tOut = C('The status code says') - .3;
    const M = [['GET', 'reads', 'GET reads', true], ['POST', 'creates', 'POST creates', false], ['PUT', 'replaces', 'PUT replaces', true], ['PATCH', 'changes a few fields', 'PATCH changes', null], ['DELETE', 'removes', 'DELETE removes', true]];
    const cw = 270, gap = 30, x0 = (W - (5 * cw + 4 * gap)) / 2;
    let html = '';
    M.forEach((m, i) => {
      html += `<div id="m${i}" style="position:absolute;left:${x0 + i * (cw + gap)}px;top:80px;width:${cw}px;height:210px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.12);padding:34px 24px;text-align:center"><div style="font:600 54px/1 var(--mono);letter-spacing:-.03em">${m[0]}</div><div style="font:500 32px/1.25 var(--sans);color:var(--ink-2);margin-top:20px">${m[1]}</div></div>`;
      if (m[3] === true) html += `<div id="sf${i}" style="position:absolute;left:${x0 + i * (cw + gap)}px;top:312px;width:${cw}px;text-align:center">${K.pill('safe to repeat', 'var(--ok)', 'rgba(117,208,121,.14)', 'font-size:26px;padding:8px 14px;white-space:nowrap')}</div>`;
    });
    html += `<div id="sf1" style="position:absolute;left:${x0 + 1 * (cw + gap) - 10}px;top:312px;width:${cw + 20}px;text-align:center">${K.pill('may repeat!', 'var(--warn)', 'rgba(255,170,92,.16)', 'font-size:26px;padding:8px 14px;white-space:nowrap')}</div>`;
    const ox = x0 + (cw + gap) + cw / 2 - 175;
    html += `<div id="o1" style="position:absolute;left:${ox}px;top:420px;width:350px;height:96px;border-radius:22px;background:var(--card);border:2px solid var(--warn);padding:0 24px;display:flex;align-items:center;gap:16px;font:600 34px/1.1 var(--sans);white-space:nowrap">${K.icon('doc', 40, 'var(--warn)')}Order placed</div><div id="o2" style="position:absolute;left:${ox + 24}px;top:448px;width:350px;height:96px;border-radius:22px;background:var(--card);border:2px solid var(--warn);padding:0 24px;display:flex;align-items:center;gap:16px;font:600 34px/1.1 var(--sans);white-space:nowrap">${K.icon('doc', 40, 'var(--warn)')}Order placed</div><div id="x2" style="position:absolute;left:${ox + 400}px;top:440px;font:600 80px/1 var(--mono);color:var(--warn)">×2</div>`;
    const card = S.mk(html, `left:210px;top:210px;width:${W}px;height:${H - 20}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const $ = id => card.querySelector('#' + id);
    M.forEach((m, i) => {
      const el = $('m' + i), at = C(m[2]);
      S.each(t => { const a = P(t, at - .1, .7, ease.o4), lit = P(t, at, .4); el.style.opacity = .35 + .65 * a; el.style.transform = `translateY(${(1 - a) * 18}px)`; el.style.borderColor = lit > .5 ? 'var(--lilac)' : 'rgba(255,255,255,.12)'; el.style.background = lit > .5 ? '#2C2640' : 'var(--sunken)'; });
    });
    const tSafe = C('GET, PUT and DELETE'), tPost = C('POST is not'), tTwice = C('send place order twice'), tTwo = C('two orders');
    [0, 2, 4].forEach((i, k) => { const e = $('sf' + i); S.each(t => { const a = P(t, tSafe + k * .45, .6); e.style.opacity = a; e.style.transform = `translateY(${(1 - a) * 12}px)`; }); });
    const sf1 = $('sf1'), o1 = $('o1'), o2 = $('o2'), x2 = $('x2');
    S.each(t => {
      const a = P(t, tPost, .6); sf1.style.opacity = a; sf1.style.transform = `translateY(${(1 - a) * 12}px)`;
      const b = P(t, tTwice + .2, .6), c = P(t, tTwo - .6, .6);
      o1.style.opacity = b; o1.style.transform = `translateY(${(1 - b) * 20}px)`;
      o2.style.opacity = c; o2.style.transform = `translate(${(1 - c) * -24}px,${(1 - c) * -24}px)`;
      x2.style.opacity = P(t, tTwo, .5); x2.style.transform = `scale(${lerp(.7, 1, P(t, tTwo, .5))})`;
    });
  }
  // ================================================== C: status codes
  {
    const tIn = C('The status code says') - .2, tOut = C('Keep servers stateless') - .3;
    const R = [['2xx', 'It worked', '', 'var(--ok)', 'rgba(117,208,121,.12)', C('Two hundreds')], ['4xx', 'Fix the request', '429: wait, then retry', 'var(--warn)', 'rgba(255,170,92,.12)', C('Four hundreds')], ['5xx', 'The server failed', 'a later retry might work', 'var(--alert)', 'rgba(255,138,138,.12)', C('Five hundreds')]];
    let html = '';
    R.forEach((r, i) => { html += `<div id="r${i}" style="position:absolute;left:44px;top:${60 + i * 190}px;width:${W - 88}px;height:162px;border-radius:30px;background:${r[4]};border:2px solid ${r[3]};display:flex;align-items:center;gap:44px;padding:0 50px"><div style="font:600 100px/1 var(--mono);letter-spacing:-.05em;color:${r[3]};width:280px">${r[0]}</div><div><div style="font:600 56px/1.1 var(--sans);letter-spacing:-.025em">${r[1]}</div>${r[2] ? `<div id="s${i}" style="font:500 36px/1.3 var(--mono);color:var(--ink-2);margin-top:8px">${r[2]}</div>` : ''}</div></div>`; });
    const card = S.mk(html, `left:210px;top:210px;width:${W}px;height:${H - 20}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    R.forEach((r, i) => { const e = card.querySelector('#r' + i); S.each(t => { const a = P(t, (i === 0 ? Math.min(r[5], tIn + .5) : r[5]) - .15, .7, ease.o4); e.style.opacity = a; e.style.transform = `translateX(${(1 - a) * 50}px)`; }); });
    const s1 = card.querySelector('#s1'), t429 = C('four twenty nine');
    S.each(t => { s1.style.opacity = P(t, t429, .5); });
  }
  // ================================================== D: stateless servers
  {
    const tIn = C('Keep servers stateless') - .15, tOut = C('And encrypted') - .25;
    const PH = [250, 320], SV = i => [760, 130 + i * 190], DB = [1330, 320];
    let html = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0;overflow:visible">`;
    for (let i = 0; i < 3; i++) { const s = SV(i); html += `<polyline points="${PH[0] + 100},${PH[1]} ${s[0] - 190},${s[1]} ${s[0] + 190},${s[1]} ${DB[0] - 130},${DB[1]}" fill="none" stroke="var(--fig-line)" stroke-width="2.5" stroke-dasharray="3 10" stroke-linecap="round"/>`; }
    html += `<circle id="pk" r="14" fill="#fff"/></svg>`;
    html += K.node(PH[0], PH[1], 'phone', 'Priya', '', 'sky', 120);
    for (let i = 0; i < 3; i++) { const s = SV(i); html += `<div id="sv${i}" style="position:absolute;left:${s[0] - 190}px;top:${s[1] - 58}px;width:380px;height:116px;border-radius:26px;background:rgba(201,139,255,.14);border:2px solid var(--lilac);display:flex;align-items:center;gap:20px;padding:0 28px;font:600 40px/1.1 var(--sans);color:#fff;transition:none">${K.icon('server', 46, 'var(--lilac-edge)')}API server ${'ABC'[i]}</div>`; }
    html += K.node(DB[0], DB[1], 'db', 'Redis / DB', 'the state lives here', 'mint', 130);
    html += `<div id="tok" style="position:absolute;left:${PH[0] - 160}px;top:470px;width:320px;text-align:center">${K.pill(K.icon('key', 30, 'currentColor', 2) + ' token: who', 'var(--sky-edge)', 'rgba(61,181,255,.14)', 'font-size:28px')}</div>`;
    const card = S.mk(html, `left:210px;top:210px;width:${W}px;height:${H - 20}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const pk = card.querySelector('#pk'), tok = card.querySelector('#tok');
    const trips = [[C('each request carries') - .6, 0], [C('who is asking') + .1, 2], [C('so any server') + .2, 1], [C('answer it') + .5, 0]];
    S.each(t => {
      let on = false;
      trips.forEach(([t0, i]) => {
        const k = (t - t0) / 1.7; const s = SV(i);
        const e = card.querySelector('#sv' + i);
        if (k >= 0 && k <= 1) { on = true; const pt = K.poly([[PH[0] + 100, PH[1]], [s[0] - 190, s[1]], [s[0] + 190, s[1]], [DB[0] - 130, DB[1]]], ease.io2(k)); pk.setAttribute('cx', pt[0]); pk.setAttribute('cy', pt[1]); }
        const hit = k > .25 && k < .6 ? 1 : 0; if (hit) e.style.background = 'rgba(201,139,255,.38)'; else if (!(trips.some(([a, j]) => j === i && a !== t0 && (t - a) / 1.7 > .25 && (t - a) / 1.7 < .6))) e.style.background = 'rgba(201,139,255,.14)';
      });
      pk.style.opacity = on ? 1 : 0;
      tok.style.opacity = P(t, C('each request carries'), .6);
      for (let i = 0; i < 3; i++) { const e = card.querySelector('#sv' + i); e.style.opacity = P(t, tIn + .3 + i * .15, .6); }
    });
  }
  // ================================================== E: encrypted is not trusted
  S.fig('nw-trust', { in: C('And encrypted') - .2, w: 1560, cy: 500, od: .6,
    anchors: [[C('And encrypted'), 0], [C('Priya could change'), 1], [C('so the server always checks') - .2, 2], [C('really hers') - .5, 3]] });
};

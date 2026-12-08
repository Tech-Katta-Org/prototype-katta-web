SCENES['s02-style'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tR = C('For anyone outside'), tG = C('For your own apps'), tP = C('For your own services'), tS = C('And if the server must'), tSys = C('One system often uses');

  // ================================================== the question
  const q = S.mk('Who is calling?', 'left:0;width:1920px;top:380px;text-align:center;font:600 170px/1 var(--sans);letter-spacing:-.05em');
  S.rv(q, Math.max(C('Ask who is calling') - .2, 2.3), { panel: true, out: tR - .3, od: .5, d: .9, dy: 40 });

  // ================================================== caller -> style
  {
    const rows = [
      ['server', "Callers you don't control", 'partners, other teams', 'REST', [['a URL for every thing', C('every thing has a URL')], ['any language can call it', C('any language can call it')], ['reads can be cached', C('reads can be cached')]], tR],
      ['phone', 'Your own apps', 'many screens, different data', 'GraphQL', [['each screen asks for', C('GraphQL lets each screen')], ['exactly what it shows', C('exactly what it shows')]], tG],
      ['layers', 'Your own services', 'thousands of calls a second', 'gRPC', [['typed contracts', C('gRPC gives typed')], ['small binary messages', C('small binary messages')]], tP],
      ['bell', 'News from the server', 'order status', 'SSE · WebSocket', [['the server sends first', C('send news first')], ['a separate choice', C('that is a separate choice')]], tS]];
    let html = '';
    rows.forEach((r, i) => {
      const y = 26 + i * 154, last = i === 3;
      html += `<div id="r${i}" style="position:absolute;left:30px;top:${y}px;width:1440px;height:138px;border-radius:24px;border:2px ${last ? 'dashed' : 'solid'} rgba(255,255,255,.14);background:var(--sunken)">
        <div style="position:absolute;left:28px;top:30px;width:76px;height:76px;border-radius:22px;background:rgba(${i === 1 ? '61,181,255' : '255,255,255'},.08);display:flex;align-items:center;justify-content:center;color:${i === 1 ? 'var(--sky-edge)' : 'var(--ink-2)'}">${K.icon(r[0], 44)}</div>
        <div style="position:absolute;left:130px;top:28px;font:600 38px/1.1 var(--sans);letter-spacing:-.02em;white-space:nowrap">${r[1]}</div>
        <div style="position:absolute;left:130px;top:80px;font:500 28px/1.1 var(--mono);color:var(--ink-3);white-space:nowrap">${r[2]}</div>
        <div style="position:absolute;left:640px;top:46px;color:var(--ink-3)">${K.icon('route', 46, 'currentColor', 1.8)}</div>
        <div id="s${i}" style="position:absolute;left:720px;top:42px;font:600 ${last ? 38 : 52}px/1.05 var(--mono);letter-spacing:-.02em;color:var(--lilac-edge);white-space:nowrap">${r[3]}</div>
        ${r[4].map((w, j) => `<div id="w${i}_${j}" style="position:absolute;left:1104px;top:${(r[4].length === 3 ? 14 : 30) + j * 38}px;font:500 30px/1.2 var(--sans);color:var(--ink-2);white-space:nowrap">${w[0]}</div>`).join('')}</div>`;
    });
    const card = S.mk(html, 'left:210px;top:185px;width:1500px;height:640px', S.main, 'card');
    S.rv(card, tR - .1, { tilt: true, out: tSys - .3, d: .8 });
    rows.forEach((r, i) => {
      const e = card.querySelector('#r' + i), nx = i < 3 ? rows[i + 1][5] : tSys;
      K.show(S, e, r[5] - .2, { dx: -30, dy: 0 }); K.lit(S, e, r[5], nx - .1, 'lilac'); if (i < 3) K.dim(S, e, nx - .1, .45);
      K.show(S, card.querySelector('#s' + i), r[5] + .2, { dx: -20, dy: 0 });
      r[4].forEach((w, j) => K.show(S, card.querySelector(`#w${i}_${j}`), w[1] - .15, { dy: 10 }));
    });
  }

  // ================================================== one system, three styles
  {
    const W = 1500, H = 620, A = [230, 330], G = [740, 330], SV = [[1240, 150, 'Orders'], [1240, 330, 'Payments'], [1240, 510, 'Dispatch']];
    let html = `<svg width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible">
      <line id="e0" x1="${A[0] + 80}" y1="${A[1]}" x2="${G[0] - 140}" y2="${G[1]}" stroke="var(--sky-edge)" stroke-width="4"/>
      ${SV.map((s, i) => `<line id="g${i}" x1="${G[0] + 140}" y1="${G[1]}" x2="${s[0] - 150}" y2="${s[1]}" stroke="var(--lilac-edge)" stroke-width="4"/>`).join('')}
      <path id="sse" d="M${SV[0][0] - 150} ${SV[0][1] - 30} C 1000 20, 420 20, ${A[0] + 20} ${A[1] - 90}" stroke="var(--lilac)" stroke-width="4" stroke-dasharray="12 12" fill="none"/>
      <circle id="p0" r="11" fill="#fff"/><circle id="p1" r="10" fill="var(--lilac-edge)"/><circle id="p2" r="10" fill="var(--lilac-edge)"/><circle id="p3" r="12" fill="var(--lilac)"/></svg>`;
    html += `<div id="na">${K.node(A[0], A[1], 'phone', 'Apps', 'iOS, Android, web', 'sky', 120)}</div>`;
    html += K.box('gw', 'API gateway', '', `left:${G[0] - 140}px;top:${G[1] - 60}px;width:280px;height:120px`, 36);
    SV.forEach((s, i) => { html += K.box('sv' + i, s[2], 'service', `left:${s[0] - 150}px;top:${s[1] - 60}px;width:300px;height:120px`, 36); });
    html += `<div id="lr" style="position:absolute;left:${(A[0] + G[0]) / 2 - 150}px;top:${A[1] + 30}px;width:300px;text-align:center;white-space:nowrap">${K.pill('REST at the edge', 'var(--sky-edge)', 'rgba(61,181,255,.14)')}</div>`;
    html += `<div id="lg" style="position:absolute;left:${SV[2][0] - 150}px;top:${SV[2][1] + 76}px;width:300px;text-align:center;white-space:nowrap">${K.pill('gRPC inside', 'var(--lilac-edge)', 'rgba(201,139,255,.16)')}</div>`;
    html += `<div id="ls" style="position:absolute;left:540px;top:96px;width:400px;text-align:center;white-space:nowrap">${K.pill('one stream: order status', 'var(--lilac-edge)', 'rgba(201,139,255,.16)')}</div>`;
    const card = S.mk(html, `left:210px;top:200px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tSys - .1, { tilt: true, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tE = C('REST at the edge'), tI = C('gRPC inside'), tT = C('one stream for tracking');
    K.show(S, $('lr'), tE - .1); K.show(S, $('lg'), tI - .1); K.show(S, $('ls'), tT - .1);
    const sse = $('sse'), L = sse.getTotalLength();
    S.each(t => {
      const e = P(t, tE - .3, .6), g = P(t, tI - .3, .6), s = P(t, tT - .3, .8, ease.io2);
      $('e0').style.opacity = .25 + .75 * e; [0, 1, 2].forEach(i => { $('g' + i).style.opacity = .25 + .75 * g; });
      sse.style.opacity = s; sse.setAttribute('stroke-dasharray', `12 12`); sse.style.strokeDashoffset = (-t * 40).toFixed(1);
      sse.style.clipPath = ''; sse.setAttribute('stroke-dasharray', s < 1 ? `${(L * s).toFixed(1)} ${L}` : '12 12');
      // packets: phone -> gateway, gateway -> a service, and the stream back
      const u = ((t - tE) % 1.6) / 1.6, v = ((t - tI) % 1.4) / 1.4, w = ((t - tT) % 2.2) / 2.2;
      const p0 = $('p0'), p1 = $('p1'), p2 = $('p2'), p3 = $('p3');
      p0.setAttribute('cx', lerp(A[0] + 90, G[0] - 150, ease.io2(u))); p0.setAttribute('cy', A[1]); p0.style.opacity = t > tE ? 1 : 0;
      const k = Math.floor((t - tI) / 1.4) % 3, sv = SV[(k + 3) % 3];
      p1.setAttribute('cx', lerp(G[0] + 150, sv[0] - 160, ease.io2(v))); p1.setAttribute('cy', lerp(G[1], sv[1], ease.io2(v))); p1.style.opacity = t > tI ? 1 : 0;
      p2.style.opacity = 0;
      if (t > tT) { const pt = sse.getPointAtLength(L * ease.io2(w)); p3.setAttribute('cx', pt.x); p3.setAttribute('cy', pt.y); p3.style.opacity = 1; } else p3.style.opacity = 0;
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Start with REST. Name any other style with its reason.');
};

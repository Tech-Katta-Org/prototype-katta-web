SCENES['s06-server-first'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tRule = C('The rule');
  // ================================================== 0: headline
  { const q = S.mk('News before<br>anyone asks', 'left:0;width:1920px;top:330px;text-align:center;font:600 150px/1.04 var(--sans);letter-spacing:-.05em');
    S.rv(q, 2.4, { panel: true, out: C('Order status changes') - .3, od: .4, d: .9, dy: 40 }); }
  // ================================================== A: polling vs one open request
  {
    const tIn = C('Order status changes') - .3, tOutL = C('In rider chat') - .35;
    const statuses = ['accepted', 'cooking', 'ready', 'picked up by Leo', 'delivered'];
    let html = `<div style="position:absolute;left:36px;top:30px">${K.pill('POLLING', 'var(--alert)', 'rgba(255,138,138,.12)', 'letter-spacing:.14em')}</div>
      <div style="position:absolute;left:36px;top:104px;width:700px;display:flex;flex-wrap:wrap;gap:12px">`;
    statuses.forEach((s, i) => { html += `<span id="st${i}" style="padding:7px 18px;border-radius:999px;background:rgba(255,255,255,.07);font:500 27px/1.2 var(--mono);color:var(--ink-2)">${s}</span>`; });
    html += `</div><div id="five" style="position:absolute;left:36px;top:228px;font:600 40px/1.1 var(--sans)">5 changes in 35 minutes</div>
      <div id="ask" style="position:absolute;left:36px;top:322px;font:500 30px/1.2 var(--mono);color:var(--ink-3)">asking every 2 seconds</div>
      <div style="position:absolute;left:36px;top:372px;width:668px;height:58px;overflow:hidden"><div id="ticks" style="position:absolute;left:0;top:0;height:58px;width:0;background:repeating-linear-gradient(90deg,rgba(255,255,255,.34) 0 2px,transparent 2px 7px)"></div><div id="tickhi" style="position:absolute;left:0;top:0;height:58px;width:668px"></div></div>
      <div id="cnt" style="position:absolute;left:36px;top:452px;font:600 110px/1 var(--mono);letter-spacing:-.05em">0</div><div id="cntl" style="position:absolute;left:36px;top:566px;font:500 32px/1.2 var(--mono);color:var(--ink-3)">requests</div>`;
    const L = S.mk(html, 'left:130px;top:215px;width:740px;height:630px', S.main, 'card');
    S.rv(L, tIn, { tilt: true, out: tOutL, od: .6, d: .9 });
    const $ = id => L.querySelector('#' + id);
    const hi = $('tickhi'); for (let i = 0; i < 5; i++) hi.insertAdjacentHTML('beforeend', `<div style="position:absolute;left:${60 + i * 140}px;top:0;width:5px;height:58px;border-radius:3px;background:var(--lilac)"></div>`);
    const tFive = C('five times'), tAsk = C('Asking every two seconds'), tCnt = C('a thousand');
    statuses.forEach((s, i) => { const e = $('st' + i); S.each(t => { const a = P(t, tFive - .6 + i * .35, .5); e.style.opacity = .25 + .75 * a; e.style.background = a > .5 ? 'rgba(201,139,255,.2)' : 'rgba(255,255,255,.07)'; e.style.color = a > .5 ? 'var(--lilac-edge)' : 'var(--ink-3)'; }); });
    S.each(t => {
      $('five').style.opacity = P(t, tFive - .3, .6);
      $('ask').style.opacity = P(t, tAsk, .5);
      const k = P(t, tAsk + .3, 3.0, ease.io2);
      $('ticks').style.width = (k * 668) + 'px'; $('tickhi').style.opacity = P(t, tAsk + .3, .5);
      $('cnt').firstChild.nodeValue = Math.round(k * 1000).toLocaleString('en-US'); $('cnt').style.opacity = P(t, tAsk + .2, .5); $('cntl').style.opacity = P(t, tAsk + .2, .5);
      $('cnt').style.color = k > .98 ? 'var(--alert)' : '#fff';
    });
    // right: server-sent events
    const tInstead = C('Instead'), tSse = C('use server-sent events');
    let h2 = `<div style="position:absolute;left:36px;top:30px">${K.pill('SERVER-SENT EVENTS', 'var(--ok)', 'rgba(117,208,121,.12)', 'letter-spacing:.14em')}</div>
      <svg width="800" height="200" viewBox="0 0 800 200" style="position:absolute;left:0;top:90px;overflow:visible"><line x1="130" y1="100" x2="670" y2="100" stroke="#E8D2FF" stroke-width="7" stroke-linecap="round" opacity=".55"/><line x1="130" y1="100" x2="670" y2="100" stroke="#fff" stroke-width="3" stroke-dasharray="1 16" stroke-linecap="round" id="flow"/><circle id="evp" r="13" fill="#fff"/></svg>
      <div style="position:absolute;left:30px;top:130px;width:200px;text-align:center;color:var(--sky-edge)">${K.icon('phone', 60)}</div><div style="position:absolute;left:570px;top:130px;width:200px;text-align:center;color:var(--lilac-edge)">${K.icon('server', 60)}</div>
      <div id="one" style="position:absolute;left:36px;top:240px;font:600 40px/1.1 var(--sans)">One request, kept open</div>
      <div id="term" style="position:absolute;left:36px;top:312px;width:728px;height:262px;border-radius:22px;background:#14131B;border:1px solid rgba(255,255,255,.08);padding:22px 28px;font:500 32px/1.6 var(--mono);color:var(--ink-2)"><div style="color:var(--ink-3)">GET /orders/9101/events</div><div id="e0" style="color:#fff">data: accepted</div><div id="e1" style="color:#fff">data: cooking</div><div id="e2" style="color:var(--ok)">data: picked up by Leo</div></div>`;
    const R = S.mk(h2, 'left:930px;top:215px;width:800px;height:630px', S.main, 'card');
    S.rv(R, tInstead - .1, { tilt: true, out: tOutL, od: .6, d: .9 });
    const r$ = id => R.querySelector('#' + id);
    const ev = [C('writing a line'), C('each time'), C('the status changes')];
    S.each(t => {
      r$('one').style.opacity = P(t, C('the app makes one request'), .6);
      r$('term').style.opacity = P(t, C('the app makes one request') + .2, .6);
      [0, 1, 2].forEach(i => { const a = P(t, ev[i] + .1, .45); const e = r$('e' + i); e.style.opacity = a; e.style.transform = `translateX(${(1 - a) * -18}px)`; });
      const evp = r$('evp'); const k = ((t - tInstead) % 2.4) / 2.4; evp.setAttribute('cx', lerp(670, 130, ease.io2(k))); evp.setAttribute('cy', 100); evp.style.opacity = t > ev[0] - .5 ? 1 : 0;
      r$('flow').setAttribute('stroke-dashoffset', -(t * 30) % 17);
    });
  }
  // ================================================== B: chat, both ways
  {
    const tIn = C('In rider chat') - .2, tOut = C('For that') - .1;
    const msgs = [['L', 'Two minutes away', Math.min(C('Leo') + .2, tIn + .9)], ['P', 'Gate is open', C('both ways') - .6], ['L', 'On my way up', C('both ways') + .5]];
    let html = `<div style="position:absolute;left:60px;top:46px;display:flex;align-items:center;gap:18px;font:600 44px/1 var(--sans)"><div style="width:76px;height:76px;border-radius:50%;background:rgba(61,181,255,.16);border:2px solid var(--sky);display:flex;align-items:center;justify-content:center;color:var(--sky-edge)">${K.icon('user', 42)}</div>Priya</div>
      <div style="position:absolute;right:60px;top:46px;display:flex;align-items:center;gap:18px;font:600 44px/1 var(--sans)">Leo, the rider<div style="width:76px;height:76px;border-radius:50%;background:rgba(201,139,255,.16);border:2px solid var(--lilac);display:flex;align-items:center;justify-content:center;color:var(--lilac-edge)">${K.icon('bolt', 42)}</div></div>`;
    msgs.forEach((m, i) => { const left = m[0] === 'P'; html += `<div id="m${i}" style="position:absolute;${left ? 'left:60px' : 'right:60px'};top:${200 + i * 120}px;padding:20px 36px;border-radius:${left ? '30px 30px 30px 8px' : '30px 30px 8px 30px'};background:${left ? 'rgba(61,181,255,.16)' : 'rgba(201,139,255,.16)'};border:2px solid ${left ? 'var(--sky)' : 'var(--lilac)'};font:600 44px/1.1 var(--sans)">${m[1]}</div>`; });
    html += `<div style="position:absolute;left:0;top:540px;width:1500px;text-align:center">${K.pill('both ways', 'var(--lilac-edge)', 'rgba(201,139,255,.16)', 'font-size:34px')}</div>`;
    const card = S.mk(html, 'left:210px;top:230px;width:1500px;height:620px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .5, d: .9 });
    msgs.forEach((m, i) => { const e = card.querySelector('#m' + i); S.each(t => { const a = P(t, m[2], .6, ease.o4); e.style.opacity = a; e.style.transform = `translateX(${(1 - a) * (m[0] === 'P' ? -50 : 50)}px)`; }); });
  }
  // ================================================== C: WebSocket
  S.fig('nw-ws', { in: C('For that') - .1, out: C('A rider call') - .3, w: 1560, cy: 520, od: .6,
    anchors: [[C('For that') + .1, 0], [C('then switches') - .3, 1], [C('either side') + .3, 2], [C('at any time'), 3]] });
  // ================================================== D: WebRTC
  S.fig('nw-webrtc', { in: C('A rider call') - .2, out: tRule - .3, w: 1480, cy: 540, od: .6,
    anchors: [[C('A rider call') - .1, 0], [C('but both phones') - .3, 1], [C('WebRTC helps') - .1, 2], [C('a relay server') - .2, 3]] });
  // ================================================== E: the rule
  {
    const rows = [['One way', 'Server-sent events', C('one way')], ['Both ways', 'WebSocket', C('Both ways')], ['Plain requests are enough?', 'Use them', C('And if plain')]];
    let body = '';
    rows.forEach((r, i) => { body += `<div class="row" style="display:flex;align-items:baseline;gap:28px;margin-top:${i ? 18 : 0}px;font:600 60px/1.15 var(--sans);letter-spacing:-.03em"><span style="color:var(--ink-3);min-width:560px;font-size:46px">${r[0]}</span><span style="color:var(--acc-edge)">→</span><span>${r[1]}</span></div>`; });
    S.tip(tRule, body, 'THE RULE');
    const tip = document.getElementById('tip');
    [...tip.querySelectorAll('.row')].forEach((e, i) => S.rv(e, rows[i][2] - .1, { d: .6, dy: 18 }));
    S.dimMain(tRule);
  }
};

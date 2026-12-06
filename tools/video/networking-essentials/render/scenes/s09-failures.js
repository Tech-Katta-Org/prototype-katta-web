SCENES['s09-failures'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const r1 = C('Rule one'), r2 = C('Rule two'), r3 = C('Rule three'), r4 = C('Rule four'), tLayer = C('Retry in one layer');
  // small rule badge, top right
  const badge = (txt, a, b) => {
    const e = S.mk(K.pill(txt, 'var(--lilac-edge)', 'rgba(201,139,255,.16)', 'font-size:30px;padding:10px 26px;letter-spacing:.1em;border:1.5px solid rgba(201,139,255,.5)'), 'right:72px;top:38px;left:auto');
    S.rv(e, a + .25, { out: b, od: .4, d: .6, dy: -14 });
  };
  // ================================================== A: four ways a call ends
  {
    const tIn = 2.4, tOut = r1 - .35;
    const tLost = C('lost'), tSlow = C('slow'), tRef = C('refused'), tWork = C('Or it might work'), tSame = C('looks exactly');
    const W = 1500;
    let html = '';
    const nodes = [['user', 'Priya', 'pays $24.90', 60], ['bolt', 'Payments', 'our service', 585], ['globe', 'Provider', 'takes the card', 1110]];
    nodes.forEach((n, i) => { html += `<div class="nd" style="position:absolute;left:${n[3]}px;top:34px;width:330px;height:100px;border-radius:24px;background:var(--sunken);border:2px solid rgba(255,255,255,.2);display:flex;align-items:center;gap:20px;padding:0 24px"><div style="color:var(--lilac-edge)">${K.icon(n[0], 50)}</div><div><div style="font:600 38px/1 var(--sans)">${n[1]}</div><div style="font:500 24px/1 var(--mono);color:var(--ink-3);margin-top:8px">${n[2]}</div></div></div>`; });
    html += `<svg width="${W}" height="150" viewBox="0 0 ${W} 150" style="position:absolute;left:0;top:0;overflow:visible"><defs><marker id="ar9" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="11" markerHeight="11" orient="auto"><path d="M0 0L10 5L0 10z" fill="#E8D2FF"/></marker></defs>
      <line x1="396" y1="84" x2="580" y2="84" stroke="#E8D2FF" stroke-width="3.5" marker-end="url(#ar9)"/><line x1="921" y1="84" x2="1105" y2="84" stroke="#E8D2FF" stroke-width="3.5" marker-end="url(#ar9)"/></svg>`;
    const outs = [['wifi', 'Lost', 'never arrives', 'no reply', tLost], ['clock', 'Slow', 'takes too long', 'no reply, yet', tSlow], ['cross', 'Refused', 'turned away', 'an error', tRef], ['check', 'Worked', 'but the reply is lost', 'no reply', tWork]];
    outs.forEach((o, i) => { html += `<div class="oc" style="position:absolute;left:${36 + i * 366}px;top:190px;width:330px;height:340px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.2);padding:28px 30px">
      <div style="color:${i === 3 ? 'var(--ok)' : 'var(--lilac-edge)'}">${K.icon(o[0], 64, 'currentColor', 1.8)}</div>
      <div style="font:600 52px/1 var(--sans);margin-top:20px;letter-spacing:-.03em">${o[1]}</div>
      <div style="font:500 28px/1.25 var(--sans);color:var(--ink-2);margin-top:10px">${o[2]}</div>
      <div style="position:absolute;left:30px;right:30px;bottom:26px;border-top:1.5px solid rgba(255,255,255,.1);padding-top:16px;font:500 26px/1 var(--mono);color:var(--ink-3)">Payments sees<br><span style="color:#fff;font-size:32px;line-height:1.5">${o[3]}</span></div></div>`; });
    html += `<div id="what" style="position:absolute;left:0;top:300px;width:${W}px;text-align:center;font:600 84px/1 var(--sans);letter-spacing:-.04em;color:var(--ink-2)">What can go wrong?</div>`;
    html += `<div id="same" style="position:absolute;left:0;top:570px;width:${W}px;text-align:center">${K.pill('From the caller, these two look identical', 'var(--lilac-edge)', 'rgba(201,139,255,.18)', 'font-size:34px;padding:12px 34px;border:1.5px solid rgba(201,139,255,.5)')}</div>`;
    const card = S.mk(html, 'left:210px;top:200px;width:1500px;height:660px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const nds = [...card.querySelectorAll('.nd')], ocs = [...card.querySelectorAll('.oc')], same = card.querySelector('#same');
    const what = card.querySelector('#what'); S.each(t => { what.style.opacity = P(t, tIn + 1.0, .5) * (1 - P(t, tLost - .35, .35)); });
    nds.forEach((n, i) => S.each(t => { const a = P(t, tIn + .5 + i * .2, .6, ease.o4); n.style.opacity = a; n.style.transform = `translateY(${(1 - a) * 20}px)`; }));
    S.each(t => {
      ocs.forEach((o, i) => {
        const a = P(t, outs[i][4] - .2, .6, ease.o4); o.style.opacity = a; o.style.transform = `translateY(${(1 - a) * 30}px)`;
        const hl = (i === 0 || i === 3) ? P(t, tSame - .1, .5) : 0;
        o.style.borderColor = hl > .5 ? 'var(--lilac)' : 'rgba(255,255,255,.2)';
        o.style.boxShadow = hl > .1 ? `0 0 ${40 * hl}px -8px rgba(201,139,255,.6)` : 'none';
      });
      same.style.opacity = P(t, tSame, .6); same.style.transform = `translateY(${(1 - P(t, tSame, .6)) * 14}px)`;
    });
  }
  // ================================================== B: rule 1, a time limit
  {
    badge('RULE 1 · TIME LIMIT', r1 - .1, r2 - .35);
    const tIn = r1 - .1, tOut = r2 - .35;
    const BW = 1300, U = BW / 5;
    const html = `<div style="position:absolute;left:100px;top:60px;font:500 32px/1 var(--mono);color:var(--ink-3)">the whole screen</div>
      <div style="position:absolute;left:100px;top:112px;width:${BW}px;height:70px;border-radius:20px;border:2px solid rgba(255,255,255,.22);background:rgba(255,255,255,.04);display:flex;align-items:center;padding-left:28px;font:600 40px/1 var(--mono)">5 s budget</div>
      <div style="position:absolute;left:100px;top:250px;font:500 32px/1 var(--mono);color:var(--ink-3)">the provider call</div>
      <div style="position:absolute;left:100px;top:302px;width:${BW}px;height:70px;border-radius:20px;background:rgba(255,255,255,.05)"><div id="fill" style="position:absolute;left:0;top:0;height:70px;width:0;border-radius:20px;background:linear-gradient(90deg,rgba(201,139,255,.5),var(--lilac))"></div>
        <div id="lim" style="position:absolute;left:${3 * U - 2}px;top:-16px;width:4px;height:102px;border-radius:2px;background:#fff"></div></div>
      <div id="cnt" style="position:absolute;left:100px;top:402px;font:600 100px/1 var(--mono);letter-spacing:-.04em">0.0 s</div>
      <div id="lab" style="position:absolute;left:${3 * U - 150}px;top:402px;width:560px;font:600 52px/1.1 var(--sans);letter-spacing:-.03em;color:var(--lilac-edge);text-align:left">3 s limit, then give up</div>`;
    const card = S.mk(html, 'left:210px;top:300px;width:1500px;height:520px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const $ = s => card.querySelector(s);
    const tSt = C('every call') - .2;
    S.each(t => {
      const k = P(t, tSt, 2.4, ease.lin), sec = k * 3;
      $('#fill').style.width = (sec * U) + 'px'; $('#cnt').textContent = sec.toFixed(1) + ' s';
      $('#lab').style.opacity = P(t, tSt + 2.0, .5); $('#cnt').style.color = k >= 1 ? 'var(--alert)' : '#fff';
      $('#lab').style.left = (Math.max(380, 3 * U - 340)) + 'px';
    });
  }
  // ================================================== C: rule 2, backoff + jitter
  badge('RULE 2 · RETRY, SPREAD OUT', r2 - .1, C('three layers') - .95);
  S.fig('nw-backoff', { in: r2 - .1, out: C('three layers') - .9, od: .6,
    anchors: [[r2, 0], [C('Wait longer') - .1, 1], [C('and add some randomness') - .1, 2], [C('so a thousand phones') - .1, 3]] });
  // ================================================== D: 3 x 3 x 3
  {
    const tIn = C('three layers') - .5, tOut = r3 - .35;
    const tThree = C('three layers'), tTurn = C('turn one failure');
    const XS = [110, 530, 950];
    let html = '';
    ['Layer 1', 'Layer 2', 'Layer 3'].forEach((n, i) => { html += `<div class="ly" style="position:absolute;left:${XS[i]}px;top:70px;width:340px;height:190px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.22);text-align:center"><div style="font:500 30px/1 var(--mono);color:var(--ink-3);margin-top:30px">${n}</div><div style="font:600 70px/1 var(--mono);margin-top:20px;letter-spacing:-.04em">× 3</div><div style="font:500 28px/1 var(--sans);color:var(--ink-2);margin-top:14px">tries each</div></div>`; });
    [0, 1].forEach(i => { html += `<div class="ln" style="position:absolute;left:${XS[i] + 340}px;top:150px;width:${XS[i + 1] - XS[i] - 340}px;text-align:center;font:600 40px/1 var(--mono);color:var(--lilac-edge)">→</div>`; });
    html += `<div id="res" style="position:absolute;left:0;top:320px;width:1500px;text-align:center;font:600 110px/1 var(--mono);letter-spacing:-.05em"><span style="color:var(--ink-2)">3 × 3 × 3 = </span><span id="n27" style="color:var(--alert)">27</span></div>
      <div id="res2" style="position:absolute;left:0;top:460px;width:1500px;text-align:center;font:500 40px/1 var(--sans);color:var(--ink-2)">calls from one failure</div>`;
    const card = S.mk(html, 'left:210px;top:290px;width:1500px;height:560px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const lys = [...card.querySelectorAll('.ly')], lns = [...card.querySelectorAll('.ln')];
    S.each(t => {
      lys.forEach((e, i) => { const a = P(t, tThree - .1 + i * .35, .5, ease.o4); e.style.opacity = a; e.style.transform = `translateY(${(1 - a) * 24}px)`; });
      lns.forEach(e => e.style.opacity = P(t, tThree + .5, .5));
      const a = P(t, tTurn, .6); card.querySelector('#res').style.opacity = a; card.querySelector('#res').style.transform = `scale(${lerp(.92, 1, ease.o4(a))})`;
      card.querySelector('#res2').style.opacity = P(t, tTurn + .4, .6);
    });
  }
  // ================================================== E: rule 3, idempotency key
  badge('RULE 3 · SAFE TO REPEAT', r3 - .1, r4 - .35);
  S.fig('nw-idem', { in: r3 - .1, out: r4 - .35, od: .6,
    anchors: [[r3, 0], [C('and sends it on every retry') - 1.3, 1], [C('and sends it on every retry') - .1, 2], [C('so a repeat gets') - .2, 3]] });
  // ================================================== F: rule 4, circuit breaker
  badge('RULE 4 · STOP CALLING WHAT IS DOWN', r4 - .1, 1e9);
  S.fig('nw-breaker', { in: r4 - .1, od: .6,
    anchors: [[r4, 0], [C('A circuit breaker counts') - .1, 1], [C('until one test call') - .2, 2], [C('shows the service is back') - .1, 3]] });
};

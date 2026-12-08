SCENES['s05-data-services'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tExp = C('Discord expected'), tBuilt = C('built data services'), tRust = C('small Rust'), tAPI = C('between the API'), tDB = C('and the database'),
    tGrpc = C('one gRPC'), tNoBiz = C('no business logic');
  const tTrick = C('Their key trick'), tCoal = C('request coalescing'), tMany = C('When many users'), tFirst = C('the first request'), tOne = C('starts one database'),
    tSub = C('The others subscribe'), tAns = C('get the same answer');
  const tOnly = C('But coalescing only'), tMeet = C('duplicates meet'), tKey = C('a routing key'), tCh = C('the channel ID'), tHash = C('consistent hashing'),
    tSameI = C('the same instance'), tLess = C('Hot partitions became'), tBought = C('bought time');

  // ============================================================ A: the three-layer stack
  {
    const tIn = 2.2, tOut = tTrick - .3;
    const W = 1500, H = 760;
    const layer = (id, y, h, title, sub, kind) => `<div id="${id}" style="position:absolute;left:150px;top:${y}px;width:1200px;height:${h}px;border-radius:26px;background:${kind ? 'rgba(255,122,198,.12)' : 'var(--sunken)'};border:2px solid ${kind ? 'var(--acc)' : 'rgba(255,255,255,.2)'};display:flex;flex-direction:column;justify-content:center;padding:0 44px;gap:12px"><div style="font:600 46px/1 var(--sans);letter-spacing:-.02em${kind ? ';color:var(--acc-edge)' : ''}">${title}</div>${sub}</div>`;
    const html = `<svg width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible"><g id="fl"></g></svg><div id="hd" style="position:absolute;left:0;width:${W}px;top:40px;text-align:center">${K.chip('hot partitions: possible in ScyllaDB too', 'alert', 'font-size:32px')}</div>
      ${layer('la', 140, 110, 'API', '')}
      ${layer('ld', 300, 280, 'data services', `<div style="font:500 32px/1.2 var(--mono);color:var(--ink-2)">small Rust services · <span id="g1">roughly one gRPC endpoint per query</span></div><div id="eps" style="display:flex;gap:16px;margin-top:14px">${['A', 'B', 'C'].map(q => `<span class="ep">${K.chip('endpoint ' + q, 'mute', 'font-size:28px')}</span>`).join('')}</div>`, 1)}
      ${layer('lb', 630, 110, 'database', '')}
      <div id="nb" style="position:absolute;right:190px;top:330px">${K.chip(K.icon('cross', 28, 'currentColor', 2.6) + 'no business logic', 'mute')}</div>`;
    const card = S.mk(html, `left:210px;top:140px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, d: .9 });
    const $ = id => card.querySelector('#' + id);
    const fl = $('fl');
    [[250, 300], [580, 630]].forEach(([a, b]) => [500, 750, 1000].forEach(x => fl.insertAdjacentHTML('beforeend', `<line x1="${x}" y1="${a}" x2="${x}" y2="${b}" stroke="var(--acc)" stroke-width="4" stroke-dasharray="8 8"/>`)));
    const pk = [...fl.children];
    S.each(t => {
      K.fx($('hd'), P(t, tExp - .3, .5));
      K.fx($('ld'), P(t, tBuilt - .3, .6), 30, 0, .96);
      K.fx($('la'), P(t, tAPI - .3, .5), -30); K.fx($('lb'), P(t, tDB - .3, .5), 30);
      $('g1').style.opacity = P(t, tGrpc - .3, .4);
      [...card.querySelectorAll('.ep')].forEach((e, i) => K.fx(e, P(t, tGrpc + .2 + i * .25, .4), 14));
      K.fx($('nb'), P(t, tNoBiz - .3, .5), 0, 20);
      // requests flowing down through the stack
      pk.forEach((p, i) => { p.style.opacity = P(t, (i < 3 ? tAPI : tDB) - .1, .5); p.style.strokeDashoffset = (-(t * 30) % 16).toFixed(1); });
    });
  }

  // ============================================================ B: request coalescing
  {
    const tIn = tTrick - .1, tOut = tOnly - .2;
    const W = 1640, H = 770, RX = 70, RW = 250, RY = i => 150 + i * 82, SX = 620, SY = 290, SW = 420, SH = 200, DX = 1290;
    let html = `<div id="hd" style="position:absolute;left:70px;top:44px;font:600 60px/1 var(--sans);letter-spacing:-.03em">request <span style="color:var(--acc-edge)">coalescing</span></div>
      <svg width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible"><defs>${K.arrowDefs('s5a', 'var(--acc)')}${K.arrowDefs('s5o', 'var(--ok)')}</defs><g id="rl"></g>
        <line id="q" x1="${SX + SW}" y1="${SY + 70}" x2="${DX}" y2="${SY + 70}" stroke="var(--acc)" stroke-width="5" marker-end="url(#s5a)"/>
        <line id="a" x1="${DX}" y1="${SY + 130}" x2="${SX + SW}" y2="${SY + 130}" stroke="var(--ok)" stroke-width="5" marker-end="url(#s5o)"/>
        <circle id="qp" r="13" fill="var(--acc-edge)"/><circle id="ap" r="13" fill="var(--ok)"/></svg>
      <div id="sv" style="position:absolute;left:${SX}px;top:${SY}px;width:${SW}px;height:${SH}px;border-radius:26px;background:var(--sunken);border:2px solid var(--acc);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px"><div style="font:600 42px/1 var(--sans)">data service B</div><div id="sub" style="font:500 28px/1.2 var(--mono);color:var(--ink-3);text-align:center">one query in flight</div></div>
      <div id="db" style="position:absolute;left:${DX}px;top:${SY + 10}px;width:300px;height:180px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.22);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:var(--ink-2)">${K.icon('db', 64, 'currentColor', 1.6)}<div style="font:600 38px/1 var(--sans);color:#fff">database</div></div>
      <div id="ql" style="position:absolute;left:${SX + SW + 20}px;top:${SY + 14}px;width:${DX - SX - SW - 40}px;text-align:center;font:500 30px/1 var(--mono);color:var(--acc-edge)">1 query</div>
      <div id="al" style="position:absolute;left:${SX + SW + 20}px;top:${SY + 150}px;width:${DX - SX - SW - 40}px;text-align:center;font:500 30px/1 var(--mono);color:var(--ok)">1 answer</div>
      <div id="sh" style="position:absolute;left:${SX - 40}px;top:${SY + SH + 60}px">${K.chip(K.icon('check', 30, 'currentColor', 2.6) + 'one answer, shared with every request', 'ok', 'font-size:32px')}</div>`;
    for (let i = 0; i < 7; i++) html += `<div class="rq" style="position:absolute;left:${RX}px;top:${RY(i)}px;width:${RW}px;height:64px;border-radius:16px;background:var(--sunken);border:2px solid rgba(255,255,255,.25);display:flex;align-items:center;gap:12px;padding:0 18px;font:500 30px/1 var(--mono);color:var(--ink-2)"><span class="ic" style="width:30px;display:inline-flex"></span><span>read 42</span></div>`;
    const card = S.mk(html, `left:140px;top:150px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, d: .9 });
    const $ = id => card.querySelector('#' + id), rqs = [...card.querySelectorAll('.rq')];
    const rl = $('rl');
    rqs.forEach((_, i) => rl.insertAdjacentHTML('beforeend', `<line x1="${RX + RW + 6}" y1="${RY(i) + 32}" x2="${SX - 6}" y2="${SY + 40 + i * 20}" stroke="${i === 0 ? 'var(--acc)' : 'rgba(255,255,255,.4)'}" stroke-width="${i === 0 ? 5 : 3}" ${i ? 'stroke-dasharray="8 8"' : ''}/>`));
    const rls = [...rl.children];
    S.each(t => {
      K.fx($('hd'), P(t, tTrick - .1, .5));
      $('hd').lastElementChild.style.opacity = P(t, tCoal - .3, .5);
      rqs.forEach((r, i) => {
        K.fx(r, P(t, tMany - .2 + i * .1, .4), 0, -30);
        const first = i === 0, k = first ? P(t, tFirst - .3, .4) : P(t, tSub - .2 + i * .08, .4), done = P(t, tAns + .1 + i * .05, .35);
        K.tint(r, done > .5 ? 'ok' : first ? 'acc' : 'mute', done > .5 ? done : k);
        r.querySelector('.ic').innerHTML = done > .5 ? K.icon('check', 28, 'var(--ok)', 2.6) : '';
        const l = rls[i]; l.style.opacity = k * (1 - .5 * done);
        if (!first) l.style.strokeDashoffset = (-(t * 40) % 16).toFixed(1);
        if (done > .5) l.setAttribute('stroke', 'var(--ok)');
      });
      K.fx($('sv'), P(t, tMany + .2, .5), 20);
      $('sub').textContent = t < tSub - .2 ? 'one query in flight' : t < tAns ? 'others subscribe' : 'answers them all';
      $('sub').style.opacity = P(t, tOne - .3, .4);
      K.fx($('db'), P(t, tOne - .4, .5), 0, 30);
      const qk = P(t, tOne - .1, .9, ease.io2), ak = P(t, tAns - .6, .7, ease.io2);
      const q = $('q'), a = $('a');
      q.setAttribute('x2', lerp(SX + SW, DX - 8, qk)); q.style.opacity = qk > .02 ? 1 : 0;
      a.setAttribute('x2', lerp(DX, SX + SW + 8, ak)); a.style.opacity = ak > .02 ? 1 : 0;
      $('qp').setAttribute('cx', lerp(SX + SW, DX, qk)); $('qp').setAttribute('cy', SY + 70); $('qp').style.opacity = qk > 0 && qk < 1 ? 1 : 0;
      $('ap').setAttribute('cx', lerp(DX, SX + SW, ak)); $('ap').setAttribute('cy', SY + 130); $('ap').style.opacity = ak > 0 && ak < 1 ? 1 : 0;
      $('ql').style.opacity = P(t, tOne + .3, .4); $('al').style.opacity = P(t, tAns - .2, .4);
      K.fx($('sh'), P(t, tAns + .4, .5), 20);
      $('sv').style.boxShadow = t > tSub && t < tAns ? `0 0 ${(22 + 10 * Math.sin(t * 5)).toFixed(0)}px -6px rgba(255,122,198,.6)` : 'none';
    });
  }

  // ============================================================ C: route by key so the duplicates meet
  {
    const tIn = tOnly - .1;
    const W = 1640, H = 770;
    const RCX = 470, RCY = 480, R = 220;
    const inst = [['A', -60], ['B', 60], ['C', 190]]; // angles in degrees (0 = top, clockwise)
    const pos = (deg, r = R) => [RCX + r * Math.sin(deg * Math.PI / 180), RCY - r * Math.cos(deg * Math.PI / 180)];
    const CH = 15; // channel 42's position on the ring
    let html = `<div id="hd" style="position:absolute;left:70px;top:44px;display:flex;align-items:center;gap:24px"><span style="font:600 54px/1 var(--sans);letter-spacing:-.03em">coalescing works only if duplicates meet</span></div>
      <div id="rk" style="position:absolute;left:70px;top:120px">${K.chip('routing key = channel ID', 'acc', 'font-size:34px')}</div>
      <svg width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible">
        <circle id="ring" cx="${RCX}" cy="${RCY}" r="${R}" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="4"/>
        <path id="walk" fill="none" stroke="var(--acc)" stroke-width="10" stroke-linecap="round"/>
        <circle id="chd" r="16" fill="var(--acc)"/>
        <g id="rlines"></g></svg>
      <div id="rgl" style="position:absolute;left:${RCX - 160}px;top:${RCY - 40}px;width:320px;text-align:center;font:500 30px/1.25 var(--mono);color:var(--ink-3)">consistent<br>hashing</div>
      <div id="chl" style="position:absolute;left:0;top:0;white-space:nowrap">${K.chip('channel 42', 'acc', 'font-size:28px')}</div>`;
    inst.forEach(([n, d]) => { const [x, y] = pos(d); html += `<div class="ri" style="position:absolute;left:${x - 44}px;top:${y - 44}px;width:88px;height:88px;border-radius:50%;background:var(--sunken);border:3px solid rgba(255,255,255,.4);display:flex;align-items:center;justify-content:center;font:600 40px/1 var(--sans)">${n}</div>`; });
    // the right side: three instances, requests for 42 land on them
    const IX = 1100, IY = i => 160 + i * 150;
    inst.forEach(([n], i) => html += `<div class="ib" style="position:absolute;left:${IX}px;top:${IY(i)}px;width:470px;height:120px;border-radius:24px;background:var(--sunken);border:2px solid rgba(255,255,255,.2);display:flex;flex-direction:column;justify-content:center;padding:0 30px;gap:10px"><div style="font:600 38px/1 var(--sans)">instance ${n}</div><div class="iq" style="font:500 28px/1 var(--mono);color:var(--ink-3)"></div></div>`);
    html += `<div id="res" style="position:absolute;left:${IX - 110}px;top:${IY(3)}px;width:580px;text-align:right"></div><div id="rql" style="position:absolute;left:${RCX + R + 80}px;top:${IY(0)}px;font:500 28px/1.25 var(--mono);color:var(--ink-3)">reads for<br>channel 42</div>`;
    for (let i = 0; i < 8; i++) html += `<div class="rr" style="position:absolute;left:0;top:0;width:26px;height:26px;margin:-13px;border-radius:50%;background:var(--acc-edge)"></div>`;
    const card = S.mk(html, `left:140px;top:150px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .9 });
    const $ = id => card.querySelector('#' + id);
    const ibs = [...card.querySelectorAll('.ib')], rrs = [...card.querySelectorAll('.rr')], ris = [...card.querySelectorAll('.ri')];
    const routed = tHash + .3;
    S.each(t => {
      K.fx($('hd'), P(t, tOnly - .1, .5));
      K.fx($('rk'), P(t, tKey - .3, .5), 0, -20); $('rql').style.opacity = P(t, tOnly + .5, .5);
      ibs.forEach((b, i) => {
        K.fx(b, P(t, tOnly + .2 + i * .12, .5), 0, 30);
        const spread = t < routed, hit = spread || i === 1;
        const k = spread ? P(t, tMeet, .5) : P(t, tSameI - .4, .5);
        K.tint(b, spread ? 'alert' : i === 1 ? 'ok' : 'mute', hit ? k : 0);
        const iq = b.querySelector('.iq');
        iq.textContent = spread ? (k > .3 ? 'its own query' : '') : i === 1 ? (k > .3 ? 'one query for all' : '') : '';
        iq.style.color = spread ? 'var(--alert)' : 'var(--ok)';
      });
      // requests: before routing they scatter across A, B, C; after, all go to B
      rrs.forEach((r, i) => {
        const cyc = 2.0, ph = ((t - tOnly) / cyc + i / rrs.length) % 1;
        const tgt = t < routed ? i % 3 : 1;
        const x = lerp(RCX + R + 90, IX - 24, ph), y = lerp(IY(1) + 60, IY(tgt) + 60, ease.io2(clamp(ph * 1.3)));
        r.style.left = x + 'px'; r.style.top = y + 'px';
        r.style.opacity = (t > tOnly + .5 ? Math.min(1, ph * 6, (1 - ph) * 8) : 0).toFixed(3);
        r.style.background = t < routed ? 'var(--alert)' : 'var(--acc-edge)';
      });
      const res = $('res');
      res.innerHTML = t < routed ? K.chip('the duplicates never meet', 'alert', 'font-size:30px') : t < tLess - .3 ? K.chip('they all meet at B', 'ok', 'font-size:30px') : K.chip('hot partitions: less frequent', 'ok', 'font-size:30px');
      res.style.opacity = t < routed ? P(t, tMeet + .2, .5) : P(t, tSameI - .2, .5);
      // ring
      const ra = P(t, tHash - .3, .6);
      $('ring').style.opacity = ra; $('rgl').style.opacity = ra;
      ris.forEach((e, i) => { K.fx(e, P(t, tHash - .1 + i * .1, .4), 0, 0, .6); });
      const p0 = pos(CH);
      const a = P(t, tCh - .3, .4);
      $('chd').setAttribute('cx', p0[0]); $('chd').setAttribute('cy', p0[1]); $('chd').style.opacity = a * ra;
      const chl = $('chl'); chl.style.left = (p0[0] + 26) + 'px'; chl.style.top = (p0[1] - 70) + 'px'; chl.style.opacity = a * ra;
      const wk = P(t, tHash + .4, 1.4, ease.io2), end = lerp(CH, 60, wk);
      const s0 = pos(CH), s1 = pos(end);
      $('walk').setAttribute('d', wk > .01 ? `M${s0[0].toFixed(1)} ${s0[1].toFixed(1)} A ${R} ${R} 0 0 1 ${s1[0].toFixed(1)} ${s1[1].toFixed(1)}` : 'M0 0');
      $('walk').style.opacity = wk > .01 ? 1 : 0;
      const hitB = P(t, tHash + 1.7, .4);
      ris[1].style.borderColor = hitB > .5 ? 'var(--acc)' : 'rgba(255,255,255,.4)'; ris[1].style.background = hitB > .5 ? 'rgba(255,122,198,.25)' : 'var(--sunken)';
      ris[1].style.transform += ` scale(${1 + .15 * hitB * (1 - P(t, tHash + 2.1, .5))})`;
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Coalesce identical reads; route by key so they meet.');
};

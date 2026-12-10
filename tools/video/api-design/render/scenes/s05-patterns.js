SCENES['s05-patterns'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tA = 2.4, tB = C('Second, retries'), tC = C('Third, two edits');

  // ================================================== A: offset or cursor
  {
    const chip = (id, n, col = '#fff') => `<div id="${id}" style="width:150px;height:96px;border-radius:20px;background:var(--sunken);border:2px solid transparent;display:flex;align-items:center;justify-content:center;font:600 40px/1 var(--mono);color:${col}">${n}</div>`;
    const row = (id, top, lbl, sub, nums, mark) => `<div id="${id}" style="position:absolute;left:44px;top:${top}px;width:1412px;height:110px">
        <div style="position:absolute;left:0;top:14px;font:500 36px/1 var(--mono);color:#fff;white-space:nowrap">${lbl}</div>
        <div id="${id}s" style="position:absolute;left:0;top:64px;font:500 28px/1 var(--sans);color:var(--ink-3);white-space:nowrap">${sub}</div>
        <div style="position:absolute;left:420px;top:6px;display:flex;gap:18px">${nums.map((n, i) => chip(`${id}c${i}`, n)).join('')}</div>
        ${mark ? `<div id="${id}m" style="position:absolute;left:1290px;top:30px">${mark}</div>` : ''}</div>`;
    let html = `<div style="position:absolute;left:44px;top:36px;display:flex;align-items:baseline;gap:22px"><span style="font:600 44px/1 var(--sans);letter-spacing:-.02em">Casa Verde's orders</span><span id="n40" style="font:500 32px/1 var(--mono);color:var(--ink-3)">40,000 of them, newest first</span></div>
      <div id="new" style="position:absolute;right:44px;top:26px">${K.pill(K.icon('bell', 30, 'currentColor', 2) + ' new: order 51', 'var(--lilac-edge)', 'rgba(201,139,255,.16)', 'font-size:32px;padding:12px 24px')}</div>`;
    html += row('p1', 130, 'page 1', 'already on screen', [50, 49, 48, 47, 46], '');
    html += row('po', 290, '?offset=5', 'counts and skips rows', [46, 45, 44, 43, 42], K.cross(56));
    html += row('pc', 440, '?after=46', 'jumps to the next id', [45, 44, 43, 42, 41], K.tick(56));
    const card = S.mk(html, 'left:210px;top:220px;width:1500px;height:600px', S.main, 'card');
    S.rv(card, tA, { tilt: true, out: tB - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tOff = C('Offset paging'), tNew = C('a new order arrives'), tRep = C('the next page repeats'), tCur = C('A cursor remembers'), tJump = C('the database jumps');
    K.show(S, $('n40'), C('forty thousand') - .2, { dx: -16, dy: 0 });
    K.show(S, $('p1'), Math.max(C('lists come in pages') - .1, tA + .3), { dx: -24, dy: 0 });
    K.show(S, $('new'), tNew - .2, { dx: 20, dy: 0 }); K.lit(S, $('new').firstChild, tNew, tRep, 'lilac', { base: 'transparent' });
    K.show(S, $('po'), tOff - .1, { dx: -24, dy: 0 }); K.show(S, $('pos'), tOff + .3, { dy: 8 });
    K.lit(S, $('p1c4'), tRep, Infinity, 'alert', { base: 'transparent' }); K.lit(S, $('poc0'), tRep, Infinity, 'alert', { base: 'transparent' });
    S.each(t => { $('poc0').style.color = t > tRep ? 'var(--alert)' : '#fff'; });
    K.show(S, $('pom'), tRep + .3, { s: .6, dy: 0 });
    K.show(S, $('pc'), tCur - .1, { dx: -24, dy: 0 }); K.show(S, $('pcs'), tJump - .1, { dy: 8 });
    K.lit(S, $('pcc0'), C('the ones after it') - .1, Infinity, 'ok', { base: 'transparent' });
    K.show(S, $('pcm'), C('Nothing repeats') - .1, { s: .6, dy: 0 });
    K.dim(S, $('po'), tJump, .5);
  }

  // ================================================== B: the retry that can't double charge
  {
    const L1 = 196, L2 = 318, X0 = 300, X1 = 1180;
    const html = `
      <div id="tun" style="position:absolute;left:580px;top:110px;width:320px;height:290px;border-radius:30px;background:repeating-linear-gradient(135deg,rgba(255,255,255,.04) 0 14px,transparent 14px 28px);border:2px dashed rgba(255,255,255,.2)">
        <div style="position:absolute;left:0;right:0;bottom:-56px;text-align:center;font:500 30px/1 var(--mono);color:var(--ink-3)">tunnel</div></div>
      <svg width="1500" height="620" style="position:absolute;left:0;top:0;overflow:visible">
        <line id="l1" x1="${X0}" y1="${L1}" x2="${X1}" y2="${L1}" stroke="rgba(255,255,255,.25)" stroke-width="4" stroke-dasharray="4 12"/>
        <line id="l2" x1="${X1}" y1="${L2}" x2="${X0}" y2="${L2}" stroke="rgba(255,255,255,.25)" stroke-width="4" stroke-dasharray="4 12"/>
        <circle id="q" r="15" fill="#fff"/><circle id="a" r="15" fill="var(--ok)"/>
        <g id="x" transform="translate(740 ${L2})"><circle r="32" fill="#3A1B1E" stroke="var(--alert)" stroke-width="3"/><path d="M-12 -12L12 12M12 -12L-12 12" stroke="var(--alert)" stroke-width="5" stroke-linecap="round"/></g></svg>
      <div id="ph" style="position:absolute;left:40px;top:100px;width:250px;height:310px;border-radius:30px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px">
        <div style="color:var(--sky-edge)">${K.icon('phone', 70)}</div><div style="font:600 38px/1 var(--sans)">Priya</div>
        <div id="tap" style="margin-top:6px;padding:12px 18px;border-radius:16px;background:var(--lilac);color:#1A1226;font:600 26px/1 var(--sans)">Place order</div></div>
      ${K.box('sv', 'Uber Eats', 'Orders API', 'left:1190px;top:100px;width:270px;height:310px', 40)}
      <div id="lq" style="position:absolute;left:${X0}px;top:${L1 - 62}px;width:${X1 - X0}px;text-align:center;font:500 28px/1 var(--mono);color:var(--ink-2);white-space:nowrap">POST /v1/orders · <span id="key" style="color:#fff;border-radius:10px;padding:2px 8px;border:2px solid transparent">Idempotency-Key: 5d2e…</span> <span id="att" style="color:var(--warn)"></span></div>
      <div id="la" style="position:absolute;left:${X0}px;top:${L2 + 26}px;width:${X1 - X0}px;text-align:center;font:500 28px/1 var(--mono);color:var(--ink-2);white-space:nowrap">201 Created · order 9101</div>
      <div id="kt" style="position:absolute;left:760px;top:458px;width:700px;height:126px;border-radius:22px;background:#14131B;border:2px solid rgba(255,255,255,.1);padding:20px 28px">
        <div style="font:500 26px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em;margin-bottom:18px">STORED BY KEY</div>
        <div style="font:500 32px/1 var(--mono);color:#fff;white-space:nowrap">5d2e… → 201, order 9101</div></div>
      <div id="once" style="position:absolute;left:40px;top:486px;display:flex;align-items:center;gap:20px;white-space:nowrap">${K.tick(56)}<span style="font:600 44px/1 var(--sans);letter-spacing:-.02em">Charged once: <span style="font-family:var(--mono)">$24.90</span></span></div>`;
    const card = S.mk(html, 'left:210px;top:200px;width:1500px;height:620px', S.main, 'card');
    S.rv(card, tB - .1, { tilt: true, out: tC - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tTap = C('Priya taps'), tTun = C('her train enters'), tMade = C('The order was created'), tLost = C('the answer was lost'), tRetry = C('so the app retries'),
      tKey = C('the same idempotency key'), tStored = C('the stored result'), tOne = C('One order, one charge');
    K.show(S, $('tun'), tTun - .2, { dy: 0, s: .9 });
    K.show(S, $('lq'), tTap + .1, { dy: 10 }); K.show(S, $('kt'), tMade + .1, { dy: 20 }); K.show(S, $('once'), tOne - .1, { dx: -20, dy: 0 });
    K.lit(S, $('sv'), tMade - .05, tMade + 1.4, 'ok');
    K.lit(S, $('key'), tKey - .1, tStored + .6, 'lilac', { base: 'transparent' });
    K.lit(S, $('kt'), tStored - .2, Infinity, 'ok');
    S.each(t => {
      // the tap
      const pr = P(t, tTap, .12) * (1 - P(t, tTap + .15, .3)) + P(t, tRetry, .12) * (1 - P(t, tRetry + .15, .3)) * 0;
      $('tap').style.transform = `scale(${1 - .06 * pr})`;
      $('att').textContent = t > tRetry ? '· retry' : '';
      // request packets: first send, then the retry
      const q = $('q'), a = $('a');
      const s1 = P(t, tTap + .2, 1.1, ease.io2), s2 = P(t, tRetry + .1, 1.1, ease.io2);
      let qx = null; if (t > tTap + .2 && s1 < 1) qx = lerp(X0, X1, s1); else if (t > tRetry + .1 && s2 < 1) qx = lerp(X0, X1, s2);
      q.setAttribute('cx', qx ?? X0); q.setAttribute('cy', L1); q.style.opacity = qx == null ? 0 : 1;
      // answers: the first dies in the tunnel, the stored one arrives
      const r1 = P(t, tMade + .5, 1.2, ease.lin), r2 = P(t, tStored + .1, 1.0, ease.io2);
      let ax = null, ao = 1;
      if (t > tMade + .5 && t < tLost + .4) { ax = lerp(X1, 740, Math.min(1, r1 * 1.0)); ao = r1 >= 1 ? 1 - P(t, tLost, .4) : 1; }
      else if (t > tStored + .1 && r2 < 1) ax = lerp(X1, X0, r2);
      a.setAttribute('cx', ax ?? X1); a.setAttribute('cy', L2); a.style.opacity = ax == null ? 0 : ao;
      const xk = P(t, tLost - .1, .35, ease.o4) * (1 - P(t, tRetry - .2, .4)); const x = $('x'); x.style.opacity = xk; x.setAttribute('transform', `translate(740 ${L2}) scale(${lerp(.6, 1, xk).toFixed(3)})`);
      $('la').style.opacity = (P(t, tMade + .5, .4) * (1 - P(t, tLost, .4)) + P(t, tStored + .1, .4)).toFixed(3);
      $('la').style.color = t > tStored ? 'var(--ok)' : 'var(--ink-2)';
      $('l1').style.opacity = P(t, tTap, .4); $('l2').style.opacity = P(t, tMade + .4, .4);
    });
  }

  // ================================================== C: two edits at once
  {
    const html = `
      <svg width="1500" height="620" style="position:absolute;left:0;top:0;overflow:visible">
        <path id="w0" d="M520 360 C 600 360, 640 300, 650 252" stroke="rgba(255,255,255,.25)" stroke-width="4" fill="none"/>
        <path id="w1" d="M980 360 C 900 360, 860 300, 850 252" stroke="rgba(255,255,255,.25)" stroke-width="4" fill="none"/></svg>
      <div id="dish" style="position:absolute;left:545px;top:36px;width:410px;height:216px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);padding:26px 30px">
        <div style="font:500 26px/1 var(--mono);color:var(--ink-3)">dish 9</div>
        <div id="dn" style="font:600 42px/1.1 var(--sans);letter-spacing:-.02em;margin:14px 0 12px">Margherita</div>
        <div style="display:flex;justify-content:space-between;align-items:center"><span id="dp" style="font:600 38px/1 var(--mono)">$10.90</span><span id="dv" style="white-space:nowrap">${K.pill('ETag "v17"', 'var(--lilac-edge)', 'rgba(201,139,255,.16)', 'font-size:26px;padding:8px 16px')}</span></div></div>
      ${['s', 'm'].map((p, i) => { const x = i ? 990 : 30;
        return `<div id="${p}u" style="position:absolute;left:${x}px;top:36px;width:480px;height:216px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);display:flex;align-items:center;gap:22px;padding:0 30px">
          <div style="width:84px;height:84px;border-radius:24px;background:rgba(201,139,255,.14);color:var(--lilac-edge);display:flex;align-items:center;justify-content:center">${K.icon('user', 48)}</div>
          <div><div style="font:600 40px/1.1 var(--sans);letter-spacing:-.02em">${i ? 'Her manager' : 'Sofia'}</div><div style="font:500 30px/1.3 var(--sans);color:var(--ink-2);margin-top:8px">${i ? 'renames the dish' : 'price → $11.50'}</div><div style="font:500 26px/1 var(--mono);color:var(--ink-3);margin-top:10px">read v17</div></div></div>
        <div id="${p}r" style="position:absolute;left:${x}px;top:290px;width:480px;height:156px;border-radius:22px;background:#14131B;border:1px solid rgba(255,255,255,.08);padding:16px 26px">
          ${K.mono('PATCH /v1/dishes/9', '#fff', 28)}<br><span id="${p}i" style="display:inline-block;border-radius:10px;padding:0 8px;margin-left:-10px;border:2px solid transparent">${K.mono('If-Match: "v17"', 'var(--lilac-edge)', 28)}</span><br>${K.mono(i ? '{"name": "Margherita DOP"}' : '{"price_cents": 1150}', 'var(--ink-2)', 26)}</div>
        <div id="${p}o" style="position:absolute;left:${x}px;top:478px;width:500px;display:flex;align-items:center;gap:14px;white-space:nowrap">${i ? K.cross(46) : K.tick(46)}<span style="font:600 30px/1 var(--mono);color:${i ? 'var(--alert)' : 'var(--ok)'}">${i ? '412 Precondition Failed' : '200 OK · now v18'}</span></div>`; }).join('')}
      <div id="rl" style="position:absolute;left:990px;top:542px;width:480px;white-space:nowrap">${K.pill(K.icon('repeat', 28, 'currentColor', 2) + ' reload v18, then retry', 'var(--lilac-edge)', 'rgba(201,139,255,.16)')}</div>`;
    const card = S.mk(html, 'left:210px;top:200px;width:1500px;height:620px', S.main, 'card');
    S.rv(card, tC - .1, { tilt: true, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tS = C('Sofia changes'), tM = C('her manager renames'), tW = C('Each write says'), tF = C('The second one fails'), t412 = C('four twelve'), tR = C('reloads first'), tL = C('no change is lost');
    const tOk = tW + 1.2;
    K.show(S, $('dish'), tC + .2, { dy: 20 });
    K.show(S, $('su'), tS - .2, { dx: -24, dy: 0 }); K.show(S, $('mu'), tM - .2, { dx: 24, dy: 0 });
    K.show(S, $('sr'), tS + .6, { dy: 16 }); K.show(S, $('mr'), tM + .5, { dy: 16 });
    K.lit(S, $('si'), tW - .1, tF, 'lilac', { base: 'transparent' }); K.lit(S, $('mi'), tW + .2, Infinity, 'lilac', { base: 'transparent' });
    K.show(S, $('so'), tOk, { dx: -16, dy: 0 }); K.show(S, $('mo'), tF + .2, { dx: 16, dy: 0 });
    K.lit(S, $('mr'), t412 - .1, tR, 'alert', { base: 'rgba(255,255,255,.08)' });
    K.show(S, $('rl'), tR - .1, { dy: 12 }); K.lit(S, $('dish'), tL - .1, Infinity, 'ok');
    S.each(t => {
      const a = P(t, tOk - .3, .4); $('dp').textContent = a > .5 ? '$11.50' : '$10.90'; $('dv').firstChild.lastChild.textContent = a > .5 ? 'ETag "v18"' : 'ETag "v17"';
      $('dp').style.color = a > .5 ? 'var(--ok)' : '#fff';
      $('w0').style.stroke = t > tOk - .3 ? 'var(--ok)' : 'rgba(255,255,255,.25)'; $('w1').style.stroke = t > tF ? 'var(--alert)' : 'rgba(255,255,255,.25)';
      $('w0').style.opacity = P(t, tS + .6, .4); $('w1').style.opacity = P(t, tM + .5, .4);
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Paginate every list. A key on every write that costs money.');
};

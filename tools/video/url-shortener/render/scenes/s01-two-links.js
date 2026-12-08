SCENES['s01-two-links'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tReq = C('So, the requirements');
  // ============================================================ A: two kinds of short link
  {
    const tIn = 2.2, tOut = tReq - .3, tPromo = C('A promo link') - .15;
    const card = (id, kicker, icon, url, rows, bar, barTxt) => `
      <div id="${id}" class="card" style="top:0;width:820px;height:660px;padding:44px 48px">
        <div style="display:flex;align-items:center;gap:16px;font:600 30px/1 var(--mono);letter-spacing:.12em;color:var(--ink-3)">${K.icon(icon, 36, 'currentColor', 2)}${kicker}</div>
        <div class="url" style="display:inline-block;margin-top:28px;padding:14px 26px;border-radius:18px;font:500 42px/1.1 var(--mono);letter-spacing:-.01em">${url}</div>
        <div style="margin-top:34px">${rows.map((r, i) => `<div class="row" data-i="${i}" style="display:flex;align-items:center;gap:18px;margin-bottom:20px;font:500 38px/1.2 var(--sans);color:var(--ink-2)"><span class="bul" style="width:12px;height:12px;border-radius:50%;background:var(--ink-3);flex:none"></span><span>${r}</span></div>`).join('')}</div>
        <div style="position:absolute;left:48px;right:48px;bottom:46px">
          <div style="display:flex;justify-content:space-between;font:500 28px/1 var(--mono);color:var(--ink-3);margin-bottom:16px"><span>opens per link</span><span class="bv" style="color:#fff">${barTxt}</span></div>
          <div style="height:26px;border-radius:13px;background:rgba(255,255,255,.07);overflow:hidden"><div class="bar" style="height:100%;width:${bar}%;border-radius:13px;background:var(--ink-3);transform-origin:0 50%"></div></div>
        </div>
      </div>`;
    const wrap = S.mk(
      card('ct', 'TRACKING LINK', 'lock', 'zot.to/4fRk2QxT9mb', ['one for every order', 'opened a few times, by one person', 'private: it shows where the rider is'], 1.6, 'a few') +
      card('cp', 'PROMO LINK', 'bell', 'zot.to/pizza-friday', ['one per campaign', 'opened by millions', 'New York · London · Mumbai'], 100, 'millions'),
      'left:100px;top:190px;width:1720px;height:660px');
    const ct = wrap.querySelector('#ct'), cp = wrap.querySelector('#cp');
    ct.style.left = '0px'; cp.style.left = '900px';
    S.rv(wrap, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const rowT = [[C('every order'), C('It is opened'), C('must stay private')], [C('made once'), C('opened by millions'), C('in New York')]];
    const barT = [C('a few times'), C('millions')];
    [ct, cp].forEach((c, ci) => {
      const rows = [...c.querySelectorAll('.row')], url = c.querySelector('.url'), bar = c.querySelector('.bar'), bv = c.querySelector('.bv');
      S.each(t => {
        const on = ci === 0 ? 1 : P(t, tPromo, .7, ease.o4);
        // the card being spoken about carries the accent; the other one rests
        const act = ci === 0 ? 1 - P(t, tPromo, .5) : P(t, tPromo, .5);
        c.style.opacity = (on * lerp(.5, 1, act)).toFixed(3);
        c.style.transform = ci === 1 ? `translateX(${(1 - on) * 60}px)` : '';
        c.style.borderColor = act > .5 ? 'rgba(61,220,151,.55)' : 'rgba(237,234,245,.06)';
        url.style.background = act > .5 ? 'rgba(61,220,151,.16)' : 'rgba(255,255,255,.06)';
        url.style.color = act > .5 ? 'var(--mint-edge)' : 'var(--ink-2)';
        rows.forEach((r, i) => { const a = P(t, rowT[ci][i] - .2, .5, ease.o4); r.style.opacity = a; r.style.transform = `translateX(${(1 - a) * 26}px)`; r.querySelector('.bul').style.background = ci === 0 && i === 2 && a > .5 ? 'var(--mint)' : 'var(--ink-3)'; });
        const b = P(t, barT[ci] - .1, ci ? 1.6 : .6, ease.io3); bar.style.transform = `scaleX(${b})`; bv.style.opacity = P(t, barT[ci] + .3, .5);
        bar.style.background = ci === 1 && act > .5 ? 'var(--mint)' : 'var(--ink-3)';
      });
    });
  }
  // ============================================================ B: the requirements
  {
    const tIn = tReq - .1;
    const items = [
      ['doc', 'Make a short link from a long URL', 'optional: custom name, expiry date', C('Make a short link'), C('optional')],
      ['bolt', 'Open: send to the long URL, fast', '', C('Send anyone'), 0],
      ['layers', 'Count the clicks', '', C('And count'), 0],
    ];
    let html = `<div style="position:absolute;left:60px;top:46px;font:600 60px/1 var(--sans);letter-spacing:-.03em">Requirements</div>`;
    items.forEach((it, i) => {
      html += `<div class="it" style="position:absolute;left:56px;right:56px;top:${160 + i * 160}px;height:136px;border-radius:26px;background:var(--sunken);display:flex;align-items:center;gap:30px;padding:0 36px">
        <div class="ic" style="width:72px;height:72px;border-radius:50%;background:rgba(255,255,255,.06);display:flex;align-items:center;justify-content:center;color:var(--ink-3);flex:none">${K.icon(it[0], 40, 'currentColor', 2)}</div>
        <div><div style="font:600 46px/1.1 var(--sans);letter-spacing:-.02em">${it[1]}</div>${it[2] ? `<div class="sub" style="font:500 30px/1.2 var(--mono);color:var(--ink-3);margin-top:10px">${it[2]}</div>` : ''}</div></div>`;
    });
    const card = S.mk(html, 'left:220px;top:200px;width:1480px;height:680px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .9 });
    const els = [...card.querySelectorAll('.it')];
    els.forEach((e, i) => {
      const ic = e.querySelector('.ic'), sub = e.querySelector('.sub'), t0 = items[i][3] - .2, tn = i + 1 < items.length ? items[i + 1][3] - .2 : 1e9;
      S.each(t => {
        const a = P(t, t0, .55, ease.o4); e.style.opacity = a; e.style.transform = `translateX(${(1 - a) * 40}px)`;
        const lit = P(t, t0, .4) * (1 - .55 * P(t, tn, .5));
        ic.style.background = `rgba(61,220,151,${(.18 * lit).toFixed(3)})`; ic.style.color = lit > .5 ? 'var(--mint-edge)' : 'var(--ink-3)';
        e.style.boxShadow = `inset 0 0 0 2px rgba(61,220,151,${(.5 * P(t, t0, .4) * (1 - P(t, tn, .5))).toFixed(3)})`;
        if (sub) sub.style.opacity = P(t, items[i][4] - .1, .5);
      });
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Making is rare.<br>Opening is constant.');
};

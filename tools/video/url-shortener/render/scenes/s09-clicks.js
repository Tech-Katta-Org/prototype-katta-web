SCENES['s09-clicks'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tSo = C('So the redirect service'), tDash = C('The dashboard reads'), tPrev = C('And messaging apps');
  // ============================================================ A: what marketing wants, and the one rule
  {
    const tIn = 2.1, tOut = tSo - .3, tNever = C('But the redirect');
    const wants = [['per link', C('clicks per link')], ['per hour', C('per hour')], ['per country', C('per country')]];
    const html = `<div style="position:absolute;left:70px;top:60px;font:600 56px/1 var(--sans);letter-spacing:-.03em">The marketing team wants clicks</div>
      <div style="position:absolute;left:70px;top:170px;display:flex;gap:22px">${wants.map(w => `<span class="w" style="padding:18px 34px;border-radius:22px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);font:600 46px/1 var(--mono);letter-spacing:-.02em">${w[0]}</span>`).join('')}</div>
      <div id="nv" style="position:absolute;left:70px;right:70px;top:360px;height:150px;border-radius:28px;background:rgba(61,220,151,.1);border:2px solid rgba(61,220,151,.5);display:flex;align-items:center;gap:28px;padding:0 40px">${K.icon('bolt', 60, 'var(--mint-edge)', 2)}<div><div style="font:600 50px/1.1 var(--sans);letter-spacing:-.03em">but the redirect never waits for it</div><div style="font:500 30px/1 var(--mono);color:var(--ink-3);margin-top:12px">answer the tap first, count it later</div></div></div>`;
    const card = S.mk(html, 'left:220px;top:210px;width:1480px;height:590px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const ws = [...card.querySelectorAll('.w')], nv = card.querySelector('#nv');
    S.each(t => {
      ws.forEach((e, i) => { const a = P(t, Math.max(tIn + .2, wants[i][1] - .2), .45, ease.o4); e.style.opacity = a; e.style.transform = `translateY(${(1 - a) * 22}px)`; });
      const a = P(t, tNever - .2, .5, ease.o4); nv.style.opacity = a; nv.style.transform = `translateY(${(1 - a) * 24}px)`;
    });
  }
  // ============================================================ B: answer first, then the event into a stream (the article's figure)
  S.fig('us-clicks', {
    in: tSo - .1, out: tDash - .3, maxW: 1660, cy: 520, od: .6,
    anchors: [[tSo, 0], [C('then drops') - .2, 1], [C('such as Kafka') - .1, 1], [C('A counter reads') - .2, 2]],
  });
  // ============================================================ C: the dashboard, a minute behind
  {
    const tIn = tDash - .1, tOut = tPrev - .3, tBehind = C('about a minute behind'), tCdn = C('logs feed');
    const rows = [['US', 4210], ['UK', 1980], ['IN', 3305]], BW = 820;
    let html = `<div style="position:absolute;left:70px;top:56px;display:flex;align-items:baseline;gap:24px"><span style="font:600 56px/1 var(--mono);letter-spacing:-.03em">pizza-friday</span><span style="font:500 40px/1 var(--mono);color:var(--ink-3)">· 18:01</span></div>
      <div id="bh" style="position:absolute;right:70px;top:66px;display:flex;align-items:center;gap:14px;font:500 32px/1 var(--mono);color:var(--ink-2)">${K.icon('clock', 38, 'var(--ink-3)', 2)}about a minute behind</div>`;
    rows.forEach((r, i) => {
      const y = 170 + i * 110;
      html += `<div style="position:absolute;left:70px;top:${y}px;width:90px;font:600 44px/1 var(--mono);height:70px;display:flex;align-items:center">${r[0]}</div>
        <div style="position:absolute;left:180px;top:${y + 10}px;width:${BW}px;height:50px;border-radius:14px;background:rgba(255,255,255,.05)"></div>
        <div class="b" style="position:absolute;left:180px;top:${y + 10}px;width:${BW * r[1] / 4210}px;height:50px;border-radius:14px;background:var(--acc);transform-origin:0 50%"></div>
        <div class="v" style="position:absolute;left:${180 + BW + 40}px;top:${y + 8}px;font:600 52px/1 var(--mono);letter-spacing:-.03em">0</div>`;
    });
    html += `<div id="cdn" style="position:absolute;left:70px;top:520px;display:flex;align-items:center;gap:18px;font:600 38px/1 var(--sans);letter-spacing:-.02em;color:var(--ink-2)">${K.icon('globe', 42, 'var(--ink-3)', 2)}+ CDN edge logs feed the same stream</div>`;
    const card = S.mk(html, 'left:220px;top:200px;width:1480px;height:620px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const bs = [...card.querySelectorAll('.b')], vs = [...card.querySelectorAll('.v')], bh = card.querySelector('#bh'), cdn = card.querySelector('#cdn');
    S.each(t => {
      rows.forEach((r, i) => { const k = P(t, tIn + .5 + i * .25, 1.2, ease.io3); bs[i].style.transform = `scaleX(${k})`; vs[i].textContent = Math.round(r[1] * k).toLocaleString('en-US'); });
      bh.style.opacity = P(t, tBehind - .2, .5) * (.75 + .25 * Math.sin(t * 3));
      const c = P(t, tCdn - .6, .5, ease.o4); cdn.style.opacity = c; cdn.style.transform = `translateX(${(1 - c) * 26}px)`;
    });
  }
  // ============================================================ D: link previews, counted apart
  {
    const tIn = tPrev - .1, tSep = C('count those separately'), tBetter = C('or the promo looks');
    const rows = [['taps by people', 62, 'var(--acc)', tIn + .4], ['previews by apps', 30, 'var(--ink-3)', C('to draw previews') - .2], ['added together', 92, 'var(--alert)', tBetter - .2]];
    let html = `<div style="position:absolute;left:70px;top:56px;width:470px;height:420px;border-radius:28px;background:var(--sunken);padding:30px">
        <div style="font:500 28px/1 var(--mono);color:var(--ink-3)">a chat app</div>
        <div id="bub" style="margin-top:22px;border-radius:24px 24px 24px 8px;background:#2A2737;padding:20px">
          <div style="font:500 30px/1.2 var(--mono);color:var(--sky-edge)">zot.to/pizza-friday</div>
          <div id="pv" style="margin-top:18px;border-radius:16px;background:#17161F;padding:18px;border:1.5px solid rgba(255,255,255,.12)"><div style="height:90px;border-radius:10px;background:linear-gradient(135deg,rgba(61,220,151,.25),rgba(61,181,255,.2))"></div><div style="font:600 30px/1.2 var(--sans);margin-top:14px">Pizza Friday offer</div></div>
        </div>
        <div id="pl" style="margin-top:18px;font:500 28px/1.2 var(--mono);color:var(--ink-3)">the app opened the link to draw this</div></div>`;
    rows.forEach((r, i) => {
      const y = 70 + i * 150;
      html += `<div class="r" style="position:absolute;left:620px;top:${y}px;width:800px"><div style="font:600 38px/1 var(--sans);letter-spacing:-.02em">${r[0]}</div><div style="margin-top:18px;height:46px;border-radius:14px;background:rgba(255,255,255,.05)"><div class="b" style="height:100%;width:${r[1]}%;border-radius:14px;background:${r[2]};transform-origin:0 50%"></div></div></div>`;
    });
    html += `<div id="ap" style="position:absolute;left:1120px;top:220px">${K.pill('counted apart', 'var(--ink-2)', 'rgba(255,255,255,.08)')}</div>
      <div id="bt" style="position:absolute;left:620px;top:500px;font:600 36px/1.2 var(--sans);letter-spacing:-.02em;color:var(--alert)">the promo looks better than it is</div>`;
    const card = S.mk(html, 'left:220px;top:200px;width:1480px;height:600px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .9 });
    const rs = [...card.querySelectorAll('.r')], $ = id => card.querySelector('#' + id);
    S.each(t => {
      rs.forEach((e, i) => { const a = P(t, rows[i][3], .5, ease.o4); e.style.opacity = a; e.querySelector('.b').style.transform = `scaleX(${P(t, rows[i][3] + .1, 1, ease.io3)})`; });
      const pv = P(t, C('to draw previews') - .4, .6, ease.o4); $('pv').style.opacity = pv; $('pv').style.transform = `translateY(${(1 - pv) * 16}px)`;
      $('pl').style.opacity = P(t, C('to draw previews'), .5);
      $('ap').style.opacity = P(t, tSep - .2, .5) * (1 - .4 * P(t, tBetter - .2, .4));
      $('bt').style.opacity = P(t, tBetter, .5);
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Analytics off<br>the redirect path.');
};

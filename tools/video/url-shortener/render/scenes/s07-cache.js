SCENES['s07-cache'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const tRedis = C('So put Redis'), tSize = C('Keeping the hottest'), tPromo = C('Then the promo'), tCDN = C('and the CDN keeps');
  // ============================================================ A: most opens go to the same few links
  {
    const tIn = 2.0, tOut = tRedis - .3, tWaste = C('is wasted work'), tFew = C('the same few links');
    const N = 22, BW = 52, GAP = 10, X0 = 70, BASE = 560, HMAX = 330;
    let bars = '';
    for (let i = 0; i < N; i++) { const h = Math.max(6, HMAX / Math.pow(i + 1, 1.15)); bars += `<div class="br" style="position:absolute;left:${X0 + i * (BW + GAP)}px;top:${BASE - h}px;width:${BW}px;height:${h}px;border-radius:10px 10px 4px 4px;background:var(--ink-3);transform-origin:50% 100%"></div>`; }
    const html = `<div style="position:absolute;left:70px;top:50px;display:flex;align-items:baseline;gap:22px"><span style="font:600 76px/1 var(--mono);letter-spacing:-.04em">350,000</span><span style="font:500 40px/1 var(--sans);color:var(--ink-3)">opens / s</span></div>
      <div id="ws" style="position:absolute;left:70px;top:150px;display:flex;align-items:center;gap:16px;font:600 38px/1 var(--sans);color:var(--alert)">${K.icon('db', 42, 'var(--alert)', 2)}a table read for every open: wasted work</div>
      ${bars}
      <div style="position:absolute;left:${X0}px;top:${BASE + 4}px;width:${N * (BW + GAP)}px;height:2px;background:rgba(255,255,255,.2)"></div>
      <div style="position:absolute;left:${X0}px;top:${BASE + 22}px;font:500 28px/1 var(--mono);color:var(--ink-3)">opens per link, busiest first</div>
      <div id="fw" style="position:absolute;left:${X0 + 5 * (BW + GAP) + 30}px;top:250px;font:600 40px/1.15 var(--sans);letter-spacing:-.02em;color:var(--acc-edge)">most opens go to<br>the same few links</div>`;
    const card = S.mk(html, 'left:200px;top:180px;width:1520px;height:660px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const brs = [...card.querySelectorAll('.br')], ws = card.querySelector('#ws'), fw = card.querySelector('#fw');
    S.each(t => {
      brs.forEach((b, i) => { b.style.transform = `scaleY(${P(t, tIn + .3 + i * .05, .6, ease.o3)})`; const lit = i < 4 ? P(t, tFew - .2, .5) : 0; b.style.background = lit > .5 ? 'var(--acc)' : 'var(--ink-3)'; b.style.opacity = i < 4 ? 1 : lerp(1, .5, P(t, tFew - .2, .5)); });
      const w = P(t, tWaste - .3, .5); ws.style.opacity = w; ws.style.transform = `translateX(${(1 - w) * 24}px)`;
      const f = P(t, tFew - .1, .5, ease.o4); fw.style.opacity = f; fw.style.transform = `translateY(${(1 - f) * 18}px)`;
    });
  }
  // ============================================================ B: Redis in front of the table: a miss, then hits
  {
    const tIn = tRedis - .1, tOut = tSize - .3;
    const tMiss = C('The first open'), tRead = C('reads the table'), tKeep = C('keeps the row'), tAfter = C('Every open after'), tMem = C('answered from memory'), tMs = C('about a millisecond');
    const NY = 200, BX = [[60, 420], [600, 960], [1180, 1540]];
    const nodeH = (i, title, sub, col, bg) => `<div id="n${i}" style="position:absolute;left:${BX[i][0]}px;top:${NY - 70}px;width:${BX[i][1] - BX[i][0]}px;height:140px;border-radius:26px;border:2px solid ${col};background:${bg};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px"><div style="font:600 42px/1 var(--sans);letter-spacing:-.02em">${title}</div><div style="font:500 28px/1 var(--mono);color:var(--ink-3)">${sub}</div></div>`;
    const row = (id, y, a, b, ms) => `<div id="${id}" style="position:absolute;left:60px;right:60px;top:${y}px;height:78px;border-radius:20px;background:var(--sunken);display:flex;align-items:center;gap:30px;padding:0 30px"><span style="font:600 36px/1 var(--sans);width:340px">${a}</span><span style="font:500 30px/1 var(--mono);color:var(--ink-3)">${b}</span><span class="ms" style="margin-left:auto;font:600 44px/1 var(--mono);letter-spacing:-.03em">${ms}</span></div>`;
    const html = `
      <svg width="1600" height="700" style="position:absolute;left:0;top:0;overflow:visible">
        <line x1="420" y1="${NY}" x2="600" y2="${NY}" stroke="rgba(255,255,255,.35)" stroke-width="3"/>
        <line x1="960" y1="${NY}" x2="1180" y2="${NY}" stroke="rgba(255,255,255,.25)" stroke-width="3" stroke-dasharray="8 10"/>
        <circle id="dot" r="14" fill="#fff"/><circle id="halo" r="28" fill="rgba(61,220,151,.3)"/>
      </svg>
      ${nodeH(0, 'Redirect service', 'per open', 'rgba(255,255,255,.22)', 'var(--sunken)')}
      ${nodeH(1, 'Redis cache', 'in memory', 'var(--mint)', '#1F2B27')}
      ${nodeH(2, 'Links table', 'on a miss only', 'rgba(255,255,255,.22)', 'var(--sunken)')}
      <div id="tag" style="position:absolute;left:${BX[1][0] + 90}px;top:${NY - 128}px;width:180px;text-align:center"></div>
      <div id="kept" style="position:absolute;left:330px;top:${NY + 92}px;width:900px;text-align:center">${K.pill('kept: pizza-friday → …/offers/pizza-friday · 1 h', 'var(--mint-edge)', 'rgba(61,220,151,.12)', 'border:1.5px solid rgba(61,220,151,.45)')}</div>
      ${row('o1', 390, 'open 1: miss', 'table read, row kept', '6 ms')}
      ${row('o2', 484, 'open 2: hit', 'answered from memory', '1 ms')}
      ${row('o3', 578, 'open 3 … <span id="n3c">3</span>', 'the table never sees them', '1 ms')}`;
    const card = S.mk(html, 'left:160px;top:170px;width:1600px;height:700px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const $ = id => card.querySelector('#' + id);
    const dot = $('dot'), halo = $('halo'), tag = $('tag');
    // legs: [t0, dur, x from, x to, y]
    const L = [[tMiss + .1, .55, 420, 600, NY], [tRead - .1, .6, 960, 1180, NY], [tRead + .6, .6, 1180, 960, NY], [tKeep + .3, .55, 600, 420, NY], [tAfter + .1, .5, 420, 600, NY], [tMem - .1, .5, 600, 420, NY]];
    S.each(t => {
      let on = false;
      for (const g of L) { const u = (t - g[0]) / g[1]; if (u >= 0 && u <= 1) { const x = lerp(g[2], g[3], ease.io2(u)); dot.setAttribute('cx', x); dot.setAttribute('cy', g[4]); halo.setAttribute('cx', x); halo.setAttribute('cy', g[4]); on = true; } }
      // after the first hit, a stream of opens keeps arriving at the cache
      if (!on && t > tMem + .45 && t < tOut) { const u = ((t - tMem - .45) % .45) / .45; const x = lerp(420, 600, u); dot.setAttribute('cx', x); dot.setAttribute('cy', NY); halo.setAttribute('cx', x); halo.setAttribute('cy', NY); on = true; }
      dot.style.opacity = on ? 1 : 0; halo.style.opacity = on ? 1 : 0;
      const miss = P(t, tMiss + .6, .3) * (1 - P(t, tAfter, .3)), hit = P(t, tAfter + .55, .3);
      tag.innerHTML = hit > 0 ? K.pill('hit', 'var(--ok)', 'var(--ok-soft)') : K.pill('miss', 'var(--alert)', 'var(--alert-soft)');
      tag.style.opacity = Math.max(miss, hit);
      $('n2').style.boxShadow = `0 0 0 ${(12 * P(t, tRead + .45, .2) * (1 - P(t, tRead + .7, .4))).toFixed(1)}px rgba(255,255,255,.12)`;
      const k = P(t, tKeep + .7, .5, ease.o4); $('kept').style.opacity = k; $('kept').style.transform = `translateY(${(1 - k) * 14}px)`;
      [['o1', tKeep + .8], ['o2', tMem + .3], ['o3', tMs + .3]].forEach(([id, t0]) => { const a = P(t, t0, .5, ease.o4); $(id).style.opacity = a; $(id).style.transform = `translateX(${(1 - a) * 30}px)`; });
      $('o1').querySelector('.ms').style.color = '#fff';
      $('o2').querySelector('.ms').style.color = P(t, tMs - .2, .4) > .5 ? 'var(--acc-edge)' : '#fff';
      $('o1').style.opacity = +$('o1').style.opacity * lerp(1, .6, P(t, tMem + .3, .5));
      $('n3c').textContent = fmt(lerp(3, 3000000, P(t, tMs + .4, Math.max(.5, tOut - tMs - .6), ease.io2)));
    });
  }
  // ============================================================ C: sizing the cache
  {
    const tIn = tSize - .1, tOut = tPromo - .3, tRows = C('twenty million rows'), tGB = C('about ten gigabytes');
    const html = `<div style="position:absolute;left:70px;top:56px;font:600 48px/1 var(--sans);letter-spacing:-.03em">The hottest fifth of a day's links</div>
      <div id="e1" style="position:absolute;left:70px;top:160px;display:flex;align-items:baseline;gap:22px"><span style="font:600 64px/1 var(--mono);letter-spacing:-.04em;color:var(--ink-2)">100 million × 20%</span><span style="font:500 40px/1 var(--mono);color:var(--ink-3)">=</span><span id="rw" style="font:600 72px/1 var(--mono);letter-spacing:-.04em">20 million rows</span></div>
      <div id="e2" style="position:absolute;left:70px;top:290px;display:flex;align-items:baseline;gap:22px"><span style="font:600 64px/1 var(--mono);letter-spacing:-.04em;color:var(--ink-2)">× 500 bytes</span><span style="font:500 40px/1 var(--mono);color:var(--ink-3)">≈</span><span id="gb" style="font:600 112px/1 var(--mono);letter-spacing:-.05em;color:var(--acc-edge)">0 GB</span></div>
      <div id="mb" style="position:absolute;left:70px;right:70px;top:470px"><div style="display:flex;justify-content:space-between;font:500 28px/1 var(--mono);color:var(--ink-3);margin-bottom:14px"><span>fits in the memory of one Redis server</span><span>10 GB</span></div><div style="height:30px;border-radius:15px;background:rgba(255,255,255,.07);overflow:hidden"><div id="mf" style="height:100%;border-radius:15px;background:var(--acc);transform-origin:0 50%"></div></div></div>`;
    const card = S.mk(html, 'left:200px;top:200px;width:1520px;height:620px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      const a = P(t, tRows - .5, .5, ease.o4); $('e1').style.opacity = a; $('e1').style.transform = `translateX(${(1 - a) * 30}px)`;
      const b = P(t, tGB - .4, .5, ease.o4); $('e2').style.opacity = b; $('e2').style.transform = `translateX(${(1 - b) * 30}px)`;
      $('gb').textContent = Math.round(10 * P(t, tGB - .3, .9, ease.o3)) + ' GB';
      $('mb').style.opacity = P(t, tGB, .5); $('mf').style.transform = `scaleX(${P(t, tGB + .1, 1.4, ease.io2)})`;
    });
  }
  // ============================================================ D: the promo email lands: one hot link
  {
    const tIn = tPromo - .1, tOut = tCDN - .3, tTens = C('tens of thousands'), tOwn = C('Each redirect server'), tFew = C('for a few seconds');
    const GW = 640, GH = 340, NP = 60;
    const pts = []; for (let i = 0; i <= NP; i++) { const x = i / NP; const v = x < .35 ? .05 + .02 * Math.sin(i * 1.7) : .05 + .9 * (1 - Math.exp(-(x - .35) * 9)) + .03 * Math.sin(i * 2.3); pts.push([x * GW, GH - v * GH]); }
    let srv = '';
    for (let i = 0; i < 4; i++) { const x = 820 + (i % 2) * 330, y = 130 + Math.floor(i / 2) * 230; srv += `<div class="sv" style="position:absolute;left:${x}px;top:${y}px;width:300px;height:200px;border-radius:24px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);padding:24px"><div style="display:flex;align-items:center;gap:12px;font:600 32px/1 var(--sans);color:var(--ink-2)">${K.icon('server', 38, 'var(--ink-3)', 1.8)}redirect ${i + 1}</div><div class="mc" style="margin-top:28px;padding:12px 14px;border-radius:14px;background:rgba(61,220,151,.12);border:1.5px solid rgba(61,220,151,.45);font:500 28px/1.2 var(--mono);color:var(--mint-edge)">pizza-friday<br>in memory</div></div>`; }
    const html = `<div style="position:absolute;left:70px;top:50px;font:600 46px/1 var(--sans);letter-spacing:-.03em">The promo email lands</div>
      <div style="position:absolute;left:70px;top:120px;font:500 28px/1 var(--mono);color:var(--ink-3)">opens / s of zot.to/pizza-friday</div>
      <svg width="${GW}" height="${GH}" style="position:absolute;left:70px;top:180px;overflow:visible"><line x1="0" y1="${GH}" x2="${GW}" y2="${GH}" stroke="rgba(255,255,255,.2)" stroke-width="2"/><polyline id="pl" fill="none" stroke="#FF8A8A" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" points=""/></svg>
      <div id="tt" style="position:absolute;left:70px;top:550px;font:600 44px/1 var(--sans);letter-spacing:-.02em;color:var(--alert)">tens of thousands / s, one link</div>
      ${srv}
      <div id="fs" style="position:absolute;left:820px;top:600px;width:630px;text-align:center;font:500 30px/1 var(--mono);color:var(--ink-3)">kept for a few seconds</div>`;
    const card = S.mk(html, 'left:180px;top:180px;width:1560px;height:680px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const $ = id => card.querySelector('#' + id), svs = [...card.querySelectorAll('.sv')];
    S.each(t => {
      const g = P(t, tPromo + .2, tTens + 1.2 - tPromo, ease.lin), n = Math.max(2, Math.round(g * NP) + 1);
      $('pl').setAttribute('points', pts.slice(0, n).map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '));
      $('tt').style.opacity = P(t, tTens - .2, .5);
      svs.forEach((s, i) => {
        const a = P(t, tOwn - .3 + i * .12, .5, ease.o4); s.style.opacity = a; s.style.transform = `translateY(${(1 - a) * 24}px)`;
        const m = s.querySelector('.mc'), k = P(t, C('in its own memory') - .2 + i * .15, .4, ease.o4); m.style.opacity = k; m.style.transform = `scale(${lerp(.85, 1, k)})`;
        s.style.borderColor = `rgba(61,220,151,${(.14 + .4 * k * (.6 + .4 * Math.sin(t * 4 + i))).toFixed(3)})`;
      });
      $('fs').style.opacity = P(t, tFew - .2, .5);
    });
  }
  // ============================================================ E: the CDN keeps the redirect near each customer (the article's figure)
  S.fig('us-edge', {
    in: tCDN - .1, out: tipAt - .3, maxW: 1640, cy: 520, od: .6,
    anchors: [[tCDN, 0], [C('for sixty seconds') - .3, 1], [C('Tracking links are') - .2, 2], [C('passes them through') - .3, 2]],
  });
  S.dimMain(tipAt);
  S.tip(tipAt, 'Size the cache.<br>Spread the hot link.');
};

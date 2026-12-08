SCENES['s01-stood'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const t12 = C('twelve'), tBil = C('billions'), t22 = C('By the start'), t177 = C('one hundred seventy-seven'), tTril = C('trillions');
  const tSize = C('The size was not'), tRun = C('Running it was'), tToil = C('high-toil'), tPaged = C('paged often'), tLat = C('latency'), tMaint = C('maintenance');
  const tFix = C('The fix came'), tOrder = C('their order matters'), tS1 = C('First'), tCalm = C('calm the traffic'), tS2 = C('Then a new database'), tS3 = C('Then one fast copy');

  // ============================================================ A: 12 nodes -> 177 nodes
  {
    const tIn = 2.3, tOut = tSize - .3;
    const W = 1640, H = 720, GX = 560, GW = 1020, GY = 110;
    const N = 177, COLS = 21, cell = GW / COLS, sq = cell - 10;
    const rows = Math.ceil(N / COLS), GH = rows * cell;
    let html = `<div id="yr" style="position:absolute;left:60px;top:150px;font:500 40px/1 var(--mono);color:var(--acc-edge)">2017</div>
      <div style="position:absolute;left:60px;top:220px;display:flex;align-items:baseline;gap:20px"><span id="cnt" style="font:600 150px/1 var(--mono);letter-spacing:-.05em">12</span><span style="font:600 50px/1 var(--sans);color:var(--ink-2)">nodes</span></div>
      <div id="sub" style="position:absolute;left:60px;top:410px;font:500 40px/1.2 var(--sans);color:var(--ink-2)">billions of messages</div>
      <div style="position:absolute;left:60px;top:500px;font:500 30px/1.2 var(--mono);color:var(--ink-3)">one Cassandra cluster</div>`;
    for (let i = 0; i < N; i++) html += `<div class="n" style="position:absolute;left:0;top:0;width:${sq}px;height:${sq}px;border-radius:10px"></div>`;
    const card = S.mk(html, `left:140px;top:180px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, d: .9 });
    const ns = [...card.querySelectorAll('.n')], cnt = card.querySelector('#cnt'), yr = card.querySelector('#yr'), sub = card.querySelector('#sub');
    // small grid positions; the first 12 also have a big 4x3 layout
    const gy0 = GY + (H - 2 * GY - GH) / 2 + 20;
    const small = ns.map((_, i) => [GX + (i % COLS) * cell, gy0 + Math.floor(i / COLS) * cell]);
    const BIGC = 120, BG = 34, bw = 4 * BIGC + 3 * BG, bh = 3 * BIGC + 2 * BG;
    const big = ns.map((_, i) => [GX + (GW - bw) / 2 + (i % 4) * (BIGC + BG), (H - bh) / 2 + Math.floor(i / 4) * (BIGC + BG)]);
    S.each(t => {
      const g = P(t, t22 + .2, 1.3, ease.io3);
      const fill = clamp((t - (t177 - .3)) / 2.0);
      ns.forEach((e, i) => {
        let a, x, y, s;
        if (i < 12) {
          a = P(t, t12 - .3 + i * .05, .45, ease.o4);
          x = lerp(big[i][0], small[i][0], g); y = lerp(big[i][1], small[i][1], g); s = lerp(BIGC, sq, g);
        } else {
          a = P(t, t177 - .3 + ((i - 12) / (N - 12)) * 2.0, .3, ease.o3); x = small[i][0]; y = small[i][1]; s = sq;
        }
        e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.width = e.style.height = s + 'px';
        e.style.borderRadius = (s * .22) + 'px';
        e.style.opacity = a; e.style.transform = `scale(${lerp(.4, 1, a)})`;
        const lit = i < 12;
        e.style.background = lit ? 'rgba(255,122,198,.22)' : 'rgba(255,255,255,.10)';
        e.style.border = `2px solid ${lit ? 'var(--acc)' : 'rgba(255,255,255,.28)'}`;
      });
      const v = t < t177 - .3 ? 12 : Math.round(12 + 165 * ease.o2(fill));
      cnt.textContent = String(v);
      cnt.style.color = t > t177 - .3 ? 'var(--acc-edge)' : '#fff';
      yr.textContent = t < t22 - .1 ? '2017' : 'early 2022';
      yr.style.opacity = t < t22 - .1 ? P(t, C('In twenty seventeen'), .5) : P(t, t22, .4);
      sub.innerHTML = t < tTril - .2 ? 'billions of messages' : '<span style="color:var(--acc-edge)">trillions</span> of messages';
      sub.style.opacity = t < tTril - .2 ? P(t, tBil - .2, .5) : P(t, tTril - .2, .4);
    });
  }

  // ============================================================ B: the size was not the problem
  {
    const tIn = tSize - .1, tOut = tFix - .2;
    const W = 1500, H = 660;
    const syms = [['paged often', tPaged, 'bell'], ['latency hard to predict', tLat, 'clock'], ['maintenance too expensive', tMaint, 'server']];
    let html = `<div id="h1" style="position:absolute;left:70px;top:60px;font:600 72px/1.1 var(--sans);letter-spacing:-.035em">The size was not the problem.</div>
      <div id="h2" style="position:absolute;left:70px;top:160px;font:600 72px/1.1 var(--sans);letter-spacing:-.035em;color:var(--acc-edge)">Running it was.</div>
      <div id="toil" style="position:absolute;right:70px;top:186px">${K.chip('a high-toil system', 'acc', 'font-size:34px')}</div>`;
    syms.forEach((s, i) => html += `<div id="sy${i}" style="position:absolute;left:${70 + i * 460}px;top:330px;width:420px;height:250px;border-radius:26px;background:rgba(255,138,138,.10);border:2px solid var(--alert);display:flex;flex-direction:column;justify-content:center;gap:22px;padding:0 34px;color:var(--alert)">${K.icon(s[2], 64, 'currentColor', 1.8)}<div style="font:600 44px/1.12 var(--sans);letter-spacing:-.02em;color:#fff">${s[0]}</div></div>`);
    const card = S.mk(html, `left:210px;top:200px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, d: .8 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      K.fx($('h1'), P(t, tSize - .1, .5)); $('h1').style.opacity *= lerp(1, .4, P(t, tRun - .2, .5));
      K.fx($('h2'), P(t, tRun - .2, .5));
      K.fx($('toil'), P(t, tToil - .3, .5), 0, 30);
      syms.forEach((s, i) => { const e = $('sy' + i), a = P(t, s[1] - .25, .5, ease.o4); K.fx(e, a, 40); const p = Math.sin((t - s[1]) * 4) * .5 + .5; e.style.boxShadow = a > .5 ? `0 0 ${(18 + 14 * p).toFixed(0)}px -6px rgba(255,138,138,.45)` : 'none'; });
    });
  }

  // ============================================================ C: three steps, in order
  {
    const tIn = tFix - .1;
    const W = 1640, H = 620;
    const steps = [['1', 'a service in front', 'calm the traffic', tS1], ['2', 'a new database', '', tS2], ['3', 'one fast copy', '', tS3]];
    let html = `<div id="hd" style="position:absolute;left:0;width:${W}px;top:56px;text-align:center;font:600 64px/1 var(--sans);letter-spacing:-.03em">The fix: three steps, <span style="color:var(--acc-edge)">in order</span></div>
      <svg width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible"><defs>${K.arrowDefs('s1a', 'rgba(255,255,255,.45)')}</defs>
      <line id="ar0" x1="545" y1="355" x2="600" y2="355" stroke="rgba(255,255,255,.45)" stroke-width="4" marker-end="url(#s1a)"/><line id="ar1" x1="1045" y1="355" x2="1100" y2="355" stroke="rgba(255,255,255,.45)" stroke-width="4" marker-end="url(#s1a)"/></svg>`;
    steps.forEach((s, i) => html += `<div id="st${i}" style="position:absolute;left:${60 + i * 520}px;top:200px;width:470px;height:310px;border-radius:28px;background:var(--sunken);border:2px solid rgba(255,255,255,.16);padding:40px 36px">
      <div class="nb" style="width:84px;height:84px;border-radius:50%;border:2px solid rgba(255,255,255,.3);display:flex;align-items:center;justify-content:center;font:600 42px/1 var(--mono);margin-bottom:30px">${s[0]}</div>
      <div style="font:600 48px/1.1 var(--sans);letter-spacing:-.025em">${s[1]}</div>${s[2] ? `<div class="sb" style="font:500 30px/1.2 var(--mono);color:var(--ink-3);margin-top:16px">to ${s[2]}</div>` : ''}</div>`);
    const card = S.mk(html, `left:140px;top:210px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .8 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      K.fx($('hd'), P(t, tFix - .1, .5));
      steps.forEach((s, i) => {
        const e = $('st' + i), a = P(t, Math.min(s[3], tOrder + .2 + i * .25) - .25, .5, ease.o4);
        const on = P(t, s[3] - .2, .4), nxt = steps[i + 1], off = nxt ? P(t, nxt[3] - .2, .4) : 0;
        K.fx(e, a, 36);
        e.style.opacity = (a * lerp(lerp(.6, 1, on), .45, off)).toFixed(3);
        K.tint(e, on > .5 && off < .5 ? 'acc' : 'mute', on * (1 - off));
        const nb = e.querySelector('.nb'); nb.style.borderColor = on > .5 ? 'var(--acc)' : 'rgba(255,255,255,.3)'; nb.style.color = on > .5 ? 'var(--acc-edge)' : '#fff';
        e.style.boxShadow = on > .5 && off < .5 ? `0 0 ${(24 + 10 * Math.sin(t * 3)).toFixed(0)}px -8px rgba(255,122,198,.5)` : 'none';
        const sb = e.querySelector('.sb'); if (sb) sb.style.opacity = P(t, tCalm - .2, .5);
        if (i < 2) $('ar' + i).style.opacity = P(t, tOrder + .3 + i * .25, .4);
      });
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Say what hurts before you pick a new database.');
};

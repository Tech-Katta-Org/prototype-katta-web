SCENES['s02-storing'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tSnow = C('Snowflake'), t64 = C('sixty-four'), tTop = C('top forty-two'), tTs = C('timestamp'), tMs = C('milliseconds since'),
    tBig = C('So a bigger'), tLater = C('later message'), tSort = C('sorting by ID');
  const tStored = C('Messages are stored'), tKey = C('The partition key'), tBucket = C('plus a bucket'), tTen = C('about ten days'),
    tSmall = C('keeps each partition small'), tYears = C('lives for years'), tInside = C('Inside a partition'), tCopy = C('copied to three nodes'), tOpen = C('Opening a channel'), tNewest = C('the newest');

  // ============================================================ A: the Snowflake ID, then two messages in order
  {
    const tIn = 2.25, tOut = tStored - .3;
    const W = 1640, H = 760, BX = 70, BW = 1500, cw = BW / 64;
    let cells = '';
    for (let i = 0; i < 64; i++) cells += `<div class="b" style="position:absolute;left:${BX + i * cw}px;top:200px;width:${cw - 4}px;height:88px;border-radius:6px"></div>`;
    const tsW = 42 * cw;
    const html = `<div id="hd" style="position:absolute;left:70px;top:50px;display:flex;align-items:baseline;gap:26px"><span style="font:600 64px/1 var(--sans);letter-spacing:-.03em">a Snowflake ID</span><span id="b64" style="font:500 36px/1 var(--mono);color:var(--ink-3)">64 bits</span></div>
      ${cells}
      <div id="brTs" style="position:absolute;left:${BX}px;top:306px;width:${tsW - 4}px;height:18px;border:3px solid var(--acc);border-top:none;border-radius:0 0 10px 10px"></div>
      <div id="lTs" style="position:absolute;left:${BX}px;top:340px;width:${tsW}px;text-align:center"><div style="font:600 44px/1 var(--sans);color:var(--acc-edge)">timestamp · top 42 bits</div><div id="lMs" style="font:500 32px/1.2 var(--mono);color:var(--ink-2);margin-top:14px">ms since the start of 2015</div></div>
      <div id="lRest" style="position:absolute;left:${BX + tsW}px;top:340px;width:${BW - tsW}px;text-align:center;font:500 30px/1.25 var(--mono);color:var(--ink-3)">worker, process,<br>counter</div>
      <div id="rows" style="position:absolute;left:70px;top:480px;width:1500px;height:250px"></div>`;
    const card = S.mk(html, `left:140px;top:160px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, d: .9 });
    const $ = id => card.querySelector('#' + id), bs = [...card.querySelectorAll('.b')];
    const rows = $('rows');
    const mkRow = (name, time) => { const e = document.createElement('div'); e.style.cssText = 'position:absolute;left:0;width:860px;height:96px;border-radius:22px;background:var(--sunken);display:flex;align-items:center;gap:28px;padding:0 30px'; e.innerHTML = `<div style="width:58px;height:58px;border-radius:50%;background:rgba(255,122,198,.18);border:2px solid var(--acc);display:flex;align-items:center;justify-content:center;font:600 30px/1 var(--mono);color:var(--acc-edge)">${name}</div><div style="font:600 38px/1 var(--sans)">message ${name}</div><div style="margin-left:auto;font:500 34px/1 var(--mono);color:var(--ink-2)">${time}</div>`; rows.appendChild(e); return e; };
    const rA = mkRow('A', '10:00:01'), rB = mkRow('B', '10:00:05');
    const arr = document.createElement('div'); arr.style.cssText = 'position:absolute;left:920px;top:0;height:230px;display:flex;align-items:center;gap:26px';
    arr.innerHTML = `<svg width="40" height="220" viewBox="0 0 40 220"><defs>${K.arrowDefs('s2a', 'var(--acc)')}</defs><line x1="20" y1="8" x2="20" y2="200" stroke="var(--acc)" stroke-width="5" marker-end="url(#s2a)"/></svg><div><div style="font:600 44px/1.15 var(--sans);color:var(--acc-edge)">bigger ID = later</div><div id="srt" style="font:500 30px/1.3 var(--mono);color:var(--ink-2);margin-top:14px">sort by ID = sort by time</div></div>`;
    rows.appendChild(arr);
    S.each(t => {
      K.fx($('hd'), P(t, tSnow - .3, .5));
      $('b64').style.opacity = P(t, t64 - .2, .5);
      const fillK = clamp((t - (tTop - .2)) / 1.4), dimTop = lerp(1, .4, P(t, tBig - .3, .5));
      bs.forEach((b, i) => {
        const a = P(t, t64 - .3 + i * .012, .35);
        const lit = i < 42 && fillK * 42 > i;
        b.style.opacity = (a * dimTop).toFixed(3);
        b.style.background = lit ? 'var(--acc)' : i < 42 ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.07)';
        b.style.border = lit ? 'none' : '1px solid rgba(255,255,255,.18)';
      });
      $('brTs').style.opacity = P(t, tTs - .2, .4) * dimTop;
      K.fx($('lTs'), P(t, tTs - .2, .5), 14); $('lTs').style.opacity *= dimTop;
      $('lMs').style.opacity = P(t, tMs - .2, .5);
      $('lRest').style.opacity = P(t, tTs + .6, .5) * dimTop;
      // rows: B arrives above A, then they swap into ID order
      const ra = P(t, tBig - .3, .5), sw = P(t, tLater - .2, .8, ease.io3);
      rows.style.opacity = ra;
      rA.style.top = lerp(130, 0, sw) + 'px'; rB.style.top = lerp(0, 130, sw) + 'px';
      rA.style.transform = `translateX(${Math.sin(sw * Math.PI) * 40}px)`; rB.style.transform = `translateX(${-Math.sin(sw * Math.PI) * 40}px)`;
      K.fx(arr, P(t, tLater + .3, .5), 0, -20);
      $('srt').style.opacity = P(t, tSort - .2, .5);
    });
  }

  // ============================================================ B: partitions: (channel ID, bucket), 3 copies, read the newest
  {
    const tIn = tStored - .1;
    const W = 1640, H = 770;
    const LX = 230, LW = 1340, NB = 3, bw = LW / NB;
    const DOTS = [.03, .09, .14, .17, .25, .3, .4, .46, .5, .58, .64, .69, .72, .78, .81, .84, .87, .9, .92, .94, .96, .98];
    let dots = DOTS.map(d => `<circle class="d" cx="${LX + d * LW}" cy="250" r="11" fill="#ECE8F6"/>`).join('');
    let html = `<div id="hd" style="position:absolute;left:70px;top:46px;display:flex;align-items:center;gap:24px"><span style="font:600 58px/1 var(--sans);letter-spacing:-.03em">partition key</span><span id="eq" style="font:500 46px/1 var(--mono);color:var(--acc-edge)">= (channel ID, bucket)</span></div>
      <div id="chl" style="position:absolute;left:70px;top:150px;font:500 30px/1 var(--mono);color:var(--ink-3)">channel 42, oldest → newest</div>
      <div id="yrs" style="position:absolute;left:70px;top:226px;font:600 44px/1 var(--mono);color:var(--ink-3)">···</div>
      <svg width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible"><defs>${K.arrowDefs('s2b', 'var(--acc)')}</defs>
        <line id="tl" x1="${LX - 20}" y1="250" x2="${LX + LW + 20}" y2="250" stroke="rgba(255,255,255,.35)" stroke-width="3"/>${dots}
        <g id="cp"></g><g id="rd"><line pathLength="1" x1="${W - 90}" y1="196" x2="${LX + LW - 30}" y2="236" stroke="var(--acc)" stroke-width="5" marker-end="url(#s2b)"/></g></svg>`;
    for (let i = 0; i < NB; i++) html += `<div id="bk${i}" style="position:absolute;left:${LX + i * bw + 8}px;top:290px;width:${bw - 16}px;height:140px;border-radius:22px;background:var(--sunken);border:2px solid rgba(255,255,255,.2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px"><div class="bt" style="font:600 40px/1 var(--sans)">bucket ${i + 1}</div><div class="bs" style="font:500 30px/1 var(--mono);color:var(--ink-3)">about 10 days</div></div>`;
    html += `<div id="small" style="position:absolute;left:${LX + 2 * bw + 8}px;top:450px;width:${bw - 16}px;text-align:center">${K.chip('small, even after years', 'acc')}</div>`;
    for (let i = 0; i < 6; i++) html += `<div id="nd${i}" style="position:absolute;left:${110 + i * 245}px;top:610px;width:210px;height:100px;border-radius:22px;background:var(--sunken);border:2px solid rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center;font:600 38px/1 var(--sans)">node ${i + 1}</div>`;
    html += `<div id="cpl" style="position:absolute;left:70px;top:520px;font:500 32px/1 var(--mono);color:var(--acc-edge)">3 copies</div>
      <div id="rdl" style="position:absolute;right:60px;top:128px;text-align:right">${K.chip('open channel 42: newest first', 'acc')}</div>`;
    const card = S.mk(html, `left:140px;top:150px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .9 });
    const $ = id => card.querySelector('#' + id), ds = [...card.querySelectorAll('.d')];
    const hot = $('bk2'), CN = [1, 3, 4];
    const cp = $('cp');
    CN.forEach(n => cp.insertAdjacentHTML('beforeend', `<line x1="${LX + 2.5 * bw}" y1="432" x2="${215 + n * 245}" y2="604" pathLength="1" stroke="var(--acc)" stroke-width="4" marker-end="url(#s2b)"/>`));
    const cls = [...cp.children], grow = (l, k) => { if (!l.E) l.E = ['x1', 'y1', 'x2', 'y2'].map(a => +l.getAttribute(a)); const E = l.E; l.setAttribute('x2', lerp(E[0], E[2], k)); l.setAttribute('y2', lerp(E[1], E[3], k)); l.style.opacity = k > .03 ? 1 : 0; };
    S.each(t => {
      K.fx($('hd'), P(t, tStored - .1, .5)); $('eq').style.opacity = P(t, tKey - .2, .5);
      $('chl').style.opacity = P(t, tStored + .2, .5); $('tl').style.opacity = P(t, tStored + .2, .5);
      ds.forEach((d, i) => d.style.opacity = P(t, tStored + .3 + i * .05, .3) * (i >= 15 && t > tOpen ? .6 + .4 * Math.sin((t - tOpen) * 6 - i) : 1));
      $('yrs').style.opacity = P(t, tYears - .3, .5);
      for (let i = 0; i < NB; i++) { const e = $('bk' + i); K.fx(e, P(t, tBucket - .2 + i * .25, .5), 20); e.querySelector('.bs').style.opacity = P(t, tTen - .2, .5); }
      // the newest bucket becomes the partition (42, bucket 3)
      const h = P(t, tSmall - .3, .5);
      K.tint(hot, h > .01 ? 'acc' : 'mute', h);
      hot.querySelector('.bt').textContent = h > .5 ? 'partition (42, bucket 3)' : 'bucket 3';
      hot.querySelector('.bt').style.fontSize = h > .5 ? '36px' : '40px';
      hot.querySelector('.bs').textContent = t > tInside - .2 ? 'sorted by message ID' : 'about 10 days';
      hot.querySelector('.bs').style.color = t > tInside - .2 ? 'var(--acc-edge)' : 'var(--ink-3)';
      $('bk0').style.opacity *= lerp(1, .45, h); $('bk1').style.opacity *= lerp(1, .45, h);
      K.fx($('small'), P(t, tSmall + .2, .5) * (1 - P(t, tInside - .4, .4)), 12);
      // copies on three of six nodes
      for (let i = 0; i < 6; i++) { const e = $('nd' + i), a = P(t, tCopy - .9 + i * .06, .5); K.fx(e, a, 20); const on = CN.includes(i) ? P(t, tCopy + .4, .4) : 0; K.tint(e, on ? 'acc' : 'mute', on); }
      cls.forEach((l, i) => { const k = P(t, tCopy + .1 + i * .12, .5, ease.io2); grow(l, k); l.style.opacity *= lerp(1, .4, P(t, tOpen - .2, .5)); });
      $('cpl').style.opacity = P(t, tCopy + .3, .5) * lerp(1, .4, P(t, tOpen - .2, .5));
      const r = P(t, tOpen - .2, .6, ease.io2);
      grow($('rd').firstChild, r);
      K.fx($('rdl'), P(t, tNewest - .4, .5), 0, 20);
      hot.style.boxShadow = t > tOpen ? `0 0 ${(26 + 12 * Math.sin(t * 4)).toFixed(0)}px -6px rgba(255,122,198,.55)` : 'none';
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Name the partition key, and bound every partition.');
};

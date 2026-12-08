SCENES['s08-migration'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tCopy = C('Then came the copy'), tUsual = C('The usual plan'), tBoth = C('write new messages'), tMoment = C('a chosen moment'), tOlder = C('copy the older'), tSpark = C('Spark migrator'), t3m = C('three months');
  const tInstead = C('Instead'), tRust = C('Rust data-service library'), tMig = C('into a migrator'), tAfter = C('in an afternoon'), tToken = C('token range by'), tSQL = C('SQLite'), tResume = C('could resume'),
    tRate = C('three point two million'), t9 = C('nine days'), tStall = C('It stalled'), tPct = C('ninety-nine point'), tTomb = C('full of tombstones'), tTimed = C('timed out'), tCompact = C('Compacting that range'), tSecs = C('finish in seconds');
  const tCheck = C('To check it'), tShare = C('small share of reads'), tCompared = C('answers were compared'), tMay = C('In May'), tPrimary = C('became the primary');

  const grow = (l, k) => { if (!l.E) l.E = ['x1', 'y1', 'x2', 'y2'].map(a => +l.getAttribute(a)); const E = l.E; l.setAttribute('x2', lerp(E[0], E[2], k)); l.setAttribute('y2', lerp(E[1], E[3], k)); l.style.opacity = k > .03 ? 1 : 0; };

  // ============================================================ A: the usual plan, three months
  {
    const tIn = 2.25, tOut = tInstead - .3;
    const W = 1640, H = 760, AX = 70, AW = 1500, MX = 760, AY = 250;
    const html = `<div id="hd" style="position:absolute;left:70px;top:50px;font:600 58px/1 var(--sans);letter-spacing:-.03em">the usual plan</div>
      <svg width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible"><defs>${K.arrowDefs('s8g', 'rgba(255,255,255,.55)')}${K.arrowDefs('s8a', 'var(--acc)')}</defs>
        <line id="ax" x1="${AX}" y1="${AY}" x2="${AX + AW}" y2="${AY}" stroke="rgba(255,255,255,.35)" stroke-width="4" marker-end="url(#s8g)"/>
        <line id="mk" x1="${MX}" y1="${AY - 60}" x2="${MX}" y2="${AY + 60}" stroke="var(--acc)" stroke-width="5"/>
        <line id="b1" x1="${MX + 330}" y1="${AY + 30}" x2="${MX + 60}" y2="${AY + 200}" stroke="rgba(255,255,255,.55)" stroke-width="4" marker-end="url(#s8g)"/>
        <line id="b2" x1="${MX + 330}" y1="${AY + 30}" x2="${MX + 540}" y2="${AY + 200}" stroke="rgba(255,255,255,.55)" stroke-width="4" marker-end="url(#s8g)"/>
        <line id="sp" x1="${AX + 210}" y1="${AY + 30}" x2="${AX + 210}" y2="${AY + 200}" stroke="rgba(255,255,255,.55)" stroke-width="4" marker-end="url(#s8g)"/>
        <line id="sp2" x1="${AX + 430}" y1="${AY + 270}" x2="${MX - 150 - 8}" y2="${AY + 270}" stroke="rgba(255,255,255,.55)" stroke-width="4" stroke-dasharray="10 8" marker-end="url(#s8g)"/></svg>
      <div id="ml" style="position:absolute;left:${MX - 200}px;top:${AY - 120}px;width:400px;text-align:center;font:500 30px/1 var(--mono);color:var(--acc-edge)">a chosen moment</div>
      <div id="ol" style="position:absolute;left:${AX}px;top:${AY - 70}px;font:500 30px/1 var(--mono);color:var(--ink-3)">older messages</div>
      <div id="nl" style="position:absolute;left:${MX + 40}px;top:${AY - 70}px;font:500 30px/1 var(--mono);color:var(--ink-3)">new messages → written to both</div>
      ${K.box('sk', AX, AY + 210, 430, 120, 'Spark migrator', 'copies the older ones')}
      ${K.box('sc', MX - 150, AY + 210, 300, 120, 'ScyllaDB', '')}
      ${K.box('cs', MX + 390, AY + 210, 300, 120, 'Cassandra', '')}
      <div id="est" style="position:absolute;left:0;width:${W}px;top:${AY + 370}px;display:flex;justify-content:center;align-items:baseline;gap:30px"><span style="font:500 34px/1 var(--mono);color:var(--ink-3)">estimate</span><span style="font:600 100px/1 var(--sans);letter-spacing:-.04em;color:var(--alert)">3 months</span></div>`;
    const card = S.mk(html, `left:140px;top:150px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, d: .9 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      K.fx($('hd'), P(t, tUsual - .4, .5));
      grow($('ax'), P(t, tUsual - .1, .8, ease.io2));
      const mk = P(t, tMoment - .3, .4); $('mk').style.opacity = mk; $('ml').style.opacity = mk;
      $('nl').style.opacity = P(t, tBoth - .2, .5); $('ol').style.opacity = P(t, tOlder - .3, .5);
      K.fx($('cs'), P(t, tBoth + .3, .5), 20); K.fx($('sc'), P(t, tBoth + .5, .5), 20);
      grow($('b1'), P(t, C('to both') - .2, .5, ease.io2)); grow($('b2'), P(t, C('to both') - .1, .5, ease.io2));
      grow($('sp'), P(t, tOlder, .5, ease.io2));
      K.fx($('sk'), P(t, tSpark - .5, .5), 20);
      grow($('sp2'), P(t, tSpark + .2, .7, ease.io2)); $('sp2').style.strokeDashoffset = (-(t * 30) % 18).toFixed(1);
      const e = P(t, t3m - .3, .5); K.fx($('est'), e, 20, 0, .9);
    });
  }

  // ============================================================ B: the Rust migrator
  {
    const tIn = tInstead - .1, tOut = tCheck - .3;
    const W = 1640, H = 790, RX = 60, RW = 410, RH = 56, RG = 10, RY = i => 120 + i * (RH + RG), N = 8;
    const MX = 570, MY = 190, MW = 370, MH = 150, SX = 1260, SY = 190, LX = 570, LY = 420;
    let html = `<div id="hd" style="position:absolute;left:60px;top:40px;font:500 32px/1 var(--mono);color:var(--ink-3)">Cassandra · token ranges</div>
      <svg width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible"><defs>${K.arrowDefs('s8b', 'var(--acc)')}${K.arrowDefs('s8w', 'rgba(255,255,255,.55)')}</defs>
        <g id="ins"></g>
        <line id="out" x1="${MX + MW + 6}" y1="${MY + MH / 2}" x2="${SX - 8}" y2="${MY + MH / 2}" stroke="var(--acc)" stroke-width="6" marker-end="url(#s8b)"/>
        <line id="ck" x1="${MX + MW / 2}" y1="${MY + MH + 6}" x2="${MX + MW / 2}" y2="${LY - 8}" stroke="rgba(255,255,255,.55)" stroke-width="4" marker-end="url(#s8w)"/>
        <g id="pk"></g></svg>
      ${K.box('mg', MX, MY, MW, MH, 'Rust migrator', 'data-service library', 'border-color:var(--acc)')}
      <div id="af" style="position:absolute;left:${MX}px;top:${MY - 76}px;width:${MW}px;text-align:center">${K.chip('built in an afternoon', 'acc', 'font-size:28px')}</div>
      ${K.box('sc', SX, SY, 330, MH, 'ScyllaDB', 'the new cluster')}
      <div id="rt" style="position:absolute;left:${MX + MW}px;top:${MY + MH / 2 + 22}px;width:${SX - MX - MW}px;text-align:center;white-space:nowrap;font:600 28px/1.25 var(--mono);letter-spacing:-.02em;color:var(--acc-edge)">up to 3.2 million<br><span style="font-weight:500;font-size:28px;color:var(--ink-2)">messages a second</span></div>
      ${K.box('sq', LX, LY, MW, 130, 'SQLite file', 'finished ranges')}
      <div id="rs" style="position:absolute;left:${LX}px;top:${LY + 146}px">${K.chip('stopped? resume from here', 'mute')}</div>
      <div id="es" style="position:absolute;left:${SX}px;top:${LY - 10}px;width:330px;height:200px;border-radius:24px;background:var(--sunken);display:flex;flex-direction:column;justify-content:center;padding:0 30px;gap:12px"><div style="font:500 28px/1 var(--mono);color:var(--ink-3)">estimate</div><div style="display:flex;flex-direction:column;align-items:flex-start;gap:12px;white-space:nowrap"><span id="e3" style="font:600 44px/1 var(--sans);color:var(--ink-3);position:relative">3 months<span id="e3x" style="position:absolute;left:-4px;right:-4px;top:50%;height:4px;background:var(--alert);transform-origin:0 50%"></span></span><span id="e9" style="font:600 60px/1 var(--sans);color:var(--acc-edge)">9 days</span></div></div>
      <div id="pb" style="position:absolute;left:60px;top:650px;width:1520px">
        <div style="display:flex;justify-content:space-between;font:500 30px/1 var(--mono);color:var(--ink-3);margin-bottom:16px"><span>copied</span><span id="pct" style="color:#fff">0%</span></div>
        <div style="height:34px;border-radius:17px;background:rgba(255,255,255,.08);overflow:hidden"><div id="bar" style="height:100%;width:0;border-radius:17px;background:var(--acc)"></div></div></div>`;
    for (let i = 0; i < N; i++) html += `<div class="tr" style="position:absolute;left:${RX}px;top:${RY(i)}px;width:${RW}px;height:${RH}px;border-radius:14px;background:var(--sunken);border:2px solid rgba(255,255,255,.2);display:flex;align-items:center;padding:0 18px;gap:12px;font:500 28px/1 var(--mono);color:var(--ink-2)"><span class="tl" style="flex:1;white-space:nowrap">token range ${i + 1}</span><span class="tk"></span></div>`;
    const card = S.mk(html, `left:140px;top:140px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, d: .9 });
    const $ = id => card.querySelector('#' + id), trs = [...card.querySelectorAll('.tr')];
    const ins = $('ins'), pkg = $('pk');
    for (let i = 0; i < N; i++) ins.insertAdjacentHTML('beforeend', `<line x1="${RX + RW + 6}" y1="${RY(i) + RH / 2}" x2="${MX - 8}" y2="${MY + 30 + i * 12}" stroke="var(--acc)" stroke-width="3"/>`);
    for (let i = 0; i < 4; i++) pkg.insertAdjacentHTML('beforeend', `<circle r="11" fill="var(--acc-edge)"/>`);
    const inl = [...ins.children], pks = [...pkg.children];
    // range i finishes at done[i]; the last one stalls until compaction
    const tRun = tToken - .2, tEnd7 = tStall - .4;
    const done = i => i < 7 ? lerp(tRun + 1.2, tEnd7, i / 6) : tSecs - .3;
    S.each(t => {
      K.fx($('hd'), P(t, tToken - .5, .5));
      K.fx($('mg'), P(t, tRust - .4, .5), 20); K.fx($('af'), P(t, tAfter - .3, .5), 14);
      trs.forEach((r, i) => {
        K.fx(r, P(t, tToken - .5 + i * .06, .4), 0, -20);
        const active = t > tRun && t < done(i) && (i < 7 || t < tStall - .2 || t > tCompact);
        const fin = t >= done(i);
        const stuck = i === 7 && t > tStall - .2 && t < tCompact + .2;
        const tomb = i === 7 && t > tTomb - .3;
        K.tint(r, fin ? 'ok' : stuck ? 'alert' : active ? 'acc' : 'mute', fin || stuck || active ? 1 : 0);
        r.querySelector('.tl').textContent = i === 7 && tomb && !fin ? 'range 8: tombstones' : i === 7 && fin ? 'range 8: compacted' : `token range ${i + 1}`;
        r.querySelector('.tk').innerHTML = fin ? K.icon('check', 30, 'var(--ok)', 2.6) : stuck && t > tTimed - .2 ? K.icon('cross', 30, 'var(--alert)', 2.6) : '';
        const l = inl[i]; l.style.opacity = active ? .9 : 0; l.setAttribute('stroke', stuck ? 'var(--alert)' : 'var(--acc)');
      });
      // packets: migrator to ScyllaDB while running
      const out = $('out'); grow(out, P(t, tToken, .6, ease.io2));
      pks.forEach((p, i) => { const ph = ((t - tToken) * 1.4 + i / 4) % 1, on = t > tToken + .5 && (t < tStall - .2 || (t > tCompact && t < tSecs + .5)); p.setAttribute('cx', lerp(MX + MW, SX, ph)); p.setAttribute('cy', MY + MH / 2); p.style.opacity = on ? Math.min(1, ph * 6, (1 - ph) * 6) : 0; });
      K.fx($('rt'), P(t, tRate - .3, .5), 14);
      // SQLite checkpoints
      K.fx($('sq'), P(t, tSQL - .4, .5), 20); grow($('ck'), P(t, tSQL - .2, .5, ease.io2));
      K.fx($('rs'), P(t, tResume - .3, .5), 0, -20);
      const ping = trs.some((_, i) => t > done(i) && t < done(i) + .35) && t > tSQL;
      K.tint($('sq'), 'ok', ping ? 1 : 0);
      // estimate: 3 months struck, 9 days
      K.fx($('es'), P(t, tInstead - .1, .5), 0, 30);
      $('e3x').style.transform = `scaleX(${P(t, t9 - .6, .5)})`;
      K.fx($('e9'), P(t, t9 - .2, .5), 0, -20, .8);
      // progress
      $('pb').style.opacity = P(t, tToken, .5);
      let f = 0;
      for (let i = 0; i < 8; i++) f += clamp((t - (i < 7 ? done(i) - 1.6 : tRun)) / (i < 7 ? 1.6 : (tEnd7 - tRun))) * (i < 7 ? 1 : .999999) / 8;
      f = t < tEnd7 ? Math.min(f, .999) : t < tSecs - .3 ? .999999 : 1;
      const pctStr = f >= 1 ? '100%' : f >= .999999 ? '99.9999%' : (f * 100).toFixed(1) + '%';
      $('pct').textContent = pctStr;
      const bar = $('bar'); bar.style.width = (f * 100) + '%';
      const st = t > tStall - .2 && t < tSecs - .3;
      bar.style.background = f >= 1 ? 'var(--ok)' : st ? 'var(--alert)' : 'var(--acc)';
      $('pct').style.color = f >= 1 ? 'var(--ok)' : st ? 'var(--alert)' : '#fff';
      $('pct').style.transform = st ? `translateX(${(Math.sin(t * 18) * 2).toFixed(1)}px)` : 'none';
    });
  }

  // ============================================================ C: compare reads, then switch
  {
    const tIn = tCheck - .1;
    const W = 1640, H = 720;
    const html = `<div id="hd" style="position:absolute;left:70px;top:50px;font:600 58px/1 var(--sans);letter-spacing:-.03em">check before you switch</div>
      <svg width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible"><defs>${K.arrowDefs('s8c', 'rgba(255,255,255,.55)')}${K.arrowDefs('s8d', 'var(--acc)')}</defs>
        <line id="l1" x1="330" y1="340" x2="482" y2="340" stroke="rgba(255,255,255,.55)" stroke-width="4" marker-end="url(#s8c)"/>
        <line id="l2" x1="890" y1="310" x2="1102" y2="230" stroke="rgba(255,255,255,.55)" stroke-width="4" marker-end="url(#s8c)"/>
        <line id="l3" x1="890" y1="370" x2="1102" y2="450" stroke="var(--acc)" stroke-width="4" stroke-dasharray="10 8" marker-end="url(#s8d)"/>
        <circle id="pa" r="11" fill="#fff"/><circle id="pb" r="11" fill="var(--acc-edge)"/></svg>
      ${K.box('api', 70, 280, 260, 120, 'API', 'reads')}
      ${K.box('ds', 490, 270, 400, 140, 'data service', '')}
      ${K.box('cs', 1110, 160, 420, 140, 'Cassandra', 'primary')}
      ${K.box('sc', 1110, 380, 420, 140, 'ScyllaDB', 'the copy')}
      <div id="ev" style="position:absolute;left:900px;top:190px;font:500 28px/1 var(--mono);color:var(--ink-3)">every read</div>
      <div id="sm" style="position:absolute;left:880px;top:470px;font:500 28px/1.2 var(--mono);color:var(--acc-edge)">a small share<br>goes to both</div>
      <div id="cmp" style="position:absolute;left:70px;top:470px">${K.chip(K.icon('check', 30, 'currentColor', 2.6) + 'answers compared: they match', 'ok', 'font-size:30px')}</div>
      <div id="may" style="position:absolute;left:0;width:${W}px;top:600px;text-align:center">${K.chip('May 2022: ScyllaDB becomes the primary', 'acc', 'font-size:36px')}</div>`;
    const card = S.mk(html, `left:140px;top:180px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .9 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      K.fx($('hd'), P(t, tCheck - .1, .5));
      K.fx($('api'), P(t, tCheck + .1, .5), 20); K.fx($('ds'), P(t, tCheck + .3, .5), 20); K.fx($('cs'), P(t, tCheck + .5, .5), 20); K.fx($('sc'), P(t, tCheck + .7, .5), 20);
      grow($('l1'), P(t, tCheck + .4, .4)); grow($('l2'), P(t, tCheck + .7, .4)); $('ev').style.opacity = P(t, tCheck + .9, .4);
      grow($('l3'), P(t, tShare - .3, .6, ease.io2)); $('l3').style.strokeDashoffset = (-(t * 30) % 18).toFixed(1);
      K.fx($('sm'), P(t, tShare, .5), 12);
      K.fx($('cmp'), P(t, tCompared - .3, .5), 16);
      K.tint($('ds'), 'ok', P(t, tCompared - .3, .4) * (1 - P(t, tMay - .4, .4)));
      const ph = ((t - tCheck) * .8) % 1;
      const L2 = $('l2'), L3 = $('l3');
      $('pa').setAttribute('cx', lerp(890, 1102, ph)); $('pa').setAttribute('cy', lerp(310, 230, ph)); $('pa').style.opacity = t > tCheck + 1.1 ? Math.min(1, ph * 6, (1 - ph) * 6) : 0;
      $('pb').setAttribute('cx', lerp(890, 1102, ph)); $('pb').setAttribute('cy', lerp(370, 450, ph)); $('pb').style.opacity = t > tShare + .3 ? Math.min(1, ph * 6, (1 - ph) * 6) * (ph * 1000 % 3 < 1.2 ? 1 : 1) : 0;
      // the switch
      const sw = P(t, tPrimary - .3, .6);
      K.tint($('sc'), 'acc', sw);
      $('sc').querySelector('.bs').textContent = sw > .5 ? 'primary from May 2022' : 'the copy';
      $('sc').querySelector('.bs').style.color = sw > .5 ? 'var(--acc-edge)' : 'var(--ink-3)';
      $('cs').style.opacity *= lerp(1, .45, sw);
      $('cs').querySelector('.bs').textContent = sw > .5 ? 'retired' : 'primary';
      K.fx($('may'), P(t, tMay - .2, .5), 20);
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Copy with checkpoints; compare before you switch.');
};

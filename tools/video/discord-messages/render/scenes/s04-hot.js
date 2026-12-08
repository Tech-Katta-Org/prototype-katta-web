SCENES['s04-hot'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tUneven = C('Channels are uneven'), tFew = C('a few friends'), tHundreds = C('hundreds of thousands'), tPing = C('After an at-everyone');
  const tThous = C('thousands of people'), tSame = C('the same partition'), tHot = C('a hot partition'), tFall = C('fall behind'), tQuorum = C('quorum'),
    tTwo = C('two must answer'), tQuiet = C('So a quiet channel'), tShare = C('share those busy nodes'), tWaits = C('waits too'), tMany = C('One busy channel');
  const tComp = C('Busy nodes also'), tGC = C('garbage collection'), tSpikes = C('latency spikes'), tRestart = C('restart a node');

  // ============================================================ A: two channels, uneven
  {
    const tIn = 2.25, tOut = tPing - .2;
    const W = 1640, H = 700;
    const mkDots = (n, cls) => { let s = ''; for (let i = 0; i < n; i++) s += `<circle class="${cls}" r="9" fill="#ECE8F6"/>`; return s; };
    const html = `<div id="hd" style="position:absolute;left:70px;top:50px;font:600 64px/1 var(--sans);letter-spacing:-.03em">Channels are uneven</div>
      <svg width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible">${mkDots(4, 'qa')}${mkDots(60, 'qb')}</svg>
      <div id="ca" style="position:absolute;left:110px;top:440px;width:620px;height:170px;border-radius:28px;background:var(--sunken);border:2px solid rgba(255,255,255,.22);display:flex;flex-direction:column;justify-content:center;padding:0 40px;gap:12px"><div style="font:600 46px/1 var(--sans)">a few friends</div><div style="font:500 30px/1 var(--mono);color:var(--ink-3)">quiet</div></div>
      <div id="cb" style="position:absolute;left:910px;top:440px;width:620px;height:170px;border-radius:28px;background:rgba(255,122,198,.12);border:2px solid var(--acc);display:flex;flex-direction:column;justify-content:center;padding:0 40px;gap:12px"><div style="font:600 42px/1.1 var(--sans)">hundreds of thousands<br>of members</div></div>`;
    const card = S.mk(html, `left:140px;top:170px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, d: .9 });
    const $ = id => card.querySelector('#' + id);
    const qa = [...card.querySelectorAll('.qa')], qb = [...card.querySelectorAll('.qb')];
    const stream = (els, cx, spread, t0, rate, t) => els.forEach((e, i) => {
      const n = els.length, ph = ((t - t0) * rate / n + i / n) % 1, born = t0 + (i / n) * .6 * (n / rate) * .3;
      e.setAttribute('cx', (cx + (K.hash(i + 5) - .5) * spread).toFixed(1)); e.setAttribute('cy', lerp(150, 430, ph).toFixed(1));
      e.style.opacity = t > born && t > t0 ? Math.min(1, ph * 5, (1 - ph) * 5) : 0;
    });
    S.each(t => {
      K.fx($('hd'), P(t, tUneven - .3, .5));
      K.fx($('ca'), P(t, tFew - .3, .5), 30); K.fx($('cb'), P(t, tHundreds - .3, .5), 30);
      stream(qa, 420, 300, tFew, 1.2, t);
      stream(qb, 1220, 520, tHundreds, 14, t);
    });
  }

  // ============================================================ B: the hot partition and quorum
  {
    const tIn = tPing - .1, tOut = tComp - .3;
    const W = 1640, H = 790;
    const NX = i => 50 + i * 262, NY = 470, NW = 250, NH = 130;
    const RX = i => 230 + i * 178;
    let html = `<div id="hd" style="position:absolute;left:70px;top:44px;display:flex;align-items:center;gap:26px"><span style="font:600 50px/1 var(--sans);letter-spacing:-.03em">thousands open channel 42 at once</span><span id="hp">${K.chip('a hot partition', 'alert', 'font-size:34px')}</span></div>
      <svg width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible"><defs>${K.arrowDefs('s4a', 'var(--alert)')}${K.arrowDefs('s4b', 'var(--acc)')}</defs><g id="hl"></g><g id="ql"></g></svg>`;
    for (let i = 0; i < 7; i++) html += `<div class="rq" style="position:absolute;left:${RX(i)}px;top:150px;width:160px;height:64px;border-radius:14px;border:2px solid rgba(255,255,255,.25);background:var(--sunken);display:flex;align-items:center;justify-content:center;font:500 30px/1 var(--mono);color:var(--ink-2)">read 42</div>`;
    for (let i = 0; i < 6; i++) html += `<div id="n${i}" style="position:absolute;left:${NX(i)}px;top:${NY}px;width:${NW}px;height:${NH}px;border-radius:22px;background:var(--sunken);border:2px solid rgba(255,255,255,.2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px"><div style="font:600 38px/1 var(--sans)">node ${i + 1}</div><div class="ns" style="font:500 28px/1 var(--mono);letter-spacing:-.05em;height:28px;white-space:nowrap"></div></div>`;
    html += `<div id="q7" style="position:absolute;left:1270px;top:250px;width:320px;height:120px;border-radius:22px;background:rgba(255,122,198,.14);border:2px solid var(--acc);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px"><div style="font:600 36px/1 var(--sans)">read channel 7</div><div style="font:500 28px/1 var(--mono);color:var(--acc-edge)">quiet</div></div>
      <div id="qr" style="position:absolute;left:70px;top:650px">${K.chip('quorum: 3 copies, 2 must answer', 'acc', 'font-size:32px')}</div>
      <div id="wt" style="position:absolute;right:60px;top:650px">${K.chip(K.icon('clock', 32, 'currentColor', 2) + 'channel 7 waits too', 'alert', 'font-size:32px')}</div>
      <div id="mn" style="position:absolute;left:0;width:${W}px;top:${NY + NH + 26}px;text-align:center;font:500 30px/1 var(--mono);color:var(--alert)">channel 42's partition: nodes 2, 3 and 4</div>`;
    const card = S.mk(html, `left:140px;top:140px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, d: .9 });
    const $ = id => card.querySelector('#' + id), rqs = [...card.querySelectorAll('.rq')];
    const HOT = [1, 2, 3], Q7 = [2, 3, 5];
    const hl = $('hl'), ql = $('ql');
    HOT.forEach(n => hl.insertAdjacentHTML('beforeend', `<line x1="${RX(3) + 80}" y1="216" x2="${NX(n) + NW / 2}" y2="${NY - 6}" stroke="var(--alert)" stroke-width="4" marker-end="url(#s4a)"/>`));
    Q7.forEach(n => ql.insertAdjacentHTML('beforeend', `<line x1="1430" y1="372" x2="${NX(n) + NW / 2 + (n === 5 ? 0 : 40)}" y2="${NY - 6}" stroke="var(--acc)" stroke-width="4" stroke-dasharray="10 9" marker-end="url(#s4b)"/>`));
    const grow = (l, k) => { if (!l.E) l.E = ['x1', 'y1', 'x2', 'y2'].map(a => +l.getAttribute(a)); const E = l.E; l.setAttribute('x2', lerp(E[0], E[2], k)); l.setAttribute('y2', lerp(E[1], E[3], k)); l.style.opacity = k > .03 ? 1 : 0; };
    S.each(t => {
      K.fx($('hd'), P(t, tPing - .1, .5));
      K.fx($('hp'), P(t, tHot - .3, .5), 0, -20, .85);
      rqs.forEach((r, i) => { K.fx(r, P(t, tThous - .3 + i * .1, .4), -20); r.style.borderColor = t > tSame - .3 ? 'rgba(255,138,138,.6)' : 'rgba(255,255,255,.25)'; r.style.transform += ` translateY(${(Math.sin(t * 5 + i) * 3).toFixed(1)}px)`; });
      [...hl.children].forEach((l, i) => grow(l, P(t, tSame - .3 + i * .1, .6, ease.io2)));
      for (let i = 0; i < 6; i++) {
        const e = $('n' + i), a = P(t, tThous + .2 + i * .06, .5); K.fx(e, a, 20);
        const hot = HOT.includes(i) ? P(t, tFall - .3, .5) : 0;
        const ans = i === 5 ? P(t, tWaits - .6, .4) : 0;
        K.tint(e, hot > .01 ? 'alert' : ans > .01 ? 'ok' : 'mute', Math.max(hot, ans));
        const ns = e.querySelector('.ns');
        ns.textContent = hot > .5 ? 'falling behind' : ans > .5 ? 'answers fast' : '';
        ns.style.color = hot > .5 ? 'var(--alert)' : 'var(--ok)';
        if (hot > .5) e.style.transform += ` translateX(${(Math.sin(t * 22 + i) * 2.5).toFixed(1)}px)`;
      }
      $('mn').style.opacity = P(t, tFall - .1, .5) * (1 - P(t, tQuorum - .6, .3));
      K.fx($('qr'), P(t, tQuorum - .3, .5), 16);
      $('qr').firstChild.style.boxShadow = t > tTwo - .2 && t < tQuiet ? '0 0 0 4px rgba(255,122,198,.25)' : 'none';
      K.fx($('q7'), P(t, tQuiet - .3, .5), -20);
      [...ql.children].forEach((l, i) => { grow(l, P(t, tShare - .4 + i * .12, .6, ease.io2)); l.style.strokeDashoffset = (-(t * 30) % 19).toFixed(1); });
      K.fx($('wt'), P(t, tWaits - .25, .5), 0, 20);
      $('wt').firstChild.style.boxShadow = t > tMany - .3 ? `0 0 ${(20 + 10 * Math.sin(t * 4)).toFixed(0)}px -4px rgba(255,138,138,.5)` : 'none';
      $('wt').firstChild.lastChild.textContent = t > tMany - .3 ? 'one busy channel: slow reads for many' : 'channel 7 waits too';
    });
  }

  // ============================================================ C: compaction behind, GC pauses
  {
    const tIn = tComp - .1;
    const W = 1640, H = 700;
    const PTS = 120;
    let html = `<div id="c1" style="position:absolute;left:70px;top:60px;width:700px;height:580px;border-radius:26px;background:rgba(255,138,138,.08);border:2px solid var(--alert);padding:40px">
        <div style="font:600 50px/1.1 var(--sans);color:var(--alert)">compaction behind</div>
        <div style="font:500 30px/1.3 var(--mono);color:var(--ink-2);margin-top:14px">files pile up on busy nodes</div>
        <div id="pile" style="position:absolute;left:40px;right:40px;bottom:40px;height:300px"></div></div>
      <div id="c2" style="position:absolute;left:850px;top:60px;width:720px;height:580px;border-radius:26px;background:rgba(255,138,138,.08);border:2px solid var(--alert);padding:40px">
        <div style="font:600 46px/1.1 var(--sans);color:var(--alert);white-space:nowrap">GC pause → restart by hand</div>
        <div style="font:500 30px/1.3 var(--mono);color:var(--ink-2);margin-top:14px">latency, over time</div>
        <svg width="640" height="260" style="position:absolute;left:40px;bottom:120px;overflow:visible"><line x1="0" y1="250" x2="640" y2="250" stroke="rgba(255,255,255,.25)" stroke-width="2"/><polyline id="lat" fill="none" stroke="var(--alert)" stroke-width="4" stroke-linejoin="round"/></svg>
        <div id="rs" style="position:absolute;left:40px;bottom:36px">${K.chip(K.icon('repeat', 30, 'currentColor', 2) + 'restart a node by hand', 'alert')}</div></div>`;
    const card = S.mk(html, `left:140px;top:180px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .9 });
    const $ = id => card.querySelector('#' + id), pile = $('pile');
    const files = [];
    for (let i = 0; i < 12; i++) { const f = document.createElement('div'); f.style.cssText = `position:absolute;left:${(i % 6) * 104}px;bottom:${Math.floor(i / 6) * 150}px;width:90px;height:130px;border-radius:14px;background:var(--sunken);border:2px solid rgba(255,138,138,.6);display:flex;align-items:center;justify-content:center;color:var(--alert)`; f.innerHTML = K.icon('file', 44, 'currentColor'); pile.appendChild(f); files.push(f); }
    const lat = $('lat');
    // schematic latency: flat with GC spikes (no numbers)
    const spike = x => { const c = [.22, .5, .78]; let v = 0; for (const s of c) v = Math.max(v, Math.exp(-Math.pow((x - s) / .018, 2))); return v; };
    S.each(t => {
      K.fx($('c1'), P(t, tComp - .2, .5), 30);
      files.forEach((f, i) => K.fx(f, P(t, tComp + .1 + i * .28, .35), -30));
      K.fx($('c2'), P(t, tGC - .4, .5), 30);
      const rev = clamp((t - (tGC - .2)) / 2.6);
      let pts = '';
      for (let j = 0; j <= PTS; j++) { const x = j / PTS; if (x > rev) break; const y = 220 - 12 * Math.sin(j * .9 + t * 3) * .3 - spike(x) * 200 * P(t, tSpikes - .6, .4); pts += `${(x * 640).toFixed(1)},${y.toFixed(1)} `; }
      lat.setAttribute('points', pts);
      K.fx($('rs'), P(t, tRestart - .3, .5), 16);
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Ask what happens when one key is far busier.');
};

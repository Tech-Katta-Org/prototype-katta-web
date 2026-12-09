SCENES['s03-tcp-udp'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const W = 1500, H = 640;
  // ================================================== A: TCP resends, in order
  {
    const tIn = Math.max(2.4, C('On the internet') - .35), tOut = C('On top sits') - .2;
    S.fig('nw-tcp', { in: tIn, out: tOut, w: 1560, cy: 500, od: .6,
      anchors: [[C('On the internet') + .1, 0], [C('or arrive') - .1, 1], [C('It numbers') - .1, 2], [C('and anything missing') - .1, 3]] });
  }
  // ================================================== B: TLS seals it
  {
    const tIn = C('On top sits') - .1, tOut = C('But sometimes') - .2;
    const N = 5, PX = i => 330 + i * 210;
    let html = '';
    for (let i = 0; i < N; i++) html += `<div id="pk${i}" style="position:absolute;left:${PX(i)}px;top:300px;width:150px;height:110px;border-radius:22px;background:var(--sunken);border:2px solid rgba(255,255,255,.22);display:flex;align-items:center;justify-content:center;font:600 54px/1 var(--mono);color:#fff">${i + 1}</div>`;
    html += `<div id="seal" style="position:absolute;left:${PX(0) - 30}px;top:262px;width:${PX(4) - PX(0) + 210}px;height:186px;border-radius:40px;border:3px solid var(--lilac);background:rgba(201,139,255,.08);box-shadow:0 0 60px -10px rgba(201,139,255,.45)"></div>`;
    html += `<div id="lockw" style="position:absolute;left:${W / 2 - 90}px;top:60px;width:180px;height:200px">
      <svg width="180" height="200" viewBox="0 0 180 200" fill="none" stroke="#E8D2FF" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><g id="shackle"><path d="M52 92V66a38 38 0 0176 0v26"/></g><rect x="30" y="92" width="120" height="92" rx="20" fill="rgba(201,139,255,.22)"/><circle cx="90" cy="134" r="9" fill="#E8D2FF" stroke="none"/></svg></div>`;
    html += `<div id="tls" style="position:absolute;left:0;top:480px;width:${W}px;text-align:center">${K.pill('TLS: sealed, and from the right server', 'var(--lilac-edge)', 'rgba(201,139,255,.16)', 'font-size:38px;padding:12px 34px;border:1.5px solid rgba(201,139,255,.5)')}</div>`;
    html += `<div id="cert" style="position:absolute;left:0;top:556px;width:${W}px;display:flex;justify-content:center">${K.pill(K.icon('shield', 36, 'currentColor', 2) + ' certificate matches api.ubereats.example', 'var(--mint-edge)', 'rgba(61,220,151,.14)')}</div>`;
    html += `<div style="position:absolute;left:44px;top:36px">${K.pill('TCP · packets', 'var(--ink-2)', 'rgba(255,255,255,.07)')}</div>`;
    const card = S.mk(html, `left:210px;top:200px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const $ = id => card.querySelector('#' + id);
    const tSeal = C('which seals'), tProve = C('proves the phone'), tReal = C('the real Uber Eats');
    const seal = $('seal'), shackle = $('shackle'), tls = $('tls'), cert = $('cert'), lockw = $('lockw');
    S.each(t => {
      for (let i = 0; i < N; i++) { const a = P(t, tIn + .4 + i * .15, .6); const p = $('pk' + i); p.style.opacity = a; p.style.transform = `translateY(${(1 - a) * 24}px)`; }
      const k = P(t, tSeal, .8, ease.io3);
      lockw.style.opacity = P(t, tIn + .6, .6);
      shackle.setAttribute('transform', `translate(0 ${(-22 * (1 - k)).toFixed(2)})`);
      seal.style.opacity = k; seal.style.transform = `scale(${lerp(1.06, 1, k)})`;
      for (let i = 0; i < N; i++) $('pk' + i).style.borderColor = k > .5 ? 'rgba(201,139,255,.8)' : 'rgba(255,255,255,.22)';
      tls.style.opacity = P(t, tProve, .6); tls.style.transform = `translateY(${(1 - P(t, tProve, .6)) * 14}px)`;
      cert.style.opacity = P(t, tReal, .6); cert.style.transform = `translateY(${(1 - P(t, tReal, .6)) * 14}px)`;
    });
  }
  // ================================================== C: TCP waits, UDP plays on
  {
    const tIn = C('But sometimes') - .1, tOut = tipAt - .2;
    const t0 = C('In a voice call'), FR = 5, LOST = 6, tr = 6.7;
    const PW = 740, PH = 560, PXH = 300; // panel size, playhead x
    const mkPanel = (x, label, sub, col) => {
      let bars = ''; for (let k = 0; k < 26; k++) bars += `<div class="b" style="position:absolute;bottom:0;width:20px;border-radius:7px"></div>`;
      return `<div class="pn" style="position:absolute;left:${x}px;top:200px;width:${PW}px;height:${PH}px;background:var(--card);border-radius:30px;box-shadow:var(--shadow);border:1px solid rgba(237,234,245,.06)">
        <div style="position:absolute;left:34px;top:30px">${K.pill(label, col[0], col[1])}</div>
        <div class="stat" style="position:absolute;right:34px;top:34px;font:500 30px/1.2 var(--mono);color:var(--ink-3)"></div>
        <div class="wv" style="position:absolute;left:0;top:130px;width:${PW}px;height:230px;overflow:hidden"><div class="inner" style="position:absolute;left:0;top:0;width:${PW}px;height:230px">${bars}</div>
          <div style="position:absolute;left:${PXH - 1}px;top:-10px;width:3px;height:250px;background:rgba(255,255,255,.55);border-radius:2px"></div></div>
        <div class="big" style="position:absolute;left:34px;right:34px;top:394px;font:600 46px/1.15 var(--sans);letter-spacing:-.02em"></div>
        <div class="sm" style="position:absolute;left:34px;right:34px;top:468px;font:500 32px/1.3 var(--sans);color:var(--ink-2)"></div>
        ${sub}</div>`;
    };
    const wrap = S.mk(mkPanel(150, 'TCP', '', ['var(--lilac-edge)', 'rgba(201,139,255,.16)']) + mkPanel(1030, 'UDP', '', ['var(--sky-edge)', 'rgba(61,181,255,.16)']), 'left:0;top:0;width:1920px;height:1080px');
    const panels = [...wrap.querySelectorAll('.pn')];
    const heights = i => 36 + 150 * Math.abs(Math.sin(i * .9)) * (.55 + .45 * Math.sin(i * .37 + 1));
    const state = (mode, dt) => {
      const live = dt * FR; let head = live;
      if (mode === 'tcp') {
        if (live > LOST) { if (dt < tr) head = LOST; else { const r = clamp((dt - tr) / 1.6); const hStall = LOST; head = lerp(hStall, live, ease.io2(r)); } }
      }
      return { live, head };
    };
    const chipsU = [['no handshake', C('no handshake')], ['no resending', C('no resending')], ['no order', C('no order')]];
    const chipEls = chipsU.map(c => { const e = S.mk(K.pill(c[0], 'var(--sky-edge)', 'rgba(61,181,255,.14)'), '', wrap); e.style.left = '0'; return e; });
    chipEls.forEach((e, i) => { e.style.left = (1030 + 34 + i * 232 - (i === 0 ? 0 : 0)) + 'px'; e.style.top = '800px'; });
    chipEls[0].style.left = '1064px'; chipEls[1].style.left = '1064px'; chipEls[2].style.left = '1064px';
    chipEls.forEach((e, i) => { e.style.top = (806 + 0) + 'px'; e.style.left = (1064 + [0, 245, 495][i]) + 'px'; e.style.fontSize = '1px'; });
    S.rv(wrap, tIn, { panel: true, tilt: false, out: tOut, od: .6, d: .9, dy: 30, s: .98 });
    chipEls.forEach((e, i) => S.rv(e, chipsU[i][1] - .1, { out: tOut, od: .5, d: .5, dy: 14 }));
    panels.forEach((pn, pi) => {
      const mode = pi === 0 ? 'tcp' : 'udp';
      const bars = [...pn.querySelectorAll('.b')], stat = pn.querySelector('.stat'), big = pn.querySelector('.big'), sm = pn.querySelector('.sm');
      S.each(t => {
        const dt = t - t0, { live, head } = state(mode, dt);
        const base = Math.floor(head) - 9;
        bars.forEach((b, k) => {
          const i = base + k, x = PXH + (i - head) * 30 - 10;
          let h = heights(i), op = 1, bg = mode === 'tcp' ? '#E8D2FF' : '#BDE6FF', bd = 'none';
          if (i > live) { op = 0; }
          else if (i === LOST && (mode === 'udp' || dt < tr)) { h = 150; bg = 'transparent'; bd = '3px dashed var(--alert)'; op = 1; }
          else if (i > head) { bg = 'var(--warn)'; op = .55; }
          if (mode === 'tcp' && i === LOST && dt >= tr) { bg = 'var(--ok)'; }
          if (x < -30 || x > PW + 10) op = 0;
          b.style.left = x.toFixed(1) + 'px'; b.style.height = h.toFixed(1) + 'px'; b.style.opacity = op; b.style.background = bg; b.style.border = bd; b.style.boxSizing = 'border-box';
        });
        const lost = live >= LOST + .3;
        if (mode === 'tcp') {
          const stalled = dt > LOST / FR && dt < tr;
          stat.textContent = stalled ? 'frame 6 lost' : (dt >= tr ? 'frame 6 resent' : 'frame by frame');
          stat.style.color = stalled ? 'var(--alert)' : 'var(--ink-3)';
          big.textContent = stalled ? 'Frozen: waiting for frame 6' : dt >= tr ? 'Late, in a rush' : 'Playing';
          big.style.color = stalled ? 'var(--alert)' : '#fff';
          sm.textContent = stalled ? 'everything behind it waits' : dt >= tr ? 'the voice is seconds old' : '';
        } else {
          stat.textContent = lost ? 'frame 6 lost' : 'frame by frame';
          stat.style.color = lost ? 'var(--alert)' : 'var(--ink-3)';
          const tiny = t >= C('A lost packet') - .2;
          big.textContent = tiny ? 'A tiny gap, keeps playing' : 'Playing';
          sm.textContent = tiny ? 'a moment of silence, nothing waits' : '';
          big.style.color = tiny ? 'var(--ok)' : '#fff';
        }
        pn.style.opacity = 1;
      });
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'TCP for data. UDP only when fresh beats complete.');
};

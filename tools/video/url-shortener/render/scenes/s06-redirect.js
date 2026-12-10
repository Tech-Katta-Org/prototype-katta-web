SCENES['s06-redirect'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tStd = C('The HTTP standard');
  // ============================================================ A: the two lanes, 301 and 302, with Priya's two taps
  {
    const tIn = 2.1, tOut = tStd - .3;
    const t301 = C('A three oh one says'), tPerm = C('the move is permanent'), tRem = C('The browser may'), tNext = C('the next time'), tWo = C('without asking');
    const tTwice = C('Priya taps'), tW301 = C('With a three oh one'), tOnly = C('sees only the first'), tOne = C('One click counted'), tNoLonger = C('can no longer');
    const t302 = C('A three oh two is'), tAsks = C('The browser asks'), tBoth = C('so both taps'), tCounted = C('are counted');
    const W = 1720, H = 770, NX = [500, 930, 1330], Y = [270, 600];
    const node = (cls, x, y, icon, label, col, bg, w = 250) => `<div class="${cls}" style="position:absolute;left:${x - w / 2}px;top:${y - 52}px;width:${w}px;height:104px;border-radius:24px;background:${bg};border:2px solid ${col};display:flex;align-items:center;justify-content:center;gap:14px;font:600 34px/1 var(--sans);letter-spacing:-.02em">${icon}${label}</div>`;
    let lanes = '';
    [0, 1].forEach(l => {
      const y = Y[l];
      lanes += `<div class="lane" id="lane${l}">
        <div class="code" style="position:absolute;left:50px;top:${y - 62}px;font:600 84px/1 var(--mono);letter-spacing:-.04em">${l ? '302' : '301'}</div>
        <div class="kind" style="position:absolute;left:54px;top:${y + 34}px;font:500 30px/1 var(--mono);color:var(--ink-3)">${l ? 'temporary' : 'permanent'}</div>
        ${node('ph', NX[0], y, K.icon('phone', 40, 'var(--sky-edge)', 2), 'Priya', 'var(--sky)', 'rgba(61,181,255,.12)')}
        ${node('zt', NX[1], y, '', '<span style="font:600 36px/1 var(--mono)">zot.to</span>', 'var(--mint)', '#1F2B27')}
        ${node('zc', NX[2], y, '', '<span style="font:600 32px/1 var(--mono)">ubereats.example</span>', 'rgba(255,255,255,.22)', 'var(--sunken)', 270)}
        <div class="cnt" style="position:absolute;left:1510px;top:${y - 64}px;width:180px;text-align:center"><div style="font:500 28px/1 var(--mono);color:var(--ink-3)">counted</div><div class="cn" style="font:600 84px/1 var(--mono);margin-top:10px">0</div></div>
      </div>`;
    });
    const arcP0 = [NX[0] + 70, Y[0] + 52], arcC = [NX[1], Y[0] + 230], arcP2 = [NX[2] - 80, Y[0] + 52];
    const html = `
      <svg width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible">
        <defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="10" markerHeight="10" orient="auto"><path d="M0 0L10 5L0 10z" fill="rgba(255,255,255,.5)"/></marker></defs>
        ${[0, 1].map(l => `<g id="ln${l}"><line x1="${NX[0] + 125}" y1="${Y[l]}" x2="${NX[1] - 135}" y2="${Y[l]}" stroke="rgba(255,255,255,.4)" stroke-width="3" marker-end="url(#ah)"/><line x1="${NX[1] + 125}" y1="${Y[l]}" x2="${NX[2] - 145}" y2="${Y[l]}" stroke="rgba(255,255,255,.4)" stroke-width="3" marker-end="url(#ah)"/></g>`).join('')}
        <path id="arc" d="M${arcP0[0]} ${arcP0[1]} Q ${arcC[0]} ${arcC[1]} ${arcP2[0]} ${arcP2[1]}" fill="none" stroke="#FF8A8A" stroke-width="3.5" stroke-dasharray="10 10" stroke-linecap="round"/>
        <circle id="dot" r="14" fill="#fff"/><circle id="halo" r="28" fill="rgba(255,255,255,.18)"/>
      </svg>
      ${lanes}
      <div id="hd" style="position:absolute;left:50px;top:40px;display:flex;align-items:center;gap:18px;font:600 38px/1 var(--sans);letter-spacing:-.02em">${K.icon('phone', 40, 'var(--sky)', 2)}Priya taps <span style="font:500 36px/1 var(--mono);color:var(--sky-edge)">zot.to/pizza-friday</span> twice</div>
      <div id="mem" style="position:absolute;left:${NX[0] - 160}px;top:${Y[0] - 128}px;white-space:nowrap">${K.pill('browser remembers the 301', 'var(--sky-edge)', 'rgba(61,181,255,.14)', 'border:1.5px solid rgba(61,181,255,.5)')}</div>
      <div id="never" style="position:absolute;left:${NX[1] - 200}px;top:${Y[0] + 172}px;width:400px;text-align:center;font:500 30px/1 var(--mono);color:var(--alert)">zot.to never asked</div>
      <div id="nl" style="position:absolute;left:1470px;top:${Y[0] + 70}px;width:240px;text-align:center;font:500 28px/1.25 var(--mono);color:var(--alert)">can't change or expire it</div>`;
    const card = S.mk(html, `left:100px;top:135px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const $ = id => card.querySelector('#' + id);
    const lane = [$('lane0'), $('lane1')], ln = [$('ln0'), $('ln1')], arc = $('arc'), dot = $('dot'), halo = $('halo');
    const arcLen = arc.getTotalLength();
    arc.style.strokeDasharray = '10 10';
    const zt = lane.map(l => l.querySelector('.zt')), cn = lane.map(l => l.querySelector('.cn')), code = lane.map(l => l.querySelector('.code'));
    // the taps: [start, lane, via zot.to?]
    const taps = [[tW301 + .1, 0, true], [tOnly - .1, 0, false], [tAsks + .2, 1, true], [tBoth, 1, true]];
    const DUR = 1.15;
    const pos = (tap, u) => {
      const y = Y[tap[1]];
      if (!tap[2]) return K.bez(arcP0, arcC, arcP2, u);
      const xa = NX[0] + 125, xb = NX[2] - 145;
      return [lerp(xa, xb, u), y];
    };
    S.each(t => {
      // lanes: 302 appears when it is spoken; the lane not being spoken about rests
      const l2 = P(t, t302 - .3, .6, ease.o4), act0 = 1 - P(t, t302 - .3, .5);
      lane[0].style.opacity = lerp(.45, 1, act0); ln[0].style.opacity = lerp(.45, 1, act0);
      lane[1].style.opacity = l2; ln[1].style.opacity = l2; lane[1].style.transform = `translateY(${(1 - l2) * 30}px)`;
      code[0].style.color = P(t, t301 - .2, .4) > .5 && act0 > .5 ? 'var(--acc-edge)' : '#fff';
      code[1].style.color = l2 > .5 ? 'var(--acc-edge)' : '#fff';
      lane[0].querySelector('.kind').style.opacity = P(t, tPerm - .1, .5); lane[1].querySelector('.kind').style.opacity = P(t, C('is temporary') - .1, .5);
      $('mem').style.opacity = P(t, tRem - .2, .5) * lerp(.45, 1, act0); $('mem').style.transform = `translateY(${(1 - P(t, tRem - .2, .5)) * 14}px)`;
      // the bypass: the remembered 301 goes straight to ubereats.example
      const ad = P(t, tNext - .2, 1.2, ease.io2);
      arc.style.strokeDasharray = `${(arcLen * ad).toFixed(1)} 9999`; arc.style.opacity = (ad > .01 ? 1 : 0) * lerp(.45, 1, act0);
      if (ad >= 1) arc.style.strokeDasharray = '10 10';
      $('never').style.opacity = P(t, tWo - .2, .5) * lerp(.45, 1, act0);
      $('hd').style.opacity = P(t, tTwice - .2, .5);
      // the moving tap
      let on = false;
      for (const tp of taps) {
        const u = (t - tp[0]) / DUR;
        if (u >= 0 && u <= 1) { const p = pos(tp, ease.io2(u)); dot.setAttribute('cx', p[0]); dot.setAttribute('cy', p[1]); halo.setAttribute('cx', p[0]); halo.setAttribute('cy', p[1]); on = true; halo.setAttribute('fill', tp[2] ? 'rgba(61,220,151,.3)' : 'rgba(255,138,138,.35)'); }
      }
      dot.style.opacity = on ? 1 : 0; halo.style.opacity = on ? 1 : 0;
      // counts: a tap is counted when it passes zot.to (halfway along the straight path)
      const cnt = l => taps.filter(tp => tp[1] === l && tp[2] && t >= tp[0] + DUR * .5).length;
      cn[0].textContent = cnt(0); cn[1].textContent = cnt(1);
      [0, 1].forEach(l => {
        const hits = taps.filter(tp => tp[1] === l && tp[2]).map(tp => P(t, tp[0] + DUR * .5, .15) * (1 - P(t, tp[0] + DUR * .5 + .2, .5)));
        const h = Math.max(...hits); zt[l].style.boxShadow = `0 0 0 ${(h * 12).toFixed(1)}px rgba(61,220,151,${(h * .25).toFixed(3)})`;
      });
      const c1 = P(t, tOne - .2, .4); cn[0].style.color = c1 > .5 ? 'var(--alert)' : '#fff';
      const c2 = P(t, tCounted - .2, .4); cn[1].style.color = c2 > .5 ? 'var(--ok)' : '#fff';
      [0, 1].forEach(l => { const c = lane[l].querySelector('.cnt'); c.style.opacity = P(t, l ? tAsks : tW301, .5); });
      $('nl').style.opacity = P(t, tNoLonger - .2, .5) * lerp(.45, 1, act0);
    });
  }
  // ============================================================ B: the rule, and Uber Eats' choice
  {
    const tIn = tStd - .1;
    const t1 = C('a three oh one may'), t2 = C('but a three oh two'), tCtrl = C('That gives Uber Eats'), tEvery = C('for every link'), tTr = C('never cached'), tPr = C('cached for a minute');
    const rule = (id, code, txt, y, col, bg) => `<div id="${id}" style="position:absolute;left:56px;right:56px;top:${y}px;height:96px;border-radius:22px;background:var(--sunken);display:flex;align-items:center;gap:30px;padding:0 30px"><span style="font:600 50px/1 var(--mono);padding:10px 20px;border-radius:16px;background:${bg};color:${col}">${code}</span><span style="font:600 42px/1 var(--sans);letter-spacing:-.02em">${txt}</span></div>`;
    const ch = (id, icon, who, hdr, note, y) => `<div id="${id}" style="position:absolute;left:56px;right:56px;top:${y}px;height:96px;display:flex;align-items:center;gap:26px"><span style="display:flex;align-items:center;gap:14px;width:300px;font:600 38px/1 var(--sans);letter-spacing:-.02em">${K.icon(icon, 40, 'var(--ink-3)', 2)}${who}</span><span class="hv" style="font:500 36px/1 var(--mono);padding:18px 26px;border-radius:18px;background:rgba(61,220,151,.12);border:2px solid rgba(61,220,151,.5);color:var(--mint-edge)">${hdr}</span><span style="font:500 30px/1 var(--mono);color:var(--ink-3)">${note}</span></div>`;
    const html = `<div style="position:absolute;left:58px;top:44px;font:600 30px/1 var(--mono);letter-spacing:.12em;color:var(--ink-3)">THE HTTP STANDARD</div>
      ${rule('r1', '301', 'may be cached by default', 100, 'var(--alert)', 'var(--alert-soft)')}
      ${rule('r2', '302', 'cached only when the response says so', 214, 'var(--mint-edge)', 'rgba(61,220,151,.14)')}
      <div id="dv" style="position:absolute;left:56px;right:56px;top:350px;height:2px;background:rgba(255,255,255,.1)"></div>
      <div id="ev" style="position:absolute;left:58px;top:384px;font:600 52px/1 var(--sans);letter-spacing:-.03em">Uber Eats: <span style="font-family:var(--mono);color:var(--acc-edge)">302</span> for every link</div>
      ${ch('c1', 'lock', 'tracking link', 'Cache-Control: private, no-store', 'never cached', 480)}
      ${ch('c2', 'bell', 'promo link', 'Cache-Control: max-age=0, s-maxage=60', 'CDN: 60 s', 590)}`;
    const card = S.mk(html, 'left:160px;top:160px;width:1600px;height:730px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .9 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      const dim = lerp(1, .5, P(t, tCtrl - .2, .5));
      [[$('r1'), t1], [$('r2'), t2]].forEach(([e, t0]) => { const a = P(t, t0 - .25, .5, ease.o4); e.style.opacity = a * dim; e.style.transform = `translateX(${(1 - a) * 30}px)`; });
      $('dv').style.opacity = P(t, tCtrl - .2, .5);
      const ev = P(t, tEvery - .9, .5, ease.o4); $('ev').style.opacity = ev; $('ev').style.transform = `translateY(${(1 - ev) * 20}px)`;
      [[$('c1'), tTr], [$('c2'), tPr]].forEach(([e, t0], i) => {
        const a = P(t, t0 - .3, .5, ease.o4); e.style.opacity = a * (i === 0 ? lerp(1, .55, P(t, tPr - .3, .4)) : 1); e.style.transform = `translateX(${(1 - a) * 30}px)`;
      });
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Choose 302:<br>counts, expiry, control.');
};

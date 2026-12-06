SCENES['s07-load-balancing'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tLB = C('A load balancer decides'), t4 = C('A layer four'), t7 = C('A layer seven'), tAlg = C('To pick a server');
  // ================================================== A: one big server, then many
  {
    const tIn = Math.max(2.4, C('One big server') - .2), tOut = tLB - .35;
    const tFail = C('when it fails'), tStop = C('everything stops'), tMany = C('So we run many servers');
    let g1 = `<div id="big" style="position:absolute;left:0;top:70px;width:1500px;text-align:center;color:var(--lilac-edge)">${K.icon('server', 230, 'currentColor', 1.5)}</div>
      <div id="bl" style="position:absolute;left:0;top:330px;width:1500px;text-align:center;font:600 52px/1 var(--sans);letter-spacing:-.03em">One big server</div>
      <div id="dn" style="position:absolute;left:0;top:420px;width:1500px;text-align:center">${K.pill('DOWN', 'var(--alert)', 'rgba(255,138,138,.14)', 'font-size:44px;padding:10px 40px;letter-spacing:.14em')}</div>
      <div id="stop" style="position:absolute;left:0;top:522px;width:1500px;text-align:center;font:600 64px/1 var(--sans);letter-spacing:-.04em;color:var(--alert)">Everything stops</div>`;
    let g2 = '';
    for (let i = 0; i < 4; i++) g2 += `<div class="sv" style="position:absolute;left:${1500 / 2 + (i - 1.5) * 310 - 100}px;top:130px;width:200px;text-align:center;color:var(--lilac-edge)">${K.icon('server', 120, 'currentColor', 1.6)}<div style="font:500 30px/1 var(--mono);color:var(--ink-2);margin-top:14px">server ${i + 1}</div></div>`;
    g2 += `<div class="ml" style="position:absolute;left:0;top:380px;width:1500px;text-align:center;font:600 64px/1 var(--sans);letter-spacing:-.04em">Many servers</div>
      <div class="ml2" style="position:absolute;left:0;top:468px;width:1500px;text-align:center;font:500 36px/1 var(--mono);color:var(--ink-3)">one can fail, the others keep serving</div>`;
    const card = S.mk(`<div id="g1">${g1}</div><div id="g2">${g2}</div>`, 'left:210px;top:240px;width:1500px;height:600px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const $ = s => card.querySelector(s), svs = [...card.querySelectorAll('.sv')];
    S.each(t => {
      const m = P(t, tMany, .6), f = P(t, tFail, .4);
      $('#g1').style.opacity = 1 - m; $('#g1').style.transform = `scale(${1 - .06 * m})`;
      $('#g2').style.opacity = m;
      $('#big').style.color = f > .5 ? 'var(--alert)' : 'var(--lilac-edge)';
      $('#dn').style.opacity = f; $('#dn').style.transform = `scale(${lerp(1.3, 1, ease.o4(f))})`;
      $('#stop').style.opacity = P(t, tStop - .05, .5); $('#stop').style.transform = `translateY(${(1 - P(t, tStop - .05, .5)) * 16}px)`;
      svs.forEach((e, i) => { const a = P(t, tMany + .1 + i * .18, .5, ease.o4); e.style.opacity = a; e.style.transform = `translateY(${(1 - a) * 26}px)`; });
      card.querySelector('.ml').style.opacity = P(t, tMany + .6, .5); card.querySelector('.ml2').style.opacity = P(t, tMany + 1.0, .5);
    });
  }
  // ================================================== B: load balancer with health checks
  S.fig('nw-dedicated', { in: tLB - .2, out: t4 - .3, w: 1560, cy: 540, od: .6,
    anchors: [[tLB - .1, 0], [C('Behind it') - .2, 1], [C('which servers are healthy') - .4, 2], [C('and spreads traffic') + .2, 3]] });
  // ================================================== C: layer 4
  S.fig('nw-lb-conn', { in: t4 - .2, out: t7 - .3, w: 1560, cy: 540, od: .6,
    anchors: [[t4 - .1, 0], [C('and passes everything') - .2, 1], [C('That suits long chat') - .2, 2], [C('That suits long chat') + 1.8, 3]] });
  // ================================================== D: layer 7
  S.fig('nw-lb-request', { in: t7 - .2, out: tAlg - .3, w: 1560, cy: 540, od: .6,
    anchors: [[t7 - .1, 0], [C('so it can send') - .3, 1], [C('That suits the public') - .5, 2], [C('That suits the public') + 1.8, 3]] });
  // ================================================== E: round robin, least busy, hash
  S.fig('lb-algos', { in: tAlg - .2, out: tipAt - .3, w: 1500, cy: 490, od: .6,
    map: t => Math.max(0, t - (tAlg - .2)) % 9.8 });
  // ================================================== tip
  S.dimMain(tipAt);
  S.tip(tipAt, 'Load balancer + health checks<br>in front of identical servers.<br>Say which layer, and why.');
};

SCENES['s08-regions'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tIn = C('A call inside a region');

  // ================================================== A: three regions, each with its own Redis
  {
    const tOwn = C('Each region runs its own');
    const R = [['Virginia', 'for the US', 250, 250, C('Virginia for the US')], ['Frankfurt', 'for Europe', 700, 170, C('Frankfurt for Europe')], ['Mumbai', 'for Asia', 1110, 300, C('Mumbai for Asia')]];
    let g = '';
    R.forEach(([n, s, x, y], i) => g += `<div class="rg" style="position:absolute;left:${x - 160}px;top:${y - 40}px;width:320px;text-align:center">
      <div style="width:80px;height:80px;margin:0 auto 14px;border-radius:50%;background:rgba(255,162,77,.16);border:2px solid var(--peach);display:flex;align-items:center;justify-content:center;color:var(--peach-edge)">${K.icon('pin', 44)}</div>
      <div style="font:600 40px/1 var(--sans)">${n}</div><div style="font:500 28px/1.3 var(--mono);color:var(--ink-3);margin-top:6px">${s}</div>
      <div class="own" style="display:flex;justify-content:center;gap:12px;margin-top:18px">${K.pill('API', 'var(--ink-2)', 'rgba(255,255,255,.08)')}${K.pill('Redis', 'var(--peach-edge)', 'rgba(255,162,77,.16)')}</div></div>`);
    const card = S.mk(`
      <div style="position:absolute;inset:0;border-radius:28px;background:radial-gradient(rgba(237,234,245,.12) 1.6px, transparent 2px) 0 0/34px 34px"></div>
      <div style="position:absolute;left:70px;top:46px;font:600 52px/1 var(--sans);letter-spacing:-.03em">Uber Eats' three regions</div>${g}`,
      'left:260px;top:210px;width:1400px;height:620px', S.main, 'card');
    S.rv(card, 1.0, { tilt: true, out: tIn - .3, od: .5, d: .8 });
    const rg = [...card.querySelectorAll('.rg')], own = [...card.querySelectorAll('.own')];
    S.each(t => {
      rg.forEach((e, i) => { const a = P(t, R[i][4] - .1, .5); e.style.opacity = a; e.style.transform = `translateY(${(1 - a) * 24}px)`; });
      own.forEach((e, i) => e.style.opacity = P(t, tOwn + .3 + i * .25, .4));
    });
  }

  // ================================================== B: inside a region vs across the Atlantic; publish a change (the article's figure)
  S.fig('redis-regions', { in: tIn - .2, out: tipAt - .3, maxW: 1640, cy: 525, od: .5,
    map: K.steps([[tIn - .2, 1], [C('The same call from Frankfurt') - .2, 2], [C('So a cache lives') - .2, 1], [C('When a change must reach') - .2, 3]]) });

  S.dimMain(tipAt);
  S.tip(tipAt, 'Put Redis in each region,<br>next to the servers<br>that read it.');
};

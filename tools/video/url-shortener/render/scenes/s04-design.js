SCENES['s04-design'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tSep = C('The two services');
  // ============================================================ A: the whole design, driven step by step from the voice
  S.fig('us-flow', {
    in: 2.0, out: tSep - .3, maxW: 1660, cy: 525, od: .6,
    anchors: [[2.1, 0], [C('It picks a code') - .2, 0], [C('To open a link') - .2, 1], [C('It asks the cache') - .1, 1], [C('Then it answers') - .2, 2], [C('and drops a click') - .1, 3]],
  });
  // ============================================================ B: two services that grow differently
  {
    const tIn = tSep - .1, tFew = C('a few servers'), tMany = C('and many more');
    const sv = (i, x, y) => `<div class="s" data-i="${i}" style="position:absolute;left:${x}px;top:${y}px;width:96px;height:96px;border-radius:24px;background:rgba(255,255,255,.05);border:2px solid rgba(255,255,255,.14);display:flex;align-items:center;justify-content:center;color:var(--ink-2)">${K.icon('server', 52, 'currentColor', 1.7)}</div>`;
    let left = '', right = '';
    for (let i = 0; i < 3; i++) left += sv(i, 70 + i * 120, 250);
    for (let i = 0; i < 12; i++) right += sv(i, 680 + (i % 6) * 120, 250 + Math.floor(i / 6) * 120);
    const html = `
      <div style="position:absolute;left:70px;top:56px;font:600 50px/1 var(--sans);letter-spacing:-.03em">Links service</div>
      <div style="position:absolute;left:70px;top:124px;font:500 30px/1.2 var(--mono);color:var(--ink-3)">makes links · 1,200 / s</div>
      <div style="position:absolute;left:680px;top:56px;font:600 50px/1 var(--sans);letter-spacing:-.03em">Redirect service</div>
      <div style="position:absolute;left:680px;top:124px;font:500 30px/1.2 var(--mono);color:var(--ink-3)">answers opens · 350,000 / s</div>
      <div style="position:absolute;left:590px;top:60px;width:2px;height:520px;background:rgba(255,255,255,.1)"></div>
      <div id="L">${left}</div><div id="R">${right}</div>
      <div id="few" style="position:absolute;left:70px;top:540px;font:600 44px/1 var(--sans);letter-spacing:-.02em">a few</div>
      <div id="many" style="position:absolute;left:680px;top:540px;font:600 44px/1 var(--sans);letter-spacing:-.02em;color:var(--acc-edge)">many more</div>`;
    const card = S.mk(html, 'left:200px;top:190px;width:1520px;height:640px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .9 });
    const L = [...card.querySelector('#L').children], R = [...card.querySelector('#R').children], few = card.querySelector('#few'), many = card.querySelector('#many');
    S.each(t => {
      L.forEach((e, i) => { const a = i === 0 ? P(t, tIn + .3, .5) : P(t, tFew - .2 + i * .15, .45, ease.o4); e.style.opacity = a; e.style.transform = `scale(${lerp(.7, 1, a)})`; });
      R.forEach((e, i) => {
        const a = i === 0 ? P(t, tIn + .3, .5) : P(t, tMany - .2 + i * .09, .4, ease.o4); e.style.opacity = a; e.style.transform = `scale(${lerp(.7, 1, a)})`;
        const lit = P(t, tMany - .2, .5); e.style.borderColor = `rgba(61,220,151,${(.14 + .5 * lit).toFixed(3)})`; e.style.color = lit > .5 ? 'var(--mint-edge)' : 'var(--ink-2)';
      });
      const f = P(t, tFew - .1, .5); few.style.opacity = f; few.style.transform = `translateY(${(1 - f) * 16}px)`;
      const m = P(t, tMany + .3, .5); many.style.opacity = m; many.style.transform = `translateY(${(1 - m) * 16}px)`;
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Draw both paths.<br>Keep the read path short.');
};

SCENES['s03-path'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview'), tBoard = C('As each request crosses');

  // ================================================== A: the path, drawn as the requests travel (the article's figure)
  S.fig('hta-path', { in: C('Now Priya draws') - .2, out: tBoard - .3, maxW: 1640, cy: 530, od: .6,
    map: K.steps([[C('The first one starts') - .2, 0], [C('The second is a status change') - .2, 1], [C("Then Sofia's phone asks") - .2, 2], [C('and answers with both') - .2, 3]]) });

  // ================================================== B: Priya's board: the calls and their fields
  const calls = [
    ['POST', '/riders/<b id="me">me</b>/location', '{lat, lng, at}', "Leo's phone, every 4 s"],
    ['POST', '/orders/9101/status', '{status, from_version}', 'restaurant or Leo'],
    ['GET', '/orders/9101/track', '→ {status, version, rider}', "Sofia's phone"],
  ];
  const card = S.mk(`
    <div style="font:500 28px/1 var(--mono);color:var(--ink-3);display:flex;align-items:center;gap:14px">${K.icon('doc', 34, 'var(--mint-edge)')}PRIYA'S BOARD</div>
    ${calls.map(([m, p, f, who]) => `<div class="cl" style="margin-top:30px;display:flex;align-items:baseline;gap:26px;white-space:nowrap">
      <span style="width:110px;font:600 40px/1 var(--mono);color:var(--mint-edge)">${m}</span><span style="font:500 40px/1 var(--mono)">${p}</span>
      <span class="fd" style="font:500 32px/1 var(--mono);color:var(--ink-2)">${f}</span><span style="margin-left:auto;font:500 28px/1 var(--mono);color:var(--ink-3)">${who}</span></div>`).join('')}
    <div style="display:flex;gap:22px;margin-top:46px">
      <span id="api">${K.pill('the API', 'var(--mint-edge)', 'rgba(61,220,151,.16)', 'font-size:28px;padding:10px 22px;white-space:nowrap')}</span>
      <span id="dm">${K.pill('the data model', 'var(--mint-edge)', 'rgba(61,220,151,.16)', 'font-size:28px;padding:10px 22px;white-space:nowrap')}</span>
      <span id="tok" style="margin-left:auto">${K.pill(K.icon('lock', 30, 'currentColor') + 'rider from the login', 'var(--ink)', 'rgba(255,255,255,.07)', 'font-size:28px;padding:10px 22px;white-space:nowrap')}</span>
      <span id="own">${K.pill(K.icon('shield', 30, 'currentColor') + 'the order is hers', 'var(--ink)', 'rgba(255,255,255,.07)', 'font-size:28px;padding:10px 22px;white-space:nowrap')}</span></div>`,
    'left:200px;top:220px;width:1520px;padding:50px 60px 56px', S.main, 'card');
  S.rv(card, tBoard - .1, { tilt: true, out: tipAt - .3, od: .6, d: .8 });
  const cl = [...card.querySelectorAll('.cl')], fd = [...card.querySelectorAll('.fd')], $ = q => card.querySelector(q);
  const tCall = C('Priya writes the call'), tFields = C('and the fields it needs');
  S.each(t => {
    cl.forEach((e, i) => { const a = P(t, tCall + i * .35, .4); e.style.opacity = lerp(.15, 1, a); e.style.transform = `translateX(${(1 - a) * 24}px)`; });
    fd.forEach((e, i) => { e.style.opacity = P(t, tFields + i * .3, .4); });
    $('#api').style.opacity = P(t, C('That is her API'), .4); $('#dm').style.opacity = P(t, C('and her data model'), .4);
    const me = P(t, C('The rider comes from'), .35); $('#me').style.color = me > .5 ? 'var(--mint)' : ''; $('#me').style.background = `rgba(61,220,151,${(.2 * me).toFixed(3)})`;
    $('#tok').style.opacity = me; $('#own').style.opacity = P(t, C('and the track call checks'), .4);
  });

  S.dimMain(tipAt);
  S.tip(tipAt, 'Follow one request,<br>end to end.');
};

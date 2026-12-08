SCENES['s03-path'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview'), tBoard = C('As the trace crosses'), tFig = C('Every four seconds');

  // ================================================== A: the one order she follows
  const ord = S.mk(`<div style="font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.1em">THE ORDER SHE TRACES</div>
    <div style="font:600 120px/1 var(--mono);letter-spacing:-.04em;margin-top:26px">9101</div>
    <div id="od" style="display:flex;gap:16px;margin-top:40px">${[['user', 'Priya'], ['pin', 'New York'], ['doc', '$24.90'], ['route', 'ridden by Leo']].map(([ic, t]) => K.pill(K.icon(ic, 32, 'currentColor') + t, 'var(--ink)', 'rgba(255,255,255,.07)', 'font-size:30px;padding:10px 22px;white-space:nowrap')).join('')}</div>`,
    'left:420px;top:260px;width:1080px;padding:56px 64px 60px;text-align:left', S.main, 'card');
  S.rv(ord, C('She picks one order') - .2, { tilt: true, out: tFig - .3, od: .5, d: .7 });
  { const pills = [...ord.querySelector('#od').children]; const at = [C("Priya's dinner"), C('in New York'), C('twenty-four dollars'), C('ridden by Leo')];
    S.each(t => pills.forEach((e, i) => { const a = P(t, at[i] - .1, .3); e.style.opacity = a; e.style.transform = `translateY(${(1 - a) * 12}px)`; })); }

  // ================================================== B0: the trace (the article's figure)
  S.fig('hta-path', { in: tFig - .2, out: tBoard - .3, maxW: 1640, cy: 530, od: .6,
    map: K.steps([[tFig - .2, 0], [C('When Leo taps') - .2, 1], [C("Then Priya's phone asks") - .2, 2], [C('and answers with both') - .2, 3]]) });

  // ================================================== B: Priya's board: the calls and their fields
  const calls = [
    ['POST', '/riders/<b id="me">me</b>/location', '{lat, lng, at}', "Leo's phone, every 4 s"],
    ['POST', '/orders/9101/status', '{status, from_version}', 'restaurant or Leo'],
    ['GET', '/orders/9101/track', '→ {status, version, rider}', "Priya's phone"],
  ];
  const card = S.mk(`
    <div style="font:500 28px/1 var(--mono);color:var(--ink-3);display:flex;align-items:center;gap:14px">${K.icon('doc', 34, 'var(--mint-edge)')}AMARA'S BOARD</div>
    ${calls.map(([m, p, f, who]) => `<div class="cl" style="margin-top:30px;display:flex;align-items:baseline;gap:26px;white-space:nowrap">
      <span style="width:110px;font:600 40px/1 var(--mono);color:var(--mint-edge)">${m}</span><span style="font:500 40px/1 var(--mono)">${p}</span>
      <span class="fd" style="font:500 32px/1 var(--mono);color:var(--ink-2)">${f}</span><span style="margin-left:auto;font:500 28px/1 var(--mono);color:var(--ink-3)">${who}</span></div>`).join('')}
    <div style="display:flex;gap:22px;margin-top:46px">
      <span id="api">${K.pill('the API', 'var(--mint-edge)', 'rgba(61,220,151,.16)', 'font-size:28px;padding:10px 22px;white-space:nowrap')}</span>
      <span id="dm">${K.pill('the data model', 'var(--mint-edge)', 'rgba(61,220,151,.16)', 'font-size:28px;padding:10px 22px;white-space:nowrap')}</span>
      <span id="tok" style="margin-left:auto">${K.pill(K.icon('lock', 30, 'currentColor') + 'rider from the login', 'var(--ink)', 'rgba(255,255,255,.07)', 'font-size:28px;padding:10px 22px;white-space:nowrap')}</span>
      <span id="own">${K.pill(K.icon('shield', 30, 'currentColor') + "the order is Priya's", 'var(--ink)', 'rgba(255,255,255,.07)', 'font-size:28px;padding:10px 22px;white-space:nowrap')}</span></div>`,
    'left:200px;top:220px;width:1520px;padding:50px 60px 56px', S.main, 'card');
  S.rv(card, tBoard - .1, { tilt: true, out: tipAt - .3, od: .6, d: .8 });
  const cl = [...card.querySelectorAll('.cl')], fd = [...card.querySelectorAll('.fd')], $ = q => card.querySelector(q);
  const tCall = C('Amara writes the call'), tFields = C('and the fields it needs');
  S.each(t => {
    cl.forEach((e, i) => { const a = P(t, tCall + i * .35, .4); e.style.opacity = lerp(.15, 1, a); e.style.transform = `translateX(${(1 - a) * 24}px)`; });
    fd.forEach((e, i) => { e.style.opacity = P(t, tFields + i * .3, .4); });
    $('#api').style.opacity = P(t, C('That is her API'), .4); $('#dm').style.opacity = P(t, C('and her data model'), .4);
    const me = P(t, C('The rider comes from'), .35); $('#me').style.color = me > .5 ? 'var(--mint)' : ''; $('#me').style.background = `rgba(61,220,151,${(.2 * me).toFixed(3)})`;
    $('#tok').style.opacity = me; $('#own').style.opacity = P(t, C('and the track call checks'), .4);
  });

  S.dimMain(tipAt);
  S.tip(tipAt, 'Trace one request,<br>end to end.');
};

SCENES['s05-more'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview'), tFig = C('To show a new status');

  // ================================================== A: the plain version works; four pushes
  const pushes = [['more', 'LOAD', C('more broken')], ['broken', 'FAILURE', C('broken racing')], ['racing', 'TWO AT ONCE', C('racing and far')], ['far', 'DISTANCE', C('and far', 0, .15)]];
  const card = S.mk(`
    <div style="display:flex;align-items:center;gap:24px"><span id="m18" style="white-space:nowrap;font:600 30px/1 var(--mono);letter-spacing:.1em;color:var(--mint-edge);display:flex;align-items:center;gap:12px">${K.icon('route', 36, 'currentColor')}AFTER THE TRACE</span>
      <span id="wk" style="white-space:nowrap;font:600 52px/1 var(--sans);letter-spacing:-.03em">It works end to end.</span>
      <span id="ci" style="margin-left:auto">${K.pill('◆ checks in with Kenji', 'var(--mint-edge)', 'rgba(61,220,151,.16)', 'font-size:30px;padding:10px 24px;white-space:nowrap')}</span></div>
    <div style="margin-top:50px;font:500 28px/1 var(--mono);color:var(--ink-3)">THEN SHE PUSHES ON IT</div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:28px;margin-top:24px">
      ${pushes.map(([w, k]) => `<div class="pu" style="border-radius:28px;background:var(--sunken);padding:40px 36px;border:2px solid transparent"><div style="font:600 70px/1 var(--sans);letter-spacing:-.04em">${w}</div><div style="margin-top:16px;font:500 28px/1 var(--mono);color:var(--ink-3)">${k}</div></div>`).join('')}</div>`,
    'left:200px;top:220px;width:1520px;padding:56px 60px 60px', S.main, 'card');
  S.rv(card, C('The plain version works') - .2, { tilt: true, out: tFig - .3, od: .6, d: .8 });
  const pu = [...card.querySelectorAll('.pu')], $ = q => card.querySelector(q);
  const tMore = C('She starts with more');
  S.each(t => {
    $('#wk').style.opacity = P(t, C('The plain version works') + .1, .4); $('#ci').style.opacity = P(t, C('Amara checks in'), .4);
    pu.forEach((e, i) => {
      const a = P(t, pushes[i][2] - .08, .35); e.style.opacity = lerp(.18, 1, a); e.style.transform = `translateY(${(1 - a) * 18}px)`;
      const sel = i === 0 ? P(t, tMore, .4) : 0, dim = i ? P(t, tMore, .4) : 0;
      e.style.borderColor = `rgba(61,220,151,${sel.toFixed(3)})`; e.style.background = sel > .01 ? `rgba(61,220,151,${(.1 * sel).toFixed(3)})` : '';
      if (i) e.style.opacity = lerp(lerp(.18, 1, a), .4, dim);
    });
  });

  // ================================================== B: polling against pushing (the article's figure)
  S.fig('hta-push', { in: tFig - .2, out: tipAt - .3, maxW: 1640, cy: 520, od: .6,
    map: K.steps([[tFig - .2, 0], [C('That is one hundred thousand') - .2, 1], [C('So the server should speak') - .2, 2], [C('The cost moves') - .2, 3]]) });
  const sse = S.mk(K.pill('the phone only listens: server-sent events', 'var(--mint-edge)', 'rgba(61,220,151,.16)', 'font-size:32px;padding:10px 28px'), 'left:0;width:1920px;top:880px;text-align:center');
  S.rv(sse, C('The phone only listens') - .1, { d: .5, dy: 16, out: C('The cost moves') - .2, od: .4 });

  S.dimMain(tipAt);
  S.tip(tipAt, 'Push your own design<br>before the interviewer does.');
};

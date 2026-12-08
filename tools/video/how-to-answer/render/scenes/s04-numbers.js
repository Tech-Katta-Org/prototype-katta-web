SCENES['s04-numbers'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview'), tPos = C('Positions first');

  // ================================================== A: not a page of estimates, a sum for a choice
  const card = S.mk(`
    <div style="display:flex;gap:60px;align-items:stretch">
      <div id="pg" style="flex:1;border-radius:28px;background:var(--sunken);padding:40px 44px;position:relative">
        <div style="font:500 28px/1 var(--mono);color:var(--ink-3)">A PAGE OF ESTIMATES</div>
        ${['storage per year', 'bandwidth', 'servers needed', 'cache size', 'read : write ratio'].map(x => `<div style="margin-top:22px;font:500 34px/1 var(--mono);color:var(--ink-2)">${x} = …</div>`).join('')}
        <i id="x" style="position:absolute;left:30px;right:30px;top:50%;height:5px;border-radius:3px;background:var(--alert);transform-origin:0 50%"></i></div>
      <div id="sm" style="flex:1.2;border-radius:28px;background:rgba(61,220,151,.08);border:2px solid var(--mint);padding:40px 44px">
        <div style="font:500 28px/1 var(--mono);color:var(--mint-edge)">ONE SUM, FOR ONE CHOICE</div>
        <div id="qq" style="margin-top:34px;font:600 50px/1.2 var(--sans);letter-spacing:-.03em">The open box: can positions live in the orders database, with the statuses?</div>
        <div id="ch" style="margin-top:36px;display:flex;gap:18px">${K.pill('same store', 'var(--ink-2)', 'rgba(255,255,255,.07)', 'font-size:32px;padding:10px 26px')}${K.pill('two stores', 'var(--ink-2)', 'rgba(255,255,255,.07)', 'font-size:32px;padding:10px 26px')}</div></div></div>`,
    'left:200px;top:220px;width:1520px', S.main, 'abs');
  S.rv(card, C('The trace left one question') - .2, { panel: true, out: tPos - .3, od: .6, d: .8 });
  const $ = q => card.querySelector(q);
  S.each(t => {
    $('#x').style.transform = `scaleX(${P(t, C("Amara doesn't start") + .4, .5, ease.io2)})`;
    $('#pg').style.opacity = lerp(0, 1, P(t, C("Amara doesn't start") - .1, .4)) * lerp(1, .55, P(t, C('She does a sum'), .5));
    const s = P(t, C('The trace left one question'), .6); $('#sm').style.opacity = s; $('#sm').style.transform = `translateX(${(1 - s) * 30}px)`;
    $('#qq').style.opacity = P(t, C('Can positions live') - .1, .5);
    $('#ch').style.opacity = P(t, C('She does a sum'), .5);
  });

  // ================================================== B: the sum (the article's figure)
  S.fig('hta-numbers', { in: tPos - .2, out: C('One sum one decision') - .3, maxW: 1640, cy: 530, od: .6,
    map: K.steps([[tPos - .2, 0], [C('Now statuses') - .2, 1], [C('About sixty times apart') - .2, 2], [C('So they live apart') - .2, 3]]) });

  // ================================================== C: one sum, one decision
  const one = S.mk(`<span>One sum</span><span style="color:var(--ink-3)">→</span><span style="color:var(--mint)">one decision</span>`, 'left:0;width:1920px;top:420px;display:flex;justify-content:center;gap:40px;font:600 110px/1 var(--sans);letter-spacing:-.05em');
  S.rv(one, C('One sum one decision') - .1, { panel: true, d: .7, dy: 40, out: tipAt - .3, od: .4 });
  const loud = S.mk(K.pill('said out loud', 'var(--mint-edge)', 'rgba(61,220,151,.16)', 'font-size:36px;padding:12px 30px'), 'left:0;width:1920px;top:600px;text-align:center');
  S.rv(loud, C('said out loud') - .1, { d: .5, dy: 20, out: tipAt - .3, od: .4 });

  S.dimMain(tipAt);
  S.tip(tipAt, 'Do a sum only when<br>it changes a choice.');
};

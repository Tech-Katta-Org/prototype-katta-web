SCENES['s02-promise'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview'), tSent = C('A customer sees each new status'), tOutQ = C('She also says what');

  // ================================================== A: four questions (the article's figure)
  S.fig('hta-promise', { in: C('Design order tracking is vague') - .2, out: tSent - .3, maxW: 1640, cy: 530, od: .6,
    map: K.steps([[C('Who uses it') - .2, 0], [C('How much') - .2, 1], [C('And what must never happen') - .2, 2], [C('Then she writes one sentence') - .2, 3]]) });

  // ================================================== B: the promise, large; then what she leaves out
  const hl = (txt, id) => `<span id="${id}" style="border-radius:12px;padding:0 8px;margin:0 -8px">${txt}</span>`;
  const card = S.mk(`
    <div id="lab" style="font:600 30px/1 var(--mono);letter-spacing:.14em;color:var(--mint-edge);display:flex;align-items:center;gap:14px"><i style="display:inline-block;width:14px;height:14px;border-radius:50%;background:var(--mint)"></i>THE PROMISE</div>
    <div style="font:600 58px/1.24 var(--sans);letter-spacing:-.03em;margin-top:30px">A customer sees each new status within ${hl('2 seconds', 'h1')}, and her rider within ${hl('5', 'h2')}, in ${hl('all three regions', 'h3')}. A status is ${hl('never lost', 'h4')}, and ${hl('never goes backwards', 'h5')}.</div>
    <div id="out" style="margin-top:44px;display:flex;align-items:center;gap:18px;flex-wrap:wrap"><span style="font:500 30px/1 var(--mono);color:var(--ink-3);margin-right:6px">LEFT OUT</span>
      ${['payments', 'delivery estimates', 'chat'].map(x => `<span class="lo" style="padding:10px 26px;border-radius:999px;border:2px dashed rgba(255,255,255,.25);font:500 32px/1.2 var(--mono);color:var(--ink-2)">${x}</span>`).join('')}</div>`,
    'left:240px;top:190px;width:1440px;padding:56px 64px 60px', S.main, 'card');
  S.rv(card, tSent - .1, { tilt: true, out: tipAt - .3, od: .6, d: .8 });
  const $ = q => card.querySelector(q), los = [...card.querySelectorAll('.lo')];
  const marks = [['#h1', C('within two seconds', 1)], ['#h2', C('and her rider within five')], ['#h3', C('in all three regions')], ['#h4', C('is never lost')], ['#h5', C('never goes backwards')]];
  S.each(t => {
    marks.forEach(([q, t0]) => { const k = P(t, t0, .35); const e = $(q); e.style.background = `rgba(61,220,151,${(.22 * k).toFixed(3)})`; e.style.color = k > .5 ? 'var(--mint-edge)' : '#fff'; });
    const g = Math.sin(P(t, C('That is the promise'), .8, ease.lin) * Math.PI); $('#lab').style.transform = `scale(${1 + .08 * g})`;
    $('#out').style.opacity = P(t, tOutQ, .4);
    los.forEach((e, i) => { const k = P(t, [C('payments'), C('delivery estimates'), C('and chat')][i] - .05, .3); e.style.opacity = lerp(.3, 1, k); });
  });

  S.dimMain(tipAt);
  S.tip(tipAt, 'Say the promise in one sentence,<br>with numbers.');
};

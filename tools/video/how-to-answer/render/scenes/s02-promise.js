SCENES['s02-promise'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview'), tCon = C('Now the promise is a contract');

  // ================================================== A: draft, then edit (the article's figure)
  S.fig('hta-promise', { in: C('Design order tracking is vague') - .2, out: tCon - .3, maxW: 1640, cy: 530, od: .6,
    map: K.steps([[C('She writes a draft promise') - .2, 0], [C('Kenji edits it') - .2, 1], [C('Then she adds what') - .2, 2], [C('She also says what') - .2, 3]]) });

  // ================================================== B: the contract, large, every clause lit; checked again at the end
  const hl = (txt, id) => `<span id="${id}" style="border-radius:12px;padding:0 8px;margin:0 -8px">${txt}</span>`;
  const card = S.mk(`
    <div id="lab" style="font:600 30px/1 var(--mono);letter-spacing:.14em;color:var(--mint-edge);display:flex;align-items:center;gap:14px"><i style="display:inline-block;width:14px;height:14px;border-radius:50%;background:var(--mint)"></i>THE CONTRACT</div>
    <div style="font:600 52px/1.26 var(--sans);letter-spacing:-.03em;margin-top:30px">A customer sees each new status within ${hl('2 seconds', 'h1')}, and her rider's dot is ${hl('never more than 5 seconds old', 'h2')}, in ${hl('all three regions', 'h3')}. A status is ${hl('never lost', 'h4')}, and ${hl('never goes backwards', 'h5')}. ${hl("Nobody follows someone else's rider.", 'h6')}</div>
    <div id="out" style="margin-top:40px;display:flex;align-items:center;gap:18px;flex-wrap:wrap"><span style="font:500 30px/1 var(--mono);color:var(--ink-3);margin-right:6px">LEFT OUT</span>
      ${['payments', 'the delivery-time estimate', 'chat'].map(x => `<span style="padding:10px 26px;border-radius:999px;border:2px dashed rgba(255,255,255,.25);font:500 32px/1.2 var(--mono);color:var(--ink-2)">${x}</span>`).join('')}
      <span id="chk" style="margin-left:auto">${K.pill(K.icon('check', 30, 'currentColor', 2.2) + 'checked again at the end', 'var(--mint-edge)', 'rgba(61,220,151,.16)', 'font-size:30px;padding:10px 24px;white-space:nowrap')}</span></div>`,
    'left:200px;top:180px;width:1520px;padding:56px 64px 60px', S.main, 'card');
  S.rv(card, tCon - .1, { tilt: true, out: tipAt - .3, od: .6, d: .8 });
  const $ = q => card.querySelector(q);
  S.each(t => {
    ['#h1', '#h2', '#h3', '#h4', '#h5', '#h6'].forEach((q, i) => { const k = P(t, tCon + .3 + i * .3, .3); const e = $(q); e.style.background = `rgba(61,220,151,${(.22 * k).toFixed(3)})`; e.style.color = k > .5 ? 'var(--mint-edge)' : '#fff'; });
    const g = Math.sin(P(t, tCon, .8, ease.lin) * Math.PI); $('#lab').style.transform = `scale(${1 + .08 * g})`;
    $('#chk').style.opacity = P(t, C('she will check every clause') - .1, .4);
  });

  S.dimMain(tipAt);
  S.tip(tipAt, 'Write a draft promise.<br>Let the interviewer fix the numbers.');
};

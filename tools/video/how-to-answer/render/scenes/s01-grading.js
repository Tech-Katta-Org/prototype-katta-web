SCENES['s01-grading'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview'), tMethod = C('The method treats the answer');

  // ================================================== A: what Kenji writes down
  const rows = [
    ['route', 'A vague question → a clear goal', C('Did she turn')],
    ['scale', 'Choices, each with a reason', C('Did she make choices')],
    ['bolt', 'Finds where it breaks, before he does', C('Did she find where')],
    ['user', 'Easy to follow, the whole time', C('And could he follow')],
  ];
  const RH = 120;
  const card = S.mk(`
    <div style="position:absolute;left:60px;top:46px;font:500 28px/1 var(--mono);color:var(--ink-3);display:flex;align-items:center;gap:14px">${K.icon('doc', 34, 'var(--mint-edge)')}WHAT KENJI WRITES DOWN</div>
    ${rows.map(([ic, txt], i) => `<div class="rw" style="position:absolute;left:44px;right:44px;top:${110 + i * RH}px;height:${RH - 18}px;display:flex;align-items:center;gap:28px;border-radius:24px;background:var(--sunken);padding:0 30px">
      <div style="width:64px;height:64px;border-radius:50%;background:rgba(61,220,151,.16);display:flex;align-items:center;justify-content:center;color:var(--mint-edge);flex:none">${K.icon(ic, 34, 'currentColor', 2)}</div>
      <div style="font:600 44px/1.1 var(--sans);letter-spacing:-.025em;flex:1">${txt}</div>
      <div class="ck" style="color:var(--ok);flex:none">${K.icon('check', 52, 'currentColor', 2.4)}</div></div>`).join('')}`,
    `left:300px;top:170px;width:1320px;height:${110 + rows.length * RH + 30}px`, S.main, 'card');
  S.rv(card, C('Kenji is listening') - .2, { tilt: true, out: tMethod - .3, od: .6, d: .9 });
  const rw = [...card.querySelectorAll('.rw')], ck = [...card.querySelectorAll('.ck')];
  S.each(t => rows.forEach((r, i) => {
    const a = P(t, r[2] - .15, .5); rw[i].style.opacity = lerp(.25, 1, a); rw[i].style.transform = `translateX(${(1 - a) * 30}px)`;
    const c = P(t, r[2] + .9, .3, ease.o4); ck[i].style.opacity = c; ck[i].style.transform = `scale(${lerp(.6, 1, c)})`;
  }));

  // ================================================== B: the method, the article's figure
  S.fig('hta-method', { in: tMethod - .2, out: tipAt - .3, maxW: 1640, cy: 530, od: .6,
    map: K.steps([[C('First write the promise') - .2, 0], [C('Second trace') - .2, 1], [C('Third push') - .2, 2], [C('Last settle') - .2, 3]]) });

  S.dimMain(tipAt);
  S.tip(tipAt, "Say which move<br>you're making.");
};

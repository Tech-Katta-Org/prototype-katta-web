SCENES['s08-land'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview'), tCk = C('Whenever she changes direction'), tLand = C('Then with time to spare');

  // ================================================== A: each choice, out loud
  const parts = [['two options', C('two options')], ['one pick', C('one pick')], ['a reason from the promise', C('and a reason')]];
  const card = S.mk(`
    <div style="font:500 28px/1 var(--mono);color:var(--ink-3);display:flex;align-items:center;gap:14px">${K.icon('user', 34, 'var(--mint-edge)')}KENJI CAN ONLY GRADE WHAT HE HEARS</div>
    <div style="display:flex;align-items:center;gap:26px;margin-top:44px">${parts.map(([w], i) => `${i ? '<span class="pl" style="font:600 50px/1 var(--sans);color:var(--ink-3)">+</span>' : ''}<span class="pt" style="padding:22px 30px;border-radius:24px;background:var(--sunken);font:600 44px/1 var(--sans);letter-spacing:-.03em;white-space:nowrap">${w}</span>`).join('')}</div>
    <div id="ex" style="margin-top:44px;font:500 34px/1.4 var(--mono);color:var(--ink-2)">polling or pushing → <span style="color:var(--mint-edge)">pushing</span>, because of the 2 seconds</div>`,
    'left:200px;top:250px;width:1520px;padding:56px 60px 60px', S.main, 'card');
  S.rv(card, C('Kenji can only grade') - .2, { tilt: true, out: tCk - .3, od: .6, d: .8 });
  const pt = [...card.querySelectorAll('.pt')], pl = [...card.querySelectorAll('.pl')];
  S.each(t => {
    pt.forEach((e, i) => { const a = P(t, parts[i][1] - .08, .35); e.style.opacity = lerp(.15, 1, a); e.style.transform = `translateY(${(1 - a) * 16}px)`; if (i === 2) e.style.color = a > .5 ? 'var(--mint-edge)' : ''; });
    pl.forEach((e, i) => { e.style.opacity = P(t, parts[i + 1][1] - .2, .3); });
    card.querySelector('#ex').style.opacity = P(t, parts[2][1] + .8, .5);
  });

  // ================================================== B: a checkpoint (the article's figure)
  S.fig('hta-checkpoint', { in: tCk - .2, out: tLand - .3, maxW: 1640, cy: 520, od: .6,
    map: K.steps([[C('So far a design that works') - .2, 0], [C('Next Id like to push') - .2, 1], [C('Is there a part') - .2, 2], [C('Kenji lets her choose') - .2, 3]]) });

  // ================================================== C: landing it against the promise (the article's figure)
  // step 3 ticks the regions row first and the privacy row half a step later (figure loop time 6.125 s); hold short of
  // that until the voice reaches the privacy clause, then play its fade in
  const land = K.steps([[C('Two seconds pushed') - .2, 0], [C('Never lost the orders') - .2, 1], [C('Three regions each order') - .2, 2], [C('Then she names the clause') - .2, 3]]);
  const tNob = C('Nobody elses rider'), ST = 2.45;
  S.fig('hta-land', { in: tLand - .2, out: tipAt - .3, maxW: 1640, cy: 520, od: .6,
    map: t => { const v = land(t); return t < tNob + .3 && v > 2 * ST ? Math.min(v, 2 * ST + 1.1 + P(t, tNob - .2, .4) * (2.15 - 1.1)) : v; } });

  S.dimMain(tipAt);
  S.tip(tipAt, 'Leave time to check your design<br>against every clause.');
};

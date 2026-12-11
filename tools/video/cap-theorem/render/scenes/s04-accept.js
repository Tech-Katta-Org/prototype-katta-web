SCENES['s04-accept'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const t0 = Math.max(C('Suppose Uber Eats chooses availability') - .2, S.docked());
  const tFr = C('Frankfurt has stock zero'), tVa = C('Virginia has stock zero'), tConf = C('Both customers hold a confirmation'), tBoth = C('Both sides wrote the same thing'),
    tMerge = C('The two writes merge into one'), tR1 = C('Rule one'), tR2 = C('Rule two'), tR3 = C('Rule three'), tSome = C("Some conflicts can't be merged"), tBiz = C('The business fixes them');

  S.fig('cap-diverge', { in: t0, out: tBoth - .3, maxH: 780, cy: 525, od: .5,
    anchors: [[t0, 0], [tFr - .3, 1], [tVa - .3, 2], [tConf - .2, 3]] });

  // ============================================ two identical writes merge into one
  {
    const chip = (id, who, left) => `<div id="${id}" style="position:absolute;left:${left}px;top:90px;width:520px;height:150px;border-radius:22px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);padding:22px 28px">
      <div style="font:500 28px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">${who}</div><div style="font:600 46px/1.15 var(--mono);margin-top:16px;letter-spacing:-.02em">set stock = 0</div></div>`;
    const html = `
      ${K.kick('WHAT EACH SIDE WROTE', 'left:44px;top:30px')}
      ${chip('wA', 'FRANKFURT · PRIYA', 44)}${chip('wB', 'VIRGINIA · THE TILL', 600)}
      <svg width="1400" height="500" style="position:absolute;left:0;top:0;overflow:visible"><path d="M304 245 V310 H700 M860 245 V310 H700" stroke="rgba(255,255,255,.35)" stroke-width="3" fill="none"/>
        <path d="M700 310 V350" stroke="var(--lilac)" stroke-width="4" fill="none"/></svg>
      <div id="one" style="position:absolute;left:440px;top:360px;width:520px;height:100px;border-radius:22px;background:var(--sunken);border:2px solid var(--lilac);display:flex;align-items:center;justify-content:center;font:600 46px/1 var(--mono)">stock = 0</div>
      <div id="van" style="position:absolute;left:1130px;top:100px;width:230px;text-align:center">${K.cross(60)}<div style="font:600 38px/1.15 var(--sans);margin-top:16px;color:var(--alert)">the second sale vanishes</div></div>`;
    const card = S.mk(html, 'left:260px;top:240px;width:1400px;height:500px', S.main, 'card');
    S.rv(card, tBoth - .1, { tilt: true, out: tR1 - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    K.show(S, $('wA'), tBoth, { dx: -20, dy: 0 }); K.show(S, $('wB'), tBoth + .4, { dx: 20, dy: 0 }); K.show(S, $('one'), tMerge - .1, { dy: 14 }); K.show(S, $('van'), tMerge + .6, { dy: 12 });
    S.each(t => { const k = P(t, tMerge - .2, .5); card.querySelector('svg').style.opacity = k; });
    K.lit(S, $('one'), tMerge + .3, Infinity, 'alert');
  }

  // ============================================ three merge rules
  S.fig('cap-merge', { in: tR1 - .1, out: tSome - .3, maxH: 780, cy: 525, od: .5,
    anchors: [[tR1 - .1, 0], [tR2 - .1, 1], [tR3 - .1, 2], [tSome - .9, 3]] });

  // ============================================ the business fixes it
  {
    const html = `
      ${K.kick('WHEN THE BUSINESS FIXES IT', 'left:44px;top:34px')}
      <div id="a" style="position:absolute;left:44px;top:100px;width:1312px;height:130px;border-radius:24px;background:var(--sunken);display:flex;align-items:center;gap:26px;padding:0 36px">${K.icon('user', 56, 'var(--ink-2)', 1.8)}<span style="font:600 50px/1.1 var(--sans);letter-spacing:-.02em">One diner is served the risotto.</span></div>
      <div id="b" style="position:absolute;left:44px;top:262px;width:1312px;height:130px;border-radius:24px;background:var(--sunken);border:2px solid transparent;display:flex;align-items:center;gap:26px;padding:0 36px">${K.tick(56)}<span style="font:600 50px/1.1 var(--sans);letter-spacing:-.02em">The other gets a refund and an apology.</span></div>`;
    const card = S.mk(html, 'left:260px;top:290px;width:1400px;height:450px', S.main, 'card');
    S.rv(card, tSome - .1, { tilt: true, out: tipAt - .3, d: .8 });
    K.show(S, card.querySelector('#a'), tSome + .3, { dy: 12 }); K.show(S, card.querySelector('#b'), tBiz - .1, { dy: 12 });
    K.lit(S, card.querySelector('#b'), tBiz, tipAt - .5, 'ok');
  }

  S.dimMain(tipAt);
  K.tipList(S, tipAt, [
    ['Accepting costs copies that disagree, and a merge rule chosen in advance', C('say what accepting costs')],
    ['Last writer wins can drop a write', C('Warn that last writer wins')],
    ['The business fixes the rest', C('And say the business')],
  ]);
};

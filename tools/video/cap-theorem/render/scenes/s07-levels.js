SCENES['s07-levels'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const t0 = Math.max(C('Consistency is not a switch') - .2, S.docked());
  const tNeed = C('Priya needs read your writes'), tCheap = C('The cheap fix is'), tNadia = C("Nadia's order screen");

  // ============================================ the ladder
  {
    const L = [['Linearisable', 'strong: every read sees the latest write', 'Linearisable is strong'],
               ['Causal', 'a rating never appears before its order', 'Causal:'],
               ['Read your writes', 'per session: Priya sees her own order at once', 'Read your writes:'],
               ['Monotonic reads', 'per session: her status never goes back', 'Monotonic reads:'],
               ['Eventual', 'if the writes stop, all copies end up equal', 'Eventual: if the writes stop']];
    const html = `<div style="position:absolute;left:44px;top:26px;font:500 28px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">STRONGEST AND DEAREST</div><div style="position:absolute;left:44px;top:700px;font:500 28px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">WEAKEST AND CHEAPEST</div>` +
      L.map((l, i) => `<div id="l${i}" style="position:absolute;left:44px;top:${70 + i * 126}px;width:1412px;height:108px;border-radius:22px;background:var(--sunken);border:2px solid transparent;display:flex;align-items:center;gap:30px;padding:0 34px;white-space:nowrap">
        <span style="font:600 44px/1 var(--sans);letter-spacing:-.02em;width:420px">${l[0]}</span><span style="font:500 34px/1.2 var(--sans);color:var(--ink-2)">${l[1]}</span></div>`).join('');
    const card = S.mk(html, 'left:210px;top:150px;width:1500px;height:760px', S.main, 'card');
    S.rv(card, t0, { tilt: true, out: tNeed - .3, d: .8 });
    L.forEach((l, i) => { const e = card.querySelector('#l' + i), at = C(l[2]); K.show(S, e, t0 + .3 + i * .15, { dy: 14 }); K.dim(S, e, t0 + .3, .45, at - .1); K.lit(S, e, at, i < 4 ? C(L[i + 1][2]) : tNeed - .5, 'lilac'); });
  }

  // ============================================ what Priya's screen promises
  S.fig('cap-levels', { in: tNeed - .1, out: tCheap - .3, maxH: 780, cy: 525, od: .5,
    anchors: [[tNeed - .1, 0], [C('and monotonic reads') + .6, 1], [tNadia - .5, 2], [tNadia + 1.4, 3]] });

  // ============================================ the cheap fix
  {
    const html = `
      ${K.kick('THE CHEAP FIX', 'left:44px;top:34px')}
      ${K.node(250, 240, 'phone', 'Priya', 'wrote in Frankfurt', 'sky')}
      ${K.node(900, 240, 'server', 'Frankfurt', 'her reads go here', 'lilac')}
      <svg width="1400" height="520" style="position:absolute;left:0;top:0;overflow:visible"><path id="ar" d="M420 240 H730" stroke="var(--ok)" stroke-width="5" fill="none"/></svg>
      <div id="ok" style="position:absolute;left:1090px;top:200px;width:260px;display:flex;align-items:center;gap:14px">${K.tick(52)}<span style="font:600 38px/1.15 var(--sans)">sees her own order</span></div>
      <div id="v" style="position:absolute;left:44px;top:430px">${K.pill(K.icon('key', 30, 'currentColor', 2) + ' or carry a version number in her session', 'var(--lilac-edge)', 'rgba(201,139,255,.14)', 'font-size:32px;padding:10px 26px')}</div>`;
    const card = S.mk(html, 'left:260px;top:270px;width:1400px;height:520px', S.main, 'card');
    S.rv(card, tCheap - .1, { tilt: true, out: tipAt - .3, d: .8 });
    K.draw(S, card.querySelector('#ar'), tCheap + .6, .6);
    K.show(S, card.querySelector('#ok'), tCheap + 1.2, { dy: 10 }); K.show(S, card.querySelector('#v'), C('Or carry a version number') - .1, { dy: 12 });
  }

  S.dimMain(tipAt);
  K.tipList(S, tipAt, [
    ["Don't jump to strong: ask which level the feature needs", C("don't jump to strong")],
    ['Name the levels from strongest', C('Name the levels from strongest')],
    ['Give the cheap fix: her reads go where she wrote', C('And give the cheap fix')],
  ]);
};

SCENES['s02-choose'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const t0 = Math.max(C("Frankfurt gets Priya's request") - .2, S.docked());
  const tRefuse = C('It can refuse'), tBrewer = C('Consistency means') - .2, tCons = C('Consistency means'), tAvail = C('Availability means'), tPart = C('Partition tolerance means'),
    tDuring = C('During a partition'), tRef2 = C('Refuse, and Priya sees an error'), tAcc2 = C('Accept, and she gets'), tSlogan = C('The slogan says pick two'), tMis = C('It misleads'),
    tNothing = C('When nothing is broken'), tAcross = C('But across regions');

  // ============================================ the request, and the two answers
  {
    const html = `
      <svg width="1500" height="560" style="position:absolute;left:0;top:0;overflow:visible">
        <path d="M410 190 H560" stroke="var(--sky)" stroke-width="4" fill="none"/>
        <path d="M920 190 H1090" stroke="var(--alert)" stroke-width="4" stroke-dasharray="14 12" fill="none"/>
        <path d="M980 160 l50 60 M1030 160 l-50 60" stroke="var(--alert)" stroke-width="8" stroke-linecap="round" fill="none"/></svg>
      ${K.node(250, 190, 'phone', 'Priya', 'the order request', 'sky')}
      ${K.node(740, 190, 'server', 'Frankfurt', "can't reach Virginia", 'lilac')}
      ${K.node(1250, 190, 'server', 'Virginia', 'the home region', 'mist')}
      <div id="ch" style="position:absolute;left:0;width:1500px;top:380px;display:flex;justify-content:center;gap:60px">
        <div id="r1" style="padding:20px 44px;border-radius:24px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);font:600 52px/1 var(--sans);letter-spacing:-.02em">refuse</div>
        <div id="r2" style="padding:20px 44px;border-radius:24px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);font:600 52px/1 var(--sans);letter-spacing:-.02em">accept, and sort it out later</div></div>`;
    const card = S.mk(html, 'left:210px;top:240px;width:1500px;height:560px', S.main, 'card');
    S.rv(card, t0, { tilt: true, out: tCons - .3, d: .8 });
    K.show(S, card.querySelector('#r1'), tRefuse - .1, { dy: 14 }); K.show(S, card.querySelector('#r2'), C('or it can accept') - .1, { dy: 14 });
  }

  // ============================================ the three letters
  {
    const L = [['C', 'Consistency', 'every read sees the latest write, as if there were one copy', tCons],
               ['A', 'Availability', 'every request to a working machine gets a real answer, not an error', tAvail],
               ['P', 'Partition tolerance', 'the system keeps going when messages are lost', tPart]];
    const html = `<div id="tag" style="position:absolute;left:44px;top:34px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.04em">BREWER'S CLAIM, 2000 · PROVED BY GILBERT AND LYNCH, 2002</div>` +
      L.map((l, i) => `<div id="L${i}" style="position:absolute;left:${44 + i * 482}px;top:110px;width:456px;height:480px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);padding:30px 32px">
        <div style="font:600 140px/1 var(--sans);letter-spacing:-.05em;color:var(--lilac-edge)">${l[0]}</div>
        <div style="font:600 42px/1.1 var(--sans);letter-spacing:-.02em;margin:10px 0 18px">${l[1]}</div>
        <div style="font:500 33px/1.3 var(--sans);color:var(--ink-2)">${l[2]}</div></div>`).join('');
    const card = S.mk(html, 'left:210px;top:210px;width:1500px;height:620px', S.main, 'card');
    S.rv(card, tCons - .3, { tilt: true, out: tDuring - .3, d: .8 });
    K.show(S, card.querySelector('#tag'), tBrewer - .1, { dy: 10 });
    L.forEach((l, i) => { const e = card.querySelector('#L' + i); K.show(S, e, l[3] - .1, { dy: 16 }); K.lit(S, e, l[3], l[3] + 4.2, 'lilac'); });
  }

  // ============================================ refuse or accept
  S.fig('cap-choice', { in: tDuring - .1, out: tSlogan - .3, maxH: 780, cy: 525, od: .5,
    anchors: [[tDuring - .1, 0], [tRef2 - .1, 1], [tAcc2 - .1, 2], [C('the copies now disagree') + .4, 3]] });

  // ============================================ why "pick two" misleads
  S.fig('cap-two-of-three', { in: tSlogan - .1, out: tipAt - .3, maxH: 780, cy: 525, od: .5,
    anchors: [[tSlogan - .1, 0], [tNothing - .2, 1], [tAcross - .1, 2], [C('the real choice is') - .1, 3]] });

  S.dimMain(tipAt);
  K.tipList(S, tipAt, [
    ['During a partition, choose consistency or availability', C('state the theorem that way')],
    ['“Pick two” misleads: partitions will happen', C('Say that pick two misleads')],
    ['Ask what the user should see', C('And ask what the user')],
  ]);
};

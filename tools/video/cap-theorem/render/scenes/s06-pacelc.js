SCENES['s06-pacelc'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tRule = Math.max(C("Daniel Abadi's rule") - .3, S.docked()), tTake = C("Take Priya's order"), tSync = C('Synchronous: Frankfurt'), tWaits = C('Priya waits about eighty-two'),
    tAsync = C('Asynchronous: Frankfurt'), tMoment = C('for a moment Virginia'), tFive = C('A checkout with five'), t400 = C('about four hundred milliseconds'), tAll = C('Uber Eats pays this all day'), tMaj = C('A write that needs a majority');

  // ============================================ PACELC in two lines
  {
    const html = `
      <div style="font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">PACELC · DANIEL ABADI, 2012 · CHOOSE ONE OF TWO</div>
      <div id="a" style="display:flex;align-items:baseline;gap:30px;margin-top:40px"><span style="font:600 52px/1 var(--mono);color:var(--lilac-edge);width:380px;flex:none">if partitioned</span><span style="font:600 58px/1.1 var(--sans);letter-spacing:-.03em">availability or consistency</span></div>
      <div id="b" style="display:flex;align-items:baseline;gap:30px;margin-top:44px"><span style="font:600 52px/1 var(--mono);color:var(--lilac-edge);width:380px;flex:none">else</span><span style="font:600 58px/1.1 var(--sans);letter-spacing:-.03em">latency or consistency</span></div>`;
    const card = S.mk(html, 'left:200px;top:300px;width:1520px;padding:56px 70px 64px', S.main, 'card');
    S.rv(card, tRule, { tilt: true, out: tTake - .3, d: .8 });
    K.show(S, card.querySelector('#a'), C('if there is a partition') - .1, { dy: 12 }); K.show(S, card.querySelector('#b'), C('Else, choose latency') - .1, { dy: 12 });
  }

  S.fig('cap-pacelc', { in: tTake - .1, out: tFive - .3, maxH: 780, cy: 525, od: .5,
    anchors: [[tTake - .1, 0], [tSync + .2, 0], [tWaits - .1, 1], [tAsync - .1, 2], [tMoment - .2, 3]] });

  // ============================================ five writes in a row
  {
    const html = `
      ${K.kick('A CHECKOUT WITH FIVE SYNCHRONOUS WRITES', 'left:44px;top:34px')}
      ${[0, 1, 2, 3, 4].map(i => `<div id="w${i}" style="position:absolute;left:${44 + i * 264}px;top:110px;width:248px;height:150px;border-radius:22px;background:rgba(255,138,138,.12);border:2px solid var(--alert);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px"><div style="font:500 28px/1 var(--mono);color:var(--ink-3)">WRITE ${i + 1}</div><div style="font:600 48px/1 var(--mono);color:var(--alert)">80 ms</div></div>`).join('')}
      <div id="tot" style="position:absolute;left:44px;top:320px;width:1312px;text-align:center;font:600 150px/1 var(--mono);letter-spacing:-.04em;color:var(--alert)">0 ms</div>
      <div id="maj" style="position:absolute;left:44px;top:490px;width:1312px;text-align:center;font:600 44px/1.2 var(--sans);letter-spacing:-.02em"><span style="color:var(--alert)">a majority-vote write from Frankfurt: about 160 ms</span></div>
      <div id="more" style="position:absolute;left:44px;top:565px;width:1312px;text-align:center;font:500 40px/1.2 var(--sans);color:var(--ink-2)">more than answering locally, on every checkout, all day</div>`;
    const card = S.mk(html, 'left:260px;top:225px;width:1400px;height:650px', S.main, 'card');
    S.rv(card, tFive - .1, { tilt: true, out: tipAt - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    for (let i = 0; i < 5; i++) K.show(S, $('w' + i), tFive + .5 + i * .45, { dy: 14, s: .92 });
    const tot = $('tot');
    S.each(t => { const k = P(t, tFive + .5, 2.3, ease.io2); tot.textContent = Math.round(k * 400 / 80) * 80 + ' ms'; tot.style.opacity = P(t, tFive + .4, .4); });
    K.show(S, $('maj'), tMaj - .1, { dy: 12 }); K.show(S, $('more'), tAll - .2, { dy: 12 });
  }

  S.dimMain(tipAt);
  K.tipList(S, tipAt, [
    ['Put a number on it: about 80 ms, Frankfurt to Virginia', C('put a number on it')],
    ['Wait for the other region, or answer first', C('Contrast waiting')],
    ['PACELC: if partitioned, A or C; else, latency or consistency', C('And say PACELC')],
  ]);
};

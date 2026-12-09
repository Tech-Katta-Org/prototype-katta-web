SCENES['s03-refuse'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const t0 = Math.max(C('Suppose Uber Eats chooses consistency') - .2, S.docked()),
    tRule = C('The rule is a vote'), tHalf = C('A group that holds more than half'), tOther = C('Two regions') - .3,
    tTwo = C("Two regions can't do this alone"), tThird = C('So Uber Eats adds a third voter'), tCut = C('Now Frankfurt is cut off'), tVM = C('Virginia and Mumbai hold'),
    tF = C('Frankfurt holds one of three'), tCost = C('The cost is errors'), tSplit = C('Then there is split brain'), tT4 = C('The old leader is at term four'), tT5 = C('the new one at term five'),
    tStore = C('Storage rejects the write');

  // ============================================ the rule: more than half
  {
    const html = `
      <div style="font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">CONSISTENCY FOR THE STOCK COUNT</div>
      <div style="position:relative;height:210px;margin-top:30px">
        <div id="r0" style="position:absolute;left:0;top:0;font:600 92px/1.08 var(--sans);letter-spacing:-.04em">Only one side may write.</div>
        <div id="r1" style="position:absolute;left:0;top:0;font:600 92px/1.08 var(--sans);letter-spacing:-.04em">More than half of the voters <span style="color:var(--lilac-edge)">may write.</span></div></div>
      <div id="r2" style="font:500 46px/1.25 var(--sans);color:var(--ink-2);margin-top:26px">They choose a leader and accept writes.</div>
      <div id="r3" style="margin-top:26px;display:inline-flex;gap:16px;align-items:center;font:500 46px/1.25 var(--sans);color:var(--ink-2)">${K.cross(46)} Every other group refuses.</div>`;
    const card = S.mk(html, 'left:250px;top:250px;width:1420px;padding:56px 70px 64px', S.main, 'card');
    S.rv(card, t0, { tilt: true, out: tTwo - .3, d: .8 });
    K.show(S, card.querySelector('#r0'), t0 + .2, { dy: 12, out: tRule - .15, od: .3 }); K.show(S, card.querySelector('#r1'), tRule + .05, { dy: 12 });
    K.show(S, card.querySelector('#r2'), tHalf - .1, { dy: 12 }); K.show(S, card.querySelector('#r3'), tHalf + 2.6, { dy: 12 });
  }

  // ============================================ two regions can't
  {
    const html = `
      ${K.node(330, 150, 'server', 'Virginia', '1 vote of 2', 'mist')}
      ${K.node(1070, 150, 'server', 'Frankfurt', '1 vote of 2', 'mist')}
      <svg width="1400" height="420" style="position:absolute;left:0;top:0;overflow:visible"><path d="M470 150 H930" stroke="var(--alert)" stroke-width="4" stroke-dasharray="14 12" fill="none"/>
        <path d="M675 120 l50 60 M725 120 l-50 60" stroke="var(--alert)" stroke-width="8" stroke-linecap="round" fill="none"/></svg>
      <div id="n" style="position:absolute;left:0;width:1400px;top:290px;text-align:center;font:600 54px/1.2 var(--sans);letter-spacing:-.02em">1 of 2 is not more than half</div>
      <div id="b" style="position:absolute;left:0;width:1400px;top:370px;text-align:center">${K.pill(K.cross(32) + ' both sides refuse: no orders at all', 'var(--alert)', 'rgba(255,138,138,.12)', 'font-size:34px;padding:10px 28px 10px 10px')}</div>`;
    const card = S.mk(html, 'left:260px;top:270px;width:1400px;height:480px', S.main, 'card');
    S.rv(card, tTwo - .1, { tilt: true, out: tThird - .3, d: .8 });
    K.show(S, card.querySelector('#n'), tTwo + 1.4, { dy: 12 }); K.show(S, card.querySelector('#b'), C('because each would hold') + 1.6, { dy: 12 });
  }

  // ============================================ three voters
  S.fig('cap-majority', { in: tThird - .1, out: tCost - .3, maxH: 780, cy: 525, od: .5,
    anchors: [[tThird - .1, 0], [tCut - .1, 1], [tVM - .1, 2], [tF - .1, 3]] });

  // ============================================ the cost: time
  {
    const seg = [['to the leader in Virginia', '~40 ms', 300], ['Virginia and Frankfurt agree', '~80 ms', 600], ['the reply', '~40 ms', 300]];
    let x = 0;
    const html = `${K.kick('THE PRICE OF ONE TRUTH: A WRITE FROM FRANKFURT', 'left:44px;top:34px')}` + seg.map((g, i) => { const l = 44 + x + (i ? 6 * i : 0); x += g[2];
      return `<div id="g${i}" style="position:absolute;left:${l}px;top:130px;width:${g[2] - 6}px;height:96px;border-radius:18px;background:rgba(255,138,138,.12);border:2px solid var(--alert);display:flex;align-items:center;justify-content:center;font:600 40px/1 var(--mono);color:var(--alert)">${g[1]}</div>
        <div id="t${i}" style="position:absolute;left:${l}px;top:244px;width:${g[2] - 6}px;text-align:center;font:500 30px/1.25 var(--sans);color:var(--ink-2)">${g[0]}</div>`; }).join('') + `
      <div id="tot" style="position:absolute;left:44px;top:350px;width:1312px;text-align:center;font:600 120px/1 var(--mono);letter-spacing:-.04em;color:var(--alert)">about 160 ms</div>
      <div id="two" style="position:absolute;left:44px;top:500px;width:1312px;text-align:center;font:500 42px/1.2 var(--sans);color:var(--ink-2)">two cross-region round trips</div>`;
    const card = S.mk(html, 'left:260px;top:250px;width:1400px;height:600px', S.main, 'card');
    S.rv(card, tCost - .1, { tilt: true, out: tSplit - .3, d: .8 });
    const $ = id => card.querySelector('#' + id), tW = C('A write from Frankfurt takes');
    [0, 1, 2].forEach(i => { K.show(S, $('g' + i), tCost + .9 + i * .55, { dy: 12, s: .94 }); K.show(S, $('t' + i), tCost + 1.1 + i * .55, { dy: 8 }); });
    K.show(S, $('tot'), C('about one hundred and sixty') - .2, { dy: 14 }); K.show(S, $('two'), C('two cross-region round trips') - .1, { dy: 10 });
  }

  // ============================================ split brain
  S.fig('cap-split-brain', { in: tSplit - .1, out: tipAt - .3, maxH: 780, cy: 525, od: .5,
    anchors: [[tSplit - .1, 0], [tT4 - .1, 0], [tT5 - .9, 1], [tStore - .5, 2], [C('tagged term four') + .1, 3]] });

  S.dimMain(tipAt);
  K.tipList(S, tipAt, [
    ['Refusing needs a majority of the voters', C('say that refusing needs a majority')],
    ['Two regions are not enough: add a third', C('Ask for a third region')],
    ['The cost: errors on the minority side', C('And name the cost')],
  ]);
};

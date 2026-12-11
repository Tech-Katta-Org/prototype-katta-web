SCENES['s05-per-feature'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const t0 = Math.max(C('Uber Eats chooses per feature') - .2, S.docked());
  const tAcc = C('Accept where a stale answer'), tThird = C('there is a third way'), t18 = C('At eighteen hundred'), tSix = C('Uber Eats gives six'), tEach = C('Each region sells its own share'),
    tCost = C('The cost is that one region');

  S.fig('cap-per-feature', { in: t0, out: tThird - .4, maxH: 780, cy: 525, od: .5,
    anchors: [[t0, 0], [C("a user's account balance") + .6, 1], [tAcc - .1, 2], [C("the rider's location") + .3, 3]] });

  S.fig('cap-escrow', { in: tThird - .1, out: tipAt - .3, maxH: 780, cy: 525, od: .5,
    anchors: [[tThird - .1, 0], [t18, 0], [tSix - .1, 1], [tEach - .3, 2], [tCost - .1, 3]] });

  S.dimMain(tipAt);
  K.tipList(S, tipAt, [
    ['Decide per feature, not per system', C('decide per feature')],
    ['Start from the cost of a wrong answer', C('Start from the cost of a wrong answer')],
    ['Say what the user sees', C('And say what the user sees')],
  ]);
};

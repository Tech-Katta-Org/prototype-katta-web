SCENES['s06-broken-racing'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview'), tRace = C('Now racing');

  // ================================================== A: broken: 20,000 phones reconnect (the article's figure)
  S.fig('hta-reconnect', { in: C('Next broken') - .2, out: tRace - .3, maxW: 1640, cy: 520, od: .6,
    map: K.steps([[C('A tracking server dies') - .2, 0], [C('If they all reconnect') - .2, 1], [C('So each phone waits') - .2, 2], [C('On every reconnect') - .2, 3]]) });
  const bo = S.mk(K.pill('backoff with jitter', 'var(--mint-edge)', 'rgba(61,220,151,.16)', 'font-size:32px;padding:10px 28px'), 'left:0;width:1920px;top:880px;text-align:center');
  S.rv(bo, C('That is backoff with jitter') - .1, { d: .5, dy: 16, out: C('On every reconnect') - .2, od: .4 });

  // ================================================== B: racing: a version on every change (the article's figure)
  S.fig('hta-race', { in: tRace - .2, out: tipAt - .3, maxW: 1640, cy: 520, od: .6,
    map: K.steps([[C('The restaurant marks') - .2, 0], [C('Meanwhile Leo taps') - .2, 1], [C('If the late retry') - .2, 2], [C('The retry still expects') - .2, 3]]) });
  const ver = S.mk(K.pill('a version on every change', 'var(--mint-edge)', 'rgba(61,220,151,.16)', 'font-size:32px;padding:10px 28px'), 'left:0;width:1920px;top:880px;text-align:center');
  S.rv(ver, C('The fix is a version number') - .1, { d: .5, dy: 16, out: C('The retry still expects') - .2, od: .4 });

  S.dimMain(tipAt);
  S.tip(tipAt, 'For each push, say what breaks first,<br>the fix, and what it costs.');
};

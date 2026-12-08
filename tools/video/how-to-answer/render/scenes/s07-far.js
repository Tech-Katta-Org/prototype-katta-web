SCENES['s07-far'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');

  // ================================================== each region tracks its own orders (the article's figure)
  S.fig('hta-regions', { in: C('Last far') - .2, out: tipAt - .3, maxW: 1640, cy: 520, od: .6,
    map: K.steps([[C('Sofia Leo and the restaurant') - .2, 0], [C('A customer in London') - .2, 1], [C('Nothing on the tracking path') - .2, 2], [C('What does cross') - .2, 3]]) });
  const own = S.mk(K.pill('tracking never needs another continent', 'var(--mint-edge)', 'rgba(61,220,151,.16)', 'font-size:32px;padding:10px 28px'), 'left:0;width:1920px;top:880px;text-align:center');
  S.rv(own, C('Tracking never needs') - .1, { d: .5, dy: 16, out: C('Nothing on the tracking path') - .2, od: .4 });

  S.dimMain(tipAt);
  S.tip(tipAt, 'Push hardest where<br>the promise is strictest.');
};

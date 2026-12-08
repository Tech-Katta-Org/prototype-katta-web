SCENES['s09-recap'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tEnd = C('Read the full guide'), tWords = C('Promise path pressure then land it');
  S.chapterHold = C('Here is the whole answer'); // dock the chapter title as the voice starts, before the figure comes in

  // ================================================== A: the whole answer on one line (the article's figure, its cursor driven by the voice)
  const CD = 18 * .7; // the figure's loop: pace(18)
  const A = [[C('Here is the whole answer') + .6, 0], [C('Twelve on the path'), 6], [C('Twenty on pressure'), 18], [C('Then a few to land it'), 38], [C('and the last few'), 42], [S.endOf('for her questions'), 44.9]];
  const minute = t => {
    if (t <= A[0][0]) return 0;
    for (let i = 1; i < A.length; i++) if (t <= A[i][0]) return lerp(A[i - 1][1], A[i][1], (t - A[i - 1][0]) / (A[i][0] - A[i - 1][0]));
    return 44.9;
  };
  S.fig('hta-clock', { in: C('on one line') - .1, out: tWords - .3, maxW: 1640, cy: 520, od: .6, map: t => minute(t) / 45 * CD });

  // ================================================== B: the method in four words, and where it works
  const words = [['Promise', tWords], ['Path', C('path pressure then')], ['Pressure', C('pressure then land')], ['land it', C('then land it')]];
  const row = S.mk(words.map(([w], i) => `${i ? '<span style="color:var(--ink-3)">·</span>' : ''}<span class="w">${w}</span>`).join(''), 'left:0;width:1920px;top:300px;display:flex;justify-content:center;gap:34px;font:600 104px/1 var(--sans);letter-spacing:-.045em');
  S.rv(row, tWords - .1, { panel: true, d: .5, dy: 30, out: tEnd - .3, od: .5 });
  const ws = [...row.querySelectorAll('.w')];
  S.each(t => ws.forEach((w, i) => { const k = P(t, words[i][1] - .08, .3); w.style.color = k > .5 ? 'var(--mint)' : `rgba(255,255,255,${lerp(.25, 1, k).toFixed(3)})`; }));
  const qs = [['URL shortener', C('from a URL shortener')], ['order tracking', C('from a URL shortener') + .6], ['payments', C('to payments')]];
  const chips = S.mk(qs.map(([q]) => `<span class="q">${K.pill(q, 'var(--ink)', 'rgba(255,255,255,.07)', 'font-size:36px;padding:14px 32px')}</span>`).join(''), 'left:0;width:1920px;top:520px;display:flex;justify-content:center;gap:24px');
  S.rv(chips, C('The same method works') - .1, { d: .5, dy: 20, out: tEnd - .3, od: .5 });
  const qe = [...chips.querySelectorAll('.q')];
  S.each(t => qe.forEach((e, i) => { const a = P(t, qs[i][1] - .1, .35); e.style.opacity = a; e.style.transform = `translateY(${(1 - a) * 14}px)`; }));

  // ================================================== end card
  const head = S.mk('Read the full guide,<br>free', 'left:0;width:1920px;top:250px;text-align:center;font:600 124px/1.06 var(--sans);letter-spacing:-.05em');
  S.rv(head, tEnd - .1, { panel: true, d: 1, dy: 44, s: .98 });
  const url = S.mk('tech.katta.cc', 'left:0;width:1920px;top:596px;text-align:center;font:500 84px/1 var(--mono);color:var(--acc-edge);letter-spacing:-.01em');
  S.rv(url, C('at tech dot katta') - .1, { d: .9, dy: 28 });
  const mark = S.mk(`<div style="width:46px;height:46px;border-radius:15px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 46px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`, 'left:0;width:1920px;top:780px;display:flex;justify-content:center;align-items:center;gap:20px');
  S.rv(mark, tEnd + 1.2, { d: 1, dy: 20 });
  const line = S.mk('', 'left:660px;width:600px;top:552px;height:4px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--mint),transparent)');
  S.each(t => { const a = P(t, tEnd + .6, 1.1, ease.o4); line.style.opacity = a; line.style.transform = `scaleX(${a})`; });
  S.hideChapter = tEnd + .1;
};

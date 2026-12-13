/* Scene 10: the page appears. The finished page is on the phone and one huge number, 146 ms. The meter at the
   bottom lifts up and unfolds into five bars, so the viewer sees it is the same time.
   Picture to remember: one number, 146 ms, and the five parts it is made of. */
SCENES['s10-the-page-appears'] = S => {
  // fade out a little earlier than the default, so this scene's text is mostly gone when scene 11's text arrives (less overlap in the cross-fade)
  S.outAt = -.5;
  const { P, ease, K, GLOBE, M } = S, { C, T, R, g } = K, cue = S.cue, lerp = (a, b, k) => a + (b - a) * k;
  // the globe slides out to the left again
  GLOBE.key(S.start, { cx: 40, cy: 300, r: 270, lam: -139, phi: 14 }).key(S.start + 1.5, { cx: -420, lam: -150 });

  const page = cue('The page arrives'), draws = cue('draws it'), total = cue('Our fastest try'), unfold = cue('Finding the address'), conn = cue('Connecting and securing'), rest = cue('waiting for the answer');
  // The last step, Download (11 ms), fills as the page arrives; the bar is then full at 146 ms
  M.fill(4, page, draws);
  const ROWS = [['Find', 5], ['Connect', 7], ['Secure', 13], ['Wait for the answer', 110], ['Download', 11]];
  const fill = [C.req, C.req, C.req, C.wait, C.ans];
  // the bar's segments lift off the bottom and become the rows of the five bars: the same pieces, so the same time
  const lift = t => P(t, unfold - .6, 1.3, ease.io2) * (1 - P(t, S.end - .5, .5));
  M.lift = lift;

  S.draw(t => {
    const ex = S.exit(t), L = P(t, unfold - .6, 1.3, ease.io2), mt = M.at(t);
    // the phone shows the page once it arrives
    const pk = P(t, page, .6);
    let s = K.phone(130, 60, 520, (x, y, wd) => g(pk, T(x + wd / 2, y + 190, 'Google', 46, C.lightInk, { a: 'middle', w: 600 }) + R(x + 20, y + 222, wd - 40, 46, 23, C.ink, `stroke="${C.lightLine}" stroke-width="3"`) +
      `<circle cx="${x + 46}" cy="${y + 244}" r="8" fill="none" stroke="${C.lightInk2}" stroke-width="3"/><path d="M${x + 52} ${y + 250}l7 7" stroke="${C.lightInk2}" stroke-width="3"/>` + K.tag(x + 30, y + 330, 'about 31 kB', C.lightLine, C.lightInk, 22), { dy: (1 - pk) * 10 }));
    // the number: the timer stops at 146 ms
    const nk = P(t, total - .1, .7);
    s += g(nk, T(500, 170, Math.round(146 * nk) + ' ms', 120, C.ink, { m: 1 }) + T(506, 226, 'from Go to the whole page, in our fastest try', 25, C.ink3));
    // the five bars: each row's piece travels from its place in the bottom bar to its row
    // Why: the blocks must land first and only then get their labels, or the flying blocks pass over the words.
    const landed = unfold + .65, labelsIn = P(t, landed, .35), settle = P(t, unfold + .5, .4);
    // while one row is spoken about the others are dimmed (Download too); when the voice is done they are all bright
    const all = P(t, S.endOf('answer') + .4, .5);
    ROWS.forEach(([n, v], i) => {
      const y = 288 + i * 60, sg = mt.segs[i], w = Math.max(6, v / 110 * 330);
      const focus = i === 0 ? P(t, unfold + .5, .3) * (1 - P(t, conn - .1, .3)) : i < 3 ? P(t, conn - .1, .3) * (1 - P(t, rest - .1, .3)) : i === 3 ? P(t, rest - .1, .3) * (1 - all) : 0;
      const op = .45 + .55 * Math.max(focus, all);
      const x = lerp(sg.x, 760, L), yy = lerp(694, y, L), ww = lerp(sg.w - 2, w, L), hh = lerp(14, 32, L);
      s += g(labelsIn * op, T(506, y + 24, n, 25, C.ink, { w: 600 }) + T(774 + w, y + 25, v + ' ms', 24, C.ink, { m: 1 }));
      if (L > 0.004) s += `<g opacity="${lerp(1, op, settle).toFixed(3)}">${R(x, yy, ww, hh, lerp(3, 6, L), fill[i])}</g>`;
    });
    return g(ex, s);
  });
  S.panel('page', page, S.end - .5); S.panel('number', total, S.end - .5);
};

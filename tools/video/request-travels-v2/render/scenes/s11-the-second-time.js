/* Scene 11: the second time. Two rows. The first visit has four blocks. In the second, three of them fall away
   (outlines marked Skipped) and the last one gets shorter: the number drops from 145 to 102.
   Picture to remember: the second visit skips three blocks: 145 ms becomes 102 ms. */
SCENES['s11-the-second-time'] = S => {
  // fade out a little earlier than the default, so this scene's text is mostly gone when scene 12's text arrives (less overlap in the cross-fade)
  S.outAt = -.5;
  const { P, ease, K, M, MOP } = S, { C, T, R, g } = K, cue = S.cue, lerp = (a, b, k) => a + (b - a) * k;
  // this scene is a separate test (the first byte only), so the whole-trip bar stays but dims
  MOP.key(S.start, { op: 1 }).key(S.start + .6, { op: .35 });
  const again = cue('loads it again'), address = cue('still has the address'), open = cue('still open'), skip = cue('skips straight'), twice = cue('say hello twice');
  const BL = [['Find', 120, 126, C.req], ['Connect', 260, 146, C.req], ['Secure', 420, 146, C.req], ['Ask and wait', 580, 580, C.wait]];
  // draws one row of blocks; fall[i] is how far block i has fallen away (0 to 1) and `shrink` how much shorter the last block is
  const row = (y, title, num, fall, shrink, op) => {
    let s = T(120, y, title, 32, C.ink, { w: 700 }) + T(1160, y, num, 52, C.ink, { a: 'end', m: 1 });
    BL.forEach(([n, x, w, f], i) => {
      const k = i < 3 ? fall[i] : 0, ww = i === 3 ? lerp(w, 430, shrink) : w;
      if (k < 1) s += g(Math.max(0, 1 - k * 2), R(x, y + 26 + 34 * k, ww, 76, 14, f) + T(x + ww / 2, y + 73 + 34 * k, n, 24, C.card, { a: 'middle', w: 600 }));
      // the empty outline that stays where a block was, marked Skipped
      if (k > .4) s += g((k - .4) / .6, R(x, y + 26, w - 4, 76, 14, 'none', `stroke="${C.ink3}" stroke-width="2" stroke-dasharray="5 9"`) + T(x + w / 2, y + 73, 'Skipped', 24, C.ink3, { a: 'middle', w: 600 }));
    });
    return g(op, s);
  };
  S.draw(t => {
    const ex = S.exit(t), r1 = P(t, S.start - .1, .5)   // the first row is there as the scene arrives, so the cross-fade from scene 10 never leaves the frame empty
    , r2 = P(t, again - .2, .5);
    const f = [P(t, address, .5, ease.io2), P(t, open, .5, ease.io2), P(t, open + .25, .5, ease.io2)], sh = P(t, skip, .9, ease.io2);
    const n2 = Math.round(lerp(145, 102, sh));
    let s = row(120, 'First visit', '145 ms', [0, 0, 0], 0, r1) + row(350, 'Second visit, same connection', n2 + ' ms', f, sh, r2);
    s += g(P(t, twice - .2, .5), T(640, 540, 'Don’t say hello twice', 30, C.ink, { a: 'middle', w: 600 }));
    s += g(r1, T(640, 585, 'Time until the first byte of the page arrives, in our own test', 22, C.ink3, { a: 'middle' }));
    return g(ex, s);
  });
  S.panel('rows', S.start, S.end - .5);
};

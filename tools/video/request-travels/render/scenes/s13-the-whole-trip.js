/* Scene 13: the whole trip. The globe with the short trip drawn on it (the request out, the answer back), three
   short lines and our address. The journey replays in one second, then the globe keeps turning slowly until the end.
   Picture to remember: the short trip drawn on the globe, and our address. */
SCENES['s13-the-whole-trip'] = S => {
  const { P, ease, K, GLOBE, M, MOP } = S, { C, T, R, g, dot, Path, bez, packet } = K, cue = S.cue, clamp = S.clamp;
  const SYD = [151.2, -33.9];
  // the globe waits off the left edge, then glides in and turns slowly until the end (about one and a half degrees a second)
  GLOBE.key(S.start - .6, { cx: -420, cy: 305, r: 275, lam: -150, phi: 14 }).key(S.start + 1.2, { cx: 925, lam: -130 }).key(S.end + .6, { lam: -145 })   // the key sits past the end so the turn does not slow to a stop in the last second;
  MOP.key(S.start, { op: .35 }).key(S.start + .8, { op: 1 });

  const replay = S.start + 1.5, l1 = cue('A name became'), l2 = cue('An address became'), l3 = cue('And a connection'), blink = cue('blink'), site = cue('Read the full article');
  // The journey replays in one second: the bar starts again and its five pieces fill one after another in 1 s
  // Why: a second run of the same bar shows the whole trip at the speed of a blink.
  M.run(replay);
  let acc = replay; [5, 7, 13, 110, 11].forEach((v, i) => { M.fill(i, acc, acc + v / 146); acc += v / 146; });

  S.draw((t, G) => {
    const ex = S.exit(t), [sx, sy] = G.p(SYD);
    let s = '';
    // the short trip: out (coral) and back (white), a tiny loop beside Sydney
    const lo = Path(bez([sx, sy], [sx - 4, sy - 30], [sx - 27, sy - 40], [sx - 28, sy - 20], 24)), lb = Path(bez([sx - 28, sy - 20], [sx - 29, sy + 4], [sx - 9, sy + 8], [sx - 2, sy + 2], 24));
    const B = P(t, replay, 1, ease.lin), shown = t >= replay;
    s += g(P(t, S.start + 1.2, .4), dot(sx, sy, 8, C.req));
    s += g(shown ? 1 : 0, lo.solid(0, clamp(B * 2), C.req, 5) + lb.solid(0, clamp(B * 2 - 1), C.ans, 4));
    if (B > 0 && B < 1) s += packet(B < .5 ? lo : lb, B < .5 ? B * 2 : B * 2 - 1, B < .5 ? C.req : C.ans, 5);
    // the three lines, each as it is said, and our address
    [['A name became an address.', 80, 200, l1], ['An address became a connection.', 80, 256, l2], ['A connection became a page.', 80, 312, l3]].forEach(([w, x, y, a]) => {
      // not before the globe has cleared the left side. Why: a line that starts while the globe is still passing would overlap it.
      const k = P(t, Math.max(a - .1, S.start + 1.25), .45);
      s += g(k * ex, T(x, y, w, 31, C.ink, { w: 600 }), { dy: (1 - k) * 12 });
    });
    const sk = P(t, site - .2, .5);
    s += g(sk, T(80, 430, 'tech.katta.cc', 44, C.ink, { w: 700 }) + T(80, 470, 'Read the full article', 24, C.ink3), { dy: (1 - sk) * 12 });
    return g(ex, s);
  });
  S.panel('lines', l1, S.end - .5);
};

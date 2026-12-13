/* Scene 6: which Google answered? The largest globe in the video: a long dotted arc to Singapore (63 ms there and
   back, for light in a glass cable) against a tiny loop beside Sydney (7 ms in our own test).
   Picture to remember: a long trip to Singapore against a tiny loop beside Sydney: 63 ms against 7 ms. */
SCENES['s06-which-google-answered'] = S => {
  const { P, ease, K, GLOBE, M } = S, { C, T, R, g, dot, tag, Path, bez, packet } = K, cue = S.cue, lerp = (a, b, k) => a + (b - a) * k;
  const SYD = [151.2, -33.9], SIN = [103.8, 1.35];
  // the globe waits off the left edge through scene 5, then glides in and grows to its largest size; a slow turn after
  GLOBE.key(S.start - .5, { cx: -420, cy: 310, r: 270, lam: -136, phi: 14 }).key(S.start + 1.9, { cx: 690, lam: -128 }).key(S.end - .6, { lam: -134 });

  const sing = cue('Google has one in Singapore'), light = cue('But even light'), back = S.endOf('and back'), seven = cue('about seven'), close = cue('close to us'), doors = cue('front doors');
  // places where Google keeps front doors near its users: a few examples on the side we see
  const DOORS = [[139.7, 35.7], [72.9, 19.1], [106.8, -6.2], [115.9, -32], [174.8, -36.8], [121, 14.6]];

  // the tiny loop beside Sydney: out to a near front door and straight back
  const loop = (sx, sy) => [Path(bez([sx, sy], [sx - 4, sy - 30], [sx - 27, sy - 40], [sx - 28, sy - 20], 24)), Path(bez([sx - 28, sy - 20], [sx - 29, sy + 4], [sx - 9, sy + 8], [sx - 2, sy + 2], 24))];

  // Scene 5 ran the whole trip to 146 ms; here the bar visibly rewinds to 25 ms (find, connect, secure done) before
  // the voice starts, because the next scenes tell the same trip again, step by step, and fill the bar once more.
  const rw0 = S.start + .1, rw1 = S.start + 1.4;
  M.fill(3, rw0, rw1, 1, 0); M.fill(4, rw0, rw1, 1, 0);

  S.draw((t, G) => {
    const ex = S.exit(t), [sx, sy] = G.p(SYD), [ix, iy] = G.p(SIN);
    const arc = Path(G.arcPts(SYD, SIN, .22, 60));
    let s = g(P(t, rw0, .3) * (1 - P(t, rw1 + .6, .4)) * ex, tag(80, 548, 'Back to the first hello', C.sunken, C.ink, 22));   // says why the bar runs backwards
    // Phase A: the long trip crawls out (coral) and back (white) while its number counts to 63
    const A = P(t, light, back - light, ease.lin) * 2, out = clamp(A), ret = clamp(A - 1), dimA = P(t, seven - .2, .5);
    const arcOp = ex * (1 - .65 * dimA);
    s += g(P(t, sing - .1, .4) * ex, dot(ix, iy, 10, C.wait));
    s += g(arcOp, arc.dots(0, out, C.req, 2.6, 13) + arc.dots(1 - ret, 1, C.ans, 2.6, 13));
    if (A > 0 && A < 2) s += packet(arc, A < 1 ? A : 2 - A, A < 1 ? C.req : C.ans, 7, ex);
    // Phase B: the replay. The short loop goes out and back in a blink while the long trip has barely left (11%)
    const B = P(t, seven - .1, .7, ease.lin), ghost = P(t, seven - .1, .7, ease.o2) * .11;
    if (B > 0) s += g(ex * (1 - P(t, doors - .3, .4)), packet(arc, ghost, C.req, 6, 1));
    s += g(P(t, seven - .3, .3) * ex, `<circle cx="${sx}" cy="${sy}" r="44" fill="${C.req}" opacity=".18"/>`);
    const [lo, lb] = loop(sx, sy);
    s += g(ex, lo.solid(0, clamp(B * 2), C.req, 5) + lb.solid(0, clamp(B * 2 - 1), C.ans, 4));
    s += g(ex, dot(sx, sy, 8, C.req));
    if (B > 0 && B < 1) s += packet(B < .5 ? lo : lb, B < .5 ? B * 2 : B * 2 - 1, B < .5 ? C.req : C.ans, 5, ex);
    // the front doors: lilac dots near users, all over the globe
    DOORS.forEach((d, i) => { if (G.visible(d)) { const [x, y] = G.p(d); s += g(P(t, doors + .1 * i, .4) * ex, dot(x, y, 6, C.lb)); } });
    s += g(P(t, doors - .1, .4) * ex, tag(70, 430, 'Front doors near users', C.lb, C.lightInk, 22));
    // left: the long trip and its number; right: what we measured
    s += g(P(t, sing, .4) * ex, tag(70, 150, 'Singapore and back', C.sunken, C.ink, 24)) + g(P(t, sing, .4) * ex, K.path(`M312 170C380 165 440 190 ${ix - 22} ${iy - 6}`, C.wait, 2));
    const n = Math.round(63 * clamp(A)), n2 = Math.round(7 * clamp(B));
    s += g(P(t, light - .1, .4) * ex, T(80, 252, n + ' ms', 64, C.ink, { m: 1 }) + T(80, 296, 'at best, for light', 22, C.ink3) + T(80, 324, 'in a glass cable', 22, C.ink3));
    s += g(P(t, seven - .3, .4) * ex, tag(985, 352, 'Google said hello in', C.ans, C.card, 22) + T(1230, 468, n2 + ' ms', 72, C.ink, { a: 'end', m: 1 }) + T(1230, 506, 'in our own test', 22, C.ink3, { a: 'end' }));
    return s;
  });
  const clamp = S.clamp;
  S.panel('long trip', sing, S.end - .5); S.panel('short loop', seven, S.end - .5);
};

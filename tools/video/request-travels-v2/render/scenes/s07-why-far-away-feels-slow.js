/* Scene 7: why far away feels slow. The globe turns to the Atlantic: a dot on Germany, a server in the US and two bars,
   525 ms when every hello crosses the ocean and 201 ms when the hellos stay in Europe.
   Picture to remember: the same trip twice: 525 ms when every hello crosses the ocean, 201 ms when it does not. */
SCENES['s07-why-far-away-feels-slow'] = S => {
  const { P, ease, K, GLOBE } = S, { C, T, R, g, dot, tag, Path, packet } = K, cue = S.cue, clamp = S.clamp;
  const DE = [10, 51], US = [-95, 41], NEAR = [4.9, 52.4];
  // the globe turns from Asia to the Atlantic (about 170 degrees) and settles on the left
  GLOBE.key(S.start - .3, { cx: 690, cy: 310, r: 270, lam: -134, phi: 14 }).key(S.start + 2.2, { cx: 330, cy: 315, r: 245, lam: 42, phi: -42 }).key(S.end - .5, { lam: 38 });

  const rt = cue('round trip'), de = cue('a user in Germany'), us = cue('a server in the United States');
  const b1 = cue('With every hello'), b1e = S.endOf('twenty-five milliseconds'), b2 = cue('With a front door nearby'), b2e = S.endOf('two hundred and one'), pay = cue('distance is paid');
  const BARS = [['All the hellos cross the ocean', 525, 170, b1, b1e], ['Hellos with a front door nearby', 201, 350, b2, b2e]];

  S.draw((t, G) => {
    const ex = S.exit(t), d = G.p(DE), u = G.p(US), nr = G.p(NEAR);
    const long = Path(G.arcPts(DE, US, .2, 60)), short = Path(G.arcPts(DE, NEAR, .5, 24));
    let s = '';
    // the places: a user in Germany (coral, the request starts there) and a server in the US (the server's own colour)
    s += g(P(t, de - .1, .4) * ex, dot(d[0], d[1], 10, C.req) + tag(d[0] - 40, d[1] + 22, 'Germany'));
    s += g(P(t, us - .1, .4) * ex, dot(u[0], u[1], 10, C.server) + tag(u[0] - 50, u[1] + 22, 'Server, US', C.server));
    const faint = P(t, rt - .2, .5) * ex * .5;
    s += g(faint, long.dots(0, 1, C.wait, 2.4, 13));
    // "every hello is a round trip": one trip out and back, as an example
    const demo = P(t, rt - .1, 1.6, ease.io2) * 2;
    if (demo > 0 && demo < 2) s += packet(long, demo < 1 ? demo : 2 - demo, demo < 1 ? C.req : C.ans, 7, ex);
    // first bar: the hellos cross the ocean again and again (six round trips) while the bar grows
    const k1 = P(t, b1, b1e - b1, ease.lin), cyc = k1 * 6, ph = cyc % 1, c2 = ph * 2;
    if (k1 > 0 && k1 < 1) s += packet(long, c2 < 1 ? c2 : 2 - c2, c2 < 1 ? C.req : C.ans, 7, ex);
    // second bar: a front door near Germany answers the hellos (short hops), and only the question crosses once
    s += g(P(t, b2 - .3, .4) * ex, dot(nr[0] + 14, nr[1] - 8, 7, C.lb) + tag(nr[0] - 30, nr[1] - 52, 'front door', C.lb, C.lightInk, 19));
    const k2 = P(t, b2, b2e - b2, ease.lin);
    if (k2 > 0 && k2 < .78) { const h = (k2 / .78 * 4) % 1, hh = h * 2; s += packet(short, hh < 1 ? hh : 2 - hh, hh < 1 ? C.req : C.ans, 6, ex); }
    if (k2 >= .78 && k2 < 1) s += packet(long, (k2 - .78) / .22, C.req, 7, ex);
    // the bars: label, grey bar that grows to its time (waiting is grey), and the number at its end
    BARS.forEach(([name, v, y, a, e]) => {
      const k = P(t, a, e - a, ease.lin), w = v * .72, o = P(t, a - .3, .4) * ex;
      s += g(o, T(680, y, name, 28, C.ink, { w: 700 }) + R(680, y + 22, Math.max(w * k, 2), 64, 12, C.wait) + T(696 + w * k, y + 69, Math.round(v * k) + ' ms', 42, C.ink, { m: 1 }), { dy: (1 - P(t, a - .3, .4)) * 10 });
    });
    s += g(P(t, b1 - .5, .5) * ex, T(680, 475, 'Time to the first byte, in Google’s own test', 22, C.ink3));
    // the lesson comes after both bars are done: said early it would stand alone on the screen with nothing to explain
    s += g(P(t, Math.max(pay, b2e) + .3, .5) * ex, T(680, 545, 'Distance is paid on every round trip', 28, C.ink, { w: 600 }));
    return s;
  });
  S.panel('countries', de, S.end - .5); S.panel('bars', b1, S.end - .5);
};

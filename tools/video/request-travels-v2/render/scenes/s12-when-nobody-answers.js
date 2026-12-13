/* Scene 12: when nobody answers. The same road, but the database is dark with a white cross. Below it, three bars
   show how long each part waits; the shortest one stops first.
   Picture to remember: a dark database, and three waits that end in the right order. */
SCENES['s12-when-nobody-answers'] = S => {
  const { P, ease, K, MOP } = S, { C, T, R, g, path, Path, packet } = K, cue = S.cue, clamp = S.clamp;
  const nobody = cue('never answers'), stuck = cue('stuck waiting'), limit = cue('a limit'), order = cue('The order matters'), first = cue('give up first'), msg = cue('useful message'), phoneFirst = cue('her phone gives up first'), nobodyWork = cue('for nobody');
  // the whole-trip bar stays dimmed in this scene: the waits below are examples, not part of the 146 ms
  MOP.key(S.start, { op: .35 });
  // example waits (seconds): the app server gives up first, then the load balancer, then the phone; shown on one time scale
  const TO = [['App server', 2, 120, 0.2], ['Load balancer', 5, 300, 0.5], ['Phone', 10, 600, 1]];
  // The bars grow together at one speed, from "give up first" to "her phone gives up first": the server (2 s) stops first,
  // the load balancer (5 s) next, the phone (10 s) last, so the phone only gives up in the last sentence.
  // Why: the old window ended at "give up first", which put a cross on the phone's bar before the message was sent.
  const grow = [first - .6, phoneFirst + .3];
  const road = Path([[150, 150], [320, 150], [470, 150], [640, 150], [800, 150], [905, 150]]);

  S.draw(t => {
    const ex = S.exit(t), r = P(t, nobody - .6, 1.3, ease.io2), snap = P(t, nobody + .5, .3), phoneDead = P(t, phoneFirst, .4);
    let s = '';
    // the road: phone, load balancer, server, database; the coral line runs toward the database and snaps before it
    const line = (a, b, f0, f1) => { const q = clamp((r - f0) / (f1 - f0)); return q > 0 ? path(`M${a} 150H${a + (b - a) * q}`, C.req, 6) : ''; };
    s += line(150, 320, 0, .3) + line(470, 640, .3, .62) + line(800, 905, .62, .9);
    // the snapped end of the line, then the database dims and a white cross lands on it
    s += g(snap, path('M905 150l14-16 10 30 12-20', C.req, 5));
    s += g(1 - .72 * snap, K.cyl(985, 84, 140, 3, C.db)) + g(snap, K.cross(1030, 120, 52, C.ink, 9)) + g(P(t, nobody + .7, .4), T(1055, 265, 'Database, not answering', 22, C.ink3, { a: 'middle' }));
    // the phone works until its own limit: the useful message lands on it (a white bubble), and only then does it give up
    const arrive = P(t, msg + .7, .4);
    s += g(1 - .72 * phoneDead, K.phone(90, 60, 180, () => g(arrive, R(104, 112, 62, 34, 12, C.ans) + R(114, 124, 42, 5, 2.5, C.lightInk, 'opacity=".5"') + R(114, 133, 28, 5, 2.5, C.lightInk, 'opacity=".5"')))) + g(phoneDead, K.cross(110, 110, 48, C.ink, 8));
    s += K.lb(334, 150) + K.srv(645, 121, C.server, true);
    // the three waits: they start together and grow at the same speed; each stops at its own limit
    const gk = P(t, grow[0], grow[1] - grow[0], ease.lin), appear = P(t, stuck - .6, .5);
    TO.forEach(([n, secs, w, share], i) => {
      const y = 304 + i * 68, k = Math.min(gk, share) / share, stopped = gk >= share, lead = i === 0 ? P(t, first - .1, .3) : 0;
      let o = T(290, y + 35, n, 26, C.ink, { a: 'end', w: 700 }) + R(320, y, w, 50, 12, C.card) + R(320, y, Math.max(w * Math.min(gk / share, 1), 4), 50, 12, C.wait);
      // a bar that has reached its limit stops, with a white cross at the end and the time it gave up after
      const done = P(t, grow[0] + share * (grow[1] - grow[0]), .3);
      o += g(P(t, limit - .1, .4) * (1 - done), `<rect x="${320 + w - 2}" y="${y - 6}" width="4" height="62" rx="2" fill="${C.ink}" opacity=".6"/>`);
      o += g(done, K.cross(332 + w, y + 16, 18, C.ink, 5) + T(364 + w, y + 36, 'gives up after ' + secs + ' s', 24, C.ink, { w: i ? 500 : 700 }));
      s += g(appear, o, { dy: (1 - appear) * 10 });
    });
    // "so there's still time to send Sofia a useful message": the answer runs back, white and dotted, to the phone
        s += g(ex, Path([[700, 182], [700, 250], [134, 250], [134, 243]]).dots(0, P(t, msg - .3, 1.0, ease.io2), C.ans, 3, 12));
    // "the servers keep working for nobody": the coral line goes on between the load balancer and the server
    const busy = P(t, phoneFirst + .3, .4) * 1, busyK = ((t - phoneFirst) * .55) % 1;
    if (busy > 0) s += g(busy, packet(Path([[400, 150], [640, 150]]), busyK, C.req, 6));
    s += g(P(t, first - .1, .5), T(640, 566, 'The one closest to the problem gives up first', 30, C.ink, { a: 'middle', w: 600 }));
    s += g(P(t, nobody, .5), T(320, 288, 'Example times', 22, C.ink3));
    return g(ex, s);
  });
  S.panel('road', S.start + .7, S.end - .5); S.panel('waits', stuck, S.end - .5);
};

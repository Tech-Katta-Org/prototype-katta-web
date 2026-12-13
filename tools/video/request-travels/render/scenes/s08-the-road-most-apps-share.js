/* Scene 8: the road most apps share. Five parts in a row, each with its own shape: phone, CDN, load balancer,
   app servers, database. A saved copy comes straight back from the CDN, then a second request travels the whole road.
   Picture to remember: one road: phone, CDN, load balancer, app servers, database. */
SCENES['s08-the-road-most-apps-share'] = S => {
  const { P, ease, K, GLOBE } = S, { C, T, R, g, path, Path, packet } = K, cue = S.cue, lerp = (a, b, k) => a + (b - a) * k;
  // the road holds on a little past the end, while scene 9's globe comes in and its room opens
  S.outAt = .1; S.tail = .7;
  // the globe leaves to the left and waits there through this scene
  GLOBE.key(S.start - .3, { cx: 330, cy: 315, r: 245, lam: 38, phi: -42 }).key(S.start + 1.4, { cx: -420, lam: 0, phi: 10 });

  const tPhone = cue('Most big apps'), tCdn = cue('a CDN'), tCopies = cue('keep copies'), hit = cue('the copy is there'), miss = cue('If not'), tLb = cue('a load balancer'),
    tSrv = cue('healthy server'), run = cue('runs the code'), tDb = cue('the database'), dim = cue('Now let’s see');
  // the road, left to right at y = 270; the parts keep these places in every later scene that shows the road
  const ROAD_ALL = Path([[175, 270], [1050, 270]]);
  const seg = (a, b) => Path([[a, 270], [b, 270]]);
  const lab = (x, a, b) => T(x, 440, a, 26, C.ink, { a: 'middle', w: 700 }) + T(x, 470, b, 21, C.ink3, { a: 'middle' });

  S.draw(t => {
    const ex = S.exit(t), focus = 1 - .55 * P(t, dim - .1, .5), pop = (a, d = .4) => P(t, a - .15, d), up = k => ({ dy: (1 - k) * 14 });
    let s = '';
    // faint road lines appear with the part they lead to
    const roadLine = (a, b, at) => g(pop(at) * .3, path(`M${a} 270H${b}`, C.ink3, 4));
    s += roadLine(175, 290, tCdn) + roadLine(430, 538, tLb) + roadLine(680, 800, tSrv) + roadLine(950, 1050, tDb);
    // parts pop up as they are named
    let k = pop(tPhone); s += g(k, K.phone(60, 160, 230, () => '') + lab(116, 'Phone', 'asks'), up(k));
    k = pop(tCdn); s += g(k, K.cdn(292, 222) + T(362, 440, 'CDN', 26, C.ink, { a: 'middle', w: 700 }), up(k)) + g(pop(tCopies), T(362, 470, 'keeps copies nearby', 21, C.ink3, { a: 'middle' }));
    k = pop(tLb); s += g(k, K.lb(548, 270) + T(610, 440, 'Load balancer', 26, C.ink, { a: 'middle', w: 700 }), up(k)) + g(pop(tSrv), T(610, 470, 'picks a healthy server', 21, C.ink3, { a: 'middle' }));
    k = pop(tSrv); s += g(k, K.srv(800, 162, C.server) + K.srv(800, 241, C.server, P(t, run - .2, .3) > .5) + K.srv(800, 320, C.server) + T(875, 440, 'App servers', 26, C.ink, { a: 'middle', w: 700 }), up(k)) + g(pop(run), T(875, 470, 'run the code', 21, C.ink3, { a: 'middle' }));
    k = pop(tDb); s += g(k, K.cyl(1052, 200, 140, 3, C.db) + T(1122, 440, 'Database', 26, C.ink, { a: 'middle', w: 700 }), up(k)) + g(pop(tDb + .3), T(1122, 470, 'keeps the data', 21, C.ink3, { a: 'middle' }));
    // request 1: it reaches the CDN, the copy is there, and a white answer comes straight back (a hit, a check mark)
    const r1 = P(t, hit - .2, .7, ease.io2), b1 = P(t, hit + .8, .7, ease.io2);
    s += g(1 - P(t, miss - .1, .4) * .6, seg(175, 290).solid(0, r1, C.req, 6) + (r1 < 1 && r1 > 0 ? packet(seg(175, 290), r1, C.req, 7) : ''));
    s += g(P(t, hit + .7, .3) * (1 - P(t, miss + 1.5, .5)), path('M285 320H185m12-10l-12 10 12 10', C.ans, 5) + T(237, 354, 'Saved copy', 19, C.ans, { a: 'middle', w: 600 }) + K.check(300, 336, 22, C.ans, 4));
    // request 2: the copy is not there, so the request goes on along the whole road, past the CDN
    // (the CDN says "miss" in grey: a miss is not a failure, so it is not red and not coral)
    const r2 = P(t, miss + .3, 6.5, ease.io2), f = x => (x - 175) / 875;
    // the coral shows only in the gaps between the parts, as the storyboard has it
    const along = (a, b) => { const q = clamp((r2 - f(a)) / (f(b) - f(a))); return q > 0 ? seg(a, b).solid(0, q, C.req, 6) : ''; };
    s += g(ex, along(175, 290) + along(430, 538) + along(680, 800) + along(950, 1050));
    s += g(P(t, miss + .5, .4) * (1 - P(t, tLb + 1, .5)), T(362, 190, 'miss', 22, C.ink3, { a: 'middle', w: 600 }));
    if (r2 > 0 && r2 < 1) s += packet(ROAD_ALL, r2, C.req, 7);
    return g(ex * focus, s);
  });
  S.panel('road', tPhone, S.end - .5);
};

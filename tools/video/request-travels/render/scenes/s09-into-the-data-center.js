/* Scene 9: into the data center. The globe slides to the left edge, a dark room opens beside it: a door, two racks
   and a stack of discs. The coral line goes through the door, lights one server, then one disc, and a dotted
   answer line starts the way back.
   Picture to remember: the front door, one healthy server, one disc, and the answer on its way back. */
SCENES['s09-into-the-data-center'] = S => {
  // fade out a little earlier than the default, so this scene's text is mostly gone when scene 10's text arrives (less overlap in the cross-fade)
  S.outAt = -.5;
  const { P, ease, K, GLOBE, M } = S, { C, T, R, g, path, Path, bez, packet, lock } = K, cue = S.cue, clamp = S.clamp;
  const SYD = [151.2, -33.9];
  // the globe comes back from the left and stops with only its right part in the frame, Sydney in view
  GLOBE.key(S.start - .6, { cx: -420, cy: 300, r: 270, lam: -135, phi: 14 }).key(S.start + 1.7, { cx: 40, lam: -135 }).key(S.end - .5, { lam: -139 });

  const door = cue('Google Front End'), secure = cue('secure connection'), pass = cue('passes the request on'), book = cue('engineering book'), pick = cue('A load balancer'),
    healthy = cue('not too busy'), fetch = cue('fetches the data'), builds = cue('builds the answer'), sends = cue('sends it back');
  // Waiting for the answer is the long step: the bar's fourth segment fills while the request is inside (25 ms to 135 ms)
  M.fill(3, pass, S.endOf('sends it back') + .3);

  S.draw((t, G) => {
    const ex = S.exit(t), [sx, sy] = G.p(SYD), room = P(t, S.start - .05, .6);   // the room opens as the scene starts, so the cross-fade from scene 8 never leaves the frame empty
    let s = g(room * ex, R(330, 70, 900, 500, 28, C.card) + T(360, 116, 'Inside a data center', 26, C.ink3));
    // the front door: lilac, with a plain label (a door for Google's front end, guide 3.3)
    const dk = P(t, door - .2, .5);
    s += g(dk * ex, `<path d="M396 470V250a70 70 0 0 1 140 0v220z" fill="${C.lb}"/><path d="M416 470V254a50 50 0 0 1 100 0v216z" fill="${C.sunken}"/><circle cx="500" cy="356" r="7" fill="${C.lb}"/>` + T(466, 512, 'Front door', 25, C.ink, { a: 'middle', w: 700 }) + T(466, 542, 'Google Front End', 20, C.ink3, { a: 'middle' }), { dy: (1 - dk) * 12 });
    // the secure connection ends at the door: the padlock snaps shut on it
    s += g(P(t, secure - .1, .3) * ex, lock(446, 300, 40, C.ink, P(t, secure + .1, .35, ease.o4)));
    // two racks of application servers and a stack of discs for the data
    const sk = P(t, pass - .6, .5), scan = [0, 1, 2], tgt = 3;
    const hot = P(t, healthy - .2, .2) > .5 ? tgt : -1;
    s += g(sk * ex, K.rack(640, 190, 7, hot) + K.rack(780, 190, 7, -1) + T(770, 534, 'Application servers', 25, C.ink, { a: 'middle', w: 700 }));
    // the load balancer looks for a server that is healthy and not too busy: a white outline hops down the rack, then settles
    const sc = P(t, pick, healthy - pick, ease.lin) * 4, slot = Math.min(Math.floor(sc), tgt);
    if (sc > 0 && P(t, healthy + .6, .3) < 1) s += g(ex * (1 - P(t, healthy + .6, .3)), R(646, 190 + 11 + slot * 40, 108, 36, 8, 'none', `stroke="${C.ink}" stroke-width="3"`));
    s += g(P(t, fetch - .8, .5) * ex, `<g>${[0, 1, 2, 3].map(i => `<path d="M1010 ${226 + i * 68}v44a75 18 0 0 0 150 0v-44" fill="${i === 1 && P(t, fetch + .4, .3) > .5 ? C.req : C.db}"/><ellipse cx="1085" cy="${226 + i * 68}" rx="75" ry="18" fill="${i === 1 && P(t, fetch + .4, .3) > .5 ? '#FF9A80' : '#DDFBEC'}"/>`).join('')}</g>` + T(1085, 534, 'Data', 25, C.ink, { a: 'middle', w: 700 }));
    // where the book is named: a small tag, not a sentence
    s += g(P(t, book - .1, .4) * ex, K.tag(360, 130, 'The pattern in Google’s engineering book', C.sunken, C.ink, 19));
    // the coral request: from Sydney through the door to the server
    const a = Path(bez([sx, sy], [250, sy], [260, 395], [340, 395], 40)), b = Path([[340, 395], [640, 395]]), c = Path(bez([748, 340], [900, 340], [900, 318], [1006, 318], 30));
    const r1 = P(t, pass, 1.2, ease.io2), r2 = P(t, fetch - .3, .9, ease.io2);
    s += g(ex, a.solid(0, clamp(r1 * 2.2), C.req, 6) + b.solid(0, clamp(r1 * 2.2 - 1), C.req, 6) + c.solid(0, r2, C.req, 6));
    s += dot2(sx, sy, ex);
    // the answer starts the way back: a dotted white line from the disc, through the server, toward the door
    const back = Path(bez([1006, 352], [930, 372], [800, 420], [748, 366], 30)), back2 = Path([[640, 395], [540, 395]]);
    const bk = P(t, sends - .2, 1.4, ease.io2);
    s += g(ex, back.dots(0, clamp(bk * 1.7), C.ans, 2.8, 12) + back2.dots(0, clamp(bk * 1.7 - 1), C.ans, 2.8, 12));
    return s;
  });
  const dot2 = (x, y, o) => K.g(o, K.dot(x, y, 9, K.C.req));
  S.panel('room', S.start, S.end - .5);
};

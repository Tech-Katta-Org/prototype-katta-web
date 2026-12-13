/* Scene 4: what the reply contains. An envelope arrives on the answer line, its flap opens and a pale card slides
   up with five lines; the address is highlighted and "No web page in here" comes last.
   Picture to remember: a reply that holds an address, not a web page. */
SCENES['s04-what-the-reply-contains'] = S => {
  // fade out a little earlier than the default, so this scene's text is mostly gone when scene 5's text arrives (less overlap in the cross-fade)
  S.outAt = -.5;
  const { P, ease, K, GLOBE } = S, { C, T, R, g, Path } = K, cue = S.cue, lerp = (a, b, k) => a + (b - a) * k;

  // the globe leaves to the left while the envelope comes in from the right, so the two never cross
  GLOBE.key(S.start + .05, { cx: 420, cy: 345, r: 245, lam: -127, phi: 8 }).key(S.start + 1.6, { cx: -420, lam: -136 });

  const flap = cue('Here’s what came back'), rise = flap + .9;
  const rows = [['Name', 'www.google.com', cue('The name')], ['Type', 'A, an IPv4 address', cue('The type of record')], ['Address', '142.251.150.119', cue('The address')],
    ['', 'and 7 more', cue('in fact eight')], ['Keep for', '101 seconds', cue('how long to remember')]];
  const noPage = cue('no web page'), hi = rows[2][2];

  S.draw(t => {
    const ex = S.exit(t);
    // the answer line carries the envelope in: a white line from the right edge, and the envelope follows it
    const inK = P(t, S.start + .25, 1.3, ease.io2), dx = (1 - inK) * 900;
    let s = g(ex * (1 - P(t, S.start + 1.9, .4)), Path([[1280, 330], [1060, 330]]).solid(1 - inK, 1, C.ans, 5));
    // the line shortens as the envelope arrives: it is only drawn while the envelope is moving
    const open = P(t, flap - .1, .6, ease.io2), up = P(t, rise, .9, ease.io2), apex = lerp(440, 70, open);
    const body = `<path d="M250 250H1030V590H250Z" fill="${C.card}"/>`;
    const flapFront = open < .5, flapPath = `<path d="M250 250L640 ${apex}L1030 250Z" fill="${flapFront ? C.sunken : C.card}" stroke="${C.sunken}" stroke-width="2"/>`;
    let card = R(310, lerp(525, 50, up), 660, 460, 22, C.light);
    // each line of the card appears as it is spoken (the card's y moves with it)
    const cy = lerp(525, 50, up);
    rows.forEach(([k, v, a], i) => {
      const y = [112, 192, 272, 310, 402][i] - 50 + cy, o = P(t, a - .1, .4);
      if (i === 2) card += g(P(t, hi - .1, .4), R(520, y - 40, 416, 60, 12, C.dns, 'opacity=".75"'));
      card += g(o, T(350, y, k, 24, C.lightInk2) + T(540, y, v, i === 2 ? 38 : i === 3 ? 24 : 30, i === 3 ? C.lightInk2 : C.lightInk, { m: 1 }) + (i !== 2 && i < 4 ? K.path(`M350 ${y + 26}H930`, C.lightLine, 2) : ''), { dy: (1 - o) * 8 });
    });
    card += g(P(t, noPage - .1, .4), T(350, cy + 436, 'No web page in here', 27, C.lightInk, { w: 700 }));
    const pocket = `<path d="M250 520H1030V578a12 12 0 0 1-12 12H262a12 12 0 0 1-12-12Z" fill="${C.sunken}"/>` + T(640, 563, 'DNS reply', 28, C.ink, { a: 'middle', w: 700 });
    s += `<g transform="translate(${dx.toFixed(1)} 0)" opacity="${ex.toFixed(3)}">${body}${flapFront ? '' : flapPath}${g(P(t, S.start + 1, .3), card)}${flapFront ? flapPath : ''}${pocket}</g>`;
    return s;
  });
  S.panel('envelope', S.start + .5, S.end - .5);
};

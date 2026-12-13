/* Scene 2: finding Sofia on the globe. The camera pulls back from the phone in one move, the globe turns until
   Sydney faces us, and a dotted line ties the phone to Sydney.
   Picture to remember: Sofia is one dot on a globe, and her phone only knows a name. */
SCENES['s02-sofia-on-the-globe'] = S => {
  const { P, ease, K, CAM, GLOBE } = S, { C, T, R, dot, tag, g, rv } = K, cue = S.cue;
  const SYD = [151.2, -33.9];
  S.fadeIn = false; S.fadeOut = false;   // the phone and the globe carry across; the scene's own items fade by hand

  // The pull-back: one move from the big phone to the whole picture. It starts just after the scene starts, so the
  // viewer is already looking out when "This is Sofia" is said.
  const pull0 = S.start + .15, pull1 = S.start + 2.5;
  CAM.key(pull0, { k: 1 / K.PHONE.SCALE, tx: 358 - K.PHONE.PX / K.PHONE.SCALE, ty: -50 - K.PHONE.PY / K.PHONE.SCALE }).key(pull1, { k: 1, tx: 0, ty: 0 });

  // The globe has turned since the first second; it settles with Sydney facing us when "Sydney" is said.
  // Constant speed (about 6 degrees a second) until then, so it reads as a slow turn and not a swing.
  const sydney = cue('in Sydney'), tEnd = sydney + .5, lam0 = -20, lam1 = -112, rate = (lam1 - lam0) / tEnd;
  GLOBE.key(S.start, { lam: lam0 + rate * S.start, phi: 18 }).key(tEnd, { lam: lam1, phi: 16 }).key(S.end - .3, { lam: lam1 - 2, phi: 16 });

  const tapped = cue('just tapped Go'), name = cue('a name'), numbers = cue('numbers'), ipa = cue('IP addresses'), where = cue('where is Google');
  const link = cue('She’s in Sydney');

  S.draw((t, G) => {
    const ex = 1 - P(t, S.end - .5, .35, ease.o2), [sx, sy] = G.p(SYD), vis = G.visible(SYD);   // its own items fade out before the phone slips away in scene 3
    // phone: the same drawing as scene 1, now small; its keys and labels fade as it shrinks so no tiny text is left
    const { SCALE, PX, PY } = K.PHONE, detail = 1 - P(t, pull0 + .1, 1.1, ease.o2);
    let s = `<g transform="translate(${PX} ${PY}) scale(${SCALE})">${K.bigPhone(14, 0, detail)}</g>`;
    // the dotted line draws from the phone to the Sydney dot, and the dot and its tag appear with "Sydney"
    const a = [PX + 1150 * SCALE * .49 + 4, PY + 150], c = [a[0] + 140, a[1] + 40], d = [sx - 150, sy + 70], e = [sx - 13, sy + 4];
    const line = K.Path(K.bez(a, c, d, e, 50)), k = P(t, link - .3, 1.3, ease.io2);
    s += g(ex, line.dots(0, k, C.req, 2.6, 13));
    s += g(P(t, link + .2, .4) * ex, dot(sx, sy, 11, C.req)) + g(P(t, link + .35, .4) * ex, tag(sx + 30, sy + 12, 'Sofia, Sydney', C.ink, C.lightInk, 22));
    // the two things the phone has: a name, and the blanks where numbers go (labels beside the phone, not on it)
    s += g(ex, rv(t, name - .15, tag(345, 118, 'www.google.com', C.light, C.lightInk, 22, { m: 1 })));
    const cells = [0, 1, 2, 3].map(i => R(345 + i * 52, 214, 42, 44, 10, 'none', `stroke="${C.ink3}" stroke-width="3" stroke-dasharray="6 7"`)).join('');
    s += g(P(t, ipa - .3, .4) * ex, T(345, 198, 'IP address', 22, C.ink3) + cells);
    // the question the whole video follows
    s += g(P(t, where - .15, .5) * ex, T(820, 588, 'Where is Google?', 30, C.ink, { a: 'middle', w: 600 }), { dy: 10 * (1 - P(t, where - .15, .5)) });
    return g(1, s);
  });
  S.panel('phone', S.start, S.end - .5);
  S.panel('sofia dot', link, S.end - .5); S.panel('name', name, S.end - .5);
};

/* Scene 3: asking for directions. The phone slips into the Sydney dot, the globe moves left, a pale dot close to
   Sofia is the DNS resolver, and three cards on the right are the servers it asks, one after another.
   Picture to remember: asking around: four servers, and the last one has the answer. */
SCENES['s03-asking-for-directions'] = S => {
  const { P, ease, K, GLOBE, M } = S, { C, T, R, dot, tag, g, rv, Path, bez, packet } = K, cue = S.cue;
  const SYD = [151.2, -33.9];
  S.fadeIn = false;   // Sofia's dot and the globe carry over from scene 2

  // the globe moves left to make room for the cards: one slow move that starts as the phone slips into the dot
  GLOBE.key(S.start + .05, { cx: 820, cy: 300, r: 240, lam: -114, phi: 16 })
    .key(S.start + 2.1, { cx: 420, cy: 345, r: 245, lam: -114, phi: 8 })
    // a gentle turn while the servers are asked: about half a degree a second
    .key(S.end - .5, { lam: -127 });

  const ask = [cue('A root server'), cue('They say'), cue('And those servers')];
  const ans = [cue('ask the people'), cue('ask Google’s own'), cue('have the answer')];
  const cardsIn = cue('asks around'), phoneAsks = cue('asks a DNS resolver'), atOnce = cue('replies at once');
  const info = [['Root server', '“Ask the .com servers”', 120], ['.com servers', '“Ask Google’s name servers”', 270], ['Google’s name server', '“Here is the address”', 420]];
  // Finding the address is the first step of the trip: the bar's first segment fills while the servers are asked
  M.fill(0, ask[0], ans[2] + 1.2);

  S.draw((t, G) => {
    const ex = S.exit(t), [sx, sy] = G.p(SYD), res = [sx - 46, sy - 40];
    let s = '';
    // the phone slips into the dot it was tied to: the phone is the dot from here on
    const { SCALE, PX, PY } = K.PHONE, slip = P(t, S.start + .05, .95, ease.io2);
    if (slip < 1) {
      const from = [PX + 1150 * SCALE * .245, PY + 180], x = lerp(from[0], sx, slip), y = lerp(from[1], sy, slip), sc = 1 - .92 * slip;  // 1 = the phone as drawn in scene 2
      s += `<g opacity="${(1 - P(t, S.start + .65, .3)).toFixed(3)}"><g transform="translate(${x} ${y}) scale(${sc * SCALE}) translate(${-1150 * .245} ${-575})">${K.bigPhone(14, 0, 0)}</g></g>`;
      s += K.g(1 - slip, K.Path(K.bez([x + 40, y], [x + 140, y + 30], [sx - 150, sy + 60], [sx - 13, sy + 4], 50)).dots(0, 1, C.req, 2.6, 13));
    }
    s += dot(sx, sy, 11, C.req);
    // the resolver: a pale dot close by, tied to Sofia by a short coral line
    const rk = P(t, phoneAsks - .1, .5);
    s += g(P(t, phoneAsks - .2, .4), K.Path([[sx, sy], res]).solid(0, rk, C.req, 4)) + g(P(t, phoneAsks + .2, .4), dot(res[0], res[1], 9, C.dns));
    s += g(P(t, cue('DNS resolver') - .1, .4) * ex, tag(res[0] - 190, res[1] - 66, 'DNS resolver', C.dns, C.lightInk, 22));
    // "if it already knows the answer, it replies at once": a quick white hop back to Sofia, then gone
    const hop = P(t, atOnce - .05, .45, ease.io2) * (1 - P(t, atOnce + .8, .4));
    s += g(hop, K.Path([res, [sx, sy]]).dots(0, 1, C.ans, 2.8, 9));
    // the three servers it asks if it does not know: a card is lit while it is asked, then dims
    info.forEach(([n, q, y], i) => {
      const last = i === 2, c = [res, [res[0] + 120, y + 20], [640, y + 48], [780, y + 48]];
      const path = Path(bez(res, c[1], c[2], c[3], 50)), a = ask[i], nxt = last ? 1e9 : ask[i + 1];
      const lit = P(t, a - .1, .35) * (1 - .55 * P(t, nxt - .1, .35));
      const appear = P(t, cardsIn - .1 + i * .12, .4), op = appear * (.45 + .55 * lit) * ex;
      const reqLine = path.solid(0, P(t, a - .25, .7, ease.io2), C.req, 4, `opacity="${(1 - .55 * P(t, nxt - .1, .35)).toFixed(2)}"`);
      s += g(ex, reqLine);
      const bg = last ? C.dns : C.sunken, ink = last ? C.lightInk : C.ink, ink2 = last ? C.lightInk2 : C.ink3;
      s += g(op, R(780, y, 400, 96, 20, last && lit > .5 ? bg : C.sunken) + T(806, y + 41, n, 28, last && lit > .5 ? ink : C.ink, { w: 700 }) + g(P(t, ans[i] - .1, .35), T(806, y + 74, q, 22, last && lit > .5 ? ink2 : C.ink3)), { dy: (1 - appear) * 10 });
      if (last) { // the answer: a white line from the last server back to the resolver, then on to Sofia
        s += g(ex, Path(bez([780, y + 48], c[2], c[1], res, 50)).solid(0, P(t, ans[2] - .1, .8, ease.io2), C.ans, 4));
        s += g(ex, K.Path([res, [sx, sy]]).solid(0, P(t, ans[2] + 1.0, .5, ease.io2), C.ans, 4));
      }
    });
    return s;
  });
  S.panel('resolver', phoneAsks, S.end - .5); S.panel('cards', cardsIn, S.end - .5);
};
const lerp = (a, b, k) => a + (b - a) * k;

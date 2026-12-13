/* Scene 5: the next steps. No voice, animation only, 20 s. Four lanes between the phone and Google light up one at
   a time: hello, keys, the question, the answer. A padlock sits on the second lane and snaps shut.
   Picture to remember: four lanes between the phone and Google: hello, keys, question, answer. */
SCENES['s05-the-next-steps'] = S => {
  const { P, ease, K, M } = S, { C, T, R, g, path, lock } = K, a0 = S.start;
  // There is no voice here, so the beats are fixed offsets from the start of the scene (seconds), one lane at a time.
  const LANES = [
    { name: 'Connect', desc: 'Hello?  Hello!  Let’s talk.', proto: 'TCP', t0: 1.0, out: [1.3, 2.9], back: [3.1, 4.3] },
    { name: 'Secure', desc: 'Two keys, one shared secret', proto: 'TLS', t0: 5.0, out: [5.3, 6.9], back: [7.1, 8.3] },
    { name: 'Ask', desc: 'GET /', proto: 'HTTP', t0: 10.0, out: [10.3, 11.9] },
    { name: 'Answer', desc: '200 OK', proto: 'HTTP', t0: 14.0, ret: [14.3, 15.9] }];
  const LOCK = [a0 + 8.4, a0 + 8.75];
  // The trip's bar fills as hello and keys finish: connecting 7 ms, then securing 13 ms
  M.fill(1, a0 + 1.3, a0 + 4.3); M.fill(2, a0 + 5.3, a0 + 8.75);

  S.draw(t => {
    const ex = S.exit(t), r = t - a0;
    let s = '';
    // phone with a ring that turns while the page is awaited, and is done when the 200 OK arrives
    const done = P(t, a0 + 16.0, .4);
    const spin = (r * 200) % 360, cx = 80 + 440 * .018 + (440 * .49 - 440 * .036) / 2, cy = 110 + 440 * .018 + 205;
    s += K.phone(80, 110, 440, () => `<circle cx="${cx}" cy="${cy}" r="46" fill="none" stroke="${C.lightLine}" stroke-width="9"/>` +
      g(1 - done, `<path d="M${cx} ${cy - 46}a46 46 0 0 1 46 46" transform="rotate(${spin.toFixed(1)} ${cx} ${cy})" fill="none" stroke="${C.req}" stroke-width="9" stroke-linecap="round"/>`) +
      g(done, `<circle cx="${cx}" cy="${cy}" r="46" fill="none" stroke="${C.lightInk}" stroke-width="9"/>` + check(cx - 20, cy - 22, 40, C.lightInk, 9)));
    // Google: a rack of five servers; a light comes on at each one a request reaches
    s += R(1010, 110, 190, 440, 24, C.server);
    for (let i = 0; i < 5; i++) { const lit = i < 3 ? P(t, a0 + LANES[i].out[1], .2) : 0; s += R(1034, 140 + i * 66, 142, 48, 9, C.lightInk) + `<circle cx="1056" cy="${164 + i * 66}" r="6" fill="${lit > .5 ? C.req : C.wait}"/>` + R(1078, 160 + i * 66, 76, 8, 4, C.lightInk2); }
    s += T(1105, 520, 'Google', 28, C.lightInk, { a: 'middle', w: 700 });
    // the lanes: the active one is bright, finished ones dim to 45% (dim to focus), the next ones wait at 28%
    LANES.forEach((L, i) => {
      const y = 150 + i * 106, lit = P(t, a0 + L.t0, .4), nxt = i < 3 ? P(t, a0 + LANES[i + 1].t0, .4) : 0, op = (.28 + .72 * lit) * (1 - .55 * nxt);
      let l = T(330, y, L.name, 32, C.ink, { w: 700 }) + T(960, y, L.proto, 22, C.ink3, { a: 'end', m: 1 });
      l += g(P(t, a0 + (L.out ? L.out[0] : L.ret[0]), .3), T(645, y, L.desc, 24, C.ink3, { a: 'middle' }));
      if (L.out) { // coral runs right for the hello, the keys and the question
        const k = P(t, a0 + L.out[0], L.out[1] - L.out[0], ease.io2), x = 332 + 614 * k;
        l += (k > .02 ? path(`M332 ${y + 24}H${x.toFixed(1)}`, C.req, 5) : '') + (k > .02 ? path(`M${(x - 14).toFixed(1)} ${y + 12}l14 12-14 12`, C.req, 5) : '');
      }
      if (L.back) { // a thin white line answers each hello
        const k = P(t, a0 + L.back[0], L.back[1] - L.back[0], ease.io2), x = 946 - 600 * k;
        l += (k > .02 ? path(`M946 ${y + 38}H${x.toFixed(1)}`, C.ans, 3) : '') + (k > .02 ? path(`M${(x + 10).toFixed(1)} ${y + 30}l-10 8 10 8`, C.ans, 3) : '');
      }
      if (L.ret) { // the 200 OK runs back, white and thick
        const k = P(t, a0 + L.ret[0], L.ret[1] - L.ret[0], ease.io2), x = 960 - 614 * k;
        l += (k > .02 ? path(`M960 ${y + 24}H${x.toFixed(1)}`, C.ans, 5) : '') + (k > .02 ? path(`M${(x + 14).toFixed(1)} ${y + 12}l-14 12 14 12`, C.ans, 5) : '');
      }
      s += g(op, l);
    });
    // the padlock sits on the second lane and snaps shut when the keys are agreed
    const k = P(t, LOCK[0], LOCK[1] - LOCK[0], ease.o4), pop = Math.sin(Math.PI * k) * .12;
    s += g(.28 + .72 * P(t, a0 + LANES[1].t0, .4), lock(826, 232, 44, C.req, k), { s: 1 + pop, cx: 848, cy: 254 });
    return g(ex, s);
  });
  const check = K.check;
  S.panel('lanes', a0 + .7, S.end - .6);
};

/* Scene 1: the phone. One big phone, the address typed letter by letter, a tap on Go, and the timer wakes up.
   Picture to remember: one tap: a phone, a typed address, and one coral Go key. */
SCENES['s01-phone'] = S => {
  const { P, ease, K, CAM, GLOBE, M, MOP } = S, { C, T, R, ring } = K, cue = S.cue;
  const ADDR = 'www.google.com';

  // The phone is drawn in its own big units (1150 tall), then placed in the world at the size scene 2 needs.
  // Why: scene 1 and 2 show the same phone, so the pull-back in scene 2 is one camera move and not a cut.
  const SCALE = 360 / 1150, PX = 150, PY = 100;
  K.PHONE = { SCALE, PX, PY };
  S.fadeOut = false;   // the phone carries straight into scene 2

  // the camera starts on the big phone: the world is shown 3.19 times larger, placed so the phone sits where the storyboard has it
  const K0 = 1 / SCALE;
  CAM.key(0, { k: K0, tx: 358 - PX * K0, ty: -50 - PY * K0 });
  // the globe is already in the world, to the right of the phone and out of frame; it turns from the first second
  GLOBE.key(0, { cx: 820, cy: 300, r: 240, lam: -20, phi: 18, op: 1 });
  // the bar is dim and says "Timer ready" until the tap wakes it
  MOP.key(0, { op: .38 });

  // when the keys are spoken and when the thumb taps: all from the words, never from seconds
  const typeA = cue('www.google.com'), typeB = S.endOf('www.google.com'), tap = cue('tap Go'), again = cue('follow one tap');
  MOP.key(tap - .05, { op: .38 }).key(tap + .5, { op: 1 });
  M.run(0);

  // The phone's screen: label, address field with the typed letters, a keyboard and the Go key.
  // `typed` is how many letters are in the field, `press` how far the Go key is pushed in.
  K.bigPhone = (typed, press, detail) => K.phone(0, 0, 1150, (x, y, wd) => {
    const typedStr = ADDR.slice(0, typed), caretX = x + 66 + (typed ? K.W(typedStr, 34, { m: 1 }) : 0) + 3;
    let b = T(x + wd / 2, y + 135, 'Search or type an address', 25, C.lightInk2, { a: 'middle', op: detail });
    b += R(x + 32, y + 165, wd - 64, 82, 41, C.ink, `stroke="${C.lightInk2}" stroke-width="3"`) + T(x + 66, y + 217, typedStr, 34, C.lightInk, { m: 1 });   // the address stays in the bar at every size: it is the one thing the phone knows
    b += detail > .5 ? R(caretX, y + 185, 4, 42, 2, C.lightInk, `opacity="${Math.floor(window.NOW * 2) % 2 ? 0 : 1}"`) : '';
    // keyboard: plain white keys; the Go key is the only coral thing on it (it is the start of the request)
    ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].forEach((r, i) => [...r].forEach((k, j) => {
      const kw = (wd - 40) / 10, kx = x + 20 + (wd - 40 - kw * r.length) / 2 + j * kw;
      b += R(kx + 3, y + 290 + i * 64, kw - 6, 54, 9, C.ink, `opacity="${detail}"`) + T(kx + kw / 2, y + 326 + i * 64, k, 26, C.lightInk, { a: 'middle', op: detail });
    }));
    const gx = x + wd - 150, gy = y + 492, sc = 1 - .07 * press;
    b += `<g opacity="${detail}" transform="translate(${gx + 63} ${gy + 25}) scale(${sc}) translate(${-gx - 63} ${-gy - 25})">${R(gx, gy, 126, 50, 12, C.req)}${T(gx + 63, gy + 34, 'Go', 26, C.card, { a: 'middle', w: 700 })}</g>`;
    return b;
  });
  // where the Go key is, in the phone's own units: the rings and the thumb aim at it
  K.GO = [20.7 + 522.1 - 150 + 63, 20.7 + 492 + 25];

  S.draw(t => {
    const typed = Math.round(14 * P(t, typeA - .05, Math.max(typeB - typeA, .5), ease.lin));
    // thumb: it waits below the phone, comes up to Go just before "tap", presses on "tap", and leaves after
    const tin = P(t, tap - 1.0, .95, ease.io2), tout = P(t, tap + .7, .9, ease.io2), press = P(t, tap - .02, .12, ease.o2) * (1 - P(t, tap + .22, .2, ease.o2));
    const reach = tin * (1 - tout), [gx, gy] = K.GO;
    const thumb = `<g transform="translate(${gx + 230 * (1 - reach) + 12} ${gy + 300 * (1 - reach) + 22 + 8 * press}) rotate(-30) scale(${1 - .05 * press})" opacity="${(.94 * Math.min(1, reach * 3)).toFixed(3)}">` +
      R(-58, 0, 116, 520, 58, C.lightInk2) + R(-40, 10, 80, 44, 22, C.ink, 'opacity=".12"') + `</g>`;
    // two rings spread out of the Go key at the tap, and once more when "follow one tap" is said
    const rings = [[tap, 0], [tap + .22, 0], [again, 1], [again + .22, 1]].map(([a, again1], i) => {
      const k = P(t, a, 1.3, ease.o3); if (k <= 0 || k >= 1) return '';
      return ring(gx, gy, 30 + (again1 ? 55 : 70) * k * (i % 2 ? 1.5 : 1), C.req, 5 - 3 * k, (1 - k) * .75);
    }).join('');
    const phone = `<g transform="translate(${PX} ${PY}) scale(${SCALE})">${K.bigPhone(typed, press, 1)}${rings}${thumb}</g>`;
    return phone;
  });
  S.panel('phone', S.start, S.end);
};

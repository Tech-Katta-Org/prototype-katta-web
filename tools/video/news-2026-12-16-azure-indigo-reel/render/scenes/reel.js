/* News reel: "287 IndiGo flights cancelled. The cause was Azure." (Azure Storage outage, 13-14 Dec 2026, tracking ID YG6T-SK8; PREPRODUCTION.md is the spec).
   Every time in it is a word cue from audio/reel.words.json. Frame 0 is the hook, fully on (no fade-in): the NEWS · RECOVERY chip, "287 flights" (coral) "cancelled",
   "The cause: Azure", and as the hero a departures board with CANCELLED rows flashing coral over a cloud rack labelled AZURE STORAGE with a coral warning, plus the source tag.
   Then: the board flips row by row to CANCELLED and the 287 counter lands; a crowd of passengers and the 51,000+ counter; IndiGo's check-in and booking sitting on the Azure
   cloud, which turns coral; a server rack whose HOST AGENT chips crash and restart in a loop; a stack (storage, virtual machines, databases, apps) going dark bottom-up;
   the 01:41 fix; the automation button stamped PERMISSION DENIED and one hand fixing a grid of servers one at a time, a clock running 01:41 to 05:16; the lesson (practise
   recovery, check permissions, then the button works and the whole grid flips at once); the end card.
   Layout rule (as reels 7 to 9): the art fills the band y 520-1357 (the kinetic word lives above it, on one line with its baseline at y 475), and the caption pill sits just
   under it (top y 1380, see common.css). Facts only from Azure's status history entry YG6T-SK8 (preliminary) and the IndiGo figures (Business Standard citing the airline and
   the ministry). IndiGo and Microsoft Azure are plain text: no logo is drawn and no airline livery; planes and boards are generic, flight numbers are the placeholder "XX nnn". */
SCENES.reel = S => {
  const { P, ease, lerp, clamp } = S, { T, R, ring, path, W, tag, f2 } = K;
  const O = OUTAGE(S), { COL, pop, shakeAt, span, cyc, grow, G, head, rnd, check, cloudShape, person, kinetic } = O;
  // Why: a short alias keeps the long cue list readable; every time in the scene still comes from the voice's word list
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);

  // ================================================================ the cues (the narration is the clock)
  // Why: the provider merged the spoken number into "IndiGo" ("287" 0-0.16 s, "IndiGo" 0.24-1.76 s), so the 287 is cued from the hook itself (HOOK_END), not from a word
  const cFlights = cue('flights'), cCancelled = cue('cancelled');                                                                                                  // beat 1
  const cOver = cue('Over'), c51 = cue('51,000'), cPass = cue('passengers'), cHit = cue('hit', 0);                                                                  // beat 2
  const cCause = cue('The cause'), cWasnt = cue("wasn't"), cIndigo2 = cue('IndiGo', 1), cItWas = cue('It was'), cMicrosoft = cue('Microsoft', 0), cAzure = cue('Azure'), cOutage = cue('outage');   // beat 3
  const cSunday = cue('Sunday'), cMsays = cue('Microsoft', 1), cAgent = cue('agent'), cKept = cue('kept'), cCrashing = cue('crashing');                              // beat 4
  const cServers = cue('The servers'), cDark = cue('dark'), cApps = cue('apps'), cTop = cue('top'), cWent2 = cue('went', 1), cWith = cue('with'), cThem = cue('them', 0);   // beat 5
  const cBy = cue('By 1:41'), c141 = cue('1:41'), cEng = cue('engineers'), cWorking = cue('working'), cFix = cue('fix');                                             // beat 6
  const cBut = cue('But'), cTools = cue('tools', 0), cPerm = cue('permission'), cProblems = cue('problems'), cSo = cue('so'), cThree = cue('three'), cHoursEnd = S.endOf('hours', 0), cFixed = cue('fixed'), cSrv = cue('servers', 2), cByHand = cue('by hand'), cHand = cue('hand');   // beat 7
  const cLesson = cue('The lesson'), cTest = cue('Test'), cBefore = cue('before'), cNeed = cue('need'), cThem2 = cue('them', 1);                                     // beat 8
  const cFollow = cue('Follow'), cMore = cue('more'), cOutages = cue('outages', 0), cExplained = cue('explained');                                                   // end card

  // Why: the hook is on screen for 0.8 s (24 frames, a full second to read "287 flights cancelled") and then the board takes over; the counter lands 0.25 s later
  const HOOK_END = .8;
  S.capFrom = 0;                                                  // Why: captions start with the first chunk ("287 IndiGo"), which the pill shows once the hook is gone
  S.capHide = [[0, HOOK_END], [cFollow - .1, S.TOTAL + 1]];       // Why: the hook is big text with no pill; the end card is big text that already says the sentence

  // ================================================================ the chip (top-left, the whole reel; where a series reel has its series tag)
  // Why: from frame 0 a viewer must know this is news and which story (REEL-BRIEF rule 6): lilac on a dark pill, 48 px (the size floor), under the top safe zone,
  // about 75 px tall (the chip minimum is 56); it goes just before the end card, which names the channel in big type.
  const chip = S.mk('NEWS · RECOVERY', 'z-index:25;white-space:nowrap;color:#E8D2FF;background:#2C3355;border:3px solid #7E86B8;font-weight:700;letter-spacing:.04em;font-size:48px;line-height:1.08;padding:.16em .5em .2em;border-radius:52px;left:60px;top:254px');
  S.each(t => { const o = 1 - clamp((t - (cFollow - .1)) / .12); chip.style.opacity = o.toFixed(3); chip.style.visibility = o < .004 ? 'hidden' : 'visible'; });

  // ================================================================ shared geometry and parts
  // Why: the safe area is x 60-930 (the right 150 px are covered by the app), so art is centred on x 530, 750 px wide (x 155-905): a 3 % pop-in scale and a shake never reach x 931.
  const CX = 530, GX = 155, GW = 750;
  // Why: the one vertical budget: kinetic word above y 505 (baseline 475), art in y 520-1357 (24 px above the pill, whose top is y 1381)
  const KB = 475;
  // Why: a centred label chip in one call, so every label is measured with the real font and padded 22 px each side (never overflows its tile)
  const chipC = (cx, y, s, fill, ink, stroke, z = 52) => tag(cx, y, s, fill, ink, z, { mid: true, stroke });
  // Why: the one pop-in used by every element (fade over the first half of the spring, rise 24 px, 3 % scale), so the whole reel has one feel.
  const appear = (t, a, inner, cx, cy, d = .45, rise = 24) => { const k = pop(t, a, d); return G(clamp(k * 2), inner, { s: grow(k), cx, cy, dy: rise * (1 - clamp(k)) }); };
  // Why: a ring that grows 10 px and fades marks the moment a cue lands on an object (the name lands on the thing it names); 10 px so it stays inside the safe area.
  const pulse = (t, a, x, y, w, h, r, f, len = .6) => { const u = (t - a) / len; return u < 0 || u > 1 ? '' : R(x - 10 * ease.o3(u), y - 10 * ease.o3(u), w + 20 * ease.o3(u), h + 20 * ease.o3(u), r + 10 * ease.o3(u), 'none', `stroke="${f}" stroke-width="4" opacity="${f2((1 - u) * .6)}"`); };
  // Why: the board's black is darker than the card colour so it reads as a screen; one constant so the hero, the big board and the end-card copy match.
  const BODY = '#0B0D18';
  // Why: a generic top-down jet (fuselage, two wings, tail): the reel must not show any airline livery, so the plane is a plain silhouette in the palette; (cx, cy) is its middle, s half its length.
  const plane = (cx, cy, s, f, rot = 0) => `<g transform="translate(${f2(cx)} ${f2(cy)}) rotate(${f2(rot)}) scale(${f2(s / 100)})" fill="${f}"><path d="M-92 0L-62 -12H36Q92 -10 100 0Q92 10 36 12H-62Z"/><path d="M-6 -10L-48 -78H-20L44 -10Z"/><path d="M-6 10L-48 78H-20L44 10Z"/><path d="M-92 -6L-104 -34H-84L-60 -6Z"/><path d="M-92 6L-104 34H-84L-60 6Z"/></g>`;
  // Why: a wrench is the fix; a handle and a round jaw with a notch cut in the card's own colour (bg), drawn from shapes because a font may lack the glyph.
  const wrench = (cx, cy, s, f, bg, rot = -45) => `<g transform="translate(${f2(cx)} ${f2(cy)}) rotate(${rot})">` + R(-s * .14, -s * .2, s * .28, s, s * .14, f) + `<circle cx="0" cy="${f2(-s * .42)}" r="${f2(s * .5)}" fill="${f}"/>` + R(-s * .21, -s * 1.02, s * .42, s * .62, 0, bg) + '</g>';
  // Why: the hand is the person fixing servers one by one (the human cost of manual recovery): a finger, a palm and a thumb in white with a dark edge so it reads over any tile; (x, y) is the fingertip, press 0 to 1 pushes it down 8 px.
  const hand = (x, y, s, press = 0) => `<g transform="translate(${f2(x)} ${f2(y + 8 * press)}) scale(${f2(s / 60)})" fill="#fff" stroke="${COL.deep}" stroke-width="4">` + R(-8, 0, 16, 62, 8, '#fff') + R(-28, 40, 56, 52, 16, '#fff') + `<rect x="-46" y="54" width="22" height="30" rx="10" transform="rotate(-18 -35 69)"/></g>`;
  // Why: a warning triangle is the coral "something is wrong" sign on the hero cloud; the exclamation mark is text at 64 px so it passes the 48 px floor.
  const warn = (cx, cy, s, op = 1) => G(op, `<path d="M${f2(cx)} ${f2(cy - s)}L${f2(cx + s * 1.1)} ${f2(cy + s * .8)}H${f2(cx - s * 1.1)}Z" fill="${COL.coral}" stroke="${COL.bg}" stroke-width="5" stroke-linejoin="round"/>` + T(cx, cy + s * .62, '!', 64, COL.dark, { a: 'middle', w: 700 }));

  // ---------------------------------------------------------------- the departures board
  const BCODES = ['XX 101', 'XX 214', 'XX 3307', 'XX 482', 'XX 560'];   // Why: placeholder flight numbers ("XX" is no airline's code), so no real flight is claimed
  // Why: ONE board drawing for the hero (3 rows), the big board of beat 1 (5 rows) and the small end-card copy (labels off): the same object is always recognisable.
  // flipAt(i) is the time row i flips from ON TIME to CANCELLED (a time before 0 = already cancelled); flash makes the cancelled rows pulse coral; labels off draws bars instead of text (the end-card copy is below the 48 px floor).
  const board = (t, x, y, w, n, rowH, flipAt, flash, labels = true) => {
    const HH = 80, H = HH + n * rowH;
    let s = R(x, y, w, H, 24, BODY, `stroke="${COL.peri}" stroke-width="6"`) + R(x + 3, y + 3, w - 6, HH, 21, COL.indigo) + R(x + 3, y + HH - 21, w - 6, 24, 0, COL.indigo);
    s += (labels ? T(x + 30, y + 56, 'INDIGO · DEPARTURES', 48, COL.lilac, { w: 700, m: 1 }) : R(x + 30, y + 28, 320, 24, 12, COL.lilac, 'opacity=".7"')) + plane(x + w - 66, y + 3 + HH / 2, 30, COL.lilac);
    for (let i = 0; i < n; i++) {
      const ry = y + HH + i * rowH, cy = ry + rowH / 2, u = clamp((t - flipAt(i)) / .2), can = u >= .5, sy = Math.max(Math.abs(1 - 2 * u), .05);
      // Why: a row that has flipped glows coral and (in the hero) keeps pulsing out of step with its neighbours, so frame 0 moves from the first frame
      if (can) s += R(x + 6, ry + 3, w - 12, rowH - 6, 12, COL.coral, `opacity="${f2(flash ? .14 + .16 * (.5 + .5 * Math.sin(t * 6 + i * 1.7)) : .2)}"`);
      s += R(x + 28, ry, w - 56, 2, 1, COL.indigo) + plane(x + 52, cy, 24, can ? COL.coral : COL.ink2);
      s += labels ? T(x + 96, cy + 17, BCODES[i], 48, COL.ink, { w: 700, m: 1 }) : R(x + 96, cy - 10, 150, 20, 10, COL.ink2, 'opacity=".6"');
      // Why: the status flips like a split-flap (its height squashes to nothing and back), so a viewer sees the change happen on the word, not just a different text
      const st = labels ? T(x + w - 30, cy + 17, can ? 'CANCELLED' : 'ON TIME', 48, can ? COL.coral : COL.ink2, { a: 'end', w: 700, m: 1 }) : R(x + w - 30 - (can ? 220 : 150), cy - 10, can ? 220 : 150, 20, 10, can ? COL.coral : COL.ink2);
      s += `<g transform="translate(0 ${f2(cy)}) scale(1 ${sy.toFixed(3)}) translate(0 ${f2(-cy)})">${st}</g>`;
    }
    return s;
  };
  // ---------------------------------------------------------------- the Azure cloud (a cloud with a rack of three servers inside)
  // Why: a cloud is the provider in every outage story; the three bars inside it are the storage servers, so "cloud" and "servers" are one picture. state: 'sick' (coral edge, blinking LEDs), 'ok', 'ghost' (dim, no label, the place where Azure will land);
  // lines: the label as one or two lines (labels off: none); the label sits in the cloud's flat body (cy+6 to cy+178), the bars in its top lobe.
  const azure = (t, cx, cy, w, state, lines) => {
    const edge = state === 'sick' ? COL.coral : state === 'ok' ? COL.peri : COL.grey, h = (w + 14) / 2;
    let s = cloudShape(cx, cy, w + 14, edge) + cloudShape(cx, cy, w, COL.deep);
    const bx = cx + w * .02, bw = w * .36;
    for (let i = 0; i < 3; i++) {
      const by = cy - h * .36 + i * h * .13;
      s += R(bx - bw / 2, by, bw, h * .085, h * .03, COL.indigo, `stroke="${COL.peri}" stroke-width="3"`) +
        `<circle cx="${f2(bx + bw / 2 - h * .06)}" cy="${f2(by + h * .0425)}" r="${f2(h * .022)}" fill="${state === 'sick' && Math.sin(t * 7 + i * 2.1) > -.2 ? COL.coral : COL.lilac}"/>`;
    }
    if (lines) lines.forEach((l, i) => { s += T(cx, cy + (lines.length > 1 ? 66 : 112) + i * 66, l, lines.length > 1 ? 56 : 50, state === 'sick' ? COL.white : COL.ink, { a: 'middle', w: 700 }); });
    return s;
  };

  // ================================================================ 0. frame 0: the hook and the hero (no fade-in; the cover IS frame 0)
  // Why: the hook is two lines at the largest size (up to 140) that fits 822 px at weight 600, centred on x 522; the sub-line names the cause so the topic is clear from frame 0.
  const HK = (() => { let z = 140; while (Math.max(W('287 flights', z, { w: 600 }), W('cancelled', z, { w: 600 })) > 822) z--; return z; })();
  const HERO_Y = 684;   // Why: the hero is 668 px tall (board 314 + cloud 330), so it spans y 684-1352 and stays above the 1357 art limit
  // the hero in its own coordinates (origin top-left of the board): used at full size on frame 0 and small (labels off) on the end card
  const heroArt = (t, labels) => board(t, 0, 0, GW, 3, 78, () => -1, true, labels) + azure(t, 375, 490, 560, 'sick', labels ? ['AZURE STORAGE'] : null) + warn(600, 378, 46, .8 + .2 * Math.abs(Math.sin(t * 4.2)));
  const hookExit = t => P(t, HOOK_END - .08, .1, ease.o2);
  S.draw(t => {
    const ex = hookExit(t);
    if (ex >= 1) return '';
    // Why: the hook leaves up and out in 3 frames, so the board of beat 1 takes its place with nothing under it
    const y0 = 452, dy = Math.round(HK * .98);
    let s = T(522, y0, '287 flights', HK, COL.coral, { a: 'middle', w: 600 }) + T(522, y0 + dy, 'cancelled', HK, COL.white, { a: 'middle', w: 600 });
    s += T(540, y0 + dy + 72, 'The cause: Azure', 64, COL.ink2, { a: 'middle', w: 600 });
    // Why: the source tag is on the cover from frame 0 (two lines at 48 px, inside y 1380-1480 where the pill is hidden), so a viewer sees where the story comes from before any claim is made
    s += T(540, 1403, 'Source: Azure status', 48, COL.grey, { a: 'middle', w: 500 }) + T(540, 1458, 'YG6T-SK8 · 14 Dec 2026', 48, COL.grey, { a: 'middle', w: 500 });
    s += `<g transform="translate(${GX} ${HERO_Y})">${heroArt(t, true)}</g>`;
    return G(1 - ex, s, { dy: -24 * ex });
  });
  S.panel('hook + chip: "287 flights cancelled", "The cause: Azure", departures board with flashing CANCELLED rows over the Azure Storage cloud with a coral warning, source tag', 0, HOOK_END);

  // ================================================================ 1. "287 IndiGo flights cancelled."
  // Why: the board (5 rows, y 520-1040) flips row by row to CANCELLED while the voice says "IndiGo flights"; the counter card under it (y 1066-1340) counts to 287 and lands at 1.05 s, then lands again with a ring and shake on "cancelled".
  const FLIP1 = [.95, 1.2, 1.45, 1.7, 1.95];
  const CC = { y: 1066, h: 274 }, CNT0 = HOOK_END - .02, CNT1 = 1.05;
  S.draw(t => {
    const a = span(t, HOOK_END, cOver);
    if (a < .004) return '';
    let s = board(t, GX, 520, GW, 5, 88, i => FLIP1[i], true);
    const v = Math.round(287 * P(t, CNT0, CNT1 - CNT0, ease.o2)), nw = O.wpx('287', { w: 700 }) * 200, [dx, dy] = shakeAt(t, CNT1, 8), [kx, ky] = shakeAt(t, cCancelled, 10);
    s += R(GX, CC.y, GW, CC.h, 28, COL.deep, `stroke="${COL.coral}" stroke-width="6"`);
    s += G(1, T(GX + 30, CC.y + 208, String(v), 200, COL.coral, { w: 700 }), { dx: dx + kx, dy: dy + ky });
    s += T(GX + 30 + nw + 26, CC.y + 128, 'FLIGHTS', 52, COL.ink2, { w: 700 }) + T(GX + 30 + nw + 26, CC.y + 192, 'CANCELLED', 52, COL.white, { w: 700 });
    s += pulse(t, cCancelled, GX, CC.y, GW, CC.h, 28, COL.coral) + pulse(t, cCancelled + .12, GX, 520, GW, 520, 24, COL.coral);
    return G(a, s, { s: lerp(.97, 1, a), cx: CX, cy: 930 });
  });
  S.panel('departures board flips row by row to CANCELLED, the 287 counter lands', HOOK_END, cOver);

  // ================================================================ 2. "Over 51,000 passengers hit."
  // Why: a crowd of 32 generic passenger icons (8 x 4) fills the band under the counter; they pop in while the counter climbs, the counter lands on "passengers", and on "hit" the crowd turns coral as a wave.
  const PX = c => CX + (c - 3.5) * 96, PB = r => 925 + r * 126, PS = 70;
  const FIT51 = Math.min(220, 740 / O.wpx('51,000+', { w: 700 }));   // Why: the biggest size (up to 220) at which "51,000+" fits 740 px, so the number is as big as the width allows
  S.draw(t => {
    const a = span(t, cOver, cCause);
    if (a < .004) return '';
    const k = P(t, c51 - .2, cPass - c51 + .2, ease.o2), v = Math.round(51000 * k), txt = v.toLocaleString('en-US') + (k >= 1 ? '+' : ''), [dx, dy] = shakeAt(t, cPass, 9);
    let s = G(1, T(CX, 700, txt, FIT51, COL.coral, { a: 'middle', w: 700 }), { dx, dy });
    s += T(CX, 772, 'PASSENGERS AFFECTED', 52, COL.ink2, { a: 'middle', w: 700 });
    for (let i = 0; i < 32; i++) {
      const c = i % 8, r = Math.floor(i / 8), ap = cOver + .05 + i * .028, hitAt = cHit + (c + r) * .05, hot = t >= hitAt;
      const [sx, sy] = shakeAt(t, hitAt, 5, .35);
      s += appear(t, ap, G(1, person(PX(c), PB(r), PS, hot ? COL.coral : COL.lilac), { dx: sx, dy: sy }), PX(c), PB(r) - 60, .4, 18);
    }
    s += pulse(t, cHit, GX, 810, GW, 510, 24, COL.coral, .7);
    return G(a, s);
  });
  S.panel('51,000+ counter over a crowd of passenger icons that turn coral', cOver, cCause);

  // ================================================================ 3. "The cause wasn't IndiGo. It was a Microsoft Azure outage."
  // Why: IndiGo's check-in and booking boxes sit on a tile at the top and the Azure cloud sits under them (a dim ghost from the start, so the next beat is there early); cables run down on "It was",
  // the cloud lands on "Microsoft Azure" and on "outage" turns coral, the cables snap with a white cross.
  const CL = { cy: 1155, w: 620 };
  const chk = { w1: W('CHECK-IN', 48, { w: 600 }) + 44, w2: W('BOOKING', 48, { w: 600 }) + 44 };
  const cab = [GX + 36 + chk.w1 / 2, GX + 36 + chk.w1 + 30 + chk.w2 / 2];   // Why: each cable leaves from under its own chip, so "check-in" and "booking" visibly depend on the cloud
  S.draw(t => {
    const a = span(t, cCause, cSunday);
    if (a < .004) return '';
    const down = t >= cOutage, [ex, ey] = shakeAt(t, cOutage, 9), kcab = P(t, cItWas, .5, ease.io2), kcl = pop(t, cMicrosoft, .5);
    let s = '';
    // cables first, so the cloud covers their ends
    cab.forEach((x, i) => {
      if (down) { s += path(`M${f2(x)} 810V868`, COL.coral, 7, 'stroke-dasharray="14 12"') + path(`M${f2(x)} 930V1060`, COL.coral, 7, 'stroke-dasharray="14 12"') + K.cross(x, 899, 20, COL.white, 8); }
      else {
        const e = 810 + 250 * kcab; s += path(`M${f2(x)} 810V1060`, COL.grey, 7, 'stroke-dasharray="14 12" opacity=".3"') + path(`M${f2(x)} 810V${f2(e)}`, COL.peri, 7, 'stroke-dasharray="14 12"');   // Why: the grey dashes are the cable's ghost from the start, so the next beat's line is already there
        if (kcab >= 1) { const q = cyc(t, cItWas + .6 + i * .3, 1.1); s += `<circle cx="${f2(x)}" cy="${f2(830 + 200 * q)}" r="11" fill="${COL.white}"/>`; }   // Why: packets running down the cable show the dependency (IndiGo's systems call Azure)
      }
    });
    // the cloud: a ghost until "Microsoft", then solid, then coral on "outage"
    const ghost = 1 - clamp(kcl * 2);
    if (ghost > .004) s += G(.3 * ghost, azure(t, CX, CL.cy, CL.w, 'ghost', null));
    s += G(clamp(kcl * 2), azure(t, CX, CL.cy, CL.w, down ? 'sick' : 'ok', ['MICROSOFT', 'AZURE']), { s: lerp(.9, 1, clamp(kcl)), cx: CX, cy: CL.cy, dx: ex, dy: ey });
    // IndiGo's tile on top (never moves: the point is that the fault is not in it)
    s += R(GX, 540, GW, 262, 26, COL.deep, `stroke="${COL.peri}" stroke-width="6"`) + T(GX + 36, 612, 'IndiGo', 56, COL.ink, { w: 700 }) + plane(GX + GW - 84, 590, 34, COL.lilac);
    s += tag(GX + 36, 650, 'CHECK-IN', COL.indigo, COL.lilac, 48, { stroke: COL.lilac }) + tag(GX + 36 + chk.w1 + 30, 650, 'BOOKING', COL.indigo, COL.lilac, 48, { stroke: COL.lilac });
    s += pulse(t, cIndigo2, GX, 540, GW, 262, 26, COL.lilac);
    return G(a, s);
  });
  S.panel('IndiGo tile (CHECK-IN, BOOKING) over cables to the MICROSOFT AZURE cloud, which turns coral', cCause, cSunday);

  // ================================================================ 4. "Sunday night, Microsoft says, a small agent that runs its storage servers kept crashing."
  // Why: the clock card names the time (22:50 IST Sunday, from the status page's 17:20 UTC); four storage servers in a rack, each with a HOST AGENT chip that lands on "agent" and from "kept" blinks
  // crash (coral, white cross), restart (spinner), run, in a loop. The rack's tag names the servers, so no chip or tile has a dangling label.
  const RK = { y: 690, h: 132, gap: 14 }, AGW = W('HOST AGENT', 48, { w: 700 }), ACW = 28 + 44 + 14 + AGW + 28, ACH = 84;
  const spinner = (cx, cy, r, k, f) => path(`M${f2(cx + r * Math.cos(k * 6.283))} ${f2(cy + r * Math.sin(k * 6.283))}A${f2(r)} ${f2(r)} 0 1 1 ${f2(cx + r * Math.cos(k * 6.283 + 4.2))} ${f2(cy + r * Math.sin(k * 6.283 + 4.2))}`, f, 6);
  // one agent chip: running (lilac), crashed (coral with a white cross: the loop starts with the crash so the first beat after "kept" already shows it), restarting (spinner); the label is the same in every state
  const agentChip = (t, x, y, j) => {
    const t0 = cKept + j * .27, ph = t < t0 ? 0 : cyc(t, t0, 1.6), st = t < t0 ? 'run' : ph < .25 ? 'crash' : ph < .55 ? 'boot' : 'run';   // Why: each row starts its loop a little later, so the four never blink in step
    const fill = st === 'run' ? COL.lilac : st === 'crash' ? COL.coral : COL.indigo, ink = st === 'run' ? COL.dark : COL.white, ix = x + 28 + 22, iy = y + ACH / 2;
    let s = R(x, y, ACW, ACH, ACH / 2, fill, st === 'boot' ? `stroke="${COL.grey}" stroke-width="3"` : '');
    if (st === 'run') s += check(ix, iy, 13, COL.dark, 7);
    else if (st === 'crash') s += `<circle cx="${f2(ix)}" cy="${f2(iy)}" r="22" fill="${COL.white}"/>` + K.cross(ix, iy, 9, COL.coral, 6);
    else s += spinner(ix, iy, 16, (t * 1.6) % 1, COL.lilac);
    return s + T(x + 28 + 44 + 14, y + 58, 'HOST AGENT', 48, ink, { w: 700 });
  };
  S.draw(t => {
    const a = span(t, cSunday, cServers);
    if (a < .004) return '';
    let s = R(GX, 520, GW, 130, 26, COL.deep, `stroke="${COL.peri}" stroke-width="6"`) + T(CX, 520 + 92, '22:50 IST · SUN', 72, COL.ink, { a: 'middle', w: 700, m: 1 });
    s += pulse(t, cSunday, GX, 520, GW, 130, 26, COL.lilac);
    for (let j = 0; j < 4; j++) {
      const y = RK.y + j * (RK.h + RK.gap), crashing = t >= cKept + j * .27, [sx, sy] = crashing ? shakeAt(t, cKept + j * .27, 4, .4) : [0, 0];
      let r = R(GX, y, GW, RK.h, 22, COL.deep, `stroke="${crashing ? COL.coral : COL.peri}" stroke-width="5"`);
      for (let b = 0; b < 3; b++) r += R(GX + 28 + b * 74, y + 28, 62, 76, 12, COL.indigo, `stroke="${COL.peri}" stroke-width="3"`) + `<circle cx="${GX + 59 + b * 74}" cy="${y + 52}" r="8" fill="${crashing && Math.sin(t * 9 + j + b) > 0 ? COL.coral : COL.lilac}"/>`;
      const cx = GX + GW - 24 - ACW, cy = y + (RK.h - ACH) / 2, ka = pop(t, cAgent + j * .1 - .05, .4);
      r += ka < .004 ? R(cx, cy, ACW, ACH, ACH / 2, 'none', `stroke="${COL.grey}" stroke-width="3" stroke-dasharray="10 8" opacity=".6"`) : G(clamp(ka * 2), agentChip(t, cx, cy, j), { s: grow(ka), cx: cx + ACW / 2, cy: cy + ACH / 2 });
      s += G(1, r, { dx: sx, dy: sy });
    }
    s += tag(CX, 1272, 'AZURE STORAGE SERVERS', COL.indigo, COL.lilac, 48, { mid: true, stroke: COL.peri });
    return G(a, s);
  });
  S.panel('clock 22:50 IST SUN, four storage servers whose HOST AGENT chips crash and restart in a loop', cSunday, cServers);

  // ================================================================ 5. "The servers went dark, and the apps on top went with them."
  // Why: four tiers (apps on top, storage at the bottom) show that everything above storage depends on it; storage goes dark on "dark", then virtual machines, databases and apps turn coral bottom-up on "went with them".
  const TIER = { h: 180, gap: 24 }, TY = i => 530 + i * (TIER.h + TIER.gap);   // i 0 = apps ... 3 = storage
  const TN = ['APPS · CHECK-IN', 'DATABASES', 'VIRTUAL MACHINES', 'STORAGE'], TCUE = [cWent2 + .44, cWent2 + .24, cWent2, cDark];   // Why: bottom-up order, each on its spoken word ("went", "with", "them"), storage first on "dark"
  S.draw(t => {
    const a = span(t, cServers, cBy);
    if (a < .004) return '';
    let s = '';
    for (let i = 0; i < 4; i++) {
      const y = TY(i), down = t >= TCUE[i], isSt = i === 3, kk = pop(t, TCUE[i], .4), [sx, sy] = down ? shakeAt(t, TCUE[i], isSt ? 5 : 9) : [0, 0];
      const fill = !down ? COL.indigo : isSt ? '#07070B' : COL.coral, edge = !down ? COL.peri : isSt ? COL.grey : COL.coral, ink = !down ? COL.ink : isSt ? COL.grey : COL.dark;
      let r = R(GX, y, GW, TIER.h, 26, fill, `stroke="${edge}" stroke-width="6"`) + T(CX, y + 108, TN[i], 56, ink, { a: 'middle', w: 700 });
      if (down && !isSt) r += `<circle cx="${GX + 56}" cy="${y + 90}" r="30" fill="${COL.white}"/>` + K.cross(GX + 56, y + 90, 11, COL.coral, 7);
      else if (!down) r += `<circle cx="${GX + 56}" cy="${y + 90}" r="14" fill="${COL.lilac}"/>`;
      s += G(1, r, { dx: sx, dy: sy, s: down ? lerp(1.03, 1, clamp(kk)) : 1, cx: CX, cy: y + 90 });
    }
    s += pulse(t, cApps, GX, TY(0), GW, TIER.h, 26, COL.lilac) + pulse(t, cTop, GX, TY(0), GW, TIER.h * 2 + TIER.gap, 26, COL.lilac);
    return G(a, s);
  });
  S.panel('stack: STORAGE goes dark, then VIRTUAL MACHINES, DATABASES and APPS turn coral bottom-up', cServers, cBy);

  // ================================================================ 6. "By 1:41 am, engineers had a working fix."
  // Why: a big clock card (01:41 IST), then a wrench card whose three steps (clear the agent's state, restart it, reset server health: the status page's validated procedure) land on "engineers", "a working" and "working";
  // a white check (no green in the palette) lands on "fix".
  const STEPS = ['CLEAR AGENT STATE', 'RESTART AGENT', 'RESET SERVER HEALTH'];
  S.draw(t => {
    const a = span(t, cBy, cBut);
    if (a < .004) return '';
    const kc = pop(t, c141, .5), [dx, dy] = shakeAt(t, c141, 8), nw = O.wpx('01:41', { w: 700, m: 1 }) * 170;
    let s = R(GX, 520, GW, 230, 28, COL.deep, `stroke="${COL.lilac}" stroke-width="6"`);
    s += G(clamp(kc * 2), T(GX + 36, 520 + 175, '01:41', 170, COL.white, { w: 700, m: 1 }), { s: lerp(1.2, 1, clamp(kc)), cx: GX + 36 + nw / 2, cy: 640, dx, dy });
    s += T(GX + 36 + nw + 30, 520 + 105, 'IST', 56, COL.ink2, { w: 700 }) + T(GX + 36 + nw + 30, 520 + 175, 'MON', 56, COL.ink2, { w: 700 });
    // the wrench card
    const kf = pop(t, c141 + .15, .5);   // Why: the fix card lands early (right after the clock), so 19.5-22 s is never just a clock; its steps and check still land on their words
    
    let w = R(GX, 780, GW, 560, 28, COL.deep, `stroke="${COL.peri}" stroke-width="6"`) + wrench(GX + 100, 878, 64, COL.lilac, COL.deep) + T(GX + 200, 902, 'THE FIX', 72, COL.ink, { w: 700 });
    for (let i = 0; i < 3; i++) {
      const cs = [cEng, cWorking - .3, cWorking][i], y = 960 + i * 124;
      // Why: a numbered disc beside each chip shows the order of the procedure (clear, restart, reset) without any text below 48 px
      w += appear(t, cs, `<circle cx="${GX + 64}" cy="${y + 41}" r="34" fill="${COL.lilac}"/>` + T(GX + 64, y + 58, String(i + 1), 48, COL.dark, { a: 'middle', w: 700 }) + tag(GX + 114, y, STEPS[i], COL.indigo, COL.ink, 48, { stroke: COL.lilac }), GX + 300, y + 44, .4, 18);
    }
    const kk = pop(t, cFix, .45);
    w += G(clamp(kk * 2), `<circle cx="${GX + GW - 100}" cy="878" r="52" fill="${COL.white}"/>` + check(GX + GW - 100, 878, 24, COL.dark, 10), { s: lerp(1.3, 1, clamp(kk)), cx: GX + GW - 100, cy: 878 });
    s += G(clamp(kf * 2), w, { s: grow(kf), cx: CX, cy: 1060, dy: 24 * (1 - clamp(kf)) }) + pulse(t, cFix, GX, 780, GW, 560, 28, COL.white);
    return G(a, s);
  });
  S.panel('clock 01:41 IST, the fix card: clear agent state, restart agent, reset server health, white check', cBy, cBut);

  // ================================================================ 7. "But their recovery tools hit permission problems, so for three and a half hours they fixed servers by hand."
  // Why: part a: the automation button (RUN ON ALL SERVERS) is pressed and stamped PERMISSION DENIED, over a grid of 30 servers that stay down; part b: the button gives way to a clock running 01:41 to 05:16, one hand
  // fixes servers one at a time (only two of the thirty turn lilac, about the 7 % the status page reports), a progress bar stays near 7 %.
  const GRID = { x0: 159, y0: 700, cw: 112, ch: 92, gap: 14 }, cellX = i => GRID.x0 + (i % 6) * (GRID.cw + GRID.gap), cellY = i => GRID.y0 + Math.floor(i / 6) * (GRID.ch + GRID.gap);
  const FIXT = [cFixed, cSrv];   // Why: the two servers the hand fixes land on "fixed" and "servers"
  const gridDown = (t, i, a0) => {   // one server of the grid in its "down" state: dark with a coral edge
    const k = pop(t, a0 + i * .014, .35);
    return k < .004 ? '' : G(clamp(k * 2), R(cellX(i), cellY(i), GRID.cw, GRID.ch, 14, COL.deep, `stroke="${COL.coral}" stroke-width="5"`) + `<circle cx="${cellX(i) + GRID.cw / 2}" cy="${cellY(i) + GRID.ch / 2}" r="9" fill="${COL.coral}" opacity="${f2(.5 + .5 * Math.sin(t * 5 + i))}"/>`, { s: grow(k), cx: cellX(i) + GRID.cw / 2, cy: cellY(i) + GRID.ch / 2 });
  };
  const gridFixed = (t, i) => { const k = pop(t, FIXT[i], .4); return G(clamp(k * 2), R(cellX(i), cellY(i), GRID.cw, GRID.ch, 14, COL.lilac) + check(cellX(i) + GRID.cw / 2, cellY(i) + GRID.ch / 2, 18, COL.dark, 8), { s: lerp(1.15, 1, clamp(k)), cx: cellX(i) + GRID.cw / 2, cy: cellY(i) + GRID.ch / 2 }); };
  const BTN = { y: 520, h: 150 };
  S.draw(t => {
    const a = span(t, cBut, cLesson);
    if (a < .004) return '';
    const bOn = P(t, cSo - .1, .15, ease.o2), aOn = 1 - bOn;   // part a fades out as part b fades in (the top row swaps, the grid stays)
    let s = '';
    for (let i = 0; i < 30; i++) s += i < 2 && t >= FIXT[i] ? gridFixed(t, i) : gridDown(t, i, cBut);
    // part a: the automation button, pressed on "tools", stamped on "permission"
    if (aOn > .004) {
      const press = t >= cTools + .15 && t < cTools + .35 ? 1 : 0, kb = pop(t, cBut, .45), ks = pop(t, cPerm, .35), [sx, sy] = shakeAt(t, cPerm, 9);
      let b = R(GX, BTN.y, GW, BTN.h, 36, COL.peri, press ? `opacity=".8"` : '') + T(CX, BTN.y + 96, 'RUN ON ALL SERVERS', 60, COL.dark, { a: 'middle', w: 700 });
      b += G(1 - P(t, cTools + .3, .15, ease.o2), hand(CX + 220, lerp(BTN.y + 250, BTN.y + 60, P(t, cTools - .5, .5, ease.o3)), 70, press));   // Why: the hand leaves right after the press so it never sits under the stamp
      const st = G(clamp(ks * 3), R(CX - 330, 540, 660, 112, 18, COL.deep, `stroke="${COL.coral}" stroke-width="8"`) + T(CX, 540 + 77, 'PERMISSION DENIED', 64, COL.coral, { a: 'middle', w: 700 }), { rot: -5, s: lerp(1.5, 1, clamp(ks)), cx: CX, cy: 596, dx: sx, dy: sy });
      s += G(aOn, appear(t, cBut, b, CX, BTN.y + 75, .45, 20) + st);
    }
    // part b: the clock (01:41 to 05:16 over "three and a half hours"), the hand, the progress bar
    if (bOn > .004) {
      const m = Math.round(lerp(101, 316, P(t, cThree, cHoursEnd - cThree, ease.lin))), hh = String(Math.floor(m / 60)).padStart(2, '0'), mm = String(m % 60).padStart(2, '0');
      let c = R(GX, BTN.y, GW, BTN.h, 28, COL.deep, `stroke="${COL.peri}" stroke-width="6"`) + T(GX + 36, BTN.y + 98, '01:41', 76, COL.ink3, { w: 700, m: 1 }) + path(`M${GX + 280} ${BTN.y + 75}H${GX + 350}`, COL.ink2, 7) + head(GX + 366, BTN.y + 75, 1, 0, COL.ink2, 20) + T(GX + 400, BTN.y + 98, `${hh}:${mm}`, 76, COL.white, { w: 700, m: 1 }) + T(GX + GW - 36, BTN.y + 98, 'IST', 52, COL.ink2, { a: 'end', w: 700 });
      c += pulse(t, cThree, GX, BTN.y, GW, BTN.h, 28, COL.lilac);
      s += G(bOn, appear(t, cSo, c, CX, BTN.y + 75, .4, 16));
      // the progress bar: fixed servers over 30, drawn against the full bar; stays near 7 %
      const fx = (t >= FIXT[0] ? 1 : 0) + (t >= FIXT[1] ? 1 : 0), pct = Math.round(fx / 30 * 100), kb = pop(t, cSo, .4);
      let pb = R(GX, 1236, GW, 56, 28, COL.indigo, `stroke="${COL.peri}" stroke-width="3"`) + R(GX, 1236, Math.max(GW * fx / 30, 0), 56, 28, COL.lilac) + T(CX, 1342, `${pct}% OF SCALE UNITS`, 48, COL.ink2, { a: 'middle', w: 700 });
      s += G(bOn * clamp(kb * 2), pb);
      // the hand: arrives from the right, presses cell 0 on "fixed", cell 1 on "servers", then rests on cell 2 on "by hand" (it never gets further: it is one hand)
      const hp = [[cellX(0) + 56, cellY(0) + 30], [cellX(1) + 56, cellY(1) + 30], [cellX(2) + 56, cellY(2) + 30]];
      const seg = t < cFixed ? 0 : t < cSrv ? 1 : 2, k0 = seg === 0 ? P(t, cFixed - .6, .6, ease.o3) : P(t, seg === 1 ? cFixed + .15 : cSrv + .15, .3, ease.io2);
      const from = seg === 0 ? [cellX(2) + 56, cellY(2) + 280] : hp[seg - 1], to = hp[seg], hx = lerp(from[0], to[0], k0), hy = lerp(from[1], to[1], k0);
      const press = Math.max(P(t, cFixed, .08, ease.o2) * (1 - P(t, cFixed + .15, .1)), P(t, cSrv, .08, ease.o2) * (1 - P(t, cSrv + .15, .1)), t > cHand - .1 ? .6 + .4 * Math.sin((t - cHand) * 12) : 0);
      s += G(bOn * P(t, cFixed - .6, .2), hand(hx, hy, 76, press));
    }
    return G(a, s);
  });
  S.panel('automation button stamped PERMISSION DENIED over 30 servers, then the 01:41 to 05:16 clock and one hand fixing servers one at a time, bar stuck near 7%', cBut, cLesson);

  // ================================================================ 8. "The lesson? Test your recovery tools before you need them."
  // Why: the same button and grid return small at the bottom (early, dark and denied) so the fix is the same picture as the failure; two lilac cards land on "Test" and "before" (practise recovery, check permissions),
  // then on "need" the button works (white check) and on "them" the whole grid flips lilac at once, the opposite of one server at a time.
  const L = { by: 880, bh: 130, gy: 1040, gh: 48, gp: 12 };   // Why: the grid ends at y 1328, so its pop-in scale and the ring pulse stay above the 1357 limit
  S.draw(t => {
    const a = span(t, cLesson, cFollow);
    if (a < .004) return '';
    const works = t >= cNeed, flip = t >= cThem2, kw = pop(t, cNeed, .4), kg = pop(t, cThem2, .5);
    let s = '';
    const card = (y, l1, l2, c) => appear(t, c, R(GX, y, GW, 150, 28, COL.indigo, `stroke="${COL.lilac}" stroke-width="5"`) + T(CX, y + 66, l1, 56, COL.white, { a: 'middle', w: 700 }) + T(CX, y + 126, l2, 48, COL.lilac, { a: 'middle', w: 600 }), CX, y + 75, .45, 22);
    s += card(520, 'PRACTISE RECOVERY', '(game days)', cLesson + .35) + card(692, 'CHECK PERMISSIONS', 'BEFORE THE OUTAGE', cTest + .4);   // Why: both cards land early (the second a beat after "Test"), so the lesson frames are never sparse; the button and grid below carry the "before you need them" cues
    // the button: denied (grey, coral edge) until "need", then lilac with a white check
    const bFill = works ? COL.lilac : COL.peri, bInk = COL.dark;
    let b = R(GX, L.by, GW, L.bh, 32, bFill, works ? '' : `opacity=".55"`) + T(CX - (works ? 30 : 0), L.by + 82, 'RUN ON ALL SERVERS', 56, bInk, { a: 'middle', w: 700 });
    if (works) b += `<circle cx="${GX + GW - 64}" cy="${L.by + 65}" r="34" fill="${COL.white}"/>` + check(GX + GW - 64, L.by + 65, 15, COL.dark, 8);
    else b += R(GX, L.by, GW, L.bh, 32, 'none', `stroke="${COL.coral}" stroke-width="5" stroke-dasharray="14 10"`);
    s += appear(t, cLesson + .1, b, CX, L.by + 65, .45, 20) + pulse(t, cNeed, GX, L.by, GW, L.bh, 32, COL.white);
    // the grid: 30 servers, all down until "them", then all lilac in the same frame (one pop, no stagger)
    for (let i = 0; i < 30; i++) {
      const x = cellX(i), y = L.gy + Math.floor(i / 6) * (L.gh + L.gp);
      s += flip ? G(clamp(kg * 2), R(x, y, GRID.cw, L.gh, 12, COL.lilac) + check(x + GRID.cw / 2, y + L.gh / 2, 11, COL.dark, 6), { s: lerp(1.12, 1, clamp(kg)), cx: x + GRID.cw / 2, cy: y + L.gh / 2 })
        : appear(t, cLesson + .15 + i * .01, R(x, y, GRID.cw, L.gh, 12, COL.deep, `stroke="${COL.coral}" stroke-width="4"`), x + GRID.cw / 2, y + L.gh / 2, .35, 12);
    }
    s += pulse(t, cThem2, 159, L.gy, 742, 5 * L.gh + 4 * L.gp, 16, COL.lilac, .7);
    return G(a, s);
  });
  S.panel('lesson cards (practise recovery, check permissions), the button works, the whole grid flips at once', cLesson, cFollow);

  // ================================================================ kinetic words (above everything, one line, baseline y 475)
  const K1 = (txt, a, b, size, fill, shk = 8) => S.draw(t => kinetic(t, txt, a, b, size, fill, KB, shk));
  K1('CANCELLED', cCancelled, cOver - .12, 170, COL.coral, 12);
  K1('PASSENGERS', cPass, cHit - .1, 170, COL.white, 8); K1('HIT', cHit, cCause - .1, 170, COL.coral, 12);
  K1('NOT INDIGO', cWasnt, cItWas - .1, 170, COL.white, 8); K1('AZURE', cAzure, cOutage - .06, 170, COL.lilac, 8); K1('OUTAGE', cOutage, cSunday - .1, 170, COL.coral, 12);
  K1('SUNDAY NIGHT', cSunday, cMsays - .1, 170, COL.lilac, 8); K1('CRASHING', cCrashing, cServers - .12, 170, COL.coral, 12);
  K1('DARK', cDark, cApps - .1, 170, COL.white, 10); K1('WENT DOWN', cWent2, cBy - .1, 170, COL.coral, 12);
  K1('FIX', cFix, cBut - .1, 170, COL.white, 8);
  K1('PERMISSION', cPerm, cProblems - .06, 170, COL.coral, 12); K1('PROBLEMS', cProblems, cThree - .06, 170, COL.coral, 8); K1('3.5 HOURS', cThree, cFixed - .1, 170, COL.white, 8); K1('BY HAND', cByHand, cLesson - .1, 170, COL.lilac, 8);
  K1('THE LESSON', cLesson, cTest - .1, 170, COL.lilac, 8);

  // ================================================================ 9. end card (the outage reels' style without a part number)
  // Why: the end card names the channel (wordmark), asks for the follow in big type, shows frame 0's hero small (board over the Azure cloud, no text: the 48 px floor) so the loop from the last frame to frame 0 reads as the
  // same picture coming back, and keeps the source tag (two lines, 48 px) and the address. Each ask lands on its own spoken words so the card keeps changing while the voice runs.
  const E = S.mk('', 'inset:0'); E.style.willChange = 'opacity';
  const row = (html, top, extra = '') => S.mk(html, `left:0;width:1080px;top:${top}px;text-align:center;${extra}`, E);
  const wm = row(`<div style="width:76px;height:76px;border-radius:23px;background:var(--light);color:var(--light-ink);display:flex;align-items:center;justify-content:center;font:700 49px/1 var(--sans)">K</div><span style="font:600 56px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`, 256, 'display:flex;justify-content:center;align-items:center;gap:20px');
  const title = row('<div style="font:700 88px/.98 var(--sans);letter-spacing:-.03em;color:#E8D2FF;white-space:nowrap">Follow for more<br>outages, explained</div>', 372);
  const HK2 = .5, endHero = row(`<svg id="endHero" width="1080" height="340" viewBox="0 0 1080 340" style="display:block"></svg>`, 580);
  const pill = row('<span style="display:inline-flex;align-items:center;padding:14px 52px 16px;border-radius:999px;background:var(--light);color:var(--light-ink);font:700 64px/1 var(--sans);white-space:nowrap">Follow</span>', 960);
  const url = row('<div style="font:600 84px/1 var(--sans);letter-spacing:-.04em;white-space:nowrap">tech.katta.cc</div>', 1096);
  const src = row('<div style="font:500 48px/1.18 var(--sans);color:#ABA6BC;white-space:nowrap">Source: Azure status<br>YG6T-SK8 · 14 Dec 2026</div>', 1250);
  const heroEl = E.querySelector('#endHero');
  S.each(t => {
    const a = pop(t, cFollow, .5), op = clamp(a * 2);
    E.style.opacity = op.toFixed(3); E.style.visibility = op < .004 ? 'hidden' : 'visible';
    E.style.transform = `scale(${(.94 + .06 * a).toFixed(4)})`; E.style.transformOrigin = '540px 700px';
    const at = (el, c, rise = 28) => { const k = pop(t, c, .4); el.style.opacity = clamp(k).toFixed(3); el.style.transform = `translateY(${((1 - k) * rise).toFixed(1)}px)`; };
    at(title, cFollow + .05); at(endHero, cFollow + .25, 20); at(pill, cMore); at(url, cOutages); at(src, cFollow + .45, 16);
    // Why: the small hero keeps moving (flashing rows, blinking warning), and its width 750 x .5 puts it on x 352-728 so it is centred like frame 0's hero
    if (op > .004) heroEl.innerHTML = `<g transform="translate(${(1080 - GW * HK2) / 2} 0) scale(${HK2})">${heroArt(t, false)}</g>`;
    // a small bounce keeps the Follow pill alive for the last seconds
    pill.style.transform += ` scale(${(1 + .03 * Math.sin((t - cMore) * 6) * clamp(pop(t, cMore, .4))).toFixed(4)})`;
  });
  S.panel('end card: Follow for more outages, explained, small hero, tech.katta.cc, source tag', cFollow, S.TOTAL + 1);
};

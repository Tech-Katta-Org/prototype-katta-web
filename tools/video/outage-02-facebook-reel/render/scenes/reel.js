/* Reel 2 of "Biggest outages ever": Facebook, Instagram and WhatsApp off the internet for about six hours, 4 October 2021 (PREPRODUCTION.md is the spec).
   Every time in it is a word cue from audio/reel.words.json. Frame 0 is the hook, fully on (no fade-in): the series tag, "Facebook vanished
   for 6 hours" (vanished in coral) and three generic app tiles that flicker. Then: an hour counter lands on "hours" and the tiles grey out
   one per name and dissolve; the date card; a terminal types the routine command; a globe whose backbone links are cut one after another;
   the audit tool's shield cracks and the command passes; the DNS servers lose the data centers and switch themselves off; the phone
   book cannot find Facebook and the engineers' own tools cannot connect; a person goes into a data center through secure access and the links
   relight; the lesson (a way in that does not run through the broken thing); the end card.
   Facts only from Meta Engineering's post of 5 Oct 2021 (see the PREPRODUCTION table); no real logos (plain generic tiles with text only);
   nothing about doors that did not work or badges (press reports, not Meta). */
SCENES.reel = S => {
  const { P, ease, lerp, clamp, GLOBE } = S, { C, T, R, ring, path, W, tag, Path, cross, f2 } = K;
  const O = OUTAGE(S), { COL, pop, wpx, shakeAt, span, cyc, grow, G, rnd, head, solid, check, shield, person, laptop, kinetic } = O;
  // Why: a short alias keeps the long cue list readable; every time in the scene still comes from the voice's word list
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);

  // ================================================================ the cues (the narration is the clock)
  const cFor = cue('For'), cSix = cue('six'), cHours = cue('hours'), cFacebook0 = cue('Facebook', 0), cInstagram = cue('Instagram'), cWhatsApp = cue('WhatsApp'), cVanished = cue('vanished'), cInternet = cue('internet');   // beat 1
  const cOctober = cue('October'), c4 = cue('4'), c2021 = cue('2021');                                                     // beat 2
  const cRoutine = cue('A routine'), cCommand = cue('command'), cWent = cue('went'), cCheck = cue('check'), cNetwork0 = cue('network', 0), cCapacity = cue('capacity');   // beat 3
  const cInstead = cue('Instead'), cCut0 = cue('cut', 0), cEvery = cue('every'), cFbs0 = cue("Facebook's", 0), cNetwork1 = cue('network', 1);   // beat 4
  const cASafety = cue('A safety'), cSafety = cue('safety'), cTool = cue('tool'), cShould = cue('should'), cBlocked = cue('blocked'), cBut = cue('but'), cBug = cue('bug');   // beat 5
  const cCut1 = cue('Cut', 1), cOff = cue('off'), cFrom1 = cue('from', 1), cData0 = cue('data', 0), cCenters0 = cue('centers', 0), cFbs1 = cue("Facebook's", 1), cDNS = cue('DNS'), cServers = cue('servers'), cThemselves = cue('themselves'), cOffline = cue('offline');   // beat 6
  const cSo = cue('So'), cNobody = cue('nobody'), cCould = cue('could'), cFind = cue('find'), cNot = cue('not'), cEven = cue('even'), cIts = cue('its'), cOwn = cue('own'), cEngineers = cue('engineers'), cTools = cue('tools');   // beat 7
  const cPeople = cue('People'), cGo = cue('go'), cData1 = cue('data', 1), cCenters1 = cue('centers', 1), cPerson = cue('person'), cExtra = cue('extra'), cSecurity = cue('security'), cBring = cue('bring'), cBack = cue('back');   // beat 8
  const cThe = cue('The lesson'), cKeep = cue('Keep'), cWay = cue('way'), cThrough1 = cue('through', 1), cThing = cue('thing'), cThat1 = cue('that', 0), cBroken = cue('broken');   // beat 9
  const cEnd = cue("That's part"), cPart3 = cue('part', 0), cBiggest = cue('biggest'), cEver = cue('ever'), cFollow = cue('Follow');                                // end card

  S.capFrom = cOctober - .05;              // Why: the hook is big text and says the first sentence, so the pill starts with "October 4, 2021"
  S.capHide = [[cEnd - .1, S.TOTAL + 1]];  // Why: the end card is big text that already says the sentence; the pill would repeat it
  O.seriesTag(2, cEnd);                    // Why: "part 2 of 10" from frame 0 to the end card (the PREPRODUCTION series rules)

  // ================================================================ 1. frame 0 and "For six hours, Facebook, Instagram and WhatsApp vanished from the internet."
  // Why: the hook is final from frame 0 (the cover IS frame 0); three lines fitted to 780 px keep every line inside x 150-930.
  // Why: the hook is three short lines (a four-word claim reads at a glance) with the one new word, "vanished", in coral
  const HLINES = [['Facebook', COL.white], ['vanished', COL.coral], ['for 6 hours', COL.white]];
  // Why: the hook font is fitted to 780 px (x 150-930) by measuring with the real font, so it never reaches the right 150 px
  const HK = (() => { let z = 124; while (Math.max(...HLINES.map(l => W(l[0], z, { w: 700 }))) > 780) z--; return z; })();
  S.draw(t => {
    const ex = P(t, cOctober - .2, .12, ease.o2);
    if (ex >= 1) return '';
    // "vanished" shakes once as the tiles dissolve, so the word and the picture land together
    const [dx, dy] = shakeAt(t, cVanished, 8);
    const s = HLINES.map(([l, f], i) => G(1, T(540, 462 + i * Math.round(HK * .97), l, HK, f, { a: 'middle', w: 700 }), i === 1 ? { dx, dy } : {})).join('');
    return G(1 - ex, s, { dy: -30 * ex });
  });
  // the three generic app rows: plain text, no logos. They flicker from frame 0, grey out one per name, and dissolve on "vanished".
  // Why: the first design (three side-by-side tiles) left "Instagram" and "WhatsApp" touching the tile borders, because three 48 px labels do not fit three
  // tiles inside x 930; stacked rows give every label 60+ px of inner padding, keep 48 px, and fill the lower part of the frame (rows 600 px wide, x 240-840)
  const TILES = [['Facebook', cFacebook0], ['Instagram', cInstagram], ['WhatsApp', cWhatsApp]], RX = 240, RW = 600, RH = 100, RGAP = 16, TTOP = 770;
  S.draw(t => {
    const fade = 1 - P(t, cOctober - .08, .1, ease.o2);
    if (fade < .004) return '';
    let s = '';
    TILES.forEach(([name, cg], i) => {
      const grey = t >= cg, dis = P(t, cVanished, .45, ease.o3), y0 = TTOP + i * (RH + RGAP), cy = y0 + RH / 2;
      // Why: a fixed pseudo-random flicker (changes every 1/14 s) shows "something is wrong" before any word; rows are fully steady once greyed
      const fl = grey ? 1 : .55 + .45 * rnd(Math.floor(t * 14) + i * 7);
      const op = (grey ? .85 : fl) * (1 - .82 * dis);
      const stroke = grey ? COL.grey : COL.lilac, ink = grey ? COL.grey : COL.ink;
      let row = R(RX, y0, RW, RH, 32, grey ? '#1B1B26' : COL.indigo, `stroke="${stroke}" stroke-width="${grey ? 4 : 6}"${dis > 0 ? ' stroke-dasharray="14 12"' : ''}`);
      row += `<circle cx="${RX + 62}" cy="${cy}" r="24" fill="${grey ? 'none' : COL.lilac}" stroke="${stroke}" stroke-width="5" opacity=".9"/>`;   // a plain generic glyph (a circle), not a logo
      if (grey) row += cross(RX + 62, cy, 14, COL.coral, 8);
      row += T(RX + 118, cy + 17, name, 48, ink, { w: 500 });
      row += `<circle cx="${RX + RW - 50}" cy="${cy}" r="12" fill="${grey ? COL.grey : COL.lilac}" opacity="${grey ? .5 : .9}"/>`;   // a status dot on the right: lit while it works, grey when it is gone, so the row is balanced
      s += G(op, row, { s: 1 - .08 * dis, cx: 540, cy });
    });
    return G(fade, s);
  });
  // the hours counter: runs from 0 to 6 and lands as "hours" starts (owner rule: counters land on their word); it appears just after frame 0 so the cover shows no "0"
  S.draw(t => {
    const a = (t < .1 ? 0 : 1) * (1 - P(t, cVanished - .04, .1, ease.o2));   // Why: the counter has done its job by "vanished" and leaves, so the "gone from the internet" tag has room
    if (a < .004) return '';
    const n = Math.round(6 * P(t, .1, cHours - .1, ease.lin)), landed = t >= cHours, z = 200, ww = W('hours', 96, { w: 600 }), wn = W('0', z, { w: 700 }), x0 = 540 - (wn + 30 + ww) / 2;
    const bump = landed ? 1 + .07 * Math.sin(Math.PI * clamp((t - cHours) / .35)) : 1;
    return G(a, G(1, T(x0 + wn, 1290, String(n), z, landed ? COL.coral : COL.white, { a: 'end', w: 700 }) + T(x0 + wn + 30, 1290, 'hours', 96, landed ? COL.coral : COL.ink2, { w: 600 }), { s: bump, cx: 540, cy: 1215 }));
  });
  // "no longer on the internet": the claim of the sentence, on "internet" (Meta: the rest of the internet could not find Facebook)
  S.draw(t => {
    const a = P(t, cInternet - .06, .1, ease.o2) * (1 - P(t, cOctober - .08, .1, ease.o2));
    if (a < .004) return '';
    const lab = 'gone from the internet', tw = W(lab, 48, { w: 600 }) + 44, pk = pop(t, cInternet, .4);
    return G(a, G(clamp(pk * 2), tag(540 - tw / 2, 1030, lab, COL.indigo, COL.coral, 48, { stroke: COL.coral }), { s: grow(pk), cx: 540, cy: 1071, dy: 16 * (1 - clamp(pk)) }));
  });
  S.panel('hook + series tag + three tiles flicker and vanish, 6 hours', 0, cOctober);

  // ================================================================ 2. "October 4, 2021.": the date card
  S.draw(t => O.dateCard(t, cOctober, cRoutine, { month: 'OCTOBER', year: '2021', day: '4', cMonth: cOctober, cDay: c4, cYear: c2021, tag: 'about 6 hours offline', cTag: c2021 + .5 }));
  S.panel('date card 4 OCTOBER 2021', cOctober, cRoutine);

  // ================================================================ 3. "A routine command went out to check network capacity.": a terminal types the command
  // Why: the command is the one in Meta's post (assess the availability of global backbone capacity), short enough for 48 px mono inside the 780 px terminal; the terminal is 340 px tall and set low so it fills the space under the headline
  const CMD = 'check backbone capacity', TERM = { x: 150, y: 770, w: 780, h: 340 };
  S.draw(t => {
    const a = span(t, cRoutine, cInstead);
    if (a < .004) return '';
    const kc = pop(t, cRoutine, .45);
    // Why: typing runs from "went out" to just after "capacity" starts, so the words "check ... capacity" appear as the voice says them
    const n = Math.floor(CMD.length * P(t, cWent, cCapacity + .5 - cWent, ease.lin)), done = n >= CMD.length;
    let s = R(TERM.x, TERM.y, TERM.w, TERM.h, 30, COL.deep, `stroke="${COL.peri}" stroke-width="6"`) + R(TERM.x, TERM.y, TERM.w, 62, 30, COL.indigo) + R(TERM.x, TERM.y + 32, TERM.w, 30, 0, COL.indigo);
    [0, 1, 2].forEach(i => { s += `<circle cx="${TERM.x + 40 + i * 32}" cy="${TERM.y + 31}" r="10" fill="${[COL.coral, COL.lilac, COL.peri][i]}" opacity=".85"/>`; });   // three window dots: it reads as a terminal without a word
    const px = TERM.x + 36, by = TERM.y + 205, cw = W('0', 48, { m: 1, w: 600 });
    s += T(px, by, '$', 48, COL.lilac, { m: 1, w: 700 }) + T(px + cw * 1.6, by, CMD.slice(0, n), 48, COL.ink, { m: 1, w: 600 });
    // Why: a blinking block cursor says "a human is typing here"; it blinks on a fixed clock so every render is identical
    if (Math.floor(t * 2.4) % 2 === 0) s += R(px + cw * 1.6 + n * cw + 4, by - 42, 24, 54, 4, COL.lilac);
    if (done) { const dots = '.'.repeat(1 + Math.floor((t - cCapacity) * 3) % 3); s += T(px, by + 96, 'checking' + dots, 48, COL.grey, { m: 1, w: 500 }); }
    return G(a, G(clamp(kc * 2), s, { s: grow(kc), cx: 540, cy: TERM.y + TERM.h / 2, dy: 20 * (1 - clamp(kc)) }));
  });
  S.draw(t => kinetic(t, 'ROUTINE', cRoutine + .1, cWent - .12, 150, COL.white, 520, 8) + kinetic(t, 'CHECK', cCheck, cCapacity - .12, 150, COL.lilac, 520, 8) + kinetic(t, 'CAPACITY', cCapacity, cInstead - .1, 150, COL.lilac, 520, 8));
  S.panel('terminal: check backbone capacity', cRoutine, cInstead);

  // ================================================================ 4. "Instead, it cut every link in Facebook's global network.": the globe, links cut one by one
  // Why: the globe is the one place where "global" is literal, so it appears only for this beat; its poses stay at least 600 px wide (r 302)
  // and keep every arc (lifted 6 %) inside y 1307 so the caption pill stays clear.
  GLOBE.key(cInstead - .4, { cx: 540, cy: 975, r: 302, lam: 38, phi: -30, op: 0 }).key(cInstead - .05, { op: 1 }).key(cASafety - .12, { lam: 24, op: 1 }).key(cASafety - .02, { op: 0 }).key(S.TOTAL, { op: 0 });
  // illustrative data-center places (generic dots, not named sites): US west, US centre, US east, Ireland, Nordics, Brazil
  // Why: six places spread over the visible hemisphere, so cutting their links reads as a network going dark, not a local fault
  const DC = [[-122, 45], [-98, 31], [-78, 38], [-6, 53], [22, 65], [-47, -23]];
  const LINKS = [[2, 3], [0, 1], [3, 4], [1, 2], [2, 5], [0, 2], [3, 5], [1, 5]];   // the order is the order they are cut (alternating regions, so the cut looks spread out)
  // an SVG path from a list of points (arcs on the globe)
  const poly = pts => 'M' + pts.map(p => f2(p[0]) + ' ' + f2(p[1])).join('L');
  const cutAt = k => cCut0 + k * ((cNetwork1 - .1 - cCut0) / LINKS.length);   // Why: the last link is cut just before "network" starts, so "all gone by network" holds
  S.draw((t, G0) => {
    const a = span(t, cInstead, cASafety);
    if (a < .004) return '';
    let s = '';
    LINKS.forEach(([i, j], k) => {
      const v = Math.min(G0.vis(DC[i]), G0.vis(DC[j])), tb = cutAt(k);
      if (v < .02) return;
      const pts = G0.arcPts(DC[i], DC[j], .06, 36), mid = pts[18], u = t - tb;
      if (t < tb) {
        s += G(v, path(poly(pts), COL.lilac, 6));
        // a packet runs along each healthy link, so the network is visibly alive before it is cut
        const ph = cyc(t, cInstead + k * .13, 1.1), q = Path(pts).at(ph); s += G(v, `<circle cx="${f2(q[0])}" cy="${f2(q[1])}" r="8" fill="#fff"/>`);
      } else {
        // cut: coral dashes and a cross for .5 s, then a faint grey dotted line (the dead link)
        const hot = clamp(1 - u / .5);
        s += G(v, path(poly(pts), hot > 0 ? COL.coral : COL.grey, 5, `stroke-dasharray="${hot > 0 ? '14 10' : '4 12'}" opacity="${f2(hot > 0 ? .95 : .4)}"`));
        if (hot > 0) s += G(v * clamp(pop(t, tb, .25) * 2), `<circle cx="${f2(mid[0])}" cy="${f2(mid[1])}" r="26" fill="${COL.bg}"/>` + cross(mid[0], mid[1], 15, COL.coral, 8), { s: lerp(.5, 1, clamp(pop(t, tb, .25))), cx: mid[0], cy: mid[1] });
      }
    });
    DC.forEach(([lo, la], i) => { const [x, y] = G0.at([lo, la]), v = G0.vis([lo, la]); if (v > .02) s += K.dot(x, y, 14, t >= cNetwork1 ? COL.grey : COL.lilac, v); });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'INSTEAD', cInstead, cCut0 - .12, 150, COL.white, 520, 8) + kinetic(t, ['CUT', 'EVERY LINK'], cCut0, cFbs0 - .12, 115, COL.coral, 560, 10) + kinetic(t, 'ALL DOWN', cNetwork1, cASafety - .12, 150, COL.coral, 500, 10));
  S.draw(t => {
    const a = P(t, cFbs0 - .06, .1, ease.o2) * (1 - P(t, cASafety - .08, .1, ease.o2));
    if (a < .004) return '';
    const lab = "Facebook’s global network", tw = W(lab, 48, { w: 600 }) + 44, pk = pop(t, cFbs0, .4);
    return G(a, G(clamp(pk * 2), tag(540 - tw / 2, 560, lab, COL.indigo, COL.lilac, 48, { stroke: COL.peri }), { s: grow(pk), cx: 540, cy: 601, dy: 16 * (1 - clamp(pk)) }));
  });
  S.panel('globe: backbone links cut one by one', cInstead, cASafety);

  // ================================================================ 5. "A safety tool should have blocked it, but it had a bug.": the audit tool's shield cracks
  // Why: one horizontal lane (command, shield, network) is the clearest picture of "a check stands in the command's path"; the network box ends at x 930
  const LANE = { y: 960, cx0: 150, cx1: 384, nx: 700, nw: 230, nh: 250, sx: 570 };
  S.draw(t => {
    const a = span(t, cASafety, cCut1);
    if (a < .004) return '';
    const kp = pop(t, cASafety, .45), ks = pop(t, cSafety, .45), kb = pop(t, cTool, .4);
    const crack = clamp((t - (cBut + .1)) / (cBug - cBut - .1)), through = P(t, cBug, .55, ease.io2), blocked = P(t, cShould, cBlocked - cShould + .05, ease.io2);
    let s = '';
    // the lane: command -> shield -> network (a dashed line the command travels along)
    s += G(clamp(kp * 2), path(`M${LANE.cx1 + 12} ${LANE.y}H${LANE.nx - 12}`, COL.peri, 5, 'stroke-dasharray="14 12" opacity=".7"') + tag(LANE.cx0, LANE.y - 41, 'command', COL.deep, COL.coral, 48, { stroke: COL.coral }), { s: grow(kp), cx: 540, cy: LANE.y });
    const sick = t >= cBug + .5;
    s += G(clamp(kp * 2), R(LANE.nx, LANE.y - LANE.nh / 2, LANE.nw, LANE.nh, 30, COL.deep, `stroke="${sick ? COL.coral : COL.peri}" stroke-width="6"`) + T(LANE.nx + LANE.nw / 2, LANE.y + 17, 'network', 48, COL.ink, { a: 'middle', w: 600 }), { s: grow(kp), cx: LANE.nx + LANE.nw / 2, cy: LANE.y });
    // the command packet: goes up to the shield and stops on "blocked", then passes through on "bug"
    const px = t < cBug ? lerp(LANE.cx1 + 40, LANE.sx - 128, blocked) : lerp(LANE.sx - 128, LANE.nx - 30, through);
    if (t >= cShould - .3) s += R(px - 22, LANE.y - 22, 44, 44, 10, COL.coral);
    // the shield: lilac and solid, it flickers on "but" and cracks on "it had a bug"; the "AUDIT TOOL" label sits under it
    const fl = t >= cBut && t < cBug ? .55 + .45 * Math.sin((t - cBut) * 40) : 1, [dx, dy] = shakeAt(t, cBug, 10);
    s += G(clamp(ks * 2) * fl, shield(LANE.sx, LANE.y, 125, crack > 0.02 ? COL.coral : COL.lilac, COL.deep, crack), { s: lerp(.5, 1, clamp(ks)), cx: LANE.sx, cy: LANE.y, dx, dy });
    const lab = 'AUDIT TOOL', tw = W(lab, 48, { w: 700 }) + 44;
    s += G(clamp(kb * 2), tag(540 - tw / 2, 1135, lab, COL.indigo, COL.lilac, 48, { stroke: COL.lilac }), { s: grow(kb), cx: 540, cy: 1176, dy: 16 * (1 - clamp(kb)) });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'SAFETY TOOL', cSafety, cBlocked - .12, 130, COL.lilac, 520, 8) + kinetic(t, 'BLOCKED', cBlocked, cBut - .12, 150, COL.white, 520, 8) + kinetic(t, 'BUT', cBut, cBug - .12, 150, COL.lilac, 520, 8) + kinetic(t, 'A BUG', cBug, cCut1 - .1, 170, COL.coral, 520, 14));
  S.panel('safety tool (audit) cracks, the command passes', cASafety, cCut1);

  // ================================================================ 6. "Cut off from the data centers, Facebook's DNS servers took themselves offline.": the DNS servers lose their lines
  // Why: three columns, a data center over its DNS server, ending at x 915, so the cut lines are vertical and read at once; the "data centers" label sits ABOVE the data-center row so no line runs through it
  const XS = [250, 530, 810], DCY = 640, DCH = 120, DNY = 1010, DNH = 120, BW = 190;
  S.draw(t => {
    const a = span(t, cCut1, cSo);
    if (a < .004) return '';
    const kd = pop(t, cCut1 - .1, .4), kt = pop(t, cData0, .4), kn = pop(t, cFbs1, .4);
    let s = '';
    XS.forEach((x, i) => {
      // a data center: a box with a roof line and windows (no text, so it needs no label size)
      let dc = R(x - BW / 2, DCY, BW, DCH, 24, COL.deep, `stroke="${COL.lilac}" stroke-width="6"`) + R(x - BW / 2, DCY, BW, 30, 24, COL.lilac, 'opacity=".25"');
      [-60, -20, 20, 60].forEach(wx => { dc += R(x + wx - 12, DCY + 54, 24, 40, 5, COL.lilac, 'opacity=".55"'); });
      // Why: the three data centers pulse in turn on "centers", so the long stretch between the cut and "DNS" keeps moving and the eye finds the words' subject
      const pu = clamp((t - (cCenters0 + .12 * i)) / .45);
      s += G(clamp(kd * 2), dc, { s: grow(kd) * (1 + .06 * Math.sin(Math.PI * pu)), cx: x, cy: DCY + DCH / 2 });
      // the line between the data center and its DNS server: solid lilac, cut (coral dashes + cross, then faint) one at a time on "Cut off from"
      const tc = [cCut1, cOff, cFrom1][i], p = Path([[x, DCY + DCH + 8], [x, DNY - 8]]), u = t - tc, mid = p.at(.5);
      if (t < tc) s += path(`M${x} ${DCY + DCH + 8}V${DNY - 8}`, COL.lilac, 6);
      else {
        const hot = clamp(1 - u / .6);
        s += path(`M${x} ${DCY + DCH + 8}V${DNY - 8}`, hot > 0 ? COL.coral : COL.grey, 5, `stroke-dasharray="${hot > 0 ? '14 10' : '4 12'}" opacity="${f2(hot > 0 ? .95 : .4)}"`);
        const pk = pop(t, tc, .3); s += G(clamp(pk * 2) * (hot > 0 ? 1 : clamp(1 - (u - .6) / .3)), `<circle cx="${x}" cy="${f2(mid[1])}" r="28" fill="${COL.bg}"/>` + cross(x, mid[1], 16, COL.coral, 9), { s: lerp(.5, 1, clamp(pk)), cx: x, cy: mid[1] });
      }
      // the DNS server: lilac and alive; on "offline" they switch off one by one (dark, grey, "OFF")
      const toff = cOffline + .26 * i, off = t >= toff, po = pop(t, toff, .3);
      const [sx, sy] = shakeAt(t, toff, 6);
      let sv = R(x - BW / 2 - 10, DNY, BW + 20, DNH, 26, off ? '#0A0A10' : COL.deep, `stroke="${off ? COL.coral : COL.lilac}" stroke-width="6"`);
      sv += T(x, DNY + 76, off ? 'OFF' : 'DNS', 56, off ? COL.coral : COL.ink, { a: 'middle', w: 700 });
      s += G(clamp(pop(t, cFbs1 + .1 * i, .4) * 2), sv, { s: grow(pop(t, cFbs1 + .1 * i, .4)) * (off ? 1 + .06 * Math.sin(Math.PI * clamp((t - toff) / .3)) : 1), cx: x, cy: DNY + DNH / 2, dx: sx, dy: sy });
    });
    s += G(clamp(kt * 2), tag(540 - (W('data centers', 48, { w: 600 }) + 44) / 2, 530, 'data centers', COL.indigo, COL.lilac, 48, { stroke: COL.lilac }), { s: grow(kt), cx: 540, cy: 571, dy: 16 * (1 - clamp(kt)) });
    // the label under the DNS row: "DNS servers", then "switching themselves off" on "themselves" (Meta: the DNS servers withdraw their own routes when they cannot reach the data centers)
    const lab = t >= cThemselves ? 'switching themselves off' : 'DNS servers', tw = W(lab, 48, { w: 600 }) + 44, kl = t >= cThemselves ? pop(t, cThemselves, .4) : kn;
    s += G(clamp(kl * 2), tag(540 - tw / 2, 1175, lab, COL.indigo, t >= cThemselves ? COL.coral : COL.lilac, 48, { stroke: t >= cThemselves ? COL.coral : COL.lilac }), { s: grow(kl), cx: 540, cy: 1216, dy: 16 * (1 - clamp(kl)) });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'CUT OFF', cCut1, cDNS - .12, 150, COL.coral, 480, 10) + kinetic(t, 'DNS SERVERS', cDNS, cOffline - .12, 130, COL.lilac, 480, 8) + kinetic(t, 'OFFLINE', cOffline, cSo - .1, 160, COL.coral, 480, 12));
  S.panel('DNS servers lose the data centers and switch themselves off', cCut1, cSo);

  // ================================================================ 7. "So nobody could find Facebook, not even its own engineers' tools.": the phone book, then the engineers' laptop
  // Why: the phone-book card (780 px, 400 px tall) and the engineer's laptop (670 px) take the same zone in turn, set low so the lower third is used, so each is a full-size hero
  const BOOK = { x: 150, y: 650, w: 780, h: 400 }, VX = 400, ENG = { cx: 540, top: 770, w: 670 };
  S.draw(t => {   // the phone book: facebook.com has no address
    const a = span(t, cSo, cNot);
    if (a < .004) return '';
    const kc = pop(t, cSo, .45), blank = t >= cFind, ay = BOOK.y + 366, nHi = t >= cFind + .2 ? Math.max(0, 1 - (t - cFind - .2) / .9) : 0;
    // Why: a dashed rule between the entries makes the card read as a phone book (the same device as the DNS reel's card)
    const dash = y => path(`M${BOOK.x + 30} ${y}H${BOOK.x + BOOK.w - 30}`, COL.peri, 4, 'stroke-dasharray="14 12" opacity=".7"');
    let s = R(BOOK.x, BOOK.y, BOOK.w, BOOK.h, 28, COL.deep, `stroke="${COL.peri}" stroke-width="5"`) + T(BOOK.x + 30, BOOK.y + 84, 'phone book', 52, COL.lilac, { w: 600 }) + dash(BOOK.y + 124);
    s += T(BOOK.x + 30, BOOK.y + 220, 'name', 48, COL.grey, { w: 500 }) + T(VX, BOOK.y + 220, 'facebook.com', 56, COL.ink, { m: 1, w: 600 });
    if (nHi > 0) s += R(VX - 14, BOOK.y + 150, W('facebook.com', 56, { m: 1, w: 600 }) + 28, 84, 18, COL.lilac, `opacity="${f2(.2 * nHi)}"`);
    s += dash(BOOK.y + 278) + T(BOOK.x + 30, ay, 'address', 48, blank ? COL.coral : COL.grey, { w: 500 });
    if (blank) {
      // the empty field: a coral dashed box with three question marks that shake when it lands (Why: "???" says "nobody could find it" without any claim about how)
      const [dx, dy] = shakeAt(t, cFind, 9), kq = pop(t, cFind, .4);
      s += G(clamp(kq * 2), R(VX - 14, ay - 62, W('???', 76, { m: 1, w: 600 }) + 28, 92, 18, 'none', `stroke="${COL.coral}" stroke-width="5" stroke-dasharray="14 10"`) + T(VX, ay + 4, '???', 76, COL.coral, { m: 1, w: 700 }), { s: lerp(1.15, 1, clamp(kq)), cx: VX + 90, cy: ay - 16, dx, dy });
    }
    return G(a, G(clamp(kc * 2), s, { s: grow(kc), cx: 540, cy: BOOK.y + BOOK.h / 2, dy: 20 * (1 - clamp(kc)) }));
  });
  S.draw(t => {   // the engineers' laptop: its tool rows cannot connect
    const a = span(t, cNot, cPeople);
    if (a < .004) return '';
    const kl = pop(t, cNot, .45), lab = "engineers’ tools", tw = W(lab, 48, { w: 600 }) + 44, kt = pop(t, cIts, .4);
    let s = laptop(ENG.cx, ENG.top, ENG.w, 'dead');
    const sx = ENG.cx - ENG.w / 2 + ENG.w * .035, sy = ENG.top + ENG.w * .035, sw = ENG.w * .93;
    [cOwn, cEngineers, cTools].forEach((c, i) => {
      const k = pop(t, c, .35), y = sy + 24 + i * 108;
      s += G(clamp(k * 2), R(sx + 24, y, sw - 48, 90, 16, '#14162A', `stroke="${COL.coral}" stroke-width="3" stroke-opacity=".7"`) + `<circle cx="${f2(sx + 68)}" cy="${f2(y + 45)}" r="12" fill="${COL.coral}"/>` + T(sx + 100, y + 61, 'can’t connect', 48, COL.coral, { w: 600 }), { s: lerp(.9, 1, clamp(k)), cx: ENG.cx, cy: y + 44, dx: 20 * (1 - clamp(k)) });
    });
    s += G(clamp(kt * 2), tag(540 - tw / 2, 662, lab, COL.indigo, COL.lilac, 48, { stroke: COL.peri }), { s: grow(kt), cx: 540, cy: 703, dy: 16 * (1 - clamp(kt)) });
    return G(a, G(clamp(kl * 2), s, { s: lerp(.94, 1, clamp(kl)), cx: 540, cy: 990 }));
  });
  S.draw(t => kinetic(t, 'NOBODY', cNobody, cCould - .12, 150, COL.white, 520, 8) + kinetic(t, ['CAN’T', 'FIND IT'], cCould, cNot - .12, 112, COL.coral, 585, 10) + kinetic(t, 'NOT EVEN', cNot, cIts - .12, 150, COL.lilac, 500, 8));
  S.panel('phone book cannot find facebook.com; engineers tools cannot connect', cSo, cPeople);

  // ================================================================ 8. "People had to go into the data centers in person, through extra security, to bring it back.": walk in, unlock, relight
  // Why: the data center sits right and the person walks in from the left, so the eye travels left to right with the story; the walk ends before the building
  const DCB = { x: 585, y: 650, w: 335, h: 350 }, DOOR = { x: 752, base: 1000, w: 118, h: 170 }, WALK0 = 120, WALK1 = 500;
  // the lock icon; open 0 = shut, 1 = open
  const lock = (cx, cy, s, open, col) => {
    // Why: the lock is the "extra security"; opening it slowly (the shackle lifts and swings) is the whole beat, so it is drawn from simple shapes that can animate
    const sh = `<path d="M${f2(cx - s * .42)} ${f2(cy - s * .3)}V${f2(cy - s * .75)}a${f2(s * .42)} ${f2(s * .42)} 0 0 1 ${f2(s * .84)} 0V${f2(cy - s * .3)}" fill="none" stroke="${col}" stroke-width="${f2(s * .14)}" stroke-linecap="round"/>`;
    return `<g transform="translate(${f2(open * s * .42)} ${f2(-open * s * .28)}) rotate(${f2(-open * 28)} ${f2(cx - s * .42)} ${f2(cy - s * .3)})">${sh}</g>` + R(cx - s * .62, cy - s * .32, s * 1.24, s * .95, s * .16, col) + `<circle cx="${f2(cx)}" cy="${f2(cy + s * .12)}" r="${f2(s * .1)}" fill="${COL.deep}"/>`;
  };
  S.draw(t => {
    const a = span(t, cPeople, cThe);
    if (a < .004) return '';
    const kb = pop(t, cPeople + .1, .45), open = P(t, cSecurity + .1, cBring - cSecurity - .1, ease.io2), doorOpen = P(t, cBring - .2, .5, ease.io2);
    let s = '';
    // the data center: a building with windows and a door (the door is the lilac arch of the guide)
    let b = R(DCB.x, DCB.y, DCB.w, DCB.h, 28, COL.deep, `stroke="${COL.lilac}" stroke-width="6"`) + R(DCB.x, DCB.y, DCB.w, 44, 28, COL.lilac, 'opacity=".25"');
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) b += R(DCB.x + 44 + c * 95, DCB.y + 84 + r * 80, 54, 50, 8, COL.lilac, 'opacity=".5"');
    s += G(clamp(kb * 2), b + K.door(DOOR.x, DOOR.base, DOOR.w, DOOR.h, doorOpen), { s: grow(kb), cx: DCB.x + DCB.w / 2, cy: DCB.y + DCB.h / 2 });
    // the lock on the door: appears with "extra", opens slowly through "security"
    const kk = pop(t, cExtra, .4);
    if (kk > .01 && doorOpen < .5) s += G(clamp(kk * 2) * (1 - doorOpen * 2), `<circle cx="${DOOR.x}" cy="${DOOR.base - 70}" r="50" fill="${COL.deep}" opacity=".9"/>` + lock(DOOR.x, DOOR.base - 66, 56, open, COL.coral), { s: lerp(.5, 1, clamp(kk)), cx: DOOR.x, cy: DOOR.base - 70 });
    const lab = 'SECURE ACCESS', tw = W(lab, 48, { w: 700 }) + 44, kl = pop(t, cExtra, .4);
    s += G(clamp(kl * 2), tag(700 - tw / 2, 1052, lab, COL.indigo, COL.lilac, 48, { stroke: COL.lilac }), { s: grow(kl), cx: 700, cy: 1093, dy: 16 * (1 - clamp(kl)) });
    // the person walks in from the left and stands at the door; the step runs only while moving
    const wk = P(t, cPeople, cCenters1 - cPeople + .2, ease.io2), px = lerp(WALK0, WALK1, wk), moving = wk > .01 && wk < .99;
    s += G(clamp(pop(t, cPeople, .4) * 2), person(px, 1040, 130, COL.lilac, moving ? t * 14 : 0), { cx: px, cy: 930, dy: 16 * (1 - clamp(pop(t, cPeople, .4))) });
    // the links relight, left to right, on "bring it back": grey dots and dotted lines first, lilac as each one is back
    const NX = [200, 420, 640, 860], NY = 1240, tl = [cBring, cBring + .24, cBack, cBack + .26];
    for (let i = 0; i < 3; i++) { const lit = t >= tl[i + 1], k = P(t, tl[i + 1] - .2, .25, ease.o2); s += path(`M${NX[i] + 30} ${NY}H${NX[i + 1] - 30}`, lit ? COL.lilac : COL.grey, lit ? 7 : 4, `${lit ? '' : 'stroke-dasharray="4 12" '}opacity="${lit ? 1 : .45}"`); if (lit) s += solid(Path([[NX[i] + 30, NY], [NX[i + 1] - 30, NY]]), 0, k, '#fff', 3); }
    NX.forEach((x, i) => { const lit = t >= tl[i]; s += `<circle cx="${x}" cy="${NY}" r="${lit ? 26 : 20}" fill="${lit ? COL.lilac : COL.deep}" stroke="${lit ? COL.lilac : COL.grey}" stroke-width="5"/>`; });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'PEOPLE', cPeople, cGo - .12, 150, COL.white, 520, 8) + kinetic(t, 'GO IN', cGo, cData1 - .12, 150, COL.white, 520, 8) + kinetic(t, 'DATA CENTERS', cData1, cPerson - .12, 130, COL.lilac, 520, 8) +
    kinetic(t, 'IN PERSON', cPerson, cExtra - .12, 150, COL.white, 520, 8) + kinetic(t, 'EXTRA SECURITY', cExtra, cBring - .12, 130, COL.coral, 520, 8) + kinetic(t, 'BACK', cBack, cThe - .1, 170, COL.lilac, 520, 10));
  S.panel('person goes into the data center through secure access, links relight', cPeople, cThe);

  // ================================================================ 9. "The lesson? Keep a way in that doesn't run through the thing that's broken.": two paths in
  // Why: the engineer and the network sit at the two ends of the lane so both paths (main and out-of-band) are visibly between the same two points
  const ENGP = { x: 190, base: 1030, s: 150 }, NET = { x: 680, w: 250, h: 200, cy: 905 };
  S.draw(t => {
    const a = span(t, cThe, cEnd);
    if (a < .004) return '';
    const kp = pop(t, cThe + .1, .45), alt = P(t, cWay, .8, ease.io2), main = P(t, cThrough1, .6, ease.io2), kb = pop(t, cBroken, .4);
    let s = '';
    const reach = t >= cThat1, ktk = pop(t, cThat1, .4);
    s += G(clamp(kp * 2), person(ENGP.x, ENGP.base, ENGP.s, COL.lilac, 0) + R(NET.x, NET.cy - NET.h / 2, NET.w, NET.h, 30, COL.deep, `stroke="${reach ? COL.lilac : COL.peri}" stroke-width="6"`) + T(NET.x + NET.w / 2, NET.cy + 17, 'network', 48, COL.ink, { a: 'middle', w: 600 }), { s: grow(kp), cx: 540, cy: NET.cy });
    // Why: on "that" the network box turns lilac with a check: it is still reachable by the second path (the lesson's payoff, shown before the broken path is drawn)
    if (reach) s += G(clamp(ktk * 2), `<circle cx="${NET.x + NET.w - 40}" cy="${NET.cy - NET.h / 2 + 4}" r="32" fill="${COL.deep}" stroke="${COL.lilac}" stroke-width="5"/>` + check(NET.x + NET.w - 40, NET.cy - NET.h / 2 + 4, 14, COL.lilac, 8), { s: lerp(.4, 1, clamp(ktk)), cx: NET.x + NET.w - 40, cy: NET.cy - NET.h / 2 });
    // the out-of-band path: a separate lilac route that never touches the main one, stays lit, and keeps a packet moving
    const A0 = [350, 970], A1 = [NET.x - 14, 970], ap = Path(K.bez(A0, [400, 1170], [640, 1170], A1, 40));
    s += solid(ap, 0, alt, COL.lilac, 9);
    if (alt > .98) { s += head(...ap.at(1), 1, -.5, COL.lilac, 24); const q = ap.at(cyc(t, cWay + .9, 1.0)); s += `<circle cx="${f2(q[0])}" cy="${f2(q[1])}" r="12" fill="#fff"/>`; }
    const lab = 'OUT-OF-BAND ACCESS', tw = W(lab, 48, { w: 700 }) + 44, kl = pop(t, cWay + .15, .4);
    s += G(clamp(kl * 2), tag(540 - tw / 2, 1190, lab, COL.indigo, COL.lilac, 48, { stroke: COL.lilac }), { s: grow(kl), cx: 540, cy: 1231, dy: 16 * (1 - clamp(kl)) });
    // the main path: the usual way in, coral and dashed, and it breaks on "broken" (cross + shake)
    const mp = Path([[350, 870], [NET.x - 14, 870]]), [dx, dy] = shakeAt(t, cBroken, 8);
    s += G(1, `${main > .004 ? mp.dashed(0, main, COL.coral, 8, [16, 12]) : ''}`, { dx, dy });
    if (main > .98) { const kx = pop(t, cBroken, .35); s += G(clamp(kx * 2), `<circle cx="515" cy="870" r="36" fill="${COL.bg}"/>` + cross(515, 870, 20, COL.coral, 10), { s: lerp(.4, 1, clamp(kx)), cx: 515, cy: 870 }); }
    const lab2 = 'main path', tw2 = W(lab2, 48, { w: 600 }) + 44, km = pop(t, cThrough1, .4);
    s += G(clamp(km * 2), tag(515 - tw2 / 2, 770, lab2, COL.indigo, COL.coral, 48, { stroke: COL.coral }), { s: grow(km), cx: 515, cy: 811, dy: 16 * (1 - clamp(km)) });
    return G(a, s);
  });
  S.draw(t => kinetic(t, 'THE LESSON', cThe, cKeep - .12, 140, COL.white, 520, 8) + kinetic(t, 'A WAY IN', cKeep, cThrough1 - .12, 150, COL.lilac, 520, 8) + kinetic(t, 'BROKEN', cBroken, cEnd - .1, 170, COL.coral, 520, 14));
  S.panel('two paths in: the broken main path and the out-of-band path', cThe, cEnd);

  // ================================================================ 10. end card (the component of reel 1: same card, part 2/10, teaser for part 3)
  // Why: the three greyed app rows of frame 0, small and without text (under 48 px), so the loop back to frame 0 reads as the same picture coming back
  const endHero = [0, 1, 2].map(i => { const y = 8 + i * 46; return R(430, y, 220, 38, 13, '#1B1B26', `stroke="${COL.grey}" stroke-width="3"`) + `<circle cx="458" cy="${y + 19}" r="9" fill="none" stroke="${COL.grey}" stroke-width="3"/>` + cross(458, y + 19, 6, COL.coral, 4) + R(482, y + 15, 110, 8, 4, COL.grey, 'opacity=".55"'); }).join('');
  O.endCard({ hero: endHero, part: 2, next: ['<span style="color:#E8D2FF">Next:</span> a typo that broke half', 'the internet (AWS S3, 2017)'], followText: 'Follow for part 3', cEnd, cPart: cPart3 - .1, cNext: cBiggest, cUrl: cEver, cFollow });
  S.panel('end card: series, part 2/10, next, follow', cEnd, S.TOTAL + 1);
};

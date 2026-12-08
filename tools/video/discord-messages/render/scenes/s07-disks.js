SCENES['s07-disks'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tSuper = C('super-disk'), tLocal = C('Local SSDs answer'), tHalf = C('half a millisecond'), tLost = C('lost if the host'), tNet = C('Network disks survive'), tCouple = C('a couple of milliseconds');
  const tJoin = C('So Discord joined'), tR0 = C('RAID zero'), tSpeed = C('for speed'), tMirror = C('mirrored them'), tR1 = C('RAID one'), tPers = C('a persistent disk'), tOnly = C('only written to'),
    tEvery = C('Every write lands'), tReads = C('Reads come only'), tLocalSSD = C('the local SSDs', 1);

  // ============================================================ A: two kinds of disk
  {
    const tIn = 2.2, tOut = tJoin - .3;
    const W = 1640, H = 680;
    const disk = (id, x, title, lat, frac, fate, kind) => `<div id="${id}" style="position:absolute;left:${x}px;top:150px;width:720px;height:440px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.2);padding:40px">
      <div style="display:flex;align-items:center;gap:22px;color:var(--ink-2)">${K.icon('disk', 70, 'currentColor', 1.6)}<span style="font:600 52px/1 var(--sans);letter-spacing:-.02em;color:#fff">${title}</span></div>
      <div class="lt" style="margin-top:44px"><div style="font:500 30px/1 var(--mono);color:var(--ink-3);margin-bottom:16px">answers in</div><div style="width:620px;height:26px;border-radius:13px;background:rgba(255,255,255,.07);overflow:hidden"><div class="bar" style="height:100%;width:${frac * 100}%;border-radius:13px;background:${kind === 'fast' ? 'var(--acc)' : 'rgba(255,255,255,.45)'};transform-origin:0 50%"></div></div><div style="font:600 44px/1 var(--mono);margin-top:20px">${lat}</div></div>
      <div class="fa" style="margin-top:50px">${fate}</div></div>`;
    const html = `<div id="hd" style="position:absolute;left:70px;top:50px;font:600 58px/1 var(--sans);letter-spacing:-.03em">under the database: <span style="color:var(--acc-edge)">a super-disk</span></div>
      ${disk('d1', 70, 'local SSD', '~0.5 ms', .18, K.chip(K.icon('cross', 30, 'currentColor', 2.6) + 'lost with the host', 'alert', 'font-size:32px'), 'fast')}
      ${disk('d2', 850, 'network disk', 'a couple of ms', .8, K.chip(K.icon('shield', 30, 'currentColor', 2) + 'survives', 'ok', 'font-size:32px'), 'slow')}`;
    const card = S.mk(html, `left:140px;top:190px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, d: .9 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      K.fx($('hd'), P(t, tSuper - .6, .5)); $('hd').lastElementChild.style.opacity = P(t, tSuper - .3, .5);
      [[$('d1'), tLocal, tHalf, tLost], [$('d2'), tNet, tCouple, tNet + .4]].forEach(([d, a, b, c]) => {
        K.fx(d, P(t, a - .3, .5), 30);
        d.querySelector('.lt').style.opacity = P(t, b - .3, .4);
        d.querySelector('.bar').style.transform = `scaleX(${P(t, b - .2, .8, ease.o3)})`;
        K.fx(d.querySelector('.fa'), P(t, c - .3, .4), 12);
      });
    });
  }

  // ============================================================ B: the super-disk
  {
    const tIn = tJoin - .1;
    const W = 1640, H = 780;
    const NX = 620, NY = 50, NW = 400, NH = 110; // ScyllaDB node
    const GX = 90, GY = 400, SW = 200, SG = 24; // SSD group
    const PX = 1130, PY = 430, PW = 420, PH = 150; // persistent disk
    let ss = '';
    for (let i = 0; i < 3; i++) ss += `<div class="ss" style="position:absolute;left:${GX + 26 + i * (SW + SG)}px;top:${GY + 26}px;width:${SW}px;height:150px;border-radius:20px;background:var(--sunken);border:2px solid rgba(255,255,255,.22);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px"><div style="color:var(--ink-2)">${K.icon('disk', 50, 'currentColor', 1.6)}</div><div style="font:600 32px/1 var(--sans)">local SSD</div></div>`;
    const GW = 3 * SW + 2 * SG + 52, GH = 202;
    const html = `<svg width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible"><defs>${K.arrowDefs('s7a', 'var(--acc)')}${K.arrowDefs('s7g', 'rgba(255,255,255,.55)')}</defs>
        <line id="w1" x1="${NX + 120}" y1="${NY + NH}" x2="${GX + GW / 2}" y2="${GY - 6}" stroke="rgba(255,255,255,.55)" stroke-width="4" marker-end="url(#s7g)"/>
        <line id="w2" x1="${NX + NW - 120}" y1="${NY + NH}" x2="${PX + PW / 2}" y2="${PY - 6}" stroke="rgba(255,255,255,.55)" stroke-width="4" marker-end="url(#s7g)"/>
        <line id="rd" x1="${GX + GW / 2 + 70}" y1="${GY - 6}" x2="${NX + 190}" y2="${NY + NH + 6}" stroke="var(--acc)" stroke-width="6" stroke-dasharray="14 10" marker-end="url(#s7a)"/>
        <line id="mr" x1="${GX + GW + 6}" y1="${GY + GH / 2}" x2="${PX - 8}" y2="${PY + PH / 2}" stroke="rgba(255,255,255,.55)" stroke-width="4" stroke-dasharray="10 8" marker-end="url(#s7g)"/>
        <circle id="p1" r="13" fill="#fff"/><circle id="p2" r="13" fill="#fff"/><circle id="p3" r="13" fill="var(--acc-edge)"/></svg>
      <div id="nd" style="position:absolute;left:${NX}px;top:${NY}px;width:${NW}px;height:${NH}px;border-radius:24px;background:var(--sunken);border:2px solid rgba(255,255,255,.3);display:flex;align-items:center;justify-content:center;font:600 42px/1 var(--sans)">ScyllaDB node</div>
      <div id="grp" style="position:absolute;left:${GX}px;top:${GY}px;width:${GW}px;height:${GH}px;border-radius:28px;border:3px solid var(--acc);background:rgba(255,122,198,.08)"></div>
      ${ss}
      <div id="r0" style="position:absolute;left:${GX}px;top:${GY + GH + 22}px;width:${GW}px"><div style="font:600 40px/1 var(--mono);color:var(--acc-edge)">RAID 0</div><div style="font:500 30px/1.2 var(--mono);color:var(--ink-2);margin-top:10px">joined into one fast disk</div></div>
      <div id="pd" style="position:absolute;left:${PX}px;top:${PY}px;width:${PW}px;height:${PH}px;border-radius:24px;background:var(--sunken);border:2px solid rgba(255,255,255,.25);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px"><div style="font:600 40px/1 var(--sans)">persistent disk</div><div style="font:500 28px/1 var(--mono);color:var(--ink-3)">network · survives</div></div>
      <div id="r1" style="position:absolute;left:${GX + GW}px;top:${GY + GH / 2 - 64}px;width:${PX - GX - GW}px;text-align:center;font:600 36px/1 var(--mono);color:var(--ink-2)">RAID 1</div>
      <div id="r1s" style="position:absolute;left:${GX + GW}px;top:${GY + GH / 2 + 24}px;width:${PX - GX - GW}px;text-align:center;font:500 28px/1 var(--mono);color:var(--ink-3)">mirror</div>
      <div id="wo" style="position:absolute;left:${PX - 100}px;top:${PY + PH + 22}px;width:${PW + 100}px;text-align:right">${K.chip('only written to, never read', 'mute')}</div>
      <div id="wl" style="position:absolute;left:${NX + NW + 40}px;top:${NY + 160}px">${K.chip('every write lands on both', 'mute')}</div>
      <div id="rl" style="position:absolute;left:${NX - 520}px;top:${NY + 150}px">${K.chip('reads: local SSDs only', 'acc', 'font-size:32px')}</div>`;
    const card = S.mk(html, `left:140px;top:140px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .9 });
    const $ = id => card.querySelector('#' + id), sss = [...card.querySelectorAll('.ss')];
    const L = id => { const l = $(id); return { l, E: ['x1', 'y1', 'x2', 'y2'].map(a => +l.getAttribute(a)) }; };
    const lines = { w1: L('w1'), w2: L('w2'), rd: L('rd'), mr: L('mr') };
    const grow = (o, k) => { o.l.setAttribute('x2', lerp(o.E[0], o.E[2], k)); o.l.setAttribute('y2', lerp(o.E[1], o.E[3], k)); o.l.style.opacity = k > .03 ? 1 : 0; };
    const pkt = (id, o, ph, on) => { const p = $(id); p.setAttribute('cx', lerp(o.E[0], o.E[2], ph)); p.setAttribute('cy', lerp(o.E[1], o.E[3], ph)); p.style.opacity = on ? Math.min(1, ph * 6, (1 - ph) * 6) : 0; };
    S.each(t => {
      K.fx($('nd'), P(t, tJoin - .1, .5), -20);
      sss.forEach((s, i) => K.fx(s, P(t, tJoin + .3 + i * .12, .45), 20));
      const g = P(t, tR0 - .3, .6); $('grp').style.opacity = g; $('grp').style.transform = `scale(${lerp(1.06, 1, g)})`;
      K.fx($('r0'), P(t, tR0, .5), 12); $('r0').lastElementChild.style.opacity = P(t, tSpeed - .3, .4);
      K.fx($('pd'), P(t, tPers - .3, .5), 0, 30);
      grow(lines.mr, P(t, tMirror - .1, .8, ease.io2));
      $('r1').style.opacity = P(t, tR1 - .2, .4); $('r1s').style.opacity = P(t, tR1 + .2, .4);
      lines.mr.l.style.strokeDashoffset = (-(t * 30) % 18).toFixed(1);
      K.fx($('wo'), P(t, tOnly - .4, .5), 12);
      // every write lands on both
      const wk = P(t, tEvery - .4, .6, ease.io2); grow(lines.w1, wk); grow(lines.w2, wk);
      K.fx($('wl'), P(t, tEvery - .2, .5), 0, 20); $('wl').style.opacity *= lerp(1, .45, P(t, tReads - .3, .4));
      const wph = ((t - tEvery) * .7) % 1; pkt('p1', lines.w1, wph, t > tEvery); pkt('p2', lines.w2, wph, t > tEvery);
      // reads come only from the SSDs
      const rk = P(t, tReads - .3, .6, ease.io2); grow(lines.rd, rk); lines.rd.l.style.strokeDashoffset = ((t * 40) % 24).toFixed(1);
      const rph = ((t - tReads) * .9) % 1; pkt('p3', lines.rd, rph, t > tReads);
      K.fx($('rl'), P(t, tReads - .1, .5), 0, -20);
      const hl = P(t, tLocalSSD - .3, .5);
      sss.forEach(s => K.tint(s, 'acc', hl * (.6 + .4 * Math.sin(t * 4))));
      $('pd').style.opacity *= lerp(1, .5, P(t, tReads - .2, .5));
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Say where reads come from, and where writes must land.');
};

SCENES['s07-lsm'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  S.chapterHold = 0.9;
  const tipAt = C('In the interview');
  const tB = C('A B-tree would put') - .15, tC = C('So Uber Eats keeps') - .15, tD = C('The price is on the read') - .2, tE = C('A hash index jumps') - .2;

  // ============================================================ A: 50,000 riders, 12,500 writes a second
  {
    const t1 = C('fifty thousand riders') - .1, t2 = C('every four seconds') - .15, t3 = C('twelve thousand five hundred') - .15;
    const poly = [[-83.68, 36.60], [-75.87, 36.55], [-76.0, 37.2], [-75.3, 38.0], [-76.3, 37.95], [-77.0, 38.4], [-77.2, 38.95], [-77.8, 39.2], [-78.4, 39.0], [-79.0, 38.7], [-79.6, 38.4], [-80.3, 37.5], [-81.5, 37.3], [-82.5, 37.1], [-83.68, 36.60]];
    const MW = 720, MH = 322, pt = ([lo, la]) => [(lo + 83.9) / 8.8 * MW, (39.4 - la) / 2.9 * MH];
    const pp = poly.map(pt), inside = (x, y) => { let c = false; for (let i = 0, j = pp.length - 1; i < pp.length; j = i++) { if (((pp[i][1] > y) !== (pp[j][1] > y)) && (x < (pp[j][0] - pp[i][0]) * (y - pp[i][1]) / (pp[j][1] - pp[i][1]) + pp[i][0])) c = !c; } return c; };
    const R = K.rng(5), dots = []; while (dots.length < 240) { const x = R() * MW, y = R() * MH; if (inside(x, y)) dots.push([x, y, R()]); }
    let html = `<div style="position:absolute;left:50px;top:34px;font:600 50px/1 var(--sans);letter-spacing:-.03em">Virginia, on shift</div>
      <div style="position:absolute;left:50px;top:150px;width:${MW}px;height:${MH}px"><svg width="${MW}" height="${MH}" style="position:absolute;left:0;top:0;overflow:visible"><polygon points="${pp.map(p => p.join(',')).join(' ')}" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.35)" stroke-width="3" stroke-linejoin="round"/></svg><div id="dots"></div></div>
      <div id="l1" style="position:absolute;left:850px;top:90px;font:600 80px/1 var(--mono);letter-spacing:-.03em">50,000<span style="font:500 44px/1 var(--sans);color:var(--ink-3);letter-spacing:0"> riders</span></div>
      <div id="l2" style="position:absolute;left:850px;top:240px;font:600 80px/1 var(--mono);letter-spacing:-.03em;color:var(--ink-2)">÷ 4 s<span style="font:500 44px/1 var(--sans);color:var(--ink-3);letter-spacing:0"> a ping each</span></div>
      <div id="l3" style="position:absolute;left:850px;top:400px"><div style="font:600 96px/1 var(--mono);letter-spacing:-.04em;color:var(--acc-edge)">12,500</div><div style="font:600 52px/1.1 var(--sans);margin-top:14px">writes a second</div></div>
      <div id="ev" style="position:absolute;left:50px;top:520px;width:720px;text-align:center;font:500 34px/1 var(--mono);color:var(--ink-3)">Leo's phone pings every 4 s</div>`;
    const card = S.mk(html, 'left:180px;top:220px;width:1560px;height:680px', S.main, 'card');
    S.rv(card, 1.6, { tilt: true, d: .8, out: tB - .3, od: .5 });
    const dg = card.querySelector('#dots'), els = dots.map(([x, y, ph], i) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;left:${x - 7}px;top:${y - 7}px;width:14px;height:14px;border-radius:50%;background:var(--sky)`; const r = document.createElement('div'); r.style.cssText = `position:absolute;left:${x - 7}px;top:${y - 7}px;width:14px;height:14px;border-radius:50%;border:2px solid var(--sky)`; dg.appendChild(r); dg.appendChild(d); return [d, r, ph, i]; });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      els.forEach(([d, r, ph, i]) => { const a = P(t, t1 + i * .006, .4, ease.o4), k = ((t * .8 + ph) % 1); d.style.opacity = a; r.style.opacity = a * (1 - k) * (t > t2 ? 1 : .4); r.style.transform = `scale(${1 + k * 3.2})`; });
      [['l1', t1], ['l2', t2], ['l3', t3], ['ev', t2]].forEach(([id, t0]) => { const a = P(t, t0, .5, ease.o4); $(id).style.opacity = a; $(id).style.transform = `translateX(${(1 - a) * 40}px)`; });
    });
  }

  // ============================================================ B: a B-tree takes one random write per ping
  {
    const COLS = 12, ROWS = 4, PX = 126, PY = 104, R = K.rng(11), N = 44, tg = [], used = new Set();
    while (tg.length < N) { const i = Math.floor(R() * COLS * ROWS); tg.push(i); }
    const html = `<div style="position:absolute;left:50px;top:34px;font:600 50px/1 var(--sans);letter-spacing:-.03em">B-tree: one small random write per ping</div>
      <div id="g" style="position:absolute;left:${(1560 - COLS * PX) / 2 + 4}px;top:230px;width:${COLS * PX}px;height:${ROWS * PY}px"></div>
      <div style="position:absolute;left:50px;top:${230 + ROWS * PY + 30}px;font:500 38px/1.3 var(--mono);color:var(--ink-3)">pages on disk · each ping lands on a different page</div>
      <svg id="sv" width="1560" height="680" style="position:absolute;left:0;top:0;overflow:visible"></svg>`;
    const card = S.mk(html, 'left:180px;top:220px;width:1560px;height:680px', S.main, 'card');
    S.rv(card, tB, { tilt: true, d: .7, out: tC - .3, od: .5 });
    const g = card.querySelector('#g'), cells = [];
    for (let i = 0; i < COLS * ROWS; i++) { const c = document.createElement('div'); c.style.cssText = `position:absolute;left:${(i % COLS) * PX}px;top:${Math.floor(i / COLS) * PY}px;width:${PX - 14}px;height:${PY - 14}px;border-radius:14px;border:2px solid rgba(255,255,255,.2)`; g.appendChild(c); cells.push(c); }
    const sv = card.querySelector('#sv'); let h = ''; for (let i = 0; i < N; i++) h += `<circle class="pg" r="9" fill="var(--sky)"/>`; sv.innerHTML = h;
    const pg = [...sv.querySelectorAll('.pg')], gx = (1560 - COLS * PX) / 2 + 4, T0 = tB + .3, DT = (tC - tB - 1.0) / N;
    const hit = cells.map(() => []); tg.forEach((c, i) => hit[c].push(T0 + i * DT + .4));
    S.each(t => {
      pg.forEach((e, i) => { const t0 = T0 + i * DT, k = P(t, t0, .4, ease.io2), tx = gx + (tg[i] % COLS) * PX + (PX - 14) / 2, ty = 230 + Math.floor(tg[i] / COLS) * PY + (PY - 14) / 2; e.setAttribute('cx', lerp(780, tx, k)); e.setAttribute('cy', lerp(130, ty, k)); e.style.opacity = k > 0 && k < 1 ? 1 : 0; });
      cells.forEach((c, i) => { let v = 0; hit[i].forEach(th => { v = Math.max(v, P(t, th - .1, .15) * (1 - P(t, th + .15, .6))); }); const seen = hit[i].some(th => t > th) ? 1 : 0; c.style.background = `rgba(255,138,138,${(.55 * v + (seen ? .1 : 0)).toFixed(2)})`; c.style.borderColor = `rgba(255,138,138,${(.2 + .7 * v + (seen ? .15 : 0)).toFixed(2)})`; });
    });
  }

  // ============================================================ C: LSM write path (figure)
  {
    const tLog = C('A write is appended') - .1, tMem = C('added to a sorted') - .15, tFl = C('A full table') - .15, tCo = C('compaction later') - .15;
    const f = S.fig('ix-lsm-write', { in: tC, out: tD - .3, maxH: 580, cy: 446, od: .5, map: K.stepmap([[tC + .05, 0, tMem - tC - .05], [tMem, 1, tFl - tMem], [tFl, 2, tCo - tFl], [tCo, 3, 2.1]]) });
    const add = K.under(S, f);
    add(-560, 'LSM tree', 'how Cassandra stores them', 'acc', C('L S M') - .1, undefined, 560, 56);
    add(300, 'append to a log', 'on disk: it survives a crash', 'mute', tLog, tMem - .1, 1000, 52);
    add(300, 'add to a memtable', 'sorted, in memory: the write is done', 'mute', tMem, tFl - .1, 1000, 52);
    add(300, 'one sorted file', 'a full memtable is written out', 'mute', tFl, tCo - .1, 1000, 52);
    add(300, 'compaction', 'merges the files in the background', 'mute', tCo, undefined, 1000, 52);
  }

  // ============================================================ D: LSM read path (figure)
  {
    const tBl = C('Each file keeps') - .15, tNo = C('definitely not here') - .15, tMay = C('or it might be') - .1;
    const f = S.fig('ix-lsm-read', { in: tD, out: tE - .3, maxH: 580, cy: 446, od: .5, map: K.stepmap([[tD + .05, 0, tBl - tD - .05], [tBl, 1, tNo - tBl], [tNo, 2, tMay - tNo], [tMay, 3, 1.8]]) });
    const add = K.under(S, f);
    add(0, 'the read cost: a key may be in any file', 'so every file is a place to look', 'alert', tD + .2, tBl - .1, 1500, 52);
    add(0, 'Bloom filter per file', 'says "definitely not here", or "it might be"', 'acc', tBl, undefined, 1500, 52);
  }

  // ============================================================ E: hash index (figure)
  {
    const f = S.fig('ix-hash', { in: tE, out: tipAt - .5, maxH: 580, cy: 446, od: .4, map: K.stepmap([[tE + .05, 0, .7], [tE + .8, 1, .7], [tE + 1.55, 2, .7], [tE + 2.3, 3, .8]]) });
    const add = K.under(S, f), tOnly = C('answers only equals') - .2;
    add(-430, '1 key, 1 step', 'hash, then one bucket', 'mute', tE + .2, undefined, 760, 56);
    add(430, 'equals only', 'no ranges, no "starts with 7f"', 'alert', tOnly, undefined, 760, 56);
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Heavy writes: LSM.<br>Name the read cost.');
};

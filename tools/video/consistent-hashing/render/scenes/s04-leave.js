SCENES['s04-leave'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview'), tIn = S.docked();
  const tFail = C('node C fails'), tWalk = C('walks on clockwise'), tD = C('to the next node'), tOnly = C("Only C's keys"), tTwo = C('There are two problems'),
    tFirst = C('First, the cache nodes'), tTwice = C('twice as many keys'), t80 = C('eighty thousand'), tThen = C('Then D may fail'), tCasc = C('That is a cascade'),
    tSecond = C('Second, the database'), t40 = C('forty thousand misses'), tLocal = C('The ring made');
  const card = S.mk('', 'left:130px;top:190px;width:1660px;height:710px', S.main, 'card');
  S.rv(card, tIn, { tilt: true, d: .8, out: tipAt - .5 });
  const svg = K.svgEl(card, 'svg', { width: 1660, height: 710 }, 'position:absolute;left:0;top:0;overflow:visible');
  const cx = 540, cy = 375, R = 270, pos = { A: 10, B: 30, C: 50, D: 70, E: 90 };
  K.svgEl(svg, 'circle', { cx, cy, r: R, fill: 'none', stroke: 'rgba(255,255,255,.34)', 'stroke-width': 5 });
  const clock = K.svgEl(svg, 'text', { x: cx, y: cy - 10, 'text-anchor': 'middle' }, 'font:600 90px var(--mono);fill:#fff;letter-spacing:-.04em'); clock.textContent = '18:20';
  const sub = K.svgEl(svg, 'text', { x: cx, y: cy + 40, 'text-anchor': 'middle' }, 'font:500 30px var(--mono);fill:var(--ink-3)'); sub.textContent = 'the promo peak';
  const nodes = {};
  'ABCDE'.split('').forEach(l => { const g = K.rnode(svg, cx, cy, R, pos[l], l); nodes[l] = g; });
  const nst = { A: [[0, 'plain']], B: [[0, 'plain']], C: [[0, 'plain'], [tFail, 'alert']], D: [[0, 'plain'], [tD + 1.0, 'lilac'], [tTwice, 'alert']], E: [[0, 'plain'], [tCasc - .5, 'warn']] };
  for (const l in nodes) K.paint(S, nodes[l].c, nst[l], 'stroke', 'fill');
  // C's cross
  const cross = K.svgEl(svg, 'path', { d: `M${nodes.C.x - 16} ${nodes.C.y - 16}l32 32M${nodes.C.x + 16} ${nodes.C.y - 16}l-32 32`, stroke: 'var(--alert)', 'stroke-width': 6, 'stroke-linecap': 'round' });
  K.fade(S, cross, tFail + .1, Infinity, .3);
  // C's arc and the keys that walk on
  const arc = K.svgEl(svg, 'path', { d: K.arcD(cx, cy, R, 32, 49), fill: 'none', stroke: 'var(--alert)', 'stroke-width': 14, 'stroke-linecap': 'round' });
  K.draw(S, arc, tWalk - .4, .8, tD + 1.4);
  const ps = [33, 37, 41, 45, 48];
  ps.forEach((p0, i) => {
    const d = K.svgEl(svg, 'circle', { r: 12, fill: 'var(--lilac)' }, 'filter:drop-shadow(0 0 8px rgba(201,139,255,.8))');
    S.each(t => { const k = P(t, tD - .5 + i * .12, 1.7, ease.io2), p = lerp(p0, 69, k), [x, y] = K.rpt(cx, cy, R, p); d.setAttribute('cx', x); d.setAttribute('cy', y); d.style.opacity = P(t, tWalk - .4, .3) * (1 - P(t, tD + 1.3 + i * .05, .25)); });
  });
  const ok = K.svgEl(svg, 'text', { x: cx, y: cy + 100, 'text-anchor': 'middle' }, 'font:500 30px var(--mono);fill:var(--ok)'); ok.textContent = 'A, B and E: no change';
  K.fade(S, ok, tOnly, tTwo - .2, .4);
  S.each(t => { const k = P(t, tFail, .4); clock.style.opacity = 1 - .65 * k; sub.style.opacity = 1 - k; });
  // cascade arrow D -> E
  const [dx, dy] = K.rpt(cx, cy, R + 70, 80);
  const casc = K.svgEl(svg, 'path', { d: K.arcD(cx, cy, R + 64, 71, 89), fill: 'none', stroke: 'var(--warn)', 'stroke-width': 7, 'stroke-dasharray': '3 12', 'stroke-linecap': 'round' });
  K.fade(S, casc, tThen, Infinity, .4);
  const cl = K.svgEl(svg, 'text', { x: dx - 26, y: dy + 8, 'text-anchor': 'end' }, 'font:600 32px var(--sans);fill:var(--warn)'); cl.textContent = 'cascade'; K.fade(S, cl, tCasc - .3, Infinity, .4);

  // right panel: keys per node
  const RX = 1010, rows = [['A', 8], ['B', 8], ['C', 8], ['D', 8], ['E', 8]];
  const fD = t => 8 + 8 * P(t, tTwice - .3, .9, ease.o3), fC = t => 8 * (1 - P(t, tD + .6, 1.2, ease.o3));
  const bars = K.barRows(S, card, { x: RX, y: 34, w: 380, rh: 54, bh: 36, lw: 56, max: 16, rows: rows.map(r => ({ label: r[0],
    f: r[0] === 'D' ? fD : r[0] === 'C' ? fC : () => 8, fmt: v => v.toFixed(0) + ' M',
    col: r[0] === 'D' ? (t => P(t, tTwice - .3, .5) > .5 ? '255,138,138' : '255,255,255') : (r[0] === 'C' ? (t => P(t, tFail, .3) > .5 ? '255,138,138' : '255,255,255') : '255,255,255') })) });
  K.show(S, bars, tFail - .2, { dy: 10 });
  K.show(S, S.mk(K.kick('KEYS PER NODE', 'position:static'), `left:${RX}px;top:2px`, card), tFail - .2, { dy: 0 });
  const p1 = S.mk(`<div style="font:600 40px/1.1 var(--sans);letter-spacing:-.02em"><span style="color:var(--alert)">1</span>  One neighbour doubles</div>
    <div style="font:500 32px/1.35 var(--mono);color:var(--ink-2);margin-top:10px">D: <span id="rd" style="color:var(--ink)">40,000</span> reads/s <span style="color:var(--ink-3)">→</span> <span id="rd2" style="color:var(--alert)"></span></div>`, `left:${RX}px;top:330px;width:640px`, card);
  K.show(S, p1, tFirst - .1, { dy: 12 });
  S.each(t => { p1.querySelector('#rd2').textContent = P(t, t80 - .2, .3) > .1 ? '80,000' : ''; });
  const p2 = S.mk(`<div style="font:600 40px/1.1 var(--sans);letter-spacing:-.02em"><span style="color:var(--alert)">2</span>  The database takes the misses</div>
    <div style="position:relative;margin-top:22px;width:600px;height:54px;border-radius:14px;background:rgba(255,255,255,.06)"><div id="m" style="position:absolute;left:0;top:0;height:54px;width:0;border-radius:14px;background:rgba(255,138,138,.3);border:2px solid var(--alert)"></div>
      <div style="position:absolute;left:300px;top:-8px;width:4px;height:70px;background:var(--ok)"></div></div>
    <div style="font:500 30px/1.3 var(--mono);margin-top:12px;color:var(--ink-2)"><span id="mv" style="color:var(--alert)">40,000</span> misses/s <span style="color:var(--ok)">· limit 20,000</span></div>`, `left:${RX}px;top:480px;width:640px`, card);
  K.show(S, p2, tSecond - .1, { dy: 12 });
  S.each(t => { p2.querySelector('#m').style.width = (600 * P(t, t40 - .3, .9, ease.o3)) + 'px'; });
  K.show(S, S.mk(`${K.pill('local, but not free', 'var(--lilac-edge)', 'rgba(201,139,255,.16)', 'font-size:32px;padding:10px 26px')}`, `left:${RX}px;top:650px`, card), tLocal - .1, { dy: 10 });
  // problem 1 leaves room for problem 2: move it up slightly when 2 arrives
  S.each(t => { p1.style.top = lerp(330, 318, P(t, tSecond - .2, .5)) + 'px'; });
  S.dimMain(tipAt);
  S.tip(tipAt, 'Name both problems: one neighbour doubles, and the database takes the misses.');
};

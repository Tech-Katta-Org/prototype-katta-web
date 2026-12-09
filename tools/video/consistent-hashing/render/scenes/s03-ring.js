SCENES['s03-ring'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tQ = S.docked(), tBend = C('Bend the range');

  // ================================================== A: the question
  {
    const q = S.mk(`<div style="font:500 30px/1 var(--mono);color:var(--lilac-edge);letter-spacing:.12em;margin-bottom:34px">THE QUESTION</div>
      <div style="font:600 84px/1.08 var(--sans);letter-spacing:-.035em">When the nodes change, can only a small share of the keys move?</div>
      <div id="kg" style="margin-top:44px">${K.pill('Karger et al. · 1997 · web caches', 'var(--lilac-edge)', 'rgba(201,139,255,.16)', 'font-size:34px;padding:12px 30px')}</div>`,
      'left:250px;top:250px;width:1420px;padding:60px 70px', S.main, 'card');
    S.rv(q, tQ, { tilt: true, d: .8, out: tBend - .45 });
    K.show(S, q.querySelector('#kg'), C('1997') - .2, { dy: 12 });
  }

  // ================================================== B: the ring
  const card = S.mk('', 'left:130px;top:190px;width:1660px;height:710px', S.main, 'card');
  S.rv(card, tBend - .25, { tilt: true, d: .8, out: tipAt - .5 });
  const svg = K.svgEl(card, 'svg', { width: 1660, height: 710 }, 'position:absolute;left:0;top:0;overflow:visible');
  const cx = 540, cy = 365, R = 270;
  const pos = { A: 10, B: 35, C: 60, D: 85, E: 80 }, LIL = 'rgb(201,139,255)';
  // the line that bends into a ring
  const N = 140, ring = K.svgEl(svg, 'path', { fill: 'none', stroke: 'rgba(255,255,255,.34)', 'stroke-width': 5, 'stroke-linecap': 'round' });
  const L0 = 1000;
  S.each(t => {
    const k = ease.io3(S.clamp((t - tBend) / 2.2));
    let d = '';
    for (let i = 0; i <= N; i++) { const a = i / N, ln = [cx - 70 - L0 / 2 + 70 + L0 * a, cy], ci = K.rpt(cx, cy, R, a * 100); d += (i ? 'L' : 'M') + lerp(ln[0], ci[0], k).toFixed(1) + ' ' + lerp(ln[1], ci[1], k).toFixed(1); }
    ring.setAttribute('d', d); ring.style.opacity = P(t, tBend - .2, .3).toFixed(3);
  });
  // 0 and the largest value meet at the top
  const tZero = C('after the largest');
  const maxL = K.svgEl(svg, 'text', { x: cx - 16, y: cy - R - 22, 'text-anchor': 'end' }, 'font:500 30px var(--mono);fill:var(--ink-3)'); maxL.textContent = 'largest';
  const zeroL = K.svgEl(svg, 'text', { x: cx + 16, y: cy - R - 22 }, 'font:500 30px var(--mono);fill:var(--lilac-edge)'); zeroL.textContent = '0 again';
  const tick = K.svgEl(svg, 'line', { x1: cx, y1: cy - R - 14, x2: cx, y2: cy - R + 14, stroke: '#fff', 'stroke-width': 4 });
  K.fade(S, maxL, tZero, Infinity, .4); K.fade(S, zeroL, tZero + .6, Infinity, .4); K.fade(S, tick, tZero, Infinity, .3);
  const glow = K.svgEl(svg, 'circle', { cx, cy, r: R, fill: 'none', 'stroke-width': 12 });
  const tHash = C('This is the hash ring');
  S.each(t => { const k = P(t, tHash, .4) * (1 - P(t, tHash + 1.2, .8)); glow.setAttribute('stroke', `rgba(201,139,255,${(.55 * k).toFixed(3)})`); });
  // centre: the clockwise hint
  const tWalk = C('walk clockwise');
  const cw = K.svgEl(svg, 'g', {}); const cwa = K.svgEl(cw, 'path', { d: K.arcD(cx, cy, 110, 62, 100 + 12), fill: 'none', stroke: 'var(--lilac)', 'stroke-width': 7, 'stroke-linecap': 'round' });
  K.svgEl(cw, 'path', { d: `M${cx + 20} ${cy - 110 - 16} l24 16 l-24 16`, fill: 'none', stroke: 'var(--lilac)', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const cwt = K.svgEl(svg, 'text', { x: cx, y: cy + 14, 'text-anchor': 'middle' }, 'font:500 30px var(--mono);fill:var(--lilac-edge)'); cwt.textContent = 'clockwise';
  K.fade(S, cw, tWalk - .1, C('That node owns') + .3, .4); K.fade(S, cwt, tWalk - .1, C('That node owns') + .3, .4);
  K.draw(S, cwa, tWalk, .9, C('That node owns') + .3);
  // nodes
  const nodes = {}, nst = {};
  const tNodes = C('Put each node');
  'ABCD'.split('').forEach((l, i) => {
    const g = K.rnode(svg, cx, cy, R, pos[l], l); nodes[l] = g; nst[l] = [[0, 'plain']];
    K.fade(S, g, tNodes + .3 + i * .35, Infinity, .35);
    K.paint(S, g.c, nst[l], 'stroke', 'fill');
  });
  const gE = K.rnode(svg, cx, cy, R, pos.E, 'E'); nodes.E = gE; const tE = C('Now E joins');
  nst.E = [[0, 'lilac']]; K.paint(S, gE.c, nst.E, 'stroke', 'fill'); K.fade(S, gE, tE, Infinity, .4);
  S.each(t => { const k = ease.o3(S.clamp((t - tE) / .5)); gE.setAttribute('transform', `translate(${gE.x},${gE.y}) scale(${(lerp(.4, 1, k)).toFixed(3)})`); });
  // keys: a dot on the ring and its name inside
  const keyAt = (p, name, anchor, dx, dy) => {
    const [x, y] = K.rpt(cx, cy, R, p), g = K.svgEl(svg, 'g', {});
    K.svgEl(g, 'circle', { cx: x, cy: y, r: 15, fill: '#fff' });
    const tx = K.svgEl(g, 'text', { x: x + dx, y: y + dy, 'text-anchor': anchor }, 'font:600 32px var(--mono);fill:#fff'); tx.textContent = name; g.dot = g.firstChild; return g;
  };
  const kO = keyAt(72, 'order:9101', 'end', -28, 10), kM = keyAt(20, 'menu:42', 'start', 28, 10);
  const tKeys = C('Put each key');
  K.fade(S, kO, tKeys + .3, Infinity, .4); K.fade(S, kM, tKeys + .8, Infinity, .4);
  // walkers and highlighted arcs
  const walker = K.svgEl(svg, 'circle', { r: 13, fill: 'var(--lilac)' }, 'filter:drop-shadow(0 0 10px rgba(201,139,255,.9))');
  const walks = [[C('Order nine one zero one walks'), 72, 85, 'D'], [C('Menu forty-two walks'), 20, 35, 'B'], [C('Now they stop'), 72, 80, 'E']];
  const arcs = walks.map((w, i) => { const a = K.svgEl(svg, 'path', { d: K.arcD(cx, cy, R, w[1], w[2]), fill: 'none', stroke: 'var(--lilac)', 'stroke-width': 12, 'stroke-linecap': 'round' }); return a; });
  walks.forEach((w, i) => { const out = i === 0 ? walks[1][0] - .2 : i === 1 ? tE - .2 : Infinity; K.draw(S, arcs[i], w[0] + .1, 1.0, out); });
  S.each(t => {
    let on = 0, p = 0;
    walks.forEach(w => { const k = (t - w[0] - .1) / 1.0; if (k > 0 && k < 1.12) { on = 1; p = lerp(w[1], w[2], ease.io2(S.clamp(k))); } });
    const [x, y] = K.rpt(cx, cy, R, p); walker.setAttribute('cx', x); walker.setAttribute('cy', y); walker.style.opacity = on;
  });
  nst.D.push([walks[0][0] + 1.1, 'lilac'], [tE - .1, 'plain']); nst.B.push([walks[1][0] + 1.1, 'lilac'], [tE - .1, 'plain']);
  // the arc E takes over
  const tJust = C('The keys just before'), arcE = K.svgEl(svg, 'path', { d: K.arcD(cx, cy, R, 61, 79), fill: 'none', stroke: 'rgba(201,139,255,.9)', 'stroke-width': 16, 'stroke-linecap': 'round' });
  K.draw(S, arcE, tJust, .9, C('Only those keys') + 1.5);
  const arcLab = K.rlabel(svg, cx, cy, R + 62, 70, '61–80', { col: 'var(--lilac-edge)', fs: 30 }); K.fade(S, arcLab, tJust + .3, C('Only those keys') + 1.5, .4);

  // ---- the right-hand panel
  const RX = 1010, line = (y, html, at, out) => { const e = S.mk(html, `left:${RX}px;top:${y}px;width:640px;font:500 34px/1.25 var(--sans);color:var(--ink-2)`, card); K.show(S, e, at, { dy: 12, out, od: .5 }); return e; };
  const mono = (t, c = 'var(--ink)') => `<span style="font:600 34px/1 var(--mono);color:${c}">${t}</span>`;
  line(44, `${K.kick('THE HASH RING', 'position:static;display:block;margin-bottom:0')}`, tHash - .1, tE);
  line(104, `a <b style="color:#fff">node</b> sits at ${mono('hash(name)')}`, tNodes + .2, tE);
  line(164, `a <b style="color:#fff">key</b> sits at ${mono('hash(key)')}`, tKeys + .2, tE);
  line(224, `walk clockwise: the <b style="color:var(--lilac-edge)">first node</b> owns it`, tWalk - .1, tE);
  // results
  const resO = line(300, `${mono('order:9101')} <span style="color:var(--ink-3)">→</span> <span id="oN" style="font:600 44px/1 var(--sans);color:var(--lilac-edge)">D</span>`, walks[0][0] + .9, undefined);
  const resM = line(366, `${mono('menu:42')} <span style="color:var(--ink-3)">→</span> <span style="font:600 44px/1 var(--sans);color:var(--lilac-edge)">B</span>`, walks[1][0] + .9, undefined);
  S.each(t => { const o = resO.querySelector('#oN'); o.textContent = t < walks[2][0] + 1.0 ? 'D' : 'E'; });
  const mv = line(60, `<span style="font:500 28px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em">E TAKES THE ARC BEHIND IT</span>`, tJust - .1, undefined);
  // reposition: after E joins the panel starts with the moved key at the top
  const mvT = S.mk('', '', card); mvT.remove();
  S.each(t => { const k = P(t, tE, .5); resO.style.top = lerp(300, 120, k) + 'px'; resM.style.top = lerp(366, 190, k) + 'px'; });
  // keys per node
  const tFifth = C('about a fifth');
  const rows = [['A', 10, 'ink'], ['B', 10, 'ink'], ['C', 10, 'ink'], ['D', 2, 'ink'], ['E', 8, 'lilac']];
  const bars = K.barRows(S, card, { x: RX, y: 285, w: 380, rh: 56, bh: 38, lw: 56, max: 10, rows: rows.map(r => ({ label: r[0], col: r[2] === 'lilac' ? '201,139,255' : '255,255,255', f: t => r[1] * P(t, tFifth - .3, .9, ease.o3) + (r[0] === 'D' ? 8 * (1 - P(t, tFifth - .3, .9, ease.o3)) : 0), fmt: v => v.toFixed(0) + ' M' })) });
  K.show(S, bars, tFifth - .6, { dy: 10 });
  const tMiss = C("At five o'clock");
  const meter = S.mk(`${K.pill('about 10,000 misses/s', 'var(--ok)', 'rgba(117,208,121,.14)', 'font-size:32px;padding:10px 26px')}<div style="font:500 30px/1.3 var(--mono);color:var(--ink-3);margin:12px 0 0 8px">half the 20,000 limit</div>`, `left:${RX}px;top:580px;white-space:nowrap`, card);
  K.show(S, meter, tMiss - .1, { dy: 10 });
  S.dimMain(tipAt);
  S.tip(tipAt, 'Draw the ring in four steps. A resize moves only the keys whose arc changed.');
};

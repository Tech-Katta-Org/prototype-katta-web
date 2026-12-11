SCENES['s05-virtual-nodes'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview'), tIn = S.docked();
  const tOne = C('Each node lands'), tUneq = C('are very unequal'), tSim = C('We ran a simulation'), tBusy = C('the busiest node typically'), tEven = C('An even share'),
    tFix = C('The fix'), tA0 = C('Node A sits'), tVirt = C('Each point is a'), tAvg = C('With many small arcs'), tTable = C('With eight points'),
    tFail = C('Now C fails'), tScat = C('Its points are scattered'), tNoD = C('no node doubles'), tBig = C('A bigger machine'), tCaut = C('But virtual nodes');
  const card = S.mk('', 'left:130px;top:190px;width:1660px;height:710px', S.main, 'card');
  S.rv(card, tIn, { tilt: true, d: .8, out: tipAt - .5 });
  const svg = K.svgEl(card, 'svg', { width: 1660, height: 710 }, 'position:absolute;left:0;top:0;overflow:visible');
  const cx = 500, cy = 355, R = 275;
  const COLS = { A: '61,181,255', B: '61,220,151', C: '207,202,219', D: '255,122,198', E: '201,139,255' }, NM = 'ABCDE';
  K.svgEl(svg, 'circle', { cx, cy, r: R, fill: 'none', stroke: 'rgba(255,255,255,.14)', 'stroke-width': 3 });
  // one point per node (shares 44 / 20 / 15 / 3 / 18) and eight points per node (a seeded run: 26.0 / 12.7 / 15.3 / 27.1 / 18.9)
  const ONE = [[2, 23], [0, 67], [3, 70], [1, 90], [4, 8]].sort((a, b) => a[1] - b[1]);
  const MANY = [[0,1.8],[0,2.8],[2,3.9],[2,6.4],[1,8.1],[1,8.7],[1,8.9],[3,15.2],[3,15.5],[4,17.6],[1,18.9],[1,19.9],[2,21.8],[3,28.8],[1,29.4],[0,34.4],[4,34.8],[3,39.1],[4,39.8],[0,42.5],[3,43],[0,46.2],[1,48.1],[4,51.4],[4,55.7],[2,57.3],[4,64.5],[0,68.3],[3,73.3],[1,78.7],[0,79.3],[2,80],[2,83.4],[0,90.6],[3,92.5],[4,93.3],[2,94.9],[3,96.7],[2,99.2],[4,99.3]];
  const heir = i => { let j = i; do { j = (j + 1) % MANY.length; } while (MANY[j][0] === 2); return MANY[j][0]; };
  const arcsOf = (pts, owner) => pts.map((q, i) => { const p1 = pts[(i + pts.length - 1) % pts.length][1]; let a = p1 + .3, b = q[1] - .3; if (((b - a) % 100 + 100) % 100 < .4) return null; const o = owner ? owner(q, i) : q[0];
    return K.svgEl(svg, 'path', { d: K.arcD(cx, cy, R, a, b), fill: 'none', stroke: `rgb(${COLS[NM[o]]})`, 'stroke-width': 24, 'stroke-linecap': 'butt' }); }).filter(Boolean);
  const grp = (fn) => { const g = K.svgEl(svg, 'g', {}); const before = svg.lastChild; const els = fn(); els.forEach(e => g.appendChild(e)); return g; };
  // layer 1: one big node per machine
  const g1 = grp(() => arcsOf(ONE)); const big = ONE.map(q => K.rnode(svg, cx, cy, R, q[1], NM[q[0]], { rad: 34 })); big.forEach((g, i) => { g.c.setAttribute('stroke', `rgb(${COLS[NM[ONE[i][0]]]})`); g1.appendChild(g); });
  K.fade(S, g1, tOne, tFix, .5);
  // layer 2: forty small points
  const g2 = grp(() => arcsOf(MANY)); const dots = MANY.map(q => { const [x, y] = K.rpt(cx, cy, R, q[1]); const d = K.svgEl(svg, 'circle', { cx: x, cy: y, r: 8, fill: '#1C1B24', stroke: `rgb(${COLS[NM[q[0]]]})`, 'stroke-width': 3 }); g2.appendChild(d); return d; });
  K.fade(S, g2, tFix + .3, tFail, .6);
  // layer 3: C fails, its arcs go to the next live point
  const g3 = grp(() => arcsOf(MANY, (q, i) => q[0] === 2 ? heir(i) : q[0]));
  MANY.forEach((q, i) => { const [x, y] = K.rpt(cx, cy, R, q[1]); if (q[0] === 2) { g3.appendChild(K.svgEl(svg, 'path', { d: `M${x - 8} ${y - 8}l16 16M${x + 8} ${y - 8}l-16 16`, stroke: 'var(--alert)', 'stroke-width': 5, 'stroke-linecap': 'round' })); } else { g3.appendChild(K.svgEl(svg, 'circle', { cx: x, cy: y, r: 11, fill: '#1C1B24', stroke: `rgb(${COLS[NM[q[0]]]})`, 'stroke-width': 4 })); } });
  K.fade(S, g3, tFail, Infinity, .6);
  // A#0, A#1, A#2 pulse
  const aPts = MANY.map((q, i) => [q, i]).filter(([q]) => q[0] === 0).slice(0, 3);
  aPts.forEach(([q, i], j) => { const d = dots[i], at = C(['A-zero', 'A-one', 'A-two'][j]); S.each(t => { const k = P(t, at, .3) * (1 - P(t, at + .9, .4)); d.setAttribute('r', 8 + 8 * k); d.setAttribute('fill', k > .02 ? `rgba(61,181,255,${.9 * k})` : '#1C1B24'); }); });
  const mid = K.svgEl(svg, 'text', { x: cx, y: cy + 14, 'text-anchor': 'middle' }, 'font:600 44px var(--sans);fill:#fff;letter-spacing:-.02em');
  S.each(t => { mid.textContent = t < tFix ? '1 point each' : t < tFail ? '8 points each' : 'C is down'; mid.style.fill = t >= tFail ? 'var(--alert)' : '#fff'; mid.style.opacity = P(t, tOne, .5); });

  // ---- right panel
  const RX = 1010, S1 = [44, 20, 15, 3, 18], S8 = [26.0, 12.7, 15.3, 27.1, 18.9], S8f = [30.1, 16.3, 0, 30.6, 23.0];
  const val = (i, t) => { const a = lerp(S1[i], S8[i], P(t, tFix + .6, 1.4, ease.o3)); return lerp(a, S8f[i], P(t, tScat, 1.4, ease.o3)); };
  const bars = K.barRows(S, card, { x: RX, y: 44, w: 380, rh: 56, bh: 38, lw: 56, max: 50, rows: NM.split('').map((l, i) => ({ label: l, col: COLS[l], f: t => val(i, t), fmt: v => v.toFixed(0) + '%' })) });
  bars.rows.forEach((r, i) => { r.el.firstElementChild.style.color = `rgb(${COLS[NM[i]]})`; });
  K.show(S, bars, tUneq + .4, { dy: 10 });
  const kick = S.mk('', `left:${RX}px;top:0;white-space:nowrap`, card);
  S.each(t => { kick.innerHTML = K.kick(t < tFix ? 'SHARE OF KEYS · 1 POINT EACH' : t < tFail ? 'SHARE OF KEYS · 8 POINTS EACH' : 'SHARE OF KEYS · C IS DOWN', 'position:static'); kick.style.opacity = P(t, tUneq + .3, .4); });
  const ev = S.mk(`<div style="position:absolute;left:0;top:0;width:4px;height:290px;background:var(--ok)"></div><div style="position:absolute;left:12px;top:292px;font:500 28px/1 var(--mono);color:var(--ok);white-space:nowrap">even share: 20%</div>`, `left:${RX + 56 + 152}px;top:36px;width:300px;height:330px`, card);
  K.show(S, ev, tEven - .1, { dy: 0 });
  const sim = S.mk(`<span style="font:500 28px/1 var(--mono);color:var(--ink-3)">typical run · 1 million sample keys</span>`, `left:${RX}px;top:668px;white-space:nowrap`, card);
  K.show(S, sim, tSim, { dy: 8 });
  // slot: the names of the points
  const chips = S.mk(`<div style="font:500 28px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em;margin-bottom:16px">NODE A, MANY POINTS</div>` + ['A#0', 'A#1', 'A#2', '…'].map(x => `<span class="pc" style="display:inline-block;margin-right:14px">${K.pill(x, 'rgb(61,181,255)', 'rgba(61,181,255,.14)', 'font-size:34px;padding:10px 24px')}</span>`).join('') + `<div id="vn" style="margin-top:22px;font:600 40px/1.15 var(--sans);letter-spacing:-.02em">each point is a <span style="color:var(--lilac-edge)">virtual node</span></div>`, `left:${RX}px;top:396px;width:640px`, card);
  K.show(S, chips, tA0 - .2, { dy: 10, out: tTable - .3 });
  [...chips.querySelectorAll('.pc')].forEach((e, i) => K.show(S, e, i < 3 ? C(['A-zero', 'A-one', 'A-two'][i]) : C('and so on'), { dy: 6 }));
  K.show(S, chips.querySelector('#vn'), tVirt - .1, { dy: 10 });
  // slot: the table
  const row = (a, b, c, hl) => `<div style="display:flex;gap:0;align-items:center;height:62px;border-bottom:1.5px solid rgba(255,255,255,.08);font:${hl ? 600 : 500} 36px/1 var(--mono);color:${hl ? '#fff' : 'var(--ink-2)'}"><div style="width:230px">${a}</div><div style="width:190px;color:var(--ink-2)">${b}</div><div style="width:190px">${c}</div></div>`;
  const tbl = S.mk(`<div style="display:flex;height:50px;font:500 28px/1 var(--mono);color:var(--ink-3)"><div style="width:230px">points</div><div style="width:190px">quietest</div><div style="width:190px">busiest</div></div>` + row('1', '3%', '44%', 0) + row('8', '13%', '27%', 1) + row('16', '15%', '25%', 0), `left:${RX}px;top:392px;width:640px`, card);
  K.show(S, tbl, tTable - .15, { dy: 10 });
  // bigger machine, and the caution
  const big2 = S.mk(`${K.pill('a bigger machine gets more points', 'var(--lilac-edge)', 'rgba(201,139,255,.16)', 'font-size:32px;padding:10px 26px')}`, `left:${RX}px;top:600px;white-space:nowrap`, card);
  K.show(S, big2, tBig - .1, { dy: 10, out: tCaut - .3 });
  const caut = S.mk(`<div style="display:flex;align-items:center;gap:16px;font:600 38px/1 var(--sans);color:var(--ok)">${K.tick(40)}the cache nodes</div><div style="display:flex;align-items:center;gap:16px;font:600 38px/1 var(--sans);color:var(--alert);margin-top:22px">${K.cross(40)}the database: C's keys still miss</div>`, `left:${RX}px;top:590px;width:640px`, card);
  K.show(S, caut, tCaut - .1, { dy: 10 });
  S.each(t => { const k = P(t, tCaut - .1, .3); tbl.style.filter = `opacity(${1 - .6 * k})`; });
  S.each(t => { sim.style.opacity = P(t, tSim, .4) * (1 - P(t, tFix, .3)); });
  S.dimMain(tipAt);
  S.tip(tipAt, 'One point is not enough. Many points give an even spread and a shared failure.');
};

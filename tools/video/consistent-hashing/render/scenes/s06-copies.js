SCENES['s06-copies'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview'), tIn = S.docked();
  const tDyn = C('Dynamo keeps'), tNext = C('and on the next'), tThree = C('three copies'), tTrap = C('there is a trap'), tSame = C('may belong'), tOne = C('are one copy'),
    tWalk = C('So walk clockwise'), tSkip = C('skip any point'), tStop = C('stop at three'), tFail = C('Now if C fails'), tPrice = C('The price is memory'), tWrite = C('Every write'), tRebuilt = C('A cache can be');
  const COLS = { A: '61,181,255', B: '61,220,151', C: '207,202,219', D: '255,122,198', E: '201,139,255' }, NM = 'ABCDE';
  const MANY = [[0,1.8],[0,2.8],[2,3.9],[2,6.4],[1,8.1],[1,8.7],[1,8.9],[3,15.2],[3,15.5],[4,17.6],[1,18.9],[1,19.9],[2,21.8],[3,28.8],[1,29.4],[0,34.4],[4,34.8],[3,39.1],[4,39.8],[0,42.5],[3,43],[0,46.2],[1,48.1],[4,51.4],[4,55.7],[2,57.3],[4,64.5],[0,68.3],[3,73.3],[1,78.7],[0,79.3],[2,80],[2,83.4],[0,90.6],[3,92.5],[4,93.3],[2,94.9],[3,96.7],[2,99.2],[4,99.3]];

  // ================================================== A: the ring and the walk
  const card = S.mk('', 'left:130px;top:190px;width:1660px;height:710px', S.main, 'card');
  S.rv(card, tIn, { tilt: true, d: .8, out: tPrice - .5 });
  const svg = K.svgEl(card, 'svg', { width: 1660, height: 710 }, 'position:absolute;left:0;top:0;overflow:visible');
  const cx = 330, cy = 285, R = 215;
  K.svgEl(svg, 'circle', { cx, cy, r: R, fill: 'none', stroke: 'rgba(255,255,255,.18)', 'stroke-width': 4 });
  const dots = MANY.map((q, i) => { const [x, y] = K.rpt(cx, cy, R, q[1]); return K.svgEl(svg, 'circle', { cx: x, cy: y, r: 11, fill: `rgba(${COLS[NM[q[0]]]},.28)`, stroke: `rgb(${COLS[NM[q[0]]]})`, 'stroke-width': 3.5 }); });
  const leg = S.mk(NM.split('').map(l => `<span style="display:inline-flex;align-items:center;gap:8px;margin:6px 10px;font:600 32px/1 var(--sans)"><i style="display:inline-block;width:18px;height:18px;border-radius:50%;background:rgb(${COLS[l]})"></i>${l}</span>`).join(''), `left:${cx - 170}px;top:${cy - 30}px;width:340px;text-align:center`, card);
  K.show(S, leg, tIn + .3, { dy: 0 });
  const OK = 'rgb(117,208,121)', BAD = 'rgb(255,138,138)';
  const hi = (idx, col, at, out) => { const [x, y] = K.rpt(cx, cy, R, MANY[idx][1]); const c = K.svgEl(svg, 'circle', { cx: x, cy: y, r: 19, fill: 'none', stroke: col, 'stroke-width': 5 }); K.fade(S, c, at, out, .3); };
  const keyDot = (p, name, at, out) => { const [x, y] = K.rpt(cx, cy, R, p), g = K.svgEl(svg, 'g', {}); K.svgEl(g, 'circle', { cx: x, cy: y, r: 10, fill: '#fff' });
    const tx = K.svgEl(g, 'text', { x: x + 30, y: y - 18, 'text-anchor': 'start' }, 'font:600 30px var(--mono);fill:#fff'); tx.textContent = name; K.fade(S, g, at, out, .4); };
  const OUT1 = tFail - .3;
  keyDot(7, 'a key', tDyn, OUT1); hi(4, OK, tDyn + .3, OUT1);
  [5, 6].forEach((i, j) => hi(i, BAD, tSame + j * .4, tWalk - .2));
  hi(7, OK, tSkip + .9, OUT1); hi(9, OK, tStop, OUT1);
  const walker = K.svgEl(svg, 'circle', { r: 11, fill: 'var(--lilac)' }, 'filter:drop-shadow(0 0 10px rgba(201,139,255,.9))');
  const route = [7, 17.6];
  S.each(t => { const k = (t - tWalk) / (tStop + .8 - tWalk); const p = lerp(route[0], route[1], ease.io2(S.clamp(k))); const [x, y] = K.rpt(cx, cy, R, p); walker.setAttribute('cx', x); walker.setAttribute('cy', y); walker.style.opacity = P(t, tWalk, .2) * (1 - P(t, tStop + 1.0, .3)); });
  MANY.forEach((q, i) => { if (q[0] === 2) { const [x, y] = K.rpt(cx, cy, R, q[1]); const g = K.svgEl(svg, 'path', { d: `M${x - 10} ${y - 10}l20 20M${x + 10} ${y - 10}l-20 20`, stroke: BAD, 'stroke-width': 6, 'stroke-linecap': 'round' }); K.fade(S, g, tFail, Infinity, .4); } });
  keyDot(3, 'a key of C', tFail + .3, Infinity); hi(4, OK, tFail + .5, Infinity); hi(7, OK, tFail + .8, Infinity);

  // ---- the strip: the points after the key, in order, magnified
  const SY = 560, items = (cfg, at0, out) => {
    const x0 = 50, W = 118, G = 40; let x = x0;
    const key = S.mk(`<div style="width:${cfg.kw || W + 10}px;height:66px;border-radius:33px;background:#fff;color:#1A1226;font:600 28px/66px var(--mono);text-align:center">${cfg.key}</div>`, `left:${x}px;top:${SY}px`, card); K.show(S, key, at0, { dy: 8, out });
    x += (cfg.kw || W + 10) + G;
    cfg.pts.forEach(pt => {
      const c = COLS[pt.l];
      const el = S.mk(`<div style="width:${W}px;height:66px;border-radius:20px;background:rgba(${c},.2);border:3px solid rgb(${c});font:700 36px/60px var(--sans);text-align:center">${pt.l}</div>`, `left:${x}px;top:${SY}px`, card);
      K.show(S, el, pt.at, { dy: 8, out });
      (pt.marks || []).forEach(m => { const col = m.ok ? OK : BAD; const mk = S.mk(m.skip ? `<span style="font:600 30px/1 var(--mono);color:${BAD}">skip</span>` : `<span style="display:inline-flex;width:46px;height:46px;border-radius:50%;border:4px solid ${col};color:${col};align-items:center;justify-content:center;font:700 30px/1 var(--sans)">${m.n}</span>`, `left:${x}px;top:${SY + 80}px;width:${W}px;text-align:center;height:48px;display:flex;align-items:center;justify-content:center`, card); K.show(S, mk, m.at, { dy: 6, out: m.out ?? out }); });
      x += W + G;
    });
    // arrows between pills
    return x;
  };
  items({ key: 'a key', pts: [
    { l: 'B', at: tDyn + .3, marks: [{ n: 1, ok: 1, at: tDyn + .4 }] },
    { l: 'B', at: tSame, marks: [{ n: 2, ok: 0, at: tSame + .1, out: tSkip + .1 }, { skip: 1, at: tSkip + .3 }] },
    { l: 'B', at: tSame + .4, marks: [{ n: 3, ok: 0, at: tSame + .5, out: tSkip + .45 }, { skip: 1, at: tSkip + .65 }] },
    { l: 'D', at: tSkip + .9, marks: [{ n: 2, ok: 1, at: tSkip + 1.0 }] },
    { l: 'D', at: tSkip + 1.3, marks: [{ skip: 1, at: tSkip + 1.4 }] },
    { l: 'E', at: tStop - .2, marks: [{ n: 3, ok: 1, at: tStop }] }] }, tDyn, OUT1);
  items({ key: 'key of C', kw: 178, pts: [
    { l: 'C', at: tFail + .4, marks: [{ n: '✗', ok: 0, at: tFail + .5 }] },
    { l: 'C', at: tFail + .6, marks: [{ skip: 1, at: tFail + .7 }] },
    { l: 'B', at: tFail + .8, marks: [{ n: 2, ok: 1, at: tFail + .9 }] },
    { l: 'B', at: tFail + 1.0, marks: [{ skip: 1, at: tFail + 1.1 }] },
    { l: 'B', at: tFail + 1.2, marks: [{ skip: 1, at: tFail + 1.3 }] },
    { l: 'D', at: tFail + 1.4, marks: [{ n: 3, ok: 1, at: tFail + 1.5 }] }] }, tFail + .3, tPrice - .6);

  // ---- right panel
  const RX = 800, line = (y, html, at, out) => { const e = S.mk(html, `left:${RX}px;top:${y}px;width:800px;font:500 36px/1.25 var(--sans);color:var(--ink-2)`, card); K.show(S, e, at, { dy: 12, out, od: .4 }); return e; };
  const num = (n, col) => `<span style="display:inline-flex;width:44px;height:44px;border-radius:50%;border:4px solid ${col};color:${col};align-items:center;justify-content:center;font:700 28px/1 var(--sans);margin-right:16px;flex:none">${n}</span>`;
  line(40, `<div style="display:flex;align-items:center">${num(1, OK)}<span>the node that owns the key</span></div>`, tDyn + .3, tTrap - .5);
  line(112, `<div style="display:flex;align-items:center">${num('2', OK)}${num('3', OK)}<span>the next nodes, clockwise</span></div>`, tNext, tTrap - .5);
  line(190, `${K.pill('3 copies', 'var(--lilac-edge)', 'rgba(201,139,255,.16)', 'font-size:36px;padding:10px 28px')}`, tThree - .1, tTrap - .5);
  line(60, `<div style="font:600 46px/1.1 var(--sans);letter-spacing:-.02em;color:var(--alert)">The trap</div><div style="margin-top:16px">the next points can be the <b style="color:#fff">same machine</b></div>`, tTrap, tWalk - .3);
  line(260, `<div style="font:600 40px/1.2 var(--sans);color:var(--alert)">3 copies on 1 machine<br>= 1 copy</div>`, tOne - .1, tWalk - .3);
  line(60, `<div style="font:600 46px/1.1 var(--sans);letter-spacing:-.02em">The rule</div>
    <div style="margin-top:18px;font:500 36px/1.35 var(--sans)">walk clockwise<br>skip a point whose machine is already in the list<br>stop at <b style="color:var(--ok)">3 machines</b></div>`, tWalk, tFail - .4);
  line(60, `<div style="font:600 46px/1.1 var(--sans);letter-spacing:-.02em"><span style="color:var(--alert)">C fails</span> · 18:20</div><div style="margin-top:18px">its keys are already on two other machines</div>`, tFail, tPrice - .6);
  line(300, `<div style="display:flex;align-items:center;gap:14px;font:600 38px/1.2 var(--sans)">${K.tick(40)}reads go there at once</div>
    <div style="margin-top:24px;font:600 38px/1.2 var(--mono);color:var(--ink-3);text-decoration:line-through;text-decoration-color:var(--alert)">40,000 misses/s</div>
    <div style="font:500 30px/1.2 var(--mono);color:var(--ok);margin-top:8px">they do not happen</div>`, C('The forty thousand') - .1, tPrice - .6);

  // ================================================== B: the price of copies
  {
    const html = `${K.kick('ENTRIES ON EACH NODE · 5 NODES', 'left:60px;top:44px')}
      <div style="position:absolute;left:60px;top:130px;font:600 38px/1 var(--sans)">one copy</div>
      <div style="position:absolute;left:60px;top:300px;font:600 38px/1 var(--sans);color:var(--lilac-edge)">three copies</div>
      <div id="b1" style="position:absolute;left:60px;top:180px;height:80px;width:0;border-radius:18px;background:rgba(255,255,255,.2);border:2px solid rgba(255,255,255,.7)"></div>
      <div id="v1" style="position:absolute;left:${60 + 280 + 24}px;top:196px;font:600 44px/1 var(--mono)">8 M</div>
      <div id="b3" style="position:absolute;left:60px;top:350px;height:80px;width:0;border-radius:18px;background:rgba(201,139,255,.3);border:2px solid var(--lilac)"></div>
      <div id="v3" style="position:absolute;left:${60 + 840 + 24}px;top:366px;font:600 44px/1 var(--mono)">24 M</div>
      <div id="tot" style="position:absolute;left:60px;top:462px;font:500 32px/1.3 var(--mono);color:var(--ink-3)">40 million keys × 3 = 120 million entries</div>
      <div id="wr" style="position:absolute;left:60px;top:540px;display:flex;align-items:center;gap:22px"></div>
      <div id="rb" style="position:absolute;left:60px;top:620px;"></div>`;
    const card2 = S.mk(html, 'left:130px;top:190px;width:1660px;height:710px', S.main, 'card');
    S.rv(card2, tPrice - .15, { tilt: true, d: .8, out: tipAt - .5 });
    const $ = id => card2.querySelector('#' + id);
    const t8 = C('eight million'), t24 = C('twenty-four');
    K.show(S, $('b1'), t8 - 1.8, { dy: 0 }); K.show(S, $('v1'), t8, { dy: 0 }); K.show(S, $('b3'), t24 - .1, { dy: 0 }); K.show(S, $('v3'), t24 + .6, { dy: 0 });
    S.each(t => { $('b1').style.width = (280 * P(t, t8 - 1.8, .9, ease.o3)) + 'px'; $('b3').style.width = (840 * P(t, t24 - .1, 1.0, ease.o3)) + 'px'; });
    K.show(S, $('tot'), t24 + .8, { dy: 8 });
    $('wr').innerHTML = `${K.pill('write', 'var(--ink)', 'rgba(255,255,255,.08)', 'font-size:34px;padding:10px 26px')}<span style="font:600 44px/1 var(--sans);color:var(--ink-3)">→</span>${['A', 'B', 'C'].map(l => `<span style="display:inline-flex;width:70px;height:70px;border-radius:50%;border:3px solid var(--lilac);align-items:center;justify-content:center;font:600 34px/1 var(--sans)">${l}</span>`).join('')}<span style="font:500 32px/1 var(--mono);color:var(--ink-3)">every write reaches 3 nodes</span>`;
    K.show(S, $('wr'), tWrite - .1, { dy: 10 });
    $('rb').innerHTML = `${K.pill('a cache can be rebuilt: a choice, not a default', 'var(--lilac-edge)', 'rgba(201,139,255,.16)', 'font-size:36px;padding:12px 30px')}`;
    K.show(S, $('rb'), tRebuilt - .1, { dy: 10 });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Give the trade in numbers, and ask: can the data be rebuilt?');
};

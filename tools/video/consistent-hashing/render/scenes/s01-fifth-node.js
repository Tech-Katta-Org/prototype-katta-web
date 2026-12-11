SCENES['s01-fifth-node'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tA = Math.max(C('Between the app') - .2, S.docked()), tB = C("At five o'clock") - .1;

  // ================================================== A: the tier
  {
    const card = S.mk('', 'left:170px;top:190px;width:1580px;height:700px', S.main, 'card');
    S.rv(card, tA, { tilt: true, d: .8, out: tB - .3 });
    const svg = K.svgEl(card, 'svg', { width: 1580, height: 700 }, 'position:absolute;left:0;top:0;overflow:visible');
    const NY = i => 70 + i * 140, NX = 550, NW = 510, NH = 100, AX = 60, DX = 1250;
    // app servers and database
    const app = S.mk(`<div style="display:flex;flex-direction:column;align-items:center;gap:14px;color:var(--sky-edge)">${K.icon('server', 76, 'currentColor', 1.7)}<div style="font:600 36px/1.1 var(--sans);color:#fff">App servers</div></div>`, `left:${AX}px;top:270px;width:300px;height:160px;border-radius:26px;background:rgba(61,181,255,.12);border:2px solid var(--sky);display:flex;align-items:center;justify-content:center`, card);
    const db = S.mk(`<div style="display:flex;flex-direction:column;align-items:center;gap:12px;color:var(--mint-edge)">${K.icon('db', 76, 'currentColor', 1.7)}<div style="font:600 36px/1.1 var(--sans);color:#fff">Database</div><div id="lim" style="font:500 30px/1 var(--mono);color:var(--ink-3)">20,000 reads/s</div></div>`, `left:${DX}px;top:250px;width:300px;height:200px;border-radius:26px;background:rgba(61,220,151,.12);border:2px solid var(--mint);display:flex;align-items:center;justify-content:center`, card);
    K.show(S, app, tA + .1, { dx: -20, dy: 0 }); K.show(S, db, tA + .3, { dx: 20, dy: 0 });
    const nodeEls = [];
    // lines from app servers to nodes, and from nodes to the database (dashed)
    const lines = [];
    for (let i = 0; i < 4; i++) {
      const y = NY(i) + NH / 2;
      const l1 = K.svgEl(svg, 'path', { d: `M${AX + 300} 350 C${AX + 420} 350 ${NX - 140} ${y} ${NX} ${y}`, fill: 'none', stroke: 'rgba(255,255,255,.4)', 'stroke-width': 3 });
      const l2 = K.svgEl(svg, 'path', { d: `M${NX + NW} ${y} C${NX + NW + 120} ${y} ${DX - 120} 350 ${DX} 350`, fill: 'none', stroke: 'rgba(255,255,255,.3)', 'stroke-width': 3, 'stroke-dasharray': '10 8' });
      lines.push([l1, l2]);
      const el = S.mk(`<div style="position:absolute;left:26px;top:0;height:${NH}px;display:flex;align-items:center;gap:20px"><span style="font:600 54px/1 var(--sans)">${'ABCD'[i]}</span><span class="ks" style="font:500 30px/1 var(--mono);color:var(--ink-3)">10 M keys</span></div><div class="chip" style="position:absolute;right:16px;top:26px"></div>`, `left:${NX}px;top:${NY(i)}px;width:${NW}px;height:${NH}px;border-radius:24px;background:var(--sunken);border:2px solid rgba(255,255,255,.16)`, card);
      nodeEls.push(el);
      const tn = [C('A,', 0), C('B,', 0), C('C', 0), C('D', 0)][i];
      K.show(S, el, [C('four Redis'), C('A,'), C('B,'), C('C and')][i] + (i ? 0 : .3), { dx: 20, dy: 0 });
      K.draw(S, l1, tn + .0, .5); K.draw(S, l2, tn + .1, .5);
      K.show(S, el.querySelector('.ks'), C('about ten million') - .1 + i * .15, { dy: 0 });
    }
    const tKeys = C('forty million');
    const brace = S.mk(`<div style="font:600 44px/1.15 var(--sans);letter-spacing:-.02em">40 million keys</div>`, `left:${NX + NW + 22}px;top:${NY(0) - 6}px;display:none`, card);
    // two keys sit on nodes
    const chip = (i, txt, at) => { const c = nodeEls[i].querySelector('.chip'); c.innerHTML = K.pill(txt, 'var(--lilac-edge)', 'rgba(201,139,255,.16)', 'font-size:28px;padding:6px 16px'); K.show(S, c, at - .1, { dy: 8 }); return c; };
    chip(1, 'menu:42', C('forty-two')); chip(3, 'order:9101', C('nine one zero one'));
    const kl = S.mk(`${K.kick('', '')}`, 'left:0;top:0', card);
    // hit and miss packets
    const pk = (cls, col) => S.mk('', `width:28px;height:28px;margin:-14px 0 0 -14px;border-radius:50%;background:${col};box-shadow:0 0 18px ${col}`, card);
    const hitP = pk('', 'var(--ok)'), missP = pk('', 'var(--alert)');
    const tHit = C('a hit'), tMiss = C('a miss'), tLim = C('only twenty');
    const yB = NY(1) + NH / 2, yA = NY(0) + NH / 2;
    const pathHit = [[AX + 300, 350], [NX - 100, yB], [NX + 40, yB]];
    const pathMiss = [[AX + 300, 350], [NX - 100, yA], [NX + 40, yA], [NX + NW + 120, yA], [DX - 100, 350], [DX + 20, 350]];
    S.each(t => {
      const a = P(t, tHit + .1, 1.0, ease.io2), b = a < 1 ? a : 1 - P(t, tHit + 1.3, 1.0, ease.io2);
      const p = K.poly(pathHit, a < 1 ? a : b); hitP.style.left = p[0] + 'px'; hitP.style.top = p[1] + 'px';
      hitP.style.opacity = P(t, tHit + .05, .15) * (1 - P(t, tHit + 2.2, .2));
      const m = P(t, tMiss + .1, 1.6, ease.io2), m2 = m < 1 ? m : 1 - P(t, tMiss + 2.0, 1.2, ease.io2);
      const q = K.poly(pathMiss, m < 1 ? m : m2); missP.style.left = q[0] + 'px'; missP.style.top = q[1] + 'px';
      missP.style.opacity = P(t, tMiss + .05, .15) * (1 - P(t, tMiss + 3.4, .2));
    });
    const lbHit = S.mk(`${K.pill(K.tick(30) + ' hit · about 1 ms', 'var(--ok)', 'rgba(117,208,121,.14)', 'font-size:32px;padding:8px 24px 8px 10px')}`, `left:${AX - 10}px;top:90px`, card);
    const lbMiss = S.mk(`${K.pill(K.cross(30) + ' miss · about 10 ms', 'var(--alert)', 'rgba(255,138,138,.14)', 'font-size:32px;padding:8px 24px 8px 10px')}`, `left:${AX - 10}px;top:560px`, card);
    K.show(S, lbHit, tHit, { dy: 10 }); K.show(S, lbMiss, tMiss, { dy: 10 });
    K.lit(S, nodeEls[1], tHit, tHit + 2, 'ok');
    K.lit(S, db, tLim - 1.4, Infinity, 'alert');
    K.show(S, S.mk(`<div style="font:600 34px/1 var(--mono);color:var(--alert)">only 20,000 reads/s</div>`, `left:${DX - 190}px;top:176px;width:520px;text-align:right;white-space:nowrap`, card), tLim - .1, { dy: 10 });
    const k40 = S.mk(`<div style="font:600 46px/1.1 var(--sans);letter-spacing:-.02em;color:var(--lilac-edge)">40 million keys</div><div style="font:500 30px/1.3 var(--mono);color:var(--ink-3);margin-top:8px">about 10 M each</div>`, `left:${AX}px;top:100px;white-space:nowrap`, card);
    brace.remove();
    K.show(S, k40, tKeys - .1, { dy: 8 });
    // fade the key label before the hit arrows so nothing overlaps
    S.each(t => { k40.style.opacity = (P(t, tKeys - .1, .5) * (1 - P(t, C('a read that finds', 0) - .2, .3))).toFixed(3); });
  }

  // ================================================== B: tonight's numbers
  {
    const MAXB = 900, bw = v => v / 200000 * MAXB;
    const html = `
      ${K.kick("TONIGHT'S NUMBERS · READS A SECOND", 'left:60px;top:44px')}
      <div style="position:absolute;left:60px;top:120px;font:600 40px/1 var(--mono)">17:00</div>
      <div id="b1" style="position:absolute;left:230px;top:120px;width:${bw(50000)}px;height:68px;border-radius:14px;background:rgba(201,139,255,.3);border:2px solid var(--lilac)"></div>
      <div id="v1" style="position:absolute;left:${230 + bw(50000) + 24}px;top:134px;font:600 40px/1 var(--mono)">50,000</div>
      <div style="position:absolute;left:60px;top:296px;font:600 40px/1 var(--mono);color:var(--lilac-edge)">18:00</div><div style="position:absolute;left:60px;top:344px;font:500 28px/1 var(--mono);color:var(--ink-3)">the peak</div>
      <div id="b2" style="position:absolute;left:230px;top:280px;width:${bw(200000)}px;height:68px;border-radius:14px;background:rgba(201,139,255,.3);border:2px solid var(--lilac)"></div>
      <div id="v2" style="position:absolute;left:${230 + bw(200000) + 24}px;top:296px;font:600 40px/1 var(--mono)">200,000</div>
      <div id="lim" style="position:absolute;left:${230 + bw(20000)}px;top:90px;width:4px;height:310px;background:var(--alert)"></div>
      <div id="limt" style="position:absolute;left:${230 + bw(20000) - 10}px;top:410px;font:500 30px/1.25 var(--mono);color:var(--alert);white-space:nowrap">database limit: 20,000 a second</div>
      <div id="hm" style="position:absolute;left:60px;top:490px"></div>
      <div id="hm2" style="position:absolute;left:60px;top:610px;font:600 52px/1.15 var(--sans);letter-spacing:-.02em"></div>`;
    const card = S.mk(html, 'left:170px;top:190px;width:1580px;height:700px', S.main, 'card');
    S.rv(card, tB, { tilt: true, d: .8, out: tipAt - .5 });
    const $ = id => card.querySelector('#' + id);
    // grow the bars
    const t1 = C("At five o'clock") , t2 = C('At the six');
    [['b1', 'v1', t1], ['b2', 'v2', t2]].forEach(([b, v, at]) => { K.show(S, $(b), at - .1, { dy: 0 }); K.show(S, $(v), at + .3, { dy: 0 }); const full = $(b).style.width; S.each(t => { $(b).style.width = (parseFloat(full) * P(t, at, .9, ease.o3)) + 'px'; }); });
    K.show(S, $('lim'), C('only twenty') < 0 ? 0 : tB + .6, { dy: 0 }); K.show(S, $('limt'), tB + .8, { dy: 0 });
    // nine in ten
    const tN = C('nine reads in ten');
    $('hm').innerHTML = Array.from({ length: 10 }, (_, i) => `<div class="c" style="display:inline-block;width:82px;height:82px;margin-right:12px;border-radius:20px;background:${i < 9 ? 'rgba(117,208,121,.22)' : 'rgba(255,138,138,.22)'};border:2px solid ${i < 9 ? 'var(--ok)' : 'var(--alert)'};text-align:center;font:600 42px/78px var(--sans);color:${i < 9 ? 'var(--ok)' : 'var(--alert)'}">${i < 9 ? '✓' : '✗'}</div>`).join('');
    [...$('hm').children].forEach((c, i) => K.show(S, c, tN + i * .1, { dy: 0, s: .8 }));
    $('hm2').innerHTML = `<span style="color:var(--ok)">9 hits</span> <span style="color:var(--ink-3)">for every</span> <span style="color:var(--alert)">1 miss</span>`;
    K.show(S, $('hm2'), tN + .5, { dy: 14 });
    const tE = C('adds node E');
    const ep = S.mk(`${K.pill(K.icon('server', 30, 'currentColor', 2) + ' 17:00 · add node E', 'var(--lilac-edge)', 'rgba(201,139,255,.16)', 'font-size:34px;padding:12px 28px')}`, 'left:1040px;top:494px', card);
    K.show(S, ep, tE - .1, { dy: 12 });
    const hard = S.mk(`<div style="font:500 28px/1 var(--mono);color:var(--ink-3);margin-bottom:12px">THE HARD PART</div><div style="font:600 56px/1.05 var(--sans);letter-spacing:-.03em;color:var(--alert)">40 million keys</div>`, 'left:1040px;top:580px', card);
    K.show(S, hard, C('The hard part') - .1, { dy: 14 });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Start with the numbers: how many keys, how many reads a second, how many misses the database can take.');
};

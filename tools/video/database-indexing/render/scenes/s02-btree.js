SCENES['s02-btree'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  S.chapterHold = 0.9;
  const tipAt = C('In the interview');
  const tB = C('A page holds') - .15, tC = C('So four hundred million') - .2, tR = C('The leaves are linked') - .3, tSp = C('A full leaf') - .3, tK = C('Primary keys already') - .2;

  // ============================================================ A: sorted pages with signposts
  {
    const KX = [[455, 'root', [1, 130, 260]]];
    const W = 1560, H = 700;
    const box = (cx, y, keys, cls, w = 96) => `<div class="${cls}" style="position:absolute;left:${cx - keys.length * w / 2}px;top:${y}px;width:${keys.length * w}px;height:76px;display:flex;border-radius:14px;border:2px solid rgba(255,255,255,.26);overflow:hidden">${keys.map(k => `<div style="flex:1;display:flex;align-items:center;justify-content:center;font:500 30px/1 var(--mono);border-right:1.5px solid rgba(255,255,255,.14)">${k}</div>`).join('')}</div>`;
    const rootX = 810, midX = [310, 810, 1310], leafX = [185, 435, 685, 935, 1185, 1435];
    let html = `<svg id="sv" width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible">`;
    midX.forEach((x, i) => html += `<line class="l1" x1="${rootX + (i - 1) * 70}" y1="196" x2="${x}" y2="300" stroke="rgba(255,255,255,.35)" stroke-width="3" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`);
    [[0, 0], [0, 1], [1, 2], [1, 3], [2, 4], [2, 5]].forEach(([m, l]) => html += `<line class="l2" x1="${midX[m] + (l % 2 ? 60 : -60)}" y1="376" x2="${leafX[l]}" y2="500" stroke="rgba(255,255,255,.35)" stroke-width="3" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`);
    html += `</svg>`;
    html += box(rootX, 120, [1, 130, 260], 'rt', 110);
    midX.forEach((x, i) => html += box(x, 300, [[1, 35, 70], [130, 160, 200], [260, 300, 340]][i], 'md', 96));
    leafX.forEach((x, i) => html += box(x, 500, [['1', '12', '30'], ['35', '48', '60'], ['70', '77', '90'], ['130', '150', '158'], ['260', '270', '290'], ['300', '320', '333']][i], 'lf', 70));
    html += `<div id="la" style="position:absolute;left:80px;top:36px;font:500 34px/1 var(--mono);color:var(--acc-edge)">signposts on top</div>
      <div id="lb" style="position:absolute;left:80px;top:610px;font:500 34px/1 var(--mono);color:var(--ink-2)">sorted leaf pages: the keys, in order</div>`;
    const card = S.mk(html, 'left:180px;top:190px;width:1560px;height:700px', S.main, 'card');
    S.rv(card, 1.7, { tilt: true, d: .9, out: tB - .3, od: .5 });
    const tSort = C('sorted pages') - .1, tSign = C('signposts on top') - .1;
    const rt = card.querySelector('.rt'), mds = [...card.querySelectorAll('.md')], lfs = [...card.querySelectorAll('.lf')], l1 = [...card.querySelectorAll('.l1')], l2 = [...card.querySelectorAll('.l2')];
    const la = card.querySelector('#la'), lb = card.querySelector('#lb');
    S.each(t => {
      const a0 = P(t, 1.9, .5, ease.o4);
      lfs.forEach((e, i) => { const a = P(t, 2.0 + i * .08, .5, ease.o4), lit = P(t, tSort, .3); e.style.opacity = a; e.style.background = `rgba(201,139,255,${(.16 * lit).toFixed(3)})`; e.style.borderColor = `rgba(201,139,255,${(.2 + .5 * lit).toFixed(2)})`; });
      l2.forEach((e, i) => e.style.strokeDashoffset = (1 - P(t, 2.4 + i * .08, .6, ease.io2)).toFixed(3));
      rt.style.opacity = P(t, 2.1, .5, ease.o4); mds.forEach((e, i) => e.style.opacity = P(t, 2.3 + i * .1, .5, ease.o4));
      const lit2 = P(t, tSign, .3); rt.style.background = `rgba(201,139,255,${(.18 * lit2).toFixed(3)})`; rt.style.borderColor = `rgba(201,139,255,${(.2 + .6 * lit2).toFixed(2)})`;
      mds.forEach(e => { e.style.background = `rgba(201,139,255,${(.1 * lit2).toFixed(3)})`; e.style.borderColor = `rgba(201,139,255,${(.2 + .4 * lit2).toFixed(2)})`; });
      l1.forEach((e, i) => e.style.strokeDashoffset = (1 - P(t, 2.5 + i * .1, .6, ease.io2)).toFixed(3));
      la.style.opacity = P(t, tSign, .4); lb.style.opacity = P(t, tSort, .4);
    });
  }

  // ============================================================ B: the sum
  {
    const tH = C('A page holds'), t3 = C('Three levels') - .1, t4 = C('and four cover') - .1, tN = C('So four hundred million') - .1;
    const lg = v => Math.log(v / 15e6) / Math.log(4e9 / 15e6), TX0 = 120, TW = 1320;
    const row = (y, id, lv, expr, val) => `<div id="${id}" style="position:absolute;left:60px;right:60px;top:${y}px;height:100px;border-radius:22px;background:var(--sunken);display:flex;align-items:center;gap:36px;padding:0 36px"><span style="font:600 44px/1 var(--mono);color:var(--acc-edge);width:240px;white-space:nowrap">${lv}</span><span style="font:500 42px/1 var(--mono);color:var(--ink-2);white-space:nowrap;flex:1">${expr}</span><span style="font:600 52px/1 var(--mono);letter-spacing:-.03em;white-space:nowrap">${val}</span></div>`;
    const html = `<div id="cells" style="position:absolute;left:60px;top:470px;width:1440px;display:flex;gap:14px;flex-wrap:nowrap">${Array.from({ length: 26 }, (_, i) => `<div class="cl" style="flex:1;height:96px;border-radius:12px;border:2px solid rgba(201,139,255,.6);background:rgba(201,139,255,.12)"></div>`).join('')}</div>
      <div id="cl" style="position:absolute;left:60px;top:590px;width:1440px;text-align:center;font:500 40px/1 var(--mono);color:var(--ink-3)">one page: about 250 keys, each pointing one level down</div>
      <div id="h" style="position:absolute;left:60px;top:34px;display:flex;align-items:baseline;gap:26px;transform-origin:0 0"><span style="font:600 88px/1 var(--mono);letter-spacing:-.04em">≈ 250</span><span style="font:500 44px/1 var(--sans);color:var(--ink-2)">keys in one page</span></div>
      ${row(170, 'r3', '3 levels', '250 × 250 × 250', '≈ 15 million keys')}
      ${row(296, 'r4', '4 levels', '250 × 250 × 250 × 250', '≈ 4 billion keys')}
      <div id="ax" style="position:absolute;left:0;top:0;width:1560px;height:700px"><div style="position:absolute;left:${TX0}px;top:520px;width:${TW}px;height:14px;border-radius:7px;background:rgba(255,255,255,.14)"></div>
      <div style="position:absolute;left:${TX0 - 6}px;top:512px;width:3px;height:30px;background:var(--ink-3)"></div><div style="position:absolute;left:${TX0 + TW - 3}px;top:512px;width:3px;height:30px;background:var(--ink-3)"></div>
      <div style="position:absolute;left:${TX0 - 20}px;top:556px;font:500 30px/1 var(--mono);color:var(--ink-3)">15 M · 3 levels</div>
      <div style="position:absolute;right:${1560 - TX0 - TW - 20}px;top:556px;font:500 30px/1 var(--mono);color:var(--ink-3)">4 B · 4 levels</div></div>
      <div id="mk" style="position:absolute;left:${TX0 + TW * lg(4e8) - 2}px;top:420px;width:4px;height:130px;border-radius:2px;background:var(--acc)"></div>
      <div id="mt" style="position:absolute;left:${TX0 + TW * lg(4e8) - 300}px;top:366px;width:600px;text-align:center;font:600 44px/1 var(--mono);letter-spacing:-.02em">400,000,000 orders</div>
      <div id="mn" style="position:absolute;left:${TX0 + TW * lg(4e8) - 300}px;top:612px;width:600px;text-align:center;font:600 40px/1 var(--sans);color:var(--acc-edge)">needs 4 levels</div>`;
    const card = S.mk(html, 'left:180px;top:200px;width:1560px;height:700px', S.main, 'card');
    S.rv(card, tB, { tilt: true, d: .8, out: tC - .3, od: .5 });
    const $ = id => card.querySelector('#' + id), r3 = $('r3'), r4 = $('r4'), mk = $('mk'), mt = $('mt'), mn = $('mn'), h = $('h'), ax = $('ax'), cells = [...card.querySelectorAll('.cl')], cl = $('cl');
    S.each(t => {
      const a = P(t, tB + .1, .5, ease.o4), mv = P(t, t3 - .3, .6, ease.io2); h.style.opacity = a;
      h.style.transform = `translate(${lerp(200, 0, mv)}px,${lerp(180 + (1 - a) * 20, 0, mv)}px) scale(${lerp(1.5, 1, mv)})`;
      const cg = P(t, t3 - .3, .4); cells.forEach((c, i) => { const k = P(t, tB + .5 + i * .035, .35, ease.o4); c.style.opacity = k * (1 - cg); c.style.transform = `scaleY(${lerp(.3, 1, k)})`; }); cl.style.opacity = P(t, tB + 1.2, .5) * (1 - cg);
      ax.style.opacity = P(t, t4, .5);
      [[r3, t3], [r4, t4]].forEach(([e, t0]) => { const k = P(t, t0, .5, ease.o4); e.style.opacity = k; e.style.transform = `translateX(${(1 - k) * 40}px)`; });
      const m = P(t, tN, .5, ease.o4); mk.style.opacity = m; mt.style.opacity = m; mt.style.transform = `translateY(${(1 - m) * -20}px)`; mn.style.opacity = P(t, tN + .6, .4);
      r4.style.boxShadow = `inset 0 0 0 2px rgba(201,139,255,${(.8 * P(t, tN + .5, .4)).toFixed(2)})`;
    });
  }

  // ============================================================ C: the search, four reads
  {
    const t1 = C('need four levels') - .05, t2 = C('and four page reads') - .05, t3 = C('four page reads') + .2;
    const fig = S.fig('ix-btree-find', { in: tC, out: tR - .25, maxH: 580, cy: 446, od: .5, map: K.stepmap([[tC + .05, 0, t1 - tC - .05], [t1, 1, t2 - t1], [t2, 2, t3 - t2], [t3, 3, 1.5]]) });
    const add = K.under(S, fig);
    add(-470, '4 page reads', '400 million rows', 'acc', t2 - .05, undefined, 520);
    add(30, 'in memory', 'the top levels stay there', 'mute', C('The top levels stay') - .1, undefined, 520);
    add(520, '≈ 0.1 ms', 'the leaf, from SSD', 'mute', C('a tenth of a millisecond') - .6, undefined, 440);
  }
  // ============================================================ D: ranges
  {
    const f = S.fig('ix-range', { in: tR, out: tSp - .25, maxH: 580, cy: 446, od: .4, map: K.stepmap([[tR + .05, 0, .8], [tR + .85, 1, .8], [tR + 1.65, 2, .8], [tR + 2.45, 3, .8]]) });
    K.under(S, f)(0, 'read along the leaves', 'orders 7 pm to 8 pm: one search, then the links', 'acc', tR + .2, undefined, 1200, 56);
  }
  // ============================================================ E: splits
  {
    const f = S.fig('ix-btree-split', { in: tSp, out: tK - .25, maxH: 580, cy: 446, od: .4, map: K.stepmap([[tSp + .05, 0, .8], [tSp + .85, 1, .8], [tSp + 1.65, 2, .8], [tSp + 2.45, 3, .8]]) });
    K.under(S, f)(0, 'wider, almost never taller', 'a full leaf splits in two; the tree stays balanced', 'acc', tSp + .2, undefined, 1200, 56);
  }
  // ============================================================ F: Kenji and the primary key
  {
    const tType = C('order ninety-one oh one') - .1, tFound = C('and it is found') + .1;
    const html = `<div style="position:absolute;left:60px;top:40px;display:flex;align-items:center;gap:22px">${K.icon('user', 62, 'var(--ink-2)')}<span style="font:600 56px/1 var(--sans);letter-spacing:-.03em">Kenji · support</span></div>
      <div style="position:absolute;left:60px;top:150px;width:1060px;height:110px;border-radius:24px;border:2px solid rgba(255,255,255,.26);background:var(--sunken);display:flex;align-items:center;padding:0 36px;gap:28px"><span style="font:500 34px/1 var(--mono);color:var(--ink-3)">find order</span><span id="q" style="font:600 64px/1 var(--mono);letter-spacing:-.02em;color:#fff"></span><span id="cur" style="width:4px;height:62px;background:var(--acc)"></span></div>
      <div id="res" style="position:absolute;left:60px;top:296px;width:1440px;height:120px;border-radius:24px;background:rgba(117,208,121,.12);border:2px solid var(--ok);display:flex;align-items:center;padding:0 36px;gap:30px"><span style="display:flex">${K.icon('check', 52, 'var(--ok)', 2.8)}</span><span style="font:600 56px/1 var(--mono)">#9101</span><span style="font:500 40px/1 var(--sans);color:var(--ink-2)">Priya · on its way</span></div>
      <div id="ch" style="position:absolute;left:60px;top:470px;display:flex;gap:24px;flex-wrap:wrap;width:1440px">${K.chip('PRIMARY KEY', 'acc', 40)}${K.chip('UNIQUE: indexed for free', 'acc', 40)}</div>
      <div id="by" style="position:absolute;left:60px;top:580px;font:500 40px/1.3 var(--sans);color:var(--ink-2)">found through the primary key's index: a few page reads</div>`;
    const card = S.mk(html, 'left:210px;top:210px;width:1500px;height:680px', S.main, 'card');
    S.rv(card, tK, { tilt: true, d: .8, out: tipAt - .5, od: .4 });
    const $ = id => card.querySelector('#' + id), q = $('q'), cur = $('cur'), res = $('res'), ch = $('ch'), by = $('by');
    S.each(t => {
      const n = Math.round(4 * P(t, tType, .7, ease.lin)); q.textContent = '9101'.slice(0, n);
      cur.style.opacity = Math.sin(t * 8) > 0 ? 1 : .15;
      const r = P(t, tFound, .45, ease.o4); res.style.opacity = r; res.style.transform = `translateY(${(1 - r) * 24}px)`;
      const c = P(t, tK + .6, .45, ease.o4); ch.style.opacity = c; ch.style.transform = `translateY(${(1 - c) * 16}px)`; by.style.opacity = P(t, tFound + .9, .5);
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'B-tree: a few hundred keys a page.<br>Four levels hold billions.');
};

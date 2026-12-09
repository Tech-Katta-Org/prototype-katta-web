SCENES['s01-scan'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  S.chapterHold = 0.9;
  const tipAt = C('In the interview');
  const tB = C('The table holds') - .1, tC = C('Rows live') - .1, tIdx = C('An index fixes this'), tD = C('some columns kept') - .35;
  const mono = (sz, col = 'var(--ink-2)') => `font:500 ${sz}px/1.2 var(--mono);color:${col};white-space:pre`;

  // ============================================================ A: the query
  {
    const L = [['SELECT id, status, total_cents, created_at', null], ['FROM orders', null], ['WHERE <b>customer_id = 77</b>', C('customer seventy-seven') - .15], ['ORDER BY <b>created_at DESC</b>', C('newest first') - .15], ['LIMIT <b>20</b>;', C('stops after twenty') - .15]];
    let html = `<div style="position:absolute;left:56px;top:40px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em">PRIYA'S QUERY</div>`;
    L.forEach((l, i) => { html += `<div class="ln" style="position:absolute;left:36px;right:36px;top:${112 + i * 96}px;height:80px;border-radius:16px;display:flex;align-items:center;padding:0 30px;${mono(46, 'var(--ink-2)')}">${l[0]}</div>`; });
    const card = S.mk(html, 'left:210px;top:200px;width:1500px;height:640px', S.main, 'card');
    S.rv(card, 1.7, { tilt: true, d: .9, out: tB - .3, od: .5 });
    const lines = [...card.querySelectorAll('.ln')];
    lines.forEach(e => e.querySelectorAll('b').forEach(b => b.style.fontWeight = 500));
    S.each(t => lines.forEach((e, i) => {
      const t0 = L[i][1]; const base = P(t, 1.9 + i * .12, .5, ease.o4);
      let lit = 0; if (t0 !== null) lit = P(t, t0, .3) * (i < 4 ? 1 - P(t, L[i + 1][1], .4) * 0 : 1);
      e.style.opacity = base * lerp(.5, 1, t0 === null ? .6 : lit);
      e.style.transform = `translateX(${(1 - base) * 30}px)`;
      e.style.background = `rgba(201,139,255,${(.14 * lit).toFixed(3)})`;
      e.style.boxShadow = `inset 5px 0 0 rgba(201,139,255,${lit.toFixed(3)})`;
      e.querySelectorAll('b').forEach(b => b.style.color = lit > .5 ? 'var(--acc-edge)' : 'var(--ink-2)');
    }));
  }

  // ============================================================ B: 400 million rows, 140 are hers
  {
    const tHer = C('Priya has placed') - .1;
    const COLS = 70, ROWS = 17, N = COLS * ROWS, R = K.rng(21), hers = new Set(); while (hers.size < 140) hers.add(Math.floor(R() * N));
    let html = `<div id="a" style="position:absolute;left:60px;top:34px;font:600 76px/1 var(--mono);letter-spacing:-.04em">400,000,000<span style="font:500 40px/1 var(--sans);color:var(--ink-3);letter-spacing:0"> rows</span></div>
      <div id="b" style="position:absolute;right:60px;top:34px;font:600 76px/1 var(--mono);letter-spacing:-.04em;color:var(--acc-edge)">140<span style="font:500 40px/1 var(--sans);color:var(--ink-3);letter-spacing:0"> are Priya's</span></div>
      <div id="g" style="position:absolute;left:62px;top:170px;width:1400px;height:${ROWS * 24}px"></div>
      <div id="c" style="position:absolute;left:60px;right:60px;top:${170 + ROWS * 24 + 26}px;text-align:center;font:500 34px/1.2 var(--sans);color:var(--ink-3)">a sample of the table: her orders sit among everyone else's</div>`;
    const card = S.mk(html, 'left:180px;top:210px;width:1560px;height:700px', S.main, 'card');
    S.rv(card, tB, { tilt: true, d: .9, out: tC - .3, od: .5 });
    const g = card.querySelector('#g'), cells = [];
    for (let i = 0; i < N; i++) { const c = document.createElement('div'); c.style.cssText = `position:absolute;left:${(i % COLS) * 20}px;top:${Math.floor(i / COLS) * 24}px;width:11px;height:11px;border-radius:50%;background:rgba(255,255,255,.2)`; g.appendChild(c); cells.push([c, hers.has(i), (i % COLS) * .004]); }
    const A = card.querySelector('#a'), B = card.querySelector('#b'), Cc = card.querySelector('#c');
    S.each(t => {
      A.style.opacity = P(t, tB + .1, .5); B.style.opacity = P(t, tHer, .5); B.style.transform = `translateY(${(1 - P(t, tHer, .5)) * 16}px)`;
      Cc.style.opacity = P(t, tHer + .8, .5);
      cells.forEach(([c, m, d]) => { const a = P(t, tB + .2 + d, .5), k = m ? P(t, tHer + (cells.indexOf ? 0 : 0) + d * 2, .5) : 0; c.style.opacity = a; if (m) { c.style.background = `rgba(201,139,255,${(.2 + .8 * k).toFixed(3)})`; c.style.transform = `scale(${1 + 1.1 * k})`; c.style.boxShadow = k > .3 ? `0 0 ${(14 * k).toFixed(0)}px rgba(201,139,255,${(.8 * k).toFixed(2)})` : 'none'; } });
    });
  }

  // ============================================================ C: the sums (figure + stats) and the index
  {
    const fig = S.fig('ix-scan', {
      in: tC, out: tD - .25, maxH: 580, cy: 446, od: .5,
      map: K.stepmap([[tC + .1, 0, C('With nothing else') - tC - .1], [C('With nothing else') - .1, 1, C('about fifteen seconds') + 1.4 - C('With nothing else')], [tIdx - .1, 2, 1.8], [C('It is a second') - .05, 3, 2.2]]),
    });
    const add = K.under(S, fig), out1 = tIdx - .15;
    add(-690, '8 kB', 'a page · ≈ 100 rows', 'mute', C('eight kilobytes') - .1, out1, 330);
    add(-345, '3.7 M', 'pages in all', 'mute', C('three point seven million') - .1, out1, 330);
    add(0, '≈ 30 GB', 'the whole table', 'mute', C('about thirty gigabytes') - .1, out1, 330);
    add(345, '2 GB / s', 'read speed', 'mute', C('At two gigabytes') - .1, out1, 330);
    add(690, '≈ 15 s', 'for one tap', 'alert', C('about fifteen seconds') - .1, out1, 330);
    add(-330, '4 reads', 'down the index', 'acc', tIdx - .05, tD - .3, 560);
    add(330, 'her pages only', 'the rest stay unread', 'ok', C('It is a second') + .6, tD - .3, 640);
  }

  // ============================================================ D: what an index is
  {
    const keys = ['75', '76', '77', '77', '77', '78'], perm = [1, 0, 3, 5, 2, 4];
    const KX = i => 90 + i * 215, RX = i => 90 + perm.indexOf(i) * 215;
    let html = `<div id="h" style="position:absolute;left:0;right:0;top:36px;text-align:center;font:600 64px/1 var(--sans);letter-spacing:-.035em">Index = sorted copy + pointers</div>
      <div style="position:absolute;left:60px;top:146px;font:500 28px/1 var(--mono);color:var(--ink-3)">INDEX · customer_id, sorted</div>
      <div style="position:absolute;left:60px;top:514px;font:500 28px/1 var(--mono);color:var(--ink-3)">TABLE · rows in any order</div>
      <svg id="sv" width="1560" height="640" style="position:absolute;left:0;top:0;overflow:visible"></svg>`;
    keys.forEach((k, i) => { html += `<div class="k" style="position:absolute;left:${KX(i)}px;top:196px;width:170px;height:84px;border-radius:16px;border:2px solid ${k === '77' ? 'var(--acc)' : 'rgba(255,255,255,.22)'};background:${k === '77' ? 'rgba(201,139,255,.2)' : 'transparent'};display:flex;align-items:center;justify-content:center;font:600 46px/1 var(--mono);color:${k === '77' ? 'var(--acc-edge)' : 'var(--ink-2)'}">${k}</div>`; });
    keys.forEach((k, i) => { html += `<div class="r" style="position:absolute;left:${RX(i)}px;top:420px;width:170px;height:84px;border-radius:16px;border:2px solid ${k === '77' ? 'var(--acc)' : 'rgba(255,255,255,.16)'};background:${k === '77' ? 'rgba(201,139,255,.16)' : 'rgba(255,255,255,.04)'};display:flex;align-items:center;justify-content:center;font:500 34px/1 var(--mono);color:${k === '77' ? 'var(--acc-edge)' : 'var(--ink-3)'}">row</div>`; });
    html += `<div id="shelf" style="position:absolute;left:60px;right:60px;top:566px;height:70px;display:flex;align-items:center;gap:26px;font:500 32px/1 var(--sans);color:var(--ink-2)"><span style="color:var(--ink-3);white-space:nowrap">Casa Verde's shelf</span>${['9099', '9100', '9101', '9102', '9103'].map(n => `<span class="sl" style="padding:10px 22px;border-radius:14px;border:2px solid ${n === '9101' ? 'var(--acc)' : 'rgba(255,255,255,.22)'};font:500 32px/1 var(--mono);color:${n === '9101' ? 'var(--acc-edge)' : 'var(--ink-2)'};background:${n === '9101' ? 'rgba(201,139,255,.18)' : 'transparent'}">${n}</span>`).join('')}<span style="color:var(--ink-3);white-space:nowrap">Leo reaches 9101</span></div>`;
    const card = S.mk(html, 'left:180px;top:190px;width:1560px;height:660px', S.main, 'card');
    S.rv(card, tD, { tilt: true, d: .8, out: tipAt - .5, od: .4 });
    const sv = card.querySelector('#sv');
    let sh = ''; keys.forEach((k, i) => { sh += `<line class="ar" x1="${KX(i) + 85}" y1="280" x2="${RX(i) + 85}" y2="418" stroke="${k === '77' ? 'var(--acc)' : 'rgba(255,255,255,.3)'}" stroke-width="${k === '77' ? 4 : 2.5}" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`; });
    sv.innerHTML = sh;
    const ars = [...sv.querySelectorAll('.ar')], ks = [...card.querySelectorAll('.k')], rs = [...card.querySelectorAll('.r')], shelf = card.querySelector('#shelf'), h = card.querySelector('#h');
    const tPt = C('each with a pointer') - .2;
    S.each(t => {
      h.style.opacity = P(t, tD + .1, .5);
      ks.forEach((k, i) => { const a = P(t, tD + .3 + i * .08, .4, ease.o4); k.style.opacity = a; k.style.transform = `translateY(${(1 - a) * -20}px)`; });
      ars.forEach((a, i) => { a.style.strokeDashoffset = (1 - P(t, tPt + i * .08, .5, ease.io2)).toFixed(3); });
      rs.forEach((r, i) => { const a = P(t, tPt + .1 + i * .08, .4, ease.o4); r.style.opacity = a; });
      const s = P(t, tPt + .9, .5); shelf.style.opacity = s; shelf.style.transform = `translateY(${(1 - s) * 18}px)`;
    });
  }

  S.dimMain(tipAt);
  S.tip(tipAt, 'Start from the query.<br>Do the sums.');
};

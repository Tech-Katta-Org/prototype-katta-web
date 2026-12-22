SCENES['s04-partial-covering'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  S.chapterHold = 0.9;
  const tipAt = C('In the interview');
  const tB = C('An index on restaurant id') - .15, tCv = C('Back to Priya') - .1, tD = C('One condition') - .15;

  // ============================================================ A: Sofia's tablet
  {
    const tP = C('placed'), tK = C('cooking'), tRd = C('ready');
    const rows = [['#9104', 'placed', tP], ['#9102', 'cooking', tK], ['#9099', 'ready', tRd]];
    let html = `<div style="position:absolute;left:44px;top:34px;display:flex;align-items:center;gap:22px">${K.icon('store', 66, 'var(--ink-2)')}<span style="font:600 60px/1 var(--sans);letter-spacing:-.03em">Casa Verde</span><span style="font:500 36px/1 var(--mono);color:var(--ink-3)">restaurant 42</span></div>
      <div id="rf" style="position:absolute;right:50px;top:46px;display:flex;align-items:center;gap:14px;font:500 32px/1 var(--mono);color:var(--ink-3)"><span id="dot" style="width:16px;height:16px;border-radius:50%;background:var(--acc)"></span>refresh every few seconds</div>
      <div style="position:absolute;left:44px;top:150px;font:600 44px/1 var(--sans);color:var(--ink-2)">Live orders</div>`;
    rows.forEach((r, i) => html += `<div class="rw" style="position:absolute;left:44px;right:44px;top:${230 + i * 130}px;height:106px;border-radius:22px;background:var(--sunken);display:flex;align-items:center;gap:36px;padding:0 40px"><span style="font:600 52px/1 var(--mono)">${r[0]}</span><span class="st" style="margin-left:auto">${K.chip(r[1], 'acc', 40)}</span></div>`);
    const card = S.mk(html, 'left:260px;top:200px;width:1400px;height:660px', S.main, 'card');
    S.rv(card, 1.6, { tilt: true, d: .8, out: tB - .3, od: .5 });
    const rw = [...card.querySelectorAll('.rw')], dot = card.querySelector('#dot');
    const tAsk = C('Her tablet') - .1, ids = [...card.querySelectorAll('.rw span:first-child')], sts = [...card.querySelectorAll('.st')];
    S.each(t => { rw.forEach((e, i) => { const a = P(t, tAsk + i * .25, .45, ease.o4), f = P(t, rows[i][2] - .2, .4, ease.o4); e.style.opacity = a * lerp(.45, 1, f); e.style.transform = `translateX(${(1 - a) * 40}px)`; ids[i].style.opacity = f; sts[i].style.opacity = f; e.style.boxShadow = `inset 6px 0 0 rgba(201,139,255,${f.toFixed(2)})`; }); dot.style.opacity = .4 + .6 * Math.abs(Math.sin(t * 2.2)); dot.style.transform = `scale(${1 + .5 * Math.abs(Math.sin(t * 2.2))})`; });
  }

  // ============================================================ B: the index, and the partial index
  {
    const runs = [['cooking', 3, 1], ['delivered', 36, 0], ['placed', 3, 1], ['ready', 2, 1]], PITCH = 31;
    const tPar = C('partial index') - .2, tSm = C('It is small') - .1, tNo = C('delivered orders never') - .1, tDel = C('delivered long ago') - .2;
    let html = `<div style="position:absolute;left:50px;top:34px;font:600 48px/1 var(--sans);letter-spacing:-.03em">index on (restaurant_id, status)</div>
      <div style="position:absolute;left:50px;top:100px;font:500 32px/1 var(--mono);color:var(--ink-3)">restaurant 42's entries, sorted by status</div><div id="st"></div>`;
    const card = S.mk(html, 'left:180px;top:200px;width:1560px;height:710px', S.main, 'card');
    S.rv(card, tB, { tilt: true, d: .8, out: tCv - .3, od: .5 });
    const st = card.querySelector('#st'); let x = 50; const cells = [], labs = [];
    runs.forEach(([name, n, live]) => {
      const x0 = x;
      for (let i = 0; i < n; i++) { const c = document.createElement('div'); c.style.cssText = `position:absolute;left:${x}px;top:170px;width:24px;height:70px;border-radius:7px;background:${live ? 'var(--acc)' : 'rgba(255,255,255,.22)'}`; st.appendChild(c); cells.push({ c, live, i: cells.length }); x += PITCH; }
      const l = document.createElement('div'); l.style.cssText = `position:absolute;left:${x0 - 10}px;top:${name === 'ready' ? 292 : 252}px;width:${Math.max(n * PITCH + 10, 150)}px;text-align:${live ? 'left' : 'center'};font:500 30px/1.1 var(--mono);color:${live ? 'var(--acc-edge)' : 'var(--ink-3)'};white-space:nowrap`; l.textContent = name; st.appendChild(l); labs.push([l, live]); x += 14;
    });
    const cx = document.createElement('div'); cx.style.cssText = 'position:absolute;left:50px;top:206px;width:1460px;height:4px;background:var(--alert);transform-origin:0 50%;border-radius:2px'; cx.style.left = (50 + 3 * PITCH + 14) + 'px'; cx.style.width = (36 * PITCH) + 'px'; st.appendChild(cx);
    const code = document.createElement('div'); code.style.cssText = 'position:absolute;left:50px;top:380px;font:500 44px/1.2 var(--mono);color:var(--ink-2);white-space:pre'; code.innerHTML = 'CREATE INDEX live_orders ON orders (restaurant_id, status)\n  <span style="color:var(--acc-edge)">WHERE status IN (placed, cooking, ready)</span>;'; card.appendChild(code);
    const chips = document.createElement('div'); chips.style.cssText = 'position:absolute;left:50px;top:560px;display:flex;gap:22px;flex-wrap:wrap;width:1460px'; chips.innerHTML = `<span class="cc">${K.chip('small', 'acc', 36)}</span><span class="cc">${K.chip('stays in memory', 'acc', 36)}</span><span class="cc">${K.chip('delivered updates skip it', 'acc', 36)}</span>`; card.appendChild(chips);
    const cc = [...chips.querySelectorAll('.cc')], ct = [tSm, tSm + 1.0, tNo];
    S.each(t => {
      cells.forEach(({ c, live, i }) => { const a = P(t, tB + .2 + i * .02, .4, ease.o4), d = live ? 0 : P(t, tPar + .1, .6); c.style.opacity = a * (1 - .85 * d); });
      cx.style.opacity = P(t, tPar + .1, .5); cx.style.transform = `scaleX(${P(t, tPar + .1, .8, ease.io2)})`;
      labs.forEach(([l, live], i) => { l.style.opacity = P(t, tB + .6 + i * .15, .4) * (live ? 1 : 1 - .6 * P(t, tPar, .6)); });
      code.style.opacity = P(t, tPar, .5, ease.o4); code.style.transform = `translateY(${(1 - P(t, tPar, .5)) * 20}px)`;
      cc.forEach((e, i) => { const a = P(t, ct[i], .45, ease.o4); e.style.opacity = a; e.style.display = 'inline-block'; e.style.transform = `translateY(${(1 - a) * 16}px)`; });
    });
  }

  // ============================================================ C: covering index (figure)
  {
    const t1 = C('still points') - .15, t2 = C('You add them') - .1, t3 = C('Then the index alone') - .1;
    const f = S.fig('ix-covering', { in: tCv, out: tD - .3, maxH: 580, cy: 446, od: .5, map: K.stepmap([[tCv + .1, 0, t1 - tCv - .1], [t1, 1, t2 - t1 - .3], [t2, 2, 1.6], [t3, 3, 2.2]]) });
    const add = K.under(S, f);
    add(0, '20 entries = 20 table pages', 'each one points to a table page', 'alert', t1, t2 - .2, 1500, 56);
    add(0, 'INCLUDE (id, status, total_cents)', 'the screen\'s columns ride along in the index', 'acc', t2, t3 - .1, 1600, 50);
    add(0, '0 table reads: index-only scan', 'the index alone answers the query', 'ok', t3, undefined, 1500, 56);
  }

  // ============================================================ D: visibility map
  {
    const t1 = C('the visibility map') - .2, t2 = C('nearly all do') - .3;
    const COLS = 24, ROWS = 9, PX = 58, PY = 56, odd = new Set([21, 22, 23, 45, 47, 70, 71, 93, 117, 141, 143, 165, 189, 190, 212]);
    const html = `<div style="position:absolute;left:50px;top:34px;font:600 50px/1 var(--sans);letter-spacing:-.03em">visibility map · one check per table page</div>
      <div id="g" style="position:absolute;left:50px;top:130px;width:${COLS * PX}px;height:${ROWS * PY}px"></div>
      <div style="position:absolute;left:50px;top:${130 + ROWS * PY + 30}px;display:flex;gap:26px">${K.chip('✓ all rows visible to everyone', 'ok', 32)}${K.chip('recent writes: check the table', 'mute', 32)}</div>`;
    const card = S.mk(html, 'left:180px;top:210px;width:1560px;height:690px', S.main, 'card');
    S.rv(card, tD, { tilt: true, d: .8, out: tipAt - .5, od: .4 });
    const g = card.querySelector('#g'), cells = [];
    for (let i = 0; i < COLS * ROWS; i++) { const c = document.createElement('div'); c.style.cssText = `position:absolute;left:${(i % COLS) * PX}px;top:${Math.floor(i / COLS) * PY}px;width:48px;height:46px;border-radius:9px;display:flex;align-items:center;justify-content:center`; g.appendChild(c); cells.push([c, odd.has(i), (i % COLS) * .03 + Math.floor(i / COLS) * .05]); }
    const tick = K.icon('check', 28, '#17301F', 3.2);
    cells.forEach(([c, o]) => { if (!o) c.innerHTML = tick; });
    S.each(t => cells.forEach(([c, o, d]) => {
      const a = P(t, tD + .3 + d * .3, .4, ease.o4), k = o ? 0 : P(t, t1 + d * 1.2, .4);
      c.style.opacity = a; c.style.background = o ? 'rgba(255,255,255,.1)' : `rgba(117,208,121,${(.12 + .8 * k).toFixed(2)})`; c.style.border = o ? '2px dashed rgba(255,255,255,.3)' : 'none';
      c.firstChild && (c.firstChild.style.opacity = k);
    }));
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Covering for hot reads.<br>Partial for small slices.');
};

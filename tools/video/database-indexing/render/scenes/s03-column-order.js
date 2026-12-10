SCENES['s03-column-order'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  S.chapterHold = 0.9;
  const tipAt = C('In the interview');
  const tB = C('An index on customer id alone') - .15, tC = C('So Uber Eats builds') - .15, tD = C('It is sorted by customer') - .15, tE = C('But column order') - .15, tR = C('So put the equals') - .2;

  // ============================================================ A: what the query asks
  {
    const tW = C('filters on customer id') - .15, tO = C('sorts by time') - .15;
    const html = `<div style="position:absolute;left:60px;top:40px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em">PRIYA'S QUERY</div>
      <div class="q" style="position:absolute;left:60px;top:130px;width:1380px;height:130px;border-radius:24px;display:flex;align-items:center;padding:0 44px;gap:26px;font:600 56px/1 var(--mono)"><span style="color:var(--ink-3)">filter</span><span>WHERE customer_id = 77</span></div>
      <div class="q" style="position:absolute;left:60px;top:300px;width:1380px;height:130px;border-radius:24px;display:flex;align-items:center;padding:0 44px;gap:26px;font:600 56px/1 var(--mono)"><span style="color:var(--ink-3)">sort</span><span>ORDER BY created_at DESC</span></div>
      <div style="position:absolute;left:60px;top:470px;width:1380px;text-align:center;font:500 40px/1.2 var(--sans);color:var(--ink-3)">two columns: one to filter on, one to sort by</div>`;
    const card = S.mk(html, 'left:210px;top:250px;width:1500px;height:560px', S.main, 'card');
    S.rv(card, 1.6, { tilt: true, d: .8, out: tB - .3, od: .5 });
    const qs = [...card.querySelectorAll('.q')], ts = [tW, tO];
    S.each(t => qs.forEach((e, i) => {
      const a = P(t, ts[i] - .2, .45, ease.o4), lit = P(t, ts[i], .3);
      e.style.opacity = a; e.style.transform = `translateX(${(1 - a) * 40}px)`;
      e.style.background = `rgba(201,139,255,${(.05 + .13 * lit).toFixed(3)})`; e.style.boxShadow = `inset 6px 0 0 rgba(201,139,255,${lit.toFixed(2)})`;
    }));
  }

  // ============================================================ B: one column: fetch 140, sort, drop 120
  {
    const tF = C('hundred and forty') - .2, tS = C('still sort') - .15, tX = C('a hundred and twenty') - .2;
    const COLS = 14, ROWS = 10, PX = 56, PY = 56;
    const html = `<div style="position:absolute;left:60px;top:30px;font:600 52px/1.1 var(--sans);letter-spacing:-.03em">index on customer_id alone</div>
      <div id="g" style="position:absolute;left:70px;top:150px;width:${COLS * PX}px;height:${ROWS * PY}px"></div>
      <div id="s1" style="position:absolute;left:960px;top:160px"><div style="font:600 84px/1 var(--mono);letter-spacing:-.03em;color:var(--acc-edge)">fetch 140</div><div style="font:500 34px/1.2 var(--mono);color:var(--ink-3);margin-top:12px">all of her entries</div></div>
      <div id="s2" style="position:absolute;left:960px;top:330px"><div style="font:600 84px/1 var(--mono);letter-spacing:-.03em">sort them</div><div style="font:500 34px/1.2 var(--mono);color:var(--ink-3);margin-top:12px">by created_at, newest first</div></div>
      <div id="s3" style="position:absolute;left:960px;top:500px"><div style="font:600 84px/1 var(--mono);letter-spacing:-.03em;color:var(--alert)">drop 120</div><div style="font:500 34px/1.2 var(--mono);color:var(--ink-3);margin-top:12px">keep only the newest 20</div></div>`;
    const card = S.mk(html, 'left:180px;top:200px;width:1560px;height:740px', S.main, 'card');
    S.rv(card, tB, { tilt: true, d: .8, out: tC - .3, od: .5 });
    const g = card.querySelector('#g'), cells = [];
    for (let i = 0; i < 140; i++) { const c = document.createElement('div'); c.style.cssText = `position:absolute;left:${(i % COLS) * PX}px;top:${Math.floor(i / COLS) * PY}px;width:46px;height:46px;border-radius:10px;background:rgba(201,139,255,.8)`; g.appendChild(c); cells.push(c); }
    const s1 = card.querySelector('#s1'), s2 = card.querySelector('#s2'), s3 = card.querySelector('#s3');
    S.each(t => {
      cells.forEach((c, i) => {
        const a = P(t, tF + (i % COLS) * .012 + Math.floor(i / COLS) * .02, .35, ease.o4);
        const sw = Math.sin(P(t, tS, .8, ease.lin) * Math.PI);                  // a shuffle while sorting
        const keep = i < 20 ? 1 : 1 - P(t, tX + (i - 20) * .003, .4);
        const dropK = i < 20 ? 0 : P(t, tX + (i - 20) * .003, .4);
        c.style.opacity = a * (1 - .78 * dropK);
        c.style.background = i < 20 ? 'rgba(201,139,255,.95)' : `rgba(${Math.round(lerp(201, 255, dropK))},${Math.round(lerp(139, 138, dropK))},${Math.round(lerp(255, 138, dropK))},.9)`;
        c.style.transform = `translate(${(sw * Math.sin(i * 1.7) * 14).toFixed(1)}px,${(sw * Math.cos(i * 2.3) * 14).toFixed(1)}px) scale(${lerp(1, .8, dropK).toFixed(3)})`;
      });
      [[s1, tF], [s2, tS], [s3, tX]].forEach(([e, t0]) => { const a = P(t, t0, .45, ease.o4); e.style.opacity = a; e.style.transform = `translateX(${(1 - a) * 40}px)`; });
    });
  }

  // ============================================================ C: the two-column index
  {
    const t1 = C('customer id then created at') - .1, t2 = C('then created at') - .05;
    const html = `<div style="position:absolute;left:60px;top:36px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em">ONE INDEX, TWO COLUMNS</div>
      <div style="position:absolute;left:60px;top:130px;font:500 46px/1.3 var(--mono);color:var(--ink-2);white-space:pre">CREATE INDEX orders_customer_created
  ON orders (<span id="c1">customer_id</span>, <span id="c2">created_at</span>);</div>
      <div id="k1" style="position:absolute;left:150px;top:380px;display:flex;align-items:center;gap:22px"><span style="font:600 60px/1 var(--mono);color:var(--acc-edge)">1st</span><span style="font:500 42px/1 var(--sans);color:var(--ink-2)">customer_id: sorts the index into blocks</span></div>
      <div id="k2" style="position:absolute;left:150px;top:480px;display:flex;align-items:center;gap:22px"><span style="font:600 60px/1 var(--mono);color:var(--acc-edge)">2nd</span><span style="font:500 42px/1 var(--sans);color:var(--ink-2)">created_at: sorts by time inside each block</span></div>`;
    const card = S.mk(html, 'left:180px;top:240px;width:1560px;height:620px', S.main, 'card');
    S.rv(card, tC, { tilt: true, d: .8, out: tD - .3, od: .5 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      const l1 = P(t, t1, .3), l2 = P(t, t2, .3);
      $('c1').style.color = l1 > .5 ? 'var(--acc-edge)' : 'var(--ink-2)'; $('c2').style.color = l2 > .5 ? 'var(--acc-edge)' : 'var(--ink-2)';
      $('c1').style.background = `rgba(201,139,255,${(.2 * l1).toFixed(2)})`; $('c2').style.background = `rgba(201,139,255,${(.2 * l2).toFixed(2)})`;
      [[$('k1'), t1], [$('k2'), t2]].forEach(([e, t0]) => { const a = P(t, t0, .45, ease.o4); e.style.opacity = a; e.style.transform = `translateX(${(1 - a) * 40}px)`; });
    });
  }

  // ============================================================ D: the figure
  {
    const tJ = C('The database jumps') - .1, tStop = C('stops after twenty') - .3;
    const f = S.fig('ix-composite', { in: tD, out: tE - .25, maxH: 580, cy: 446, od: .5, map: K.stepmap([[tD + .05, 0, tJ - tD - .05], [tJ, 1, tStop - tJ], [tStop, 2, 2.2]]) });
    const add = K.under(S, f);
    add(-420, 'sorted twice', 'by customer, then by time', 'mute', tD + .3, tJ - .2, 640, 52);
    add(0, '1 jump', 'to the end of her block', 'acc', tJ, tStop, 600);
    add(0, '20 steps', 'read backwards, then stop', 'ok', tStop, undefined, 640);
  }

  // ============================================================ E: what it serves, what it cannot
  {
    const tSince = C('This one cannot find') - .2, tSpread = C('spread through') - .1;
    const NC = 7, NR = 8, PX = 66, PY = 38, W = NC * PX;
    const diagram = (id, x) => `<div id="${id}" style="position:absolute;left:${x}px;top:260px;width:${W}px;height:${NR * PY + 50}px"></div>`;
    const html = `<div id="hl" style="position:absolute;left:60px;top:34px;font:600 54px/1.1 var(--sans);letter-spacing:-.03em">her latest 20</div>
      <div id="hr" style="position:absolute;left:830px;top:34px;font:600 54px/1.1 var(--sans);letter-spacing:-.03em">every order since 7 pm</div>
      <div id="ql" style="position:absolute;left:60px;top:112px;font:500 30px/1.35 var(--mono);color:var(--ink-3);width:700px">customer_id = 77<br>ORDER BY created_at DESC LIMIT 20</div>
      <div id="qr" style="position:absolute;left:830px;top:112px;font:500 30px/1.35 var(--mono);color:var(--ink-3);width:700px">created_at ≥ 7 pm today</div>
      ${diagram('dl', 80)}${diagram('dr', 850)}
      <div id="vl" style="position:absolute;left:60px;top:640px;display:flex;align-items:center;gap:16px;font:600 46px/1.1 var(--sans);color:var(--ok)">${K.icon('check', 52, 'var(--ok)', 2.8)}one jump, 20 steps</div>
      <div id="vr" style="position:absolute;left:830px;top:640px;display:flex;align-items:center;gap:16px;font:600 46px/1.1 var(--sans);color:var(--alert)">${K.icon('cross', 52, 'var(--alert)', 2.8)}spread through every block</div>
      <div style="position:absolute;left:770px;top:90px;width:2px;height:600px;background:rgba(255,255,255,.1)"></div>`;
    const card = S.mk(html, 'left:150px;top:190px;width:1620px;height:730px', S.main, 'card');
    S.rv(card, tE, { tilt: true, d: .8, out: tR - .3, od: .5 });
    const $ = id => card.querySelector('#' + id);
    const build = id => { const d = $(id), cs = [];
      for (let c = 0; c < NC; c++) { const lab = document.createElement('div'); lab.style.cssText = `position:absolute;left:${c * PX}px;top:${NR * PY + 6}px;width:${PX - 8}px;text-align:center;font:500 28px/1 var(--mono);color:${c === 2 ? 'var(--acc-edge)' : 'var(--ink-3)'}`; lab.textContent = 75 + c; d.appendChild(lab);
        for (let r = 0; r < NR; r++) { const e = document.createElement('div'); e.style.cssText = `position:absolute;left:${c * PX}px;top:${r * PY}px;width:${PX - 8}px;height:${PY - 8}px;border-radius:7px;background:rgba(255,255,255,.14)`; d.appendChild(e); cs.push({ e, c, r }); } }
      return cs; };
    const L = build('dl'), R = build('dr');
    const dl = $('dl'), dr = $('dr'), vl = $('vl'), vr = $('vr'), hr = $('hr'), qr = $('qr'), hl = $('hl'), ql = $('ql');
    S.each(t => {
      const a = P(t, tE + .1, .5, ease.o4); [hl, ql, dl].forEach(e => { e.style.opacity = a; });
      const b = P(t, tSince, .5, ease.o4); [hr, qr, dr].forEach(e => { e.style.opacity = b; });
      vl.style.opacity = P(t, tE + 1.8, .45); vl.style.transform = `translateY(${(1 - P(t, tE + 1.8, .45)) * 16}px)`;
      vr.style.opacity = P(t, tSpread + .3, .45); vr.style.transform = `translateY(${(1 - P(t, tSpread + .3, .45)) * 16}px)`;
      L.forEach(({ e, c, r }) => { const on = c === 2 && r >= 3 ? P(t, tE + .8 + (7 - r) * .12, .35) : 0; e.style.background = on ? `rgba(117,208,121,${(.14 + .8 * on).toFixed(2)})` : 'rgba(255,255,255,.14)'; });
      R.forEach(({ e, c, r }) => { const on = r >= 6 ? P(t, tSpread + c * .1 + (7 - r) * .05, .35) : 0; e.style.background = on ? `rgba(255,138,138,${(.14 + .8 * on).toFixed(2)})` : 'rgba(255,255,255,.14)'; });
    });
  }

  // ============================================================ F: the rule
  {
    const t1 = C('put the equals') - .15, t2 = C('and the sort or range') - .1;
    const html = `<div id="b1" style="position:absolute;left:60px;top:80px;width:600px;height:360px;border-radius:30px;background:rgba(201,139,255,.14);border:2px solid var(--acc);padding:44px"><div style="font:600 140px/1 var(--mono);color:var(--acc-edge)">=</div><div style="font:600 56px/1.1 var(--sans);margin-top:18px">equals columns</div><div style="font:500 40px/1.2 var(--mono);color:var(--ink-2);margin-top:14px">customer_id</div></div>
      <div id="ar" style="position:absolute;left:690px;top:210px;font:600 110px/1 var(--mono);color:var(--ink-3)">→</div>
      <div id="b2" style="position:absolute;left:840px;top:80px;width:600px;height:360px;border-radius:30px;background:var(--sunken);border:2px solid rgba(255,255,255,.3);padding:44px"><div style="font:600 140px/1 var(--mono);color:#fff">↓</div><div style="font:600 56px/1.1 var(--sans);margin-top:18px">sort or range</div><div style="font:500 40px/1.2 var(--mono);color:var(--ink-2);margin-top:14px">created_at</div></div>
      <div id="f1" style="position:absolute;left:60px;top:80px;width:600px;text-align:center;top:470px;font:600 52px/1 var(--sans);color:var(--acc-edge)">first</div>
      <div id="f2" style="position:absolute;left:840px;width:600px;text-align:center;top:470px;font:600 52px/1 var(--sans)">last</div>`;
    const card = S.mk(html, 'left:210px;top:260px;width:1500px;height:600px', S.main, 'card');
    S.rv(card, tR, { tilt: true, d: .7, out: tipAt - .5, od: .4 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => [[$('b1'), t1], [$('f1'), t1], [$('ar'), t1 + .3], [$('b2'), t2], [$('f2'), t2]].forEach(([e, t0]) => { const a = P(t, t0, .45, ease.o4); e.style.opacity = a; e.style.transform = `translateY(${(1 - a) * 24}px)`; }));
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Equality first.<br>Range or sort last.');
};

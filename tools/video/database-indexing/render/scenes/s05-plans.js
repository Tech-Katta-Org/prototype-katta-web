SCENES['s05-plans'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  S.chapterHold = 0.9;
  const tipAt = C('In the interview');
  const tB = C('To see its choice') - .15, tC = C('Plans to know') - .15, tD = C('What decides is') - .2, tE = C('An index also goes unused') - .15;
  const mono = (sz, col = 'var(--ink-2)') => `font:500 ${sz}px/1.4 var(--mono);color:${col};white-space:pre`;

  // ============================================================ A: query -> planner -> cheapest way
  {
    const tQ = C('A query names') - .1, tEst = C('estimates the cost') - .2, tPick = C('picks the cheapest') - .2;
    const plans = [['way 1', 560, 0], ['way 2', 330, 1], ['way 3', 450, 0]];
    let html = `<div id="q" style="position:absolute;left:50px;top:210px;width:380px;height:190px;border-radius:24px;border:2px solid rgba(255,255,255,.3);background:var(--sunken);padding:34px 30px"><div style="font:600 36px/1.2 var(--mono)">SELECT …</div><div style="font:500 32px/1.3 var(--mono);color:var(--ink-3);margin-top:10px">columns, never indexes</div></div>
      <div id="pl" style="position:absolute;left:500px;top:190px;width:260px;height:230px;border-radius:30px;background:rgba(201,139,255,.16);border:2px solid var(--acc);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:var(--acc-edge)">${K.icon('scale', 84, 'currentColor', 1.8)}<div style="font:600 42px/1 var(--sans);color:#fff">planner</div></div>
      <div id="ar1" style="position:absolute;left:432px;top:276px;font:600 60px/1 var(--mono);color:var(--ink-3)">→</div><div id="ar2" style="position:absolute;left:770px;top:276px;font:600 60px/1 var(--mono);color:var(--ink-3)">→</div>
      <div id="cost" style="position:absolute;left:850px;top:60px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">ESTIMATED COST</div>`;
    plans.forEach((p, i) => html += `<div class="pw" style="position:absolute;left:850px;top:${120 + i * 150}px;width:660px;height:120px"><div style="font:600 40px/1 var(--sans);margin-bottom:14px">${p[0]}</div><div class="bar" style="height:36px;width:${p[1]}px;border-radius:10px;background:rgba(255,255,255,.3);transform-origin:0 50%"></div></div>`);
    html += `<div id="pk" style="position:absolute;left:850px;top:580px">${K.chip('cheapest: this one runs', 'acc', 38)}</div>`;
    const card = S.mk(html, 'left:180px;top:200px;width:1560px;height:680px', S.main, 'card');
    S.rv(card, 1.6, { tilt: true, d: .8, out: tB - .3, od: .5 });
    const $ = id => card.querySelector('#' + id), pw = [...card.querySelectorAll('.pw')], bars = [...card.querySelectorAll('.bar')];
    S.each(t => {
      const q = P(t, tQ, .5, ease.o4); $('q').style.opacity = q; $('q').style.transform = `translateX(${(1 - q) * -40}px)`;
      const p = P(t, tQ + .5, .5, ease.o4); $('pl').style.opacity = p; $('ar1').style.opacity = p; $('ar2').style.opacity = P(t, tEst - .2, .4); $('cost').style.opacity = P(t, tEst, .4);
      $('pl').style.boxShadow = `0 0 ${(40 * P(t, tEst, .5) * (.6 + .4 * Math.sin(t * 5))).toFixed(0)}px rgba(201,139,255,.45)`;
      pw.forEach((e, i) => { const a = P(t, tEst + i * .25, .4, ease.o4), g = P(t, tEst + .2 + i * .25, .8, ease.o3), pk = P(t, tPick, .5); e.style.opacity = a * (plans[i][2] ? 1 : 1 - .6 * pk); bars[i].style.transform = `scaleX(${g})`; bars[i].style.background = plans[i][2] ? `rgba(201,139,255,${(.35 + .6 * pk).toFixed(2)})` : 'rgba(255,255,255,.3)'; });
      $('pk').style.opacity = P(t, tPick, .45); $('pk').style.transform = `translateY(${(1 - P(t, tPick, .45)) * 14}px)`;
    });
  }

  // ============================================================ B: EXPLAIN
  {
    const tP = C('To see its choice') + 1.2, tA = C('EXPLAIN ANALYZE also') - .1;
    const html = `<div style="position:absolute;left:50px;top:36px;${mono(40)}"><span id="ex" style="color:var(--acc-edge);font-weight:600">EXPLAIN</span><span id="an" style="color:var(--acc-edge);font-weight:600"> ANALYZE</span> SELECT id, status, total_cents, created_at
FROM orders WHERE customer_id = 77
ORDER BY created_at DESC LIMIT 20;</div>
      <div id="plan" style="position:absolute;left:50px;top:270px;width:1440px;height:260px;border-radius:22px;background:var(--sunken);padding:30px 36px;${mono(38)}">Limit
  -> <span id="hot">Index Only Scan Backward</span> using orders_customer_created
       Index Cond: (customer_id = 77)</div>
      <div id="run" style="position:absolute;left:50px;top:580px">${K.chip('ANALYZE also runs the query and times it', 'acc', 36)}</div>`;
    const card = S.mk(html, 'left:210px;top:230px;width:1500px;height:660px', S.main, 'card');
    S.rv(card, tB, { tilt: true, d: .8, out: tC - .3, od: .5 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      const a = P(t, tP, .5, ease.o4); $('plan').style.opacity = a; $('plan').style.transform = `translateY(${(1 - a) * 24}px)`;
      const h = P(t, tP + .5, .4); $('hot').style.color = h > .5 ? 'var(--acc-edge)' : 'var(--ink-2)'; $('hot').style.background = `rgba(201,139,255,${(.22 * h).toFixed(2)})`; $('hot').style.fontWeight = 600;
      const an = P(t, tA, .35); $('an').style.opacity = an; $('an').style.display = 'inline-block'; $('an').style.maxWidth = (an * 260) + 'px'; $('an').style.overflow = 'hidden'; $('an').style.verticalAlign = 'bottom';
      $('run').style.opacity = P(t, tA + .2, .45); $('run').style.transform = `translateY(${(1 - P(t, tA + .2, .45)) * 14}px)`;
    });
  }

  // ============================================================ C: four plans
  {
    const P4 = [['Sequential scan', 'read every page', C('sequential scan') - .15], ['Index scan', 'follow the index, then the table', C('index scan') - .15], ['Index-only scan', 'the index alone answers', C('index-only scan') - .15], ['Bitmap scan', 'sort the locations, read each page once', C('bitmap scan') - .15]];
    const html = P4.map((p, i) => `<div class="pc" style="position:absolute;left:${50 + (i % 2) * 730}px;top:${50 + Math.floor(i / 2) * 290}px;width:700px;height:260px;border-radius:28px;background:var(--sunken);padding:44px 44px"><div style="font:600 54px/1.1 var(--sans);letter-spacing:-.03em">${p[0]}</div><div style="font:500 36px/1.3 var(--mono);color:var(--ink-3);margin-top:20px">${p[1]}</div></div>`).join('');
    const card = S.mk(html, 'left:180px;top:240px;width:1560px;height:640px', S.main, 'card');
    S.rv(card, tC, { tilt: true, d: .7, out: tD - .3, od: .5 });
    const pc = [...card.querySelectorAll('.pc')];
    S.each(t => pc.forEach((e, i) => { const t0 = P4[i][2], nx = i < 3 ? P4[i + 1][2] : 1e9, a = P(t, t0, .4, ease.o4), lit = P(t, t0, .3) * (1 - .6 * P(t, nx, .4)); e.style.opacity = lerp(.35, 1, a) * lerp(.7, 1, lit); e.style.transform = `translateY(${(1 - a) * 20}px)`; e.style.boxShadow = `inset 0 0 0 2px rgba(201,139,255,${(.75 * lit).toFixed(2)})`; e.firstChild.style.color = lit > .5 ? 'var(--acc-edge)' : '#fff'; }));
  }

  // ============================================================ D: selectivity (figure)
  {
    const t1 = C('the share of the table') - .15, tCook = C('Orders cooking right now') - .1, tDel = C('Orders delivered are') - .1;
    const f = S.fig('ix-plan', { in: tD, out: tE - .3, maxH: 580, cy: 446, od: .5, map: K.stepmap([[tD + .05, 0, t1 - tD - .05], [t1, 1, 1.4], [t1 + 1.5, 2, tCook - t1 - 1.6], [tCook, 3, 2.4]]) });
    const add = K.under(S, f);
    add(0, 'selectivity', 'the share of the table a query returns', 'acc', tD + .2, tCook - .15, 1400, 60);
    add(-440, 'cooking now', 'tens of thousands of 400,000,000 rows → index', 'ok', tCook, undefined, 820, 52);
    add(440, 'delivered', 'nearly all the rows → read the table, rightly', 'mute', tDel, undefined, 820, 52);
  }

  // ============================================================ E: why an index goes unused
  {
    const R = [['too much of the table', 'delivered: nearly every row', C('An index also goes unused'), 'alert'], ['skips the first column', 'WHERE created_at ≥ 7 pm', C('skips its first column') - .1, 'alert'], ['wraps the column in a function', 'WHERE date(created_at) = today', C('wraps the column') - .1, 'alert'], ['stale statistics', 'ANALYZE refreshes them', C('stale statistics') - .1, 'ok']];
    const html = R.map((r, i) => `<div class="rr" style="position:absolute;left:44px;right:44px;top:${44 + i * 136}px;height:116px;border-radius:22px;background:var(--sunken);display:flex;align-items:center;gap:30px;padding:0 36px"><span style="display:flex">${K.icon(i === 3 ? 'check' : 'cross', 52, i === 3 ? 'var(--ok)' : 'var(--alert)', 2.8)}</span><span style="font:600 46px/1.1 var(--sans);letter-spacing:-.02em;width:640px">${r[0]}</span><span style="font:500 36px/1.2 var(--mono);color:${i === 3 ? 'var(--ok)' : 'var(--ink-3)'};white-space:nowrap">${r[1]}</span></div>`).join('');
    const card = S.mk(html, 'left:210px;top:240px;width:1500px;height:600px', S.main, 'card');
    S.rv(card, tE, { tilt: true, d: .7, out: tipAt - .5, od: .4 });
    const rr = [...card.querySelectorAll('.rr')];
    S.each(t => rr.forEach((e, i) => { const a = P(t, R[i][2], .45, ease.o4); e.style.opacity = a; e.style.transform = `translateX(${(1 - a) * 40}px)`; }));
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Check the plan.<br>Never assume.');
};

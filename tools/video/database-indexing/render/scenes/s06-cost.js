SCENES['s06-cost'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  S.chapterHold = 0.9;
  const tipAt = C('In the interview');
  const tF = C('Priya places order') - .2, tG = C('The customer id and created at index') - .15, tW = C('And adding one is work') - .15, tL = C('So keep only') - .15;

  // ============================================================ A: an index is a copy
  {
    const html = `<div style="position:absolute;left:0;right:0;top:130px;text-align:center;font:600 120px/1 var(--sans);letter-spacing:-.045em">An index is a copy</div>
      <div id="s" style="position:absolute;left:0;right:0;top:300px;text-align:center;font:500 60px/1 var(--sans);color:var(--ink-2)">so every write <span style="color:var(--acc-edge)">pays for it</span></div>
      <div id="c1" style="position:absolute;left:380px;top:430px;width:300px;height:110px;border-radius:22px;border:2px solid rgba(255,255,255,.3);display:flex;align-items:center;justify-content:center;font:600 42px/1 var(--sans)">table</div>
      <div id="c2" style="position:absolute;left:870px;top:430px;width:300px;height:110px;border-radius:22px;border:2px solid var(--acc);background:rgba(201,139,255,.16);display:flex;align-items:center;justify-content:center;font:600 42px/1 var(--sans);color:var(--acc-edge)">index (copy)</div>
      <div id="c3" style="position:absolute;left:1180px;top:430px;width:300px;height:110px;border-radius:22px;border:2px solid var(--acc);background:rgba(201,139,255,.16);display:flex;align-items:center;justify-content:center;font:600 42px/1 var(--sans);color:var(--acc-edge)">index (copy)</div>
      <div style="position:absolute;left:690px;top:440px;font:600 60px/1 var(--mono);color:var(--ink-3)">+</div>`;
    const card = S.mk(html, 'left:180px;top:240px;width:1560px;height:640px', S.main, 'card');
    S.rv(card, 1.6, { tilt: true, d: .8, out: tF - .3, od: .4 });
    const $ = id => card.querySelector('#' + id), s = $('s'), cs = ['c1', 'c2', 'c3'].map($);
    S.each(t => { s.style.opacity = P(t, C('so every write') - .2, .5); cs.forEach((e, i) => { const a = P(t, C('is a copy') + .1 + i * .3, .45, ease.o4); e.style.opacity = a; e.style.transform = `translateY(${(1 - a) * 20}px)`; }); });
  }

  // ============================================================ B: one insert, four writes
  {
    const t1 = C('the primary key') - .1, t2 = C('customer id and created at') - .1, t3 = C('restaurant id and status') - .1, tFour = C('One insert becomes') - .1, tV = C('Virginia takes') - .1, tH = C('At thousands of') - .1;
    const f = S.fig('ix-cost', { in: tF, out: tG - .3, maxH: 580, cy: 446, od: .5, map: K.stepmap([[tF + .1, 0, t1 - tF - .1], [t1, 1, t2 - t1], [t2, 2, t3 - t2], [t3, 3, tFour - t3 + 1.0]]) });
    const add = K.under(S, f);
    add(-420, '1 write', 'the row itself', 'mute', tF + .1, t1, 700);
    add(-420, '2 writes', '+ the primary key index', 'mute', t1, t2, 700);
    add(-420, '3 writes', '+ the (customer_id, created_at) index', 'mute', t2, t3, 700);
    add(-420, '4 writes', '+ the (restaurant_id, status) index', 'alert', t3, tFour, 700);
    add(-420, '1 insert = 4 writes', 'every index is one more write', 'alert', tFour, undefined, 800, 58);
    add(520, '≈ 12 orders / s', 'Virginia: an easy load', 'mute', tV, tH, 640, 50);
    add(520, '8 indexes: 9 writes', 'thousands of writes a second hurt', 'alert', tH, undefined, 760, 50);
  }

  // ============================================================ C: index vs table size
  {
    const tT = C('next to a table') - .1, tM = tT + 1.2;
    const html = `<div style="position:absolute;left:50px;top:34px;font:600 50px/1 var(--sans);letter-spacing:-.03em">the index takes room too</div>
      <div id="mem" style="position:absolute;left:44px;top:140px;width:1050px;height:420px;border-radius:26px;border:3px dashed var(--acc)"></div>
      <div id="ml" style="position:absolute;left:1130px;top:170px;width:380px;font:600 44px/1.2 var(--sans);color:var(--acc-edge)">memory<div style="font:500 32px/1.3 var(--mono);color:var(--ink-3);margin-top:12px">the index and the table compete to fit in it</div></div>
      <div id="bt" style="position:absolute;left:80px;top:190px;width:1000px;height:130px;border-radius:20px;background:rgba(255,255,255,.18);display:flex;align-items:center;padding:0 24px;font:600 40px/1 var(--mono);transform-origin:0 50%;overflow:hidden;white-space:nowrap">table ≈ 30 GB</div>
      <div id="bi" style="position:absolute;left:80px;top:370px;width:400px;height:130px;border-radius:20px;background:rgba(201,139,255,.8);color:#17101F;display:flex;align-items:center;padding:0 24px;font:600 40px/1 var(--mono);transform-origin:0 50%;overflow:hidden;white-space:nowrap">index ≈ 12 GB</div>
      <div id="ix" style="position:absolute;left:44px;top:600px;font:500 40px/1.3 var(--sans);color:var(--ink-2)">the (customer_id, created_at) index alone is about 12 GB</div>`;
    const card = S.mk(html, 'left:180px;top:210px;width:1560px;height:680px', S.main, 'card');
    S.rv(card, tG, { tilt: true, d: .8, out: tW - .3, od: .5 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      const i = P(t, tG + .1, .7, ease.o3), b = P(t, tT, .8, ease.o3), m = P(t, tM, .6);
      $('bi').style.transform = `scaleX(${i})`; $('bi').style.opacity = i > 0.02 ? 1 : 0; $('bt').style.transform = `scaleX(${b})`; $('bt').style.opacity = b > .02 ? 1 : 0;
      $('mem').style.opacity = m; $('ml').style.opacity = m; $('ix').style.opacity = P(t, tG + .9, .5);
      $('mem').style.boxShadow = `0 0 ${(30 * m * (.6 + .4 * Math.sin(t * 3))).toFixed(0)}px rgba(201,139,255,.35)`;
    });
  }

  // ============================================================ D: building one
  {
    const tCo = C('CREATE INDEX CONCURRENTLY') - .15;
    const html = `<div id="r1" style="position:absolute;left:44px;right:44px;top:70px;height:190px;border-radius:26px;background:var(--sunken);display:flex;align-items:center;gap:34px;padding:0 44px"><span style="display:flex">${K.icon('cross', 66, 'var(--alert)', 2.8)}</span><span style="font:600 54px/1.1 var(--mono);width:560px;white-space:nowrap">CREATE INDEX</span><span style="font:500 44px/1.2 var(--sans);color:var(--alert)">blocks writes while it builds</span></div>
      <div id="r2" style="position:absolute;left:44px;right:44px;top:310px;height:240px;border-radius:26px;background:var(--sunken);display:flex;align-items:center;gap:34px;padding:0 44px"><span style="display:flex">${K.icon('check', 66, 'var(--ok)', 2.8)}</span><span style="font:600 50px/1.15 var(--mono);width:660px">CREATE INDEX CONCURRENTLY</span><span style="font:500 44px/1.2 var(--sans);color:var(--ok)">no blocking, but takes longer</span></div>`;
    const card = S.mk(html, 'left:210px;top:240px;width:1500px;height:620px', S.main, 'card');
    S.rv(card, tW, { tilt: true, d: .7, out: tL - .3, od: .5 });
    const r1 = card.querySelector('#r1'), r2 = card.querySelector('#r2');
    S.each(t => [[r1, tW + .1], [r2, tCo]].forEach(([e, t0]) => { const a = P(t, t0, .45, ease.o4); e.style.opacity = a; e.style.transform = `translateX(${(1 - a) * 40}px)`; }));
  }

  // ============================================================ E: unused indexes
  {
    const tCnt = C('counts scans per index') - .2, tUn = C('an unused one') - .2;
    const R = [['orders_pkey', 1], ['orders_customer_created', .85], ['orders_restaurant_status', .55], ['orders_old_status_idx', 0]];
    const html = `<div style="position:absolute;left:50px;top:34px;font:600 50px/1 var(--sans);letter-spacing:-.03em">scans per index</div>` + R.map((r, i) => `<div class="ir" style="position:absolute;left:44px;right:44px;top:${130 + i * 120}px;height:100px;border-radius:20px;background:var(--sunken);display:flex;align-items:center;gap:30px;padding:0 34px"><span class="nm" style="font:600 36px/1 var(--mono);width:640px;white-space:nowrap">${r[0]}</span><span style="flex:1;height:26px;border-radius:13px;background:rgba(255,255,255,.08);position:relative"><span class="bb" style="position:absolute;left:0;top:0;height:100%;width:${r[1] * 100}%;border-radius:13px;background:var(--acc);transform-origin:0 50%"></span></span><span class="sc" style="font:500 34px/1 var(--mono);color:var(--ink-3);width:180px;text-align:right;white-space:nowrap">${r[1] ? 'many scans' : '0 scans'}</span></div>`).join('') + `<div id="dr" style="position:absolute;left:50px;top:640px">${K.chip('unused: drop it, writes get cheaper', 'ok', 40)}</div>`;
    const card = S.mk(html, 'left:210px;top:210px;width:1500px;height:700px', S.main, 'card');
    S.rv(card, tL, { tilt: true, d: .7, out: tipAt - .5, od: .4 });
    const ir = [...card.querySelectorAll('.ir')], bb = [...card.querySelectorAll('.bb')], nm = [...card.querySelectorAll('.nm')], sc = [...card.querySelectorAll('.sc')];
    S.each(t => {
      ir.forEach((e, i) => { const a = P(t, tL + .1 + i * .12, .45, ease.o4), g = P(t, tCnt + i * .15, .8, ease.o3), u = i === 3 ? P(t, tUn, .5) : 0; e.style.opacity = a * (1 - .45 * u); e.style.transform = `translateX(${(1 - a) * 40}px)`; bb[i].style.transform = `scaleX(${g})`; e.style.boxShadow = `inset 0 0 0 2px rgba(255,138,138,${(.8 * u).toFixed(2)})`; nm[i].style.textDecoration = u > .5 ? 'line-through' : 'none'; if (i === 3) sc[i].style.color = u > .5 ? 'var(--alert)' : 'var(--ink-3)'; });
      const d = P(t, tUn + .4, .45, ease.o4); card.querySelector('#dr').style.opacity = d; card.querySelector('#dr').style.transform = `translateY(${(1 - d) * 14}px)`;
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Count the writes<br>each index adds.');
};

SCENES['s04-database'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tB = C('My orders query') - .5, tC = C('The processor runs') - .35, tD = C('Uber Eats needs') - .3, tE = C('Then measure') - .2;
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const rise = (el, a, d = .5, dy = 18) => { const k = P(S.t, a, d, ease.o4); el.style.opacity = k; el.style.transform = `translateY(${((1 - k) * dy).toFixed(1)}px)`; return k; };

  // ============================================================ A: the question, and no published number
  {
    const html = `<div style="position:absolute;left:0;right:0;top:40px;text-align:center">${K.chip('one PostgreSQL primary', 'acc', 44, 'padding:12px 36px')}</div>
      <div id="q" style="position:absolute;left:0;right:0;top:170px;text-align:center;font:600 190px/1 var(--mono);letter-spacing:-.05em;white-space:nowrap"><span id="qm" style="color:var(--acc-edge)">?</span> a second</div>
      <div id="no" style="position:absolute;left:0;right:0;top:420px;text-align:center"><span style="position:relative;display:inline-block;font:500 50px/1.1 var(--sans);color:var(--ink-2)">a published number<span id="st" style="position:absolute;left:-8px;top:52%;height:5px;width:0;border-radius:3px;background:var(--alert)"></span></span></div>
      <div id="pt" style="position:absolute;left:0;right:0;top:520px;display:flex;justify-content:center;gap:22px"></div>`;
    const card = S.mk(html, 'left:180px;top:240px;width:1560px;height:660px', S.main, 'card');
    S.rv(card, 2.0, { tilt: true, d: .8, out: tB - .3, od: .4 });
    const $ = id => card.querySelector('#' + id), pt = $('pt');
    ['page reads', 'memory', 'SSD'].forEach(x => { pt.insertAdjacentHTML('beforeend', K.chip(x, 'mute', 40)); });
    const chips = [...pt.children], tNo = C('Nobody publishes') - .1, tPts = C('reason from') - .15;
    S.each(t => {
      rise($('no'), tNo, .5); $('st').style.width = (460 * P(t, C('queries a second') - .1, .5, ease.io2)) + 'px';
      $('qm').style.transform = `scale(${1 + .06 * Math.sin(t * 3)})`; $('qm').style.display = 'inline-block';
      chips.forEach((c, i) => { const k = P(t, tPts + i * .3, .45, ease.o4); c.style.opacity = k; c.style.transform = `translateY(${(1 - k) * 16}px)`; });
    });
  }

  // ============================================================ B: four page reads
  {
    const t3 = C('Three come') - .15, t1 = C('One comes from') - .15, tSets = C('so the disk sets') - .2;
    const pg = (i, kind) => `<div class="pg" style="position:absolute;left:${40 + i * 372}px;top:80px;width:340px;height:210px;border-radius:26px;background:${kind === 'ssd' ? 'rgba(201,139,255,.14)' : 'var(--sunken)'};border:3px solid ${kind === 'ssd' ? 'var(--acc)' : 'rgba(255,255,255,.28)'};padding:26px 28px;transform-origin:50% 50%">
        <div style="font:500 30px/1 var(--mono);color:var(--ink-3)">page read ${i + 1}</div>
        <div style="font:600 64px/1 var(--sans);letter-spacing:-.03em;margin-top:30px;color:${kind === 'ssd' ? 'var(--acc-edge)' : '#fff'}">${kind === 'ssd' ? 'SSD' : 'memory'}</div></div>`;
    const html = `<div style="position:absolute;left:40px;top:20px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">PRIYA'S MY ORDERS QUERY</div>
      ${pg(0, 'mem')}${pg(1, 'mem')}${pg(2, 'mem')}${pg(3, 'ssd')}
      <div id="n1" style="position:absolute;left:40px;top:318px;width:1080px"><span style="font:600 70px/1 var(--mono);letter-spacing:-.04em">3 × 100 ns</span><span style="font:600 70px/1 var(--mono);color:var(--ink-3);margin:0 22px">=</span><span style="font:600 70px/1 var(--mono);letter-spacing:-.04em">0.3 µs</span></div>
      <div id="n2" style="position:absolute;left:1150px;top:318px;width:380px"><span style="font:600 70px/1 var(--mono);letter-spacing:-.04em;color:var(--acc-edge);white-space:nowrap">≈ 0.1 ms</span></div>
      <div id="r1" style="position:absolute;left:40px;top:470px;width:330px;font:600 36px/1.1 var(--sans)">3 from memory</div>
      <div id="b1" style="position:absolute;left:360px;top:462px;width:8px;height:52px;border-radius:5px;background:#fff;transform-origin:0 50%"></div>
      <div id="r2" style="position:absolute;left:40px;top:560px;width:330px;font:600 36px/1.1 var(--sans)">1 from the SSD</div>
      <div id="b2" style="position:absolute;left:360px;top:552px;width:1160px;height:52px;border-radius:12px;background:var(--acc);transform-origin:0 50%"></div>
      <div id="sc" style="position:absolute;left:360px;top:620px;font:500 28px/1 var(--mono);color:var(--ink-3)">to scale: 333 times longer</div>
      <div id="ds" style="position:absolute;left:40px;top:664px;font:600 54px/1 var(--sans);letter-spacing:-.03em;color:var(--acc-edge)">the disk sets the time</div>`;
    const card = S.mk(html, 'left:180px;top:170px;width:1560px;height:760px', S.main, 'card');
    S.rv(card, tB, { tilt: true, d: .8, out: tC - .3, od: .4 });
    const $ = id => card.querySelector('#' + id), pgs = [...card.querySelectorAll('.pg')];
    S.each(t => {
      pgs.forEach((p, i) => {
        const a = i < 3 ? t3 + .1 + i * .28 : t1;
        const k = P(t, a, .5, ease.o4), sw = i === 3 ? P(t, tSets, .6, ease.io2) : 0;
        p.style.opacity = i < 3 ? lerp(.001, 1, k) * lerp(1, .6, P(t, t1, .5)) : k;
        p.style.transform = `translateY(${((1 - k) * 36).toFixed(1)}px) scale(${(1 + .08 * sw).toFixed(3)})`;
        if (i === 3) p.style.boxShadow = `0 0 ${(44 * sw * (.6 + .4 * Math.sin(t * 4))).toFixed(0)}px rgba(201,139,255,.55)`;
      });
      // the four boxes are all present from the start of the sentence, dimly
      pgs.forEach((p, i) => { const pre = P(t, C('four page reads') - .3 + i * .15, .45, ease.o4); if (P(t, i < 3 ? t3 + .1 + i * .28 : t1, .5) < .01) { p.style.opacity = .4 * pre; p.style.transform = `translateY(${((1 - pre) * 30).toFixed(1)}px)`; } });
      rise($('n1'), t3 + .9, .5); rise($('n2'), t1 + .7, .5);
      rise($('r1'), t3 + 1.6, .4); $('b1').style.opacity = P(t, t3 + 1.6, .3); $('b1').style.transform = `scaleX(${P(t, t3 + 1.6, .4)})`;
      rise($('r2'), t1 + 1.3, .4); $('b2').style.opacity = P(t, t1 + 1.3, .3); $('b2').style.transform = `scaleX(${P(t, t1 + 1.3, 1.0, ease.o3)})`;
      rise($('sc'), t1 + 2.0, .4); rise($('ds'), tSets, .5);
    });
  }

  // ============================================================ C: from a read to a rate
  {
    const tA = C('AWS once') - .2, tP = C('Our planning') - .15;
    const BW = 1100, X0 = 360;
    const html = `<div style="position:absolute;left:40px;top:20px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">READS A SECOND, TO SCALE</div>
      <div id="cp" style="position:absolute;left:40px;top:104px">${K.chip('the processor runs out first', 'acc', 38, 'padding:10px 28px')}</div>
      <div id="l1" style="position:absolute;left:40px;top:216px;width:320px;font:600 38px/1.1 var(--sans)">one SSD</div>
      <div id="b1" style="position:absolute;left:${X0}px;top:208px;width:${BW}px;height:66px;border-radius:14px;background:rgba(255,255,255,.26);transform-origin:0 50%"></div>
      <div id="v1" style="position:absolute;left:${X0}px;top:208px;width:${BW}px;height:66px;display:flex;align-items:center;justify-content:flex-end;padding-right:24px;font:600 40px/1 var(--mono)"><span id="v1t">0</span></div>
      <div id="l2" style="position:absolute;left:40px;top:336px;width:320px;font:600 38px/1.1 var(--sans)">AWS Aurora<div style="font:500 28px/1.2 var(--mono);color:var(--ink-3);margin-top:6px">2019 test</div></div>
      <div id="b2" style="position:absolute;left:${X0}px;top:328px;width:${BW * .6}px;height:66px;border-radius:14px;border:3px dashed rgba(255,255,255,.55);transform-origin:0 50%"></div>
      <div id="v2" style="position:absolute;left:${X0}px;top:328px;width:${BW * .6}px;height:66px;display:flex;align-items:center;justify-content:flex-end;padding-right:24px;font:600 40px/1 var(--mono)"><span id="v2t">0</span></div>
      <div id="l3" style="position:absolute;left:40px;top:470px;width:320px;font:600 38px/1.1 var(--sans)">our planning figure</div>
      <div id="b3" style="position:absolute;left:${X0 + BW * .01}px;top:462px;width:${BW * .09}px;height:66px;border-radius:14px;background:var(--acc);transform-origin:0 50%;box-shadow:0 0 36px rgba(201,139,255,.5)"></div>
      <div id="v3" style="position:absolute;left:${X0 + BW * .1 + 30}px;top:456px;height:78px;display:flex;align-items:center;font:600 52px/1 var(--mono);letter-spacing:-.03em;color:var(--acc-edge);white-space:nowrap">tens of thousands</div>
      <div id="t3" style="position:absolute;left:${X0}px;top:556px;display:flex;gap:18px;align-items:center">${K.chip('simple indexed queries', 'mute', 30)}${K.chip('one large primary', 'mute', 30)}${K.chip('our estimate', 'acc', 30)}</div>
      <div style="position:absolute;left:${X0}px;top:636px;width:${BW}px;display:flex;justify-content:space-between;font:500 28px/1 var(--mono);color:var(--ink-3)"><span>0</span><span>1,000,000</span></div>`;
    const card = S.mk(html, 'left:180px;top:200px;width:1560px;height:680px', S.main, 'card');
    S.rv(card, tC, { tilt: true, d: .8, out: tD - .3, od: .4 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      rise($('cp'), tC + .25, .5);
      rise($('l1'), tC + .5, .4); const g1 = P(t, tC + .55, 1.2, ease.o3); $('b1').style.transform = `scaleX(${g1})`; $('v1').style.opacity = P(t, tC + .9, .4);
      $('v1t').textContent = '1,000,000 a second';
      const a = P(t, tA, .4, ease.o4); rise($('l2'), tA, .4); const g2 = P(t, tA + .1, 2.6, ease.io2); $('b2').style.transform = `scaleX(${g2})`; $('b2').style.opacity = a;
      $('v2').style.opacity = P(t, tA + .6, .4); $('v2t').textContent = '> ' + fmt(600000 * g2);
      $('b1').style.opacity = lerp(1, .55, P(t, tP, .5));
      rise($('l3'), tP, .4); const g3 = P(t, tP + .1, .9, ease.o3); $('b3').style.transform = `scaleX(${g3})`; $('b3').style.opacity = g3 > .01 ? 1 : 0;
      rise($('v3'), tP + .5, .5); rise($('t3'), tP + 1.4, .5);
      $('b3').style.boxShadow = `0 0 ${(34 * g3 * (.5 + .5 * Math.sin(t * 3))).toFixed(0)}px rgba(201,139,255,.55)`;
    });
  }

  // ============================================================ D: Uber Eats' load against one primary
  {
    const tW = C('one thousand writes') - .3, tR = C('four thousand five hundred') - .45;
    const X0 = 270, BW = 1130, CAP = 30000;
    const html = `<div style="position:absolute;left:40px;top:20px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">UBER EATS' PEAK LOAD · ONE LARGE PRIMARY</div>
      <div id="cap" style="position:absolute;left:${X0}px;top:96px;width:${BW}px;height:380px;border-radius:24px;border:3px dashed rgba(201,139,255,.6);background:rgba(201,139,255,.05)"></div>
      <div id="cl" style="position:absolute;left:${X0 + 24}px;top:112px;font:600 38px/1 var(--sans);color:var(--acc-edge)">one large primary: tens of thousands a second</div>
      <div id="lw" style="position:absolute;left:40px;top:196px;font:600 44px/1 var(--sans)">writes</div>
      <div id="bw" style="position:absolute;left:${X0 + 24}px;top:186px;width:${BW * 1000 / CAP}px;height:64px;border-radius:12px;background:#fff;transform-origin:0 50%"></div>
      <div id="vw" style="position:absolute;left:${X0 + 24 + BW * 1000 / CAP + 24}px;top:176px;height:84px"><div style="font:600 56px/1 var(--mono);letter-spacing:-.03em">≈ 1,000<span style="font:500 30px/1 var(--mono);color:var(--ink-3)"> a second</span></div><div style="font:500 28px/1.2 var(--mono);color:var(--ink-3);margin-top:8px">counting index entries</div></div>
      <div id="lr" style="position:absolute;left:40px;top:336px;font:600 44px/1 var(--sans)">reads</div>
      <div id="br" style="position:absolute;left:${X0 + 24}px;top:326px;width:${BW * 4500 / CAP}px;height:64px;border-radius:12px;background:#fff;transform-origin:0 50%"></div>
      <div id="vr" style="position:absolute;left:${X0 + 24 + BW * 4500 / CAP + 24}px;top:316px;height:84px"><div style="font:600 56px/1 var(--mono);letter-spacing:-.03em">≈ 4,500<span style="font:500 30px/1 var(--mono);color:var(--ink-3)"> a second</span></div><div style="font:500 28px/1.2 var(--mono);color:var(--ink-3);margin-top:8px">My orders 500 + tablets 4,000</div></div>
      <div id="ok" style="position:absolute;left:${X0}px;top:520px;width:420px;height:104px;border-radius:26px;background:rgba(117,208,121,.14);border:2px solid var(--ok);display:flex;align-items:center;justify-content:center;gap:18px;font:600 60px/1 var(--sans);color:var(--ok)">${K.icon('check', 60, 'var(--ok)', 2.8)}fits</div>
      <div id="ok2" style="position:absolute;left:${X0 + 460}px;top:540px;font:500 40px/1.2 var(--sans);color:var(--ink-2)">both bars are tiny</div>`;
    const card = S.mk(html, 'left:180px;top:200px;width:1560px;height:680px', S.main, 'card');
    S.rv(card, tD, { tilt: true, d: .8, out: tE - .3, od: .4 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      const c = P(t, tD + .1, .6); $('cap').style.opacity = c; $('cl').style.opacity = c;
      rise($('lw'), tW, .4); $('bw').style.opacity = P(t, tW, .3); $('bw').style.transform = `scaleX(${P(t, tW, .9, ease.o3)})`; rise($('vw'), tW + .5, .5);
      rise($('lr'), tR, .4); $('br').style.opacity = P(t, tR, .3); $('br').style.transform = `scaleX(${P(t, tR, .9, ease.o3)})`; rise($('vr'), tR + .5, .5);
      const ok = P(t, tR + 1.3, .5, ease.o4); $('ok').style.opacity = ok; $('ok').style.transform = `scale(${lerp(.9, 1, ok)})`; $('ok2').style.opacity = P(t, tR + 1.6, .5);
      $('ok').style.boxShadow = `0 0 ${(30 * ok * (.5 + .5 * Math.sin(t * 3.2))).toFixed(0)}px rgba(117,208,121,.35)`;
    });
  }

  // ============================================================ E: measure with pgbench, run at half
  {
    const cmd = 'pgbench -c 32 -j 8 -T 60 -f my_orders.sql ubereats';
    const tCmd = C('with pgbench') - .2, tHalf = C('plan to run at half') - .2;
    const html = `<div style="position:absolute;left:40px;top:20px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">THEN MEASURE</div>
      <div style="position:absolute;left:40px;top:90px;width:1480px;height:130px;border-radius:22px;background:#13121A;border:2px solid rgba(255,255,255,.14);display:flex;align-items:center;padding:0 36px;font:500 44px/1 var(--mono);white-space:nowrap"><span style="color:var(--acc-edge);margin-right:20px">$</span><span id="cm"></span><span id="cur" style="display:inline-block;width:22px;height:46px;background:var(--acc);margin-left:6px"></span></div>
      <div id="nt" style="position:absolute;left:40px;top:250px;font:500 36px/1.2 var(--sans);color:var(--ink-2)">PostgreSQL's own benchmark tool</div>
      <div id="g" style="position:absolute;left:40px;top:370px;width:1480px">
        <div style="display:flex;align-items:center;gap:24px"><div style="width:300px;font:600 38px/1.1 var(--sans)">the tested peak</div><div id="p1" style="width:1000px;height:64px;border-radius:12px;background:rgba(255,255,255,.28);transform-origin:0 50%"></div></div>
        <div style="display:flex;align-items:center;gap:24px;margin-top:34px"><div style="width:300px;font:600 38px/1.1 var(--sans);color:var(--acc-edge)">plan to run at</div><div id="p2" style="width:500px;height:64px;border-radius:12px;background:var(--acc);transform-origin:0 50%;display:flex;align-items:center;justify-content:flex-end;padding-right:22px;font:600 42px/1 var(--mono);color:#17101F"><span>half</span></div></div></div>`;
    const card = S.mk(html, 'left:180px;top:230px;width:1560px;height:620px', S.main, 'card');
    S.rv(card, tE, { tilt: true, d: .8, out: tipAt - .5, od: .4 });
    const $ = id => card.querySelector('#' + id);
    const t0 = tCmd + .1, t1 = C("PostgreSQL's own") - .1;
    S.each(t => {
      const n = Math.floor(cmd.length * P(t, t0, 1.9, ease.lin)); $('cm').textContent = cmd.slice(0, n);
      $('cur').style.opacity = (Math.sin(t * 9) > 0 || n < cmd.length) ? 1 : 0;
      rise($('nt'), t1, .5);
      rise($('g'), tHalf - .6, .5); $('p1').style.transform = `scaleX(${P(t, tHalf - .5, .8, ease.o3)})`; $('p2').style.transform = `scaleX(${P(t, tHalf, .8, ease.o3)})`;
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Give a planning figure.<br>Then measure.');
};

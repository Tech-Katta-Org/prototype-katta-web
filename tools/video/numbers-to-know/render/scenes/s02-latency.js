SCENES['s02-latency'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tB = C('Now follow') - .05, tC = C('Put that database') - .2, tD = C('Old tables mislead') - .1;
  const fmt = n => Math.round(n).toLocaleString('en-US');

  // ============================================================ A: the ladder, memory to India, log scale (time in ns)
  {
    const rungs = [
      { n: 'main memory', ns: 100, v: '≈ 100 ns', at: C('main memory') - .3 },
      { n: 'same zone', ns: 50000, v: '≈ 0.05 ms', at: C('A random read') - .6 },
      { n: 'local SSD', ns: 100000, v: '≈ 0.1 ms', at: C('A random read') - .1 },
      { n: 'another zone', ns: 3e6, v: 'a few ms', at: C('Across the Atlantic') - .5 },
      { n: 'across the Atlantic', ns: 87.5e6, v: '80 to 95 ms', at: C('Across the Atlantic') - .1 },
      { n: 'US east to India', ns: 200e6, v: '≈ 200 ms', at: C('to India') - .3, red: true },
    ];
    const X0 = 460, BW = 700, LO = 10, HI = 1e9, RH = 98, R0 = 104;
    const X = v => BW * Math.log10(v / LO) / Math.log10(HI / LO);
    let html = `<div style="position:absolute;left:44px;top:30px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">HOW LONG ONE THING TAKES · LOG SCALE</div>`;
    [[10, '10 ns'], [1e3, '1 µs'], [1e5, '100 µs'], [1e7, '10 ms'], [1e9, '1 s']].forEach(([v, l]) => {
      html += `<div class="gl" style="position:absolute;left:${X0 + X(v)}px;top:${R0 - 14}px;width:2px;height:${6 * RH + 6}px;background:rgba(255,255,255,.09);transform-origin:50% 0"></div>
        <div class="tk" style="position:absolute;left:${X0 + X(v) - 80}px;top:${R0 + 6 * RH - 2}px;width:160px;text-align:center;font:500 28px/1 var(--mono);color:var(--ink-3)">${l}</div>`;
    });
    html += `<div class="tk" style="position:absolute;left:${X0 - 40}px;top:${R0 + 6 * RH + 44}px;font:500 28px/1 var(--mono);color:var(--ink-3)">each line is 100 times the one before</div>`;
    rungs.forEach((r, i) => {
      const y = R0 + i * RH, col = r.red ? '255,138,138' : '201,139,255';
      html += `<div class="lb" style="position:absolute;left:44px;top:${y}px;width:${X0 - 60}px;height:70px;display:flex;align-items:center;font:600 38px/1 var(--sans);letter-spacing:-.02em;white-space:nowrap">${r.n}</div>
        <div class="bar" style="position:absolute;left:${X0}px;top:${y + 6}px;width:${X(r.ns)}px;height:58px;border-radius:14px;background:rgba(${col},.85);transform-origin:0 50%"></div>
        <div class="vl" style="position:absolute;left:${X0 + X(r.ns) + 22}px;top:${y}px;height:70px;display:flex;align-items:center;font:600 50px/1 var(--mono);letter-spacing:-.03em;white-space:nowrap;color:${r.red ? 'var(--alert)' : '#fff'}">${r.v}</div>`;
    });
    html += `<div id="mil" style="position:absolute;left:1130px;top:${R0 - 16}px;width:420px"><div style="font:600 64px/1 var(--mono);letter-spacing:-.04em;color:var(--acc-edge);white-space:nowrap">2,000,000×</div><div style="font:500 36px/1.2 var(--sans);color:var(--ink-2);margin-top:10px">memory to India</div></div>`;
    const card = S.mk(html, 'left:180px;top:150px;width:1560px;height:780px', S.main, 'card');
    S.rv(card, 2.0, { tilt: true, d: .9, out: tB - .3, od: .4 });
    const q = sel => [...card.querySelectorAll(sel)];
    const gl = q('.gl'), tk = q('.tk'), lb = q('.lb'), bar = q('.bar'), vl = q('.vl'), mil = card.querySelector('#mil');
    const tMil = C('about two hundred') + .3;
    S.each(t => {
      gl.forEach((g, i) => { g.style.transform = `scaleY(${P(t, 1.8 + i * .12, .6, ease.o3)})`; });
      tk.forEach((e, i) => { e.style.opacity = P(t, 2.0 + i * .1, .5); });
      rungs.forEach((r, i) => {
        const la = P(t, r.at, .5, ease.o4), g = P(t, r.at + .05, .95, ease.o3), nxt = rungs[i + 1] ? rungs[i + 1].at : 1e9, cur = P(t, nxt, .5);
        const pre = P(t, C('small waits') - .4 + i * .25, .5) * .4;
        lb[i].style.opacity = Math.max(pre * (1 - la), la * lerp(1, .6, cur)); lb[i].style.transform = `translateX(${(1 - la) * -24}px)`;
        bar[i].style.transform = `scaleX(${g.toFixed(4)})`; bar[i].style.opacity = g < .01 ? 0 : lerp(1, .5, r.red ? 0 : cur).toFixed(3);
        bar[i].style.boxShadow = `0 0 ${(30 * g * (1 - cur)).toFixed(0)}px rgba(${r.red ? '255,138,138' : '201,139,255'},${(.45 * (1 - cur)).toFixed(2)})`;
        vl[i].style.opacity = P(t, r.at + .45, .35) * lerp(1, .75, cur * (r.red ? 0 : 1));
        vl[i].style.transform = `translateX(${(X(r.ns) * (g - 1)).toFixed(1)}px)`;
      });
      const m = P(t, tMil, .6); mil.style.opacity = m; mil.style.transform = `translateX(${(1 - m) * 30}px)`;
    });
  }

  // ============================================================ B: Priya's request: the phone dwarfs the database
  {
    const tPh = C('On 4G') - .15, tDb = C('The database') - .2, tUnder = C('under a millisecond') - .3;
    const html = `<div style="position:absolute;left:44px;top:30px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">PRIYA'S REQUEST · ONE ROUND TRIP EACH</div>
      <div id="zone" style="position:absolute;left:840px;top:96px;width:690px;height:300px;border-radius:30px;border:3px dashed rgba(201,139,255,.55)"></div>
      <div id="zl" style="position:absolute;left:870px;top:110px;font:500 28px/1 var(--mono);color:var(--acc-edge)">same zone</div>
      <div id="n1" style="position:absolute;left:0;top:0">${K.node(250, 220, 'phone', 'Priya', '4G', 'sky')}</div>
      <div id="n2" style="position:absolute;left:0;top:0">${K.node(960, 220, 'server', 'Orders service', '', 'lilac')}</div>
      <div id="n3" style="position:absolute;left:0;top:0">${K.node(1350, 220, 'db', 'Database', '', 'lilac')}</div>
      <svg width="1560" height="520" style="position:absolute;left:0;top:0;overflow:visible">
        <path id="a1" d="M330 220 H870" stroke="var(--sky)" stroke-width="6" stroke-linecap="round" fill="none" stroke-dasharray="540" stroke-dashoffset="540"/>
        <path id="a2" d="M1050 220 H1260" stroke="var(--acc)" stroke-width="6" stroke-linecap="round" fill="none" stroke-dasharray="210" stroke-dashoffset="210"/>
        <circle id="p1" r="11" fill="#fff" cx="330" cy="220" opacity="0"/><circle id="p2" r="9" fill="#fff" cx="1050" cy="220" opacity="0"/>
      </svg>
      <div id="m1" style="position:absolute;left:400px;top:104px;width:420px;text-align:center;font:600 56px/1 var(--mono);letter-spacing:-.03em;color:var(--sky-edge);white-space:nowrap">40 to 80 ms</div>
      <div id="m2" style="position:absolute;left:1040px;top:140px;width:240px;text-align:center;font:600 50px/1 var(--mono);letter-spacing:-.03em;color:var(--ok);white-space:nowrap">&lt; 1 ms</div>
      <div id="r1" style="position:absolute;left:44px;top:470px;width:380px;font:600 38px/1.1 var(--sans)">phone, 4G</div>
      <div id="b1" style="position:absolute;left:380px;top:466px;width:1100px;height:60px;border-radius:14px;background:rgba(61,181,255,.8);transform-origin:0 50%"></div>
      <div id="v1" style="position:absolute;left:380px;top:466px;width:1100px;height:60px;display:flex;align-items:center;justify-content:flex-end;padding-right:30px;font:600 42px/1 var(--mono);color:#06121c;white-space:nowrap">40 to 80 ms</div>
      <div id="r2" style="position:absolute;left:44px;top:572px;width:380px;font:600 38px/1.1 var(--sans)">database</div>
      <div id="b2" style="position:absolute;left:380px;top:568px;width:16px;height:60px;border-radius:6px;background:var(--ok);transform-origin:0 50%"></div>
      <div id="v2" style="position:absolute;left:420px;top:568px;height:60px;display:flex;align-items:center;font:600 42px/1 var(--mono);color:var(--ok);white-space:nowrap">&lt; 1 ms: a sliver</div>`;
    const card = S.mk(html, 'left:180px;top:190px;width:1560px;height:680px', S.main, 'card');
    S.rv(card, tB, { tilt: true, d: .8, out: tC - .3, od: .4 });
    const $ = id => card.querySelector('#' + id), tr = (e, a, d = .5) => { const k = P(S.t, a, d, ease.o4); e.style.opacity = k; e.style.transform = `translateY(${(1 - k) * 16}px)`; };
    S.each(t => {
      [['n1', tB + .2], ['n2', tB + .35], ['n3', tB + .5]].forEach(([id, a]) => { const k = P(t, a, .5, ease.o4); $(id).style.opacity = k; $(id).style.transform = `translateY(${(1 - k) * 20}px)`; });
      const z = P(t, tDb, .5); $('zone').style.opacity = z; $('zl').style.opacity = z;
      const a1 = P(t, tPh, .9, ease.io2); $('a1').style.strokeDashoffset = (540 * (1 - a1)).toFixed(1);
      const p1 = ((t - tPh) * .55) % 1; $('p1').setAttribute('cx', 330 + 540 * (t > tPh ? p1 : 0)); $('p1').style.opacity = t > tPh ? .9 * (1 - P(t, tDb, .3)) : 0;
      const a2 = P(t, tDb, .5, ease.io2); $('a2').style.strokeDashoffset = (210 * (1 - a2)).toFixed(1);
      const p2 = ((t - tDb) * 1.2) % 1; $('p2').setAttribute('cx', 1050 + 210 * (t > tDb ? p2 : 0)); $('p2').style.opacity = t > tDb ? .9 : 0;
      tr($('m1'), C('forty to eighty') - .2); tr($('m2'), tUnder);
      const b1 = P(t, C('forty to eighty') - .1, .9, ease.o3); $('b1').style.transform = `scaleX(${b1})`; $('v1').style.opacity = P(t, C('forty to eighty') + .7, .4); $('r1').style.opacity = P(t, C('forty to eighty') - .2, .4);
      $('r2').style.opacity = P(t, tUnder, .4); const b2 = P(t, tUnder, .5, ease.o3); $('b2').style.transform = `scaleX(${b2})`; $('b2').style.opacity = b2 > .02 ? 1 : 0;
      $('v2').style.opacity = P(t, tUnder + .5, .4);
    });
  }

  // ============================================================ C: the database in Frankfurt: five trips across the Atlantic
  {
    const tQ = C('five queries') - .1, tPay = C('pay five times') - .1, tNo = C('before a single disk read') - .1;
    const lanes = [0, 1, 2, 3, 4], LY = i => 130 + i * 58;
    let html = `<div style="position:absolute;left:44px;top:30px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">THE DATABASE MOVES TO FRANKFURT</div>
      <div id="n1" style="position:absolute;left:0;top:0">${K.node(170, 270, 'server', 'Orders service', 'Virginia', 'lilac', 120)}</div>
      <div id="n2" style="position:absolute;left:0;top:0">${K.node(1360, 270, 'db', 'Database', 'Frankfurt', 'rose', 120)}</div>
      <div id="sea" style="position:absolute;left:560px;top:96px;width:480px;height:330px;border-radius:26px;background:linear-gradient(180deg,rgba(61,181,255,.06),rgba(61,181,255,.12));border:2px dashed rgba(61,181,255,.4)"></div>
      <div id="sl" style="position:absolute;left:560px;top:436px;width:480px;text-align:center;font:500 30px/1 var(--mono);color:var(--sky-edge)">across the Atlantic</div>
      <svg width="1560" height="560" style="position:absolute;left:0;top:0;overflow:visible">`;
    lanes.forEach(i => { html += `<path class="ln" d="M400 ${LY(i)} H1230" stroke="rgba(255,255,255,.28)" stroke-width="3" stroke-dasharray="10 10" fill="none"/><circle class="pk" r="11" fill="var(--acc)" cx="400" cy="${LY(i)}" opacity="0"/>`; });
    html += `</svg>`;
    lanes.forEach(i => { html += `<div class="ql" style="position:absolute;left:420px;top:${LY(i) - 52}px;font:500 28px/1 var(--mono);color:var(--ink-3)">query ${i + 1}</div>`; });
    html += `<div id="sum" style="position:absolute;left:44px;top:500px;width:1470px;text-align:center"><div id="s1" style="font:600 54px/1 var(--mono);letter-spacing:-.03em;color:var(--ink-2)">5 × 80 to 95 ms</div><div id="s2" style="font:600 92px/1 var(--mono);letter-spacing:-.04em;color:var(--alert);margin-top:14px">= 400 to 475 ms</div></div>
      <div id="nod" style="position:absolute;left:44px;top:700px;width:1470px;text-align:center">${K.chip('before a single disk read', 'alert', 30)}</div>`;
    const card = S.mk(html, 'left:180px;top:150px;width:1560px;height:780px', S.main, 'card');
    S.rv(card, tC, { tilt: true, d: .8, out: tD - .3, od: .4 });
    const $ = id => card.querySelector('#' + id), pk = [...card.querySelectorAll('.pk')], ln = [...card.querySelectorAll('.ln')], ql = [...card.querySelectorAll('.ql')];
    const RT = .62;      // one round trip of a packet, scene seconds
    S.each(t => {
      [['n1', tC + .2], ['n2', tC + .4]].forEach(([id, a]) => { const k = P(t, a, .5, ease.o4); $(id).style.opacity = k; $(id).style.transform = `translateY(${(1 - k) * 20}px)`; });
      const s = P(t, tC + .5, .5); $('sea').style.opacity = s; $('sl').style.opacity = s;
      lanes.forEach(i => {
        const t0 = tQ + .25 + i * .58, a = P(t, tQ + i * .12, .4);
        ln[i].style.opacity = a; ql[i].style.opacity = a;
        const k = (t - t0) / RT, on = k > 0 && k < 1;
        pk[i].style.opacity = on ? 1 : 0; pk[i].setAttribute('cx', 400 + 830 * (k < .5 ? k * 2 : 2 - 2 * k));
        const done = P(t, t0 + RT, .3);
        ln[i].setAttribute('stroke', done > .5 ? 'rgba(255,138,138,.75)' : 'rgba(255,255,255,.28)');
        ql[i].style.color = done > .5 ? 'var(--alert)' : 'var(--ink-3)';
      });
      const a1 = P(t, tPay, .5, ease.o4); $('s1').style.opacity = a1; $('s1').style.transform = `translateY(${(1 - a1) * 14}px)`;
      const a2 = P(t, tPay + .9, .6, ease.o4); $('s2').style.opacity = a2; $('s2').style.transform = `translateY(${(1 - a2) * 14}px)`;
      $('nod').style.opacity = P(t, tNo, .5); $('nod').style.transform = `translateY(${(1 - P(t, tNo, .5)) * 14}px)`;
    });
  }

  // ============================================================ D: old tables mislead: spinning disk vs SSD
  {
    const tSpin = C('A spinning disk') - .2, tSsd = C('an S S D is about') - .35, tX = C('forty times quicker') - .15;
    const tile = (id, left, title, big, sub, col, rate, rcol) => `<div id="${id}" style="position:absolute;left:${left}px;top:60px;width:700px;height:480px;border-radius:30px;background:var(--sunken);border:2px solid ${col};padding:42px 44px">
        <div style="font:600 44px/1.1 var(--sans);letter-spacing:-.02em">${title}</div>
        <div style="font:600 80px/1 var(--mono);letter-spacing:-.04em;margin-top:34px;color:${rcol};white-space:nowrap">${big}</div>
        <div style="font:500 32px/1.2 var(--mono);color:var(--ink-3);margin-top:12px">${sub}</div>
        <div style="font:600 52px/1 var(--mono);letter-spacing:-.03em;margin-top:44px;white-space:nowrap">${rate}</div>
        <div style="font:500 30px/1.2 var(--mono);color:var(--ink-3);margin-top:10px">random reads a second</div></div>`;
    const html = tile('d1', 44, 'spinning disk', '4 ms or more', 'for one random read', 'rgba(255,138,138,.55)', 'about 170', 'var(--alert)')
      + tile('d2', 816, 'NVMe SSD', '≈ 0.1 ms', 'for one random read', 'rgba(117,208,121,.55)', 'up to 1,000,000', 'var(--ok)')
      + `<div id="x" style="position:absolute;left:0;right:0;top:582px;text-align:center"><span style="display:inline-block">${K.chip('≈ 40× quicker', 'acc', 46, 'padding:12px 34px')}</span></div>
         <div id="ar" style="position:absolute;left:740px;top:230px;width:100px;text-align:center;font:600 80px/1 var(--mono);color:var(--ink-3)">→</div>`;
    const card = S.mk(html, 'left:180px;top:200px;width:1560px;height:680px', S.main, 'card');
    S.rv(card, tD, { tilt: true, d: .8, out: tipAt - .5, od: .4 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      const a = P(t, tSpin, .6, ease.o4), b = P(t, tSsd, .6, ease.o4), x = P(t, tX, .5, ease.o4);
      $('d1').style.opacity = a; $('d1').style.transform = `translateY(${(1 - a) * 30}px)`;
      $('d2').style.opacity = b; $('d2').style.transform = `translateY(${(1 - b) * 30}px)`; $('ar').style.opacity = b;
      $('x').style.opacity = x; $('x').style.transform = `translateY(${(1 - x) * 14}px) scale(${lerp(.9, 1, x)})`;
      $('d2').style.boxShadow = `0 0 ${(40 * x * (.5 + .5 * Math.sin(t * 3))).toFixed(0)}px rgba(117,208,121,.3)`;
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Count round trips<br>before disk reads.');
};

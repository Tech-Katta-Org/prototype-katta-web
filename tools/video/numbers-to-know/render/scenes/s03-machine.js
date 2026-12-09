SCENES['s03-machine'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tM = C('A general purpose') - .2, tB = C('Now Uber Eats') - .2, tC = C('Four things could') - .25;
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const rise = (el, a, d = .5, dy = 18) => { const k = P(S.t, a, d, ease.o4); el.style.opacity = k; el.style.transform = `translateY(${((1 - k) * dy).toFixed(1)}px)`; return k; };

  // ============================================================ 0: the old rule of thumb
  {
    const html = `<div style="position:absolute;left:0;right:0;top:120px;text-align:center;font:600 120px/1.08 var(--sans);letter-spacing:-.045em">A year of orders<br>is a big database<span id="q" style="color:var(--acc-edge)">?</span></div>
      <div id="sb" style="position:absolute;left:0;right:0;top:420px;text-align:center;font:500 46px/1.2 var(--sans);color:var(--ink-3)">a size learned years ago</div>`;
    const card = S.mk(html, 'left:180px;top:270px;width:1560px;height:540px', S.main, 'card');
    S.rv(card, 2.0, { tilt: true, d: .8, out: tM - .3, od: .4 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => { rise($('sb'), C('learned') - .3, .6); const q = P(t, C('big database') + .1, .4, ease.o4); $('q').style.opacity = q; $('q').style.display = 'inline-block'; $('q').style.transform = `scale(${lerp(.5, 1, q)})`; });
  }

  // ============================================================ A: three machines, as big stat cards
  {
    const CW = 480, GAP = 30, X = i => 30 + i * (CW + GAP);
    const mcard = (i, title, id, inner) => `<div id="${id}" style="position:absolute;left:${X(i)}px;top:40px;width:${CW}px;height:640px;border-radius:28px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);padding:36px 36px">
        <div style="font:600 40px/1.1 var(--sans);letter-spacing:-.02em">${title}</div>${inner}</div>`;
    const stat = (id, v, l) => `<div id="${id}" style="margin-top:44px"><div class="v" style="font:600 76px/1 var(--mono);letter-spacing:-.04em;color:var(--acc-edge);white-space:nowrap">${v}</div><div style="font:500 30px/1.2 var(--mono);color:var(--ink-3);margin-top:10px">${l}</div></div>`;
    const html = mcard(0, 'general purpose', 'm0', stat('a1', '0', 'vCPUs') + stat('a2', '768 GiB', 'of memory') + `<div id="a3" style="margin-top:30px;font:500 30px/1.2 var(--mono);color:var(--ink-3)">≈ 825 GB</div>`)
      + mcard(1, 'memory optimised', 'm1', stat('b1', 'up to<br>48 TiB', 'of memory, in one machine').replace('margin-top:44px', 'margin-top:44px;') + `<div id="b2" style="margin-top:30px;font:600 40px/1.15 var(--sans)">64× the memory<div style="font:500 30px/1.2 var(--mono);color:var(--ink-3);margin-top:8px">of the general machine</div></div>`)
      + mcard(2, 'storage optimised', 'm2', stat('c1', '120 TB', 'of local SSD') + `<div id="c2" style="margin-top:30px;font:500 32px/1.25 var(--mono);color:var(--ink-3)">inside the machine, no network</div>`);
    const card = S.mk(html, 'left:180px;top:190px;width:1560px;height:720px', S.main, 'card');
    S.rv(card, tM, { tilt: true, d: .8, out: tB - .3, od: .4 });
    const $ = id => card.querySelector('#' + id);
    const t1 = C('A general purpose') - .1, t2 = C('A memory optimised') - .15, t3 = C('a storage optimised') - .15;
    const cA = C('one hundred ninety-two') - .1, cB = C('seven hundred sixty-eight') - .1, cC = C('forty-eight tebibytes') - .2, cD = C('one hundred twenty') - .1;
    S.each(t => {
      [['m0', t1], ['m1', t2], ['m2', t3]].forEach(([id, a], i) => {
        const k = P(t, a, .6, ease.o4), nxt = [t2, t3, 1e9][i], dim = P(t, nxt + .1, .5);
        $(id).style.opacity = k * lerp(1, .55, dim); $(id).style.transform = `translateY(${((1 - k) * 40).toFixed(1)}px)`;
        $(id).style.borderColor = `rgba(201,139,255,${(.6 * k * (1 - dim)).toFixed(2)})`;
      });
      const a1 = P(t, cA, .5, ease.o4); $('a1').style.opacity = a1; $('a1').querySelector('.v').textContent = fmt(192 * P(t, cA, .9, ease.o3)) + ' vCPUs'.slice(0, 0);
      $('a2').style.opacity = P(t, cB, .5, ease.o4); $('a3').style.opacity = P(t, cB + .8, .5);
      $('b1').style.opacity = P(t, cC, .5, ease.o4); $('b2').style.opacity = P(t, cC + 1.0, .5);
      $('c1').style.opacity = P(t, cD, .5, ease.o4); $('c2').style.opacity = P(t, cD + 1.2, .5);
    });
  }

  // ============================================================ B: Uber Eats' data against one machine, to scale
  {
    const tK = C('One million orders') - .15, tKb = C('one kilobyte') - .15, tG = C('one gigabyte') - .15, tY = C('three hundred sixty-five') - .15;
    const tHalf = C('under half') - .3, tNo = C('So data does not push') - .15;
    const BW = 1440, MEM = 825, VOL = 70000;     // GB
    const eq = (id, v, l, left, w) => `<div id="${id}" style="position:absolute;left:${left}px;top:40px;width:${w}px"><div style="font:600 64px/1 var(--mono);letter-spacing:-.04em;white-space:nowrap">${v}</div><div style="font:500 28px/1.2 var(--mono);color:var(--ink-3);margin-top:10px;white-space:nowrap">${l}</div></div>`;
    const html = `<div id="e1" style="position:absolute;left:44px;top:40px"><div style="font:600 64px/1 var(--mono);letter-spacing:-.04em;white-space:nowrap">1,000,000</div><div style="font:500 28px/1.2 var(--mono);color:var(--ink-3);margin-top:10px">orders a day</div></div>
      <div id="x1" style="position:absolute;left:400px;top:40px;font:600 64px/1 var(--mono);color:var(--ink-3)">×</div>
      <div id="e2" style="position:absolute;left:470px;top:40px"><div style="font:600 64px/1 var(--mono);letter-spacing:-.04em;white-space:nowrap">1 KB</div><div style="font:500 28px/1.2 var(--mono);color:var(--ink-3);margin-top:10px">each</div></div>
      <div id="x2" style="position:absolute;left:690px;top:40px;font:600 64px/1 var(--mono);color:var(--ink-3)">=</div>
      <div id="e3" style="position:absolute;left:770px;top:40px"><div style="font:600 64px/1 var(--mono);letter-spacing:-.04em;white-space:nowrap">1 GB</div><div style="font:500 28px/1.2 var(--mono);color:var(--ink-3);margin-top:10px">a day</div></div>
      <div id="x3" style="position:absolute;left:1010px;top:40px;font:600 64px/1 var(--mono);color:var(--ink-3)">×</div>
      <div id="e4" style="position:absolute;left:1080px;top:40px"><div style="font:600 64px/1 var(--mono);letter-spacing:-.04em;white-space:nowrap">365 days</div></div>
      <div id="e5" style="position:absolute;left:44px;top:170px;width:900px;text-align:left;white-space:nowrap"><span style="font:600 88px/1 var(--mono);letter-spacing:-.04em;color:var(--acc-edge)"><span style="color:var(--ink-3)">=</span> 365 GB</span><span style="font:500 40px/1 var(--sans);color:var(--ink-2);margin-left:26px">a year of orders</span></div>
      <div id="ml" style="position:absolute;left:60px;top:300px;font:600 38px/1 var(--sans)">memory: 768 GiB <span style="font:500 30px/1 var(--mono);color:var(--ink-3)">(≈ 825 GB)</span></div>
      <div id="mb" style="position:absolute;left:60px;top:352px;width:${BW}px;height:92px;border-radius:18px;border:3px solid rgba(255,255,255,.4);overflow:hidden">
        <div id="m1" style="position:absolute;left:0;top:0;height:100%;width:${BW * 30 / MEM}px;background:rgba(201,139,255,.9)"></div>
        <div id="m2" style="position:absolute;left:${BW * 30 / MEM}px;top:0;height:100%;width:${BW * 12 / MEM}px;background:rgba(232,210,255,.9)"></div>
        <div id="m3" style="position:absolute;left:0;top:0;height:100%;width:${BW * 365 / MEM}px;background:rgba(201,139,255,.55);display:flex;align-items:center;justify-content:flex-end;padding-right:26px;font:600 40px/1 var(--mono);transform-origin:0 50%"><span id="m3t">365 GB</span></div></div>
      <div id="lg" style="position:absolute;left:60px;top:456px;display:flex;gap:34px">${K.chip('orders table ≈ 30 GB', 'acc', 30)}${K.chip('its index ≈ 12 GB', 'acc', 30)}</div>
      <div id="vl" style="position:absolute;left:60px;top:540px;font:600 38px/1 var(--sans)">one volume: 64 TiB <span style="font:500 30px/1 var(--mono);color:var(--ink-3)">(≈ 70 TB)</span></div>
      <div id="vb" style="position:absolute;left:60px;top:592px;width:${BW}px;height:68px;border-radius:18px;border:3px solid rgba(255,255,255,.4);overflow:hidden"><div id="v1" style="position:absolute;left:0;top:0;height:100%;width:${Math.max(6, BW * 365 / VOL)}px;background:var(--acc)"></div></div>
      <div id="vt" style="position:absolute;left:60px;top:672px;font:500 30px/1 var(--mono);color:var(--ink-3)">365 GB: a sliver</div>
      <div id="ok" style="position:absolute;left:1000px;top:170px;width:480px;height:112px;border-radius:26px;background:rgba(117,208,121,.14);border:2px solid var(--ok);display:flex;align-items:center;justify-content:center;gap:20px;font:600 66px/1 var(--sans);color:var(--ok)">${K.icon('check', 66, 'var(--ok)', 2.8)}fits</div>`;
    const card = S.mk(html, 'left:180px;top:170px;width:1560px;height:740px', S.main, 'card');
    S.rv(card, tB, { tilt: true, d: .8, out: tC - .3, od: .4 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      rise($('e1'), tK); rise($('x1'), tKb - .2, .4); rise($('e2'), tKb); rise($('x2'), tG - .25, .4); rise($('e3'), tG); rise($('x3'), tY - .3, .4); rise($('e4'), tY - .1); 
      const e5 = rise($('e5'), tY + .7, .6);
      // memory bar: the table and index (30 + 12 GB), then the year of orders
      const m = P(t, tHalf, .5);
      rise($('ml'), tHalf, .5); $('mb').style.opacity = m;
      $('m1').style.opacity = 1; $('m2').style.opacity = 1;
      const g = P(t, tHalf + .15, 1.0, ease.o3); $('m3').style.transform = `scaleX(${g})`; $('m3t').style.opacity = P(t, tHalf + 1.0, .4);
      $('lg').style.opacity = P(t, tHalf + .5, .5);
      const v = P(t, tNo, .5); $('vl').style.opacity = v; $('vb').style.opacity = v; $('vt').style.opacity = P(t, tNo + .5, .5);
      $('v1').style.transform = `scaleX(${P(t, tNo + .2, .6, ease.o3)})`;
      const ok = P(t, tNo + .35, .5, ease.o4); $('ok').style.opacity = ok; $('ok').style.transform = `scale(${lerp(.9, 1, ok)})`;
      $('ok').style.boxShadow = `0 0 ${(34 * ok * (.5 + .5 * Math.sin(t * 3.2))).toFixed(0)}px rgba(117,208,121,.35)`;
    });
  }

  // ============================================================ C: four things that could
  {
    const items = [
      { w: 'writes', s: 'more than one primary takes', ic: 'bolt', at: C('more writes') - .15 },
      { w: 'size', s: 'past the biggest volume', ic: 'layers', at: C('data past') - .15 },
      { w: 'distance', s: 'users far away', ic: 'globe', at: C('users far away') - .15 },
      { w: 'recovery', s: 'a slow rebuild', ic: 'clock', at: C('a slow recovery') - .2 },
    ];
    let html = `<div style="position:absolute;left:44px;top:30px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">WHAT WOULD PUSH YOU TO A SECOND MACHINE</div>`;
    items.forEach((it, i) => { html += `<div class="it" style="position:absolute;left:${30 + i * 378}px;top:110px;width:352px;height:380px;border-radius:28px;background:var(--sunken);border:2px solid rgba(255,255,255,.16);padding:34px 30px">
        <div class="ic" style="width:96px;height:96px;border-radius:26px;background:rgba(201,139,255,.16);border:2px solid var(--acc);display:flex;align-items:center;justify-content:center;color:var(--acc-edge)">${K.icon(it.ic, 52)}</div>
        <div style="font:600 56px/1 var(--sans);letter-spacing:-.03em;margin-top:30px">${it.w}</div>
        <div style="font:500 32px/1.25 var(--mono);color:var(--ink-3);margin-top:14px">${it.s}</div></div>`; });
    html += `<div id="rc" style="position:absolute;left:30px;right:30px;top:540px;height:140px;border-radius:26px;background:rgba(255,138,138,.1);border:2px solid rgba(255,138,138,.5);display:flex;align-items:center;justify-content:center;gap:28px;font:600 64px/1 var(--mono);letter-spacing:-.03em"><span>10 TB at 2 GB/s</span><span style="color:var(--ink-3)">≈</span><span style="color:var(--alert)">83 minutes</span></div>`;
    const card = S.mk(html, 'left:180px;top:200px;width:1560px;height:720px', S.main, 'card');
    S.rv(card, tC, { tilt: true, d: .8, out: tipAt - .5, od: .4 });
    const it = [...card.querySelectorAll('.it')], rc = card.querySelector('#rc');
    S.each(t => {
      items.forEach((m, i) => { const k = P(t, m.at, .5, ease.o4); it[i].style.opacity = k; it[i].style.transform = `translateY(${((1 - k) * 36).toFixed(1)}px)`; const f = P(t, m.at, .3) * (1 - P(t, (items[i + 1] ? items[i + 1].at : 1e9), .4)); it[i].style.borderColor = `rgba(201,139,255,${(.2 + .6 * f).toFixed(2)})`; });
      const k = P(t, C('a slow recovery') - .35, .45, ease.o4); rc.style.opacity = k; rc.style.transform = `translateY(${((1 - k) * 20).toFixed(1)}px)`;
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Do the size sum<br>before sharding.');
};

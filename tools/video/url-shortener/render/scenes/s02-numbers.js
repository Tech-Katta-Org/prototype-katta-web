SCENES['s02-numbers'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const tReads = C('Each link'), tStore = C('At about five hundred'), tCodes = C('And the codes');
  const unit = (txt, sz = 44) => `<span style="font:500 ${sz}px/1 var(--sans);color:var(--ink-3);letter-spacing:-.01em">${txt}</span>`;
  // ============================================================ A: writes per second
  {
    const tIn = 2.0, tOut = tReads - .3;
    const t1 = C('one hundred million'), t2 = C('Divide'), t3 = C('about twelve hundred'), t4 = C('One database');
    const html = `
      <div id="r1" style="position:absolute;left:80px;top:60px;display:flex;align-items:baseline;gap:28px"><span id="n1" style="font:600 112px/1 var(--mono);letter-spacing:-.05em">0</span>${unit('links / day')}</div>
      <div id="r2" style="position:absolute;left:80px;top:220px;display:flex;align-items:baseline;gap:28px"><span style="font:600 88px/1 var(--mono);letter-spacing:-.04em;color:var(--ink-2)">÷ 86,400</span>${unit('seconds in a day', 40)}</div>
      <div id="ln" style="position:absolute;left:80px;top:360px;width:1320px;height:3px;border-radius:2px;background:rgba(255,255,255,.22);transform-origin:0 50%"></div>
      <div id="r3" style="position:absolute;left:80px;top:400px;display:flex;align-items:baseline;gap:28px"><span id="n3" style="font:600 132px/1 var(--mono);letter-spacing:-.05em;color:var(--acc-edge)">≈ 0</span>${unit('new links / s', 48)}</div>
      <div id="r4" style="position:absolute;left:80px;top:570px;display:flex;align-items:center;gap:16px;font:500 34px/1 var(--sans);color:var(--ink-2)">${K.icon('db', 40, 'var(--ink-3)')}one database can take that</div>`;
    const card = S.mk(html, 'left:220px;top:180px;width:1480px;height:680px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      const a1 = P(t, t1 - .2, .5); $('r1').style.opacity = a1; $('r1').style.transform = `translateY(${(1 - a1) * 24}px)`;
      $('n1').textContent = fmt(1e8 * P(t, t1 - .1, 1.4, ease.o3));
      const a2 = P(t, t2 - .2, .5); $('r2').style.opacity = a2; $('r2').style.transform = `translateY(${(1 - a2) * 24}px)`;
      $('ln').style.transform = `scaleX(${P(t, C('in a day') - .2, .8, ease.io3)})`;
      const a3 = P(t, t3 - .3, .5); $('r3').style.opacity = a3; $('r3').style.transform = `translateY(${(1 - a3) * 24}px)`;
      $('n3').textContent = '≈ ' + fmt(Math.round(1200 * P(t, t3 - .2, 1.2, ease.o3) / 10) * 10);
      const a4 = P(t, t4 - .2, .5); $('r4').style.opacity = a4; $('r4').style.transform = `translateX(${(1 - a4) * 30}px)`;
    });
  }
  // ============================================================ B: reads per second, against writes
  {
    const tIn = tReads - .1, tOut = tStore - .3;
    const tR = C('about one hundred twenty'), tPk = C('about three hundred fifty');
    const rows = [['writes', 1200, '1,200 / s', tIn + .4, 'var(--ink-3)'], ['reads', 120000, '120,000 / s', tR - .2, 'var(--acc)'], ['at the evening peak', 350000, '350,000 / s', tPk - .2, 'var(--acc)']];
    const X0 = 80, BW = 1000;
    let html = `<div id="hd" style="position:absolute;left:${X0}px;top:50px;display:flex;align-items:baseline;gap:24px"><span style="font:600 72px/1 var(--mono);letter-spacing:-.04em">× 100</span>${unit('opens per link, on average', 40)}</div>`;
    rows.forEach((r, i) => {
      const y = 200 + i * 150;
      html += `<div id="l${i}" style="position:absolute;left:${X0}px;top:${y}px;font:500 32px/1 var(--mono);color:var(--ink-3)">${r[0]}</div>
        <div style="position:absolute;left:${X0}px;top:${y + 48}px;width:${BW}px;height:50px;border-radius:14px;background:rgba(255,255,255,.05)"></div>
        <div id="b${i}" style="position:absolute;left:${X0}px;top:${y + 48}px;width:${Math.max(10, BW * r[1] / 350000)}px;height:50px;border-radius:14px;background:${r[4]};transform-origin:0 50%"></div>
        <div id="v${i}" style="position:absolute;left:${X0 + BW + 40}px;top:${y + 46}px;font:600 52px/1 var(--mono);letter-spacing:-.04em;white-space:nowrap">0</div>`;
    });
    const card = S.mk(html, 'left:220px;top:180px;width:1480px;height:680px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      const h = P(t, tIn + .1, .5); $('hd').style.opacity = h;
      rows.forEach((r, i) => {
        const k = P(t, r[3], 1.1, ease.io3), a = P(t, r[3] - .1, .4);
        $('l' + i).style.opacity = a; $('b' + i).style.transform = `scaleX(${k})`; $('b' + i).style.opacity = a;
        $('v' + i).style.opacity = a; $('v' + i).textContent = k >= 1 ? r[2] : fmt(Math.round(r[1] * k / 100) * 100) + ' / s';
        if (i === 1) $('b1').style.opacity = a * (1 - .55 * P(t, tPk - .2, .5));
      });
    });
  }
  // ============================================================ C: storage
  {
    const tIn = tStore - .1, tOut = tCodes - .3;
    const tGB = C('fifty gigabytes'), tTB = C('about eighteen terabytes');
    const tile = (id, big, u, sub) => `<div id="${id}" style="position:absolute;top:200px;width:620px;height:340px;border-radius:28px;background:var(--sunken);padding:46px 50px"><div style="display:flex;align-items:baseline;gap:20px"><span class="n" style="font:600 120px/1 var(--mono);letter-spacing:-.05em">${big}</span>${unit(u, 52)}</div><div style="font:500 32px/1.2 var(--mono);color:var(--ink-3);margin-top:30px">${sub}</div><div style="position:absolute;left:50px;right:50px;bottom:40px;height:14px;border-radius:7px;background:rgba(255,255,255,.07);overflow:hidden"><div class="g" style="height:100%;width:100%;background:var(--acc);border-radius:7px;transform-origin:0 50%"></div></div></div>`;
    const html = `<div id="hd" style="position:absolute;left:80px;top:60px;display:flex;align-items:baseline;gap:24px"><span style="font:600 72px/1 var(--mono);letter-spacing:-.04em">× 500 bytes</span>${unit('a link', 40)}</div>
      ${tile('ta', '50', 'GB / day', 'new rows every day')}${tile('tb', '18', 'TB / year', 'too much for one machine')}`;
    const card = S.mk(html, 'left:220px;top:180px;width:1480px;height:640px', S.main, 'card');
    card.querySelector('#ta').style.left = '80px'; card.querySelector('#tb').style.left = '780px';
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const $ = id => card.querySelector('#' + id);
    const tl = [[$('ta'), tGB, 50], [$('tb'), tTB, 18]];
    S.each(t => {
      $('hd').style.opacity = P(t, C('five hundred bytes') - .2, .5);
      tl.forEach(([e, t0, v], i) => {
        const a = P(t, t0 - .25, .5, ease.o4); e.style.opacity = a; e.style.transform = `translateY(${(1 - a) * 30}px)`;
        e.querySelector('.n').textContent = String(Math.round(v * P(t, t0 - .15, 1.0, ease.o3)));
        const g = i === 0 ? P(t, t0, 1.2, ease.io2) : P(t, t0, 2.6, ease.io2) * .35 + .65 * P(t, t0 + 2.6, 3, ease.lin);
        e.querySelector('.g').style.transform = `scaleX(${clamp(g)})`;
        e.style.boxShadow = `inset 0 0 0 2px rgba(61,220,151,${(.5 * P(t, t0, .4) * (i === 0 ? 1 - P(t, tTB - .2, .4) : 1)).toFixed(3)})`;
      });
    });
  }
  // ============================================================ D: code length
  {
    const tIn = tCodes - .1;
    const t62 = C('sixty two characters'), t6 = C('six characters'), t7 = C('Seven characters');
    const BX = 560, BW = 460;
    const strip = ['0–9', 'a–z', 'A–Z'].map((s, i) => `<span class="ch" style="display:inline-flex;align-items:center;padding:10px 24px;border-radius:16px;background:rgba(255,255,255,.07);font:500 38px/1 var(--mono);color:var(--ink-2)">${s}<span style="font-size:28px;color:var(--ink-3);margin-left:14px">${[10, 26, 26][i]}</span></span>`).join('<span style="font:500 38px/1 var(--mono);color:var(--ink-3)">+</span>');
    const row = (id, n, sub, val, col, y) => `<div id="${id}" style="position:absolute;left:80px;top:${y}px;width:1320px;height:160px">
        <div style="position:absolute;left:0;top:18px;font:600 52px/1 var(--sans);letter-spacing:-.03em">${n} characters</div>
        <div style="position:absolute;left:0;top:90px;font:500 30px/1 var(--mono);color:var(--ink-3)">${sub}</div>
        <div style="position:absolute;left:${BX}px;top:40px;width:${BW}px;height:56px;border-radius:16px;background:rgba(255,255,255,.05)"></div>
        <div class="bar" style="position:absolute;left:${BX}px;top:40px;width:${id === 'c6' ? 14 : BW}px;height:56px;border-radius:16px;background:${col};transform-origin:0 50%"></div>
        <div class="v" style="position:absolute;left:${BX + BW + 36}px;top:42px;font:600 48px/1 var(--mono);letter-spacing:-.03em;color:${col};white-space:nowrap">${val}</div>
        <div style="position:absolute;left:${BX}px;top:112px;font:500 28px/1 var(--mono);color:var(--ink-3)">lasts at this rate</div></div>`;
    const html = `<div id="hd" style="position:absolute;left:80px;top:56px;display:flex;align-items:center;gap:18px;flex-wrap:nowrap"><span style="font:600 52px/1 var(--sans);letter-spacing:-.03em;margin-right:14px">62 characters</span>${strip}</div>
      ${row('c6', 6, '62⁶ = 56.8 billion codes', '~19 months', 'var(--alert)', 210)}${row('c7', 7, '62⁷ = 3.5 trillion codes', '~96 years', 'var(--acc)', 420)}`;
    const card = S.mk(html, 'left:220px;top:180px;width:1480px;height:660px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .9 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      $('hd').style.opacity = P(t, t62 - .3, .5);
      [...card.querySelectorAll('.ch')].forEach((e, i) => { const a = P(t, t62 + i * .15, .4, ease.o4); e.style.transform = `scale(${lerp(.8, 1, a)})`; e.style.opacity = a; });
      [[$('c6'), t6], [$('c7'), t7]].forEach(([e, t0], i) => {
        const a = P(t, t0 - .25, .5, ease.o4); e.style.opacity = a; e.style.transform = `translateY(${(1 - a) * 26}px)`;
        e.querySelector('.bar').style.transform = `scaleX(${P(t, t0 + .1, i ? 1.6 : .4, ease.io3)})`;
        e.querySelector('.v').style.opacity = P(t, C(i ? 'ninety six years' : 'nineteen months') - .2, .5);
      });
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'About 100 reads<br>for every write.');
};

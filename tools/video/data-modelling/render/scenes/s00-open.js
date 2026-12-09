SCENES['s00-open'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  S.chapterHold = 0.9;
  const tOrder = C('She orders dinner'), tPrice = C('$24.90'), tNext = C('Four people will'), tFour = C('read and write'),
    tCode = C('The code behind'), tData = C('The data will not'), tVideo = C('This video shows');
  S.hideChapter = tVideo - .2;

  // ---------------------------------------------------------------- Priya's phone
  const phone = S.mk(`
    <div style="position:absolute;inset:0;border-radius:64px;background:#0B0B11;border:2px solid rgba(255,255,255,.13);box-shadow:var(--shadow-lg)"></div>
    <div style="position:absolute;inset:16px;border-radius:50px;background:#17161F;overflow:hidden;padding:30px 26px">
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:30px"><div style="width:44px;height:44px;border-radius:14px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><div style="font:600 40px/1 var(--sans);letter-spacing:-.03em">Uber Eats</div></div>
      <div id="rest"><div style="font:600 44px/1.05 var(--sans);letter-spacing:-.03em">Casa Verde</div>
      <div style="font:500 26px/1 var(--mono);color:var(--ink-3);margin:10px 0 26px">restaurant 42</div></div>
      <div id="i1" style="font:500 30px/1.2 var(--sans);color:var(--ink-2);margin-bottom:14px">2 × Margherita</div>
      <div id="i2" style="font:500 30px/1.2 var(--sans);color:var(--ink-2)">1 × Tiramisu</div>
      <div style="height:2px;background:rgba(255,255,255,.08);margin:26px 0 20px"></div>
      <div id="tot" style="display:flex;justify-content:space-between;align-items:baseline"><span style="font:500 28px/1 var(--mono);color:var(--ink-3)">TOTAL</span><span style="font:600 46px/1 var(--mono);letter-spacing:-.02em">$24.90</span></div>
      <div id="btn" style="margin-top:40px;height:84px;border-radius:24px;background:var(--lilac);color:#1A1226;display:flex;align-items:center;justify-content:center;font:600 34px/1 var(--sans);position:relative;overflow:hidden">Place order<div id="rip" style="position:absolute;width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.55);left:50%;top:50%;margin:-15px;opacity:0"></div></div>
      <div style="position:absolute;left:26px;bottom:30px;font:500 26px/1 var(--mono);color:var(--sky-edge);display:flex;gap:10px;align-items:center">${K.icon('pin', 30, 'var(--sky)')}Priya · New York</div>
    </div>`, 'left:200px;top:165px;width:370px;height:740px');
  S.rv(phone, S.LEAD + .5, { tilt: true, dy: 60, d: .9 });
  const $p = id => phone.querySelector('#' + id);
  K.show(S, $p('rest'), tOrder - .2); K.show(S, $p('i1'), C('two pizzas') - .1); K.show(S, $p('i2'), C('tiramisu') - .1); K.show(S, $p('tot'), tPrice - .25);
  const btn = $p('btn'), rip = $p('rip'), tap = tNext - .6;
  S.each(t => {
    btn.style.opacity = P(t, tPrice, .5);
    const pr = P(t, tap, .12, ease.lin) * (1 - P(t, tap + .12, .3, ease.o2)); btn.style.transform = `scale(${1 - .04 * pr})`;
    const rk = P(t, tap, .55, ease.o3); rip.style.opacity = rk > 0 && rk < 1 ? (1 - rk) * .9 : 0; rip.style.transform = `scale(${1 + rk * 11})`;
  });

  // ---------------------------------------------------------------- one order, four people
  const ox = 700, oy = 170, OW = 1060, OH = 720;
  const html = `
    <svg width="${OW}" height="${OH}" style="position:absolute;left:0;top:0;overflow:visible">
      <path id="l0" d="M210 140 L400 300" stroke="var(--rose)" stroke-width="4" fill="none"/>
      <path id="l1" d="M850 140 L660 300" stroke="var(--lime)" stroke-width="4" fill="none"/>
      <path id="l2" d="M210 600 L400 440" stroke="var(--sky)" stroke-width="4" fill="none"/>
      <path id="l3" d="M850 600 L660 440" stroke="var(--mist-edge)" stroke-width="4" fill="none"/></svg>
    ${K.who('p0', 'Sofia', 'Casa Verde', 'rose', 'store', 'left:20px;top:60px')}
    ${K.who('p1', 'Leo', 'rider', 'lime', 'route', 'left:740px;top:60px')}
    ${K.who('p2', 'Priya', 'customer', 'sky', 'phone', 'left:20px;top:560px')}
    ${K.who('p3', 'Kenji', 'support', 'mist', 'user', 'left:720px;top:560px')}
    <div id="ord" style="position:absolute;left:300px;top:250px;width:460px;height:240px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);padding:28px 34px">
      <div style="font:500 26px/1 var(--mono);color:var(--lilac-edge);letter-spacing:.06em">orders</div>
      <div style="font:600 72px/1 var(--mono);letter-spacing:-.02em;margin-top:22px">9101</div>
      <div style="font:500 28px/1.3 var(--mono);color:var(--ink-2);margin-top:18px">2490 cents · 3 items</div></div>
    <div id="code" style="position:absolute;left:300px;top:-6px;width:460px;text-align:center;white-space:nowrap">
      <span style="font:500 26px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">THE CODE </span><span id="ver" style="display:inline-block;margin-left:10px;padding:8px 18px;border-radius:14px;background:rgba(255,255,255,.07);font:600 32px/1 var(--mono);color:#fff">v1</span></div>`;
  const card = S.mk(html, `left:${ox}px;top:${oy}px;width:${OW}px;height:${OH}px`);
  S.rv(card, tNext - .2, { d: .8, dy: 30 });
  const $ = id => card.querySelector('#' + id);
  K.show(S, $('ord'), tNext - .1, { dy: 20, s: .94 });
  [0, 1, 2, 3].forEach(i => { K.show(S, $('p' + i), tFour - .2 + i * .22, { dy: 0, s: .85 }); K.draw(S, $('l' + i), tFour + i * .22, .5); });
  // the code changes, again and again; the order stays
  K.show(S, $('code'), tCode - .1, { dy: 12 });
  const ver = $('ver');
  S.each(t => { const tc = Math.min(t, tData - .2), n = t < tCode ? 1 : 1 + Math.floor((tc - tCode) / .55); ver.textContent = 'v' + n;
    const u = t > tData - .2 ? 1 : ((t - tCode) % .55) / .55; ver.style.transform = `translateY(${t > tCode && u < .3 ? (1 - u / .3) * -10 : 0}px)`;
    ver.style.color = t > tData ? 'var(--ink-3)' : '#fff'; });
  K.lit(S, $('ord'), tData - .1, tVideo - .3, 'lilac');

  // ---------------------------------------------------------------- title
  S.dimMain(tVideo - .1);
  const tt = S.mk(`<div style="font:500 36px/1 var(--mono);color:var(--acc-edge);letter-spacing:.14em;margin-bottom:34px">CONCEPT // 03</div>
    <div style="font:600 150px/1 var(--sans);letter-spacing:-.05em">Data modelling</div>
    <div style="font:500 56px/1.15 var(--sans);color:var(--ink-2);letter-spacing:-.02em;margin-top:30px">from the app's questions to tables, keys and shards</div>
    <div id="ul" style="width:520px;height:5px;margin:46px auto 0;border-radius:3px;background:linear-gradient(90deg,transparent,var(--lilac),transparent)"></div>`,
    'left:0;width:1920px;top:300px;text-align:center', S.stage, '');
  tt.style.position = 'absolute'; tt.style.zIndex = 12;
  S.rv(tt, tVideo, { d: 1, dy: 40, s: .98, tilt: true });
  const ul = tt.querySelector('#ul');
  S.each(t => { const a = P(t, tVideo + .5, 1.1, ease.o4); ul.style.transform = `scaleX(${a})`; ul.style.opacity = a; });
};

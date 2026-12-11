SCENES['s00-open'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  S.chapterHold = 0.9;
  const tIn = S.docked(), tClock = C("five o'clock"), tSix = C('at six'), tOrder = C('Her order'), tMany = C('very many'),
    tNote = C('The numbers and design'), tCache = C('Behind the app'), tFour = C('four Redis'), tMillion = C('forty million'), tFifth = C('a fifth node'),
    tEasy = C('Adding the machine'), tRisk = C('The risk is the keys'), tVideo = C('This video shows');
  S.hideChapter = tVideo - .2;

  // ---------------------------------------------------------------- Priya's phone
  const phone = S.mk(`
    <div style="position:absolute;inset:0;border-radius:64px;background:#0B0B11;border:2px solid rgba(255,255,255,.13);box-shadow:var(--shadow-lg)"></div>
    <div style="position:absolute;inset:16px;border-radius:50px;background:#17161F;overflow:hidden;padding:30px 26px">
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:34px"><div style="width:44px;height:44px;border-radius:14px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><div style="font:600 38px/1 var(--sans);letter-spacing:-.03em">Uber Eats</div></div>
      <div id="rest"><div style="font:600 44px/1.05 var(--sans);letter-spacing:-.03em">Casa Verde</div>
      <div style="font:500 26px/1 var(--mono);color:var(--ink-3);margin:10px 0 30px">restaurant 42</div></div>
      <div id="o" style="border-radius:22px;background:var(--sunken);border:2px solid transparent;padding:22px 24px">
        <div style="font:500 26px/1 var(--mono);color:var(--lilac-edge);letter-spacing:.06em">ORDER</div>
        <div style="font:600 68px/1 var(--mono);letter-spacing:-.02em;margin-top:16px">9101</div>
        <div style="font:500 30px/1 var(--mono);color:var(--ink-2);margin-top:18px">$24.90</div></div>
      <div id="ok" style="margin-top:34px;display:flex;align-items:center;gap:14px;font:500 30px/1 var(--sans);color:var(--ok)">${K.tick(40)}Order placed</div>
      <div style="position:absolute;left:26px;bottom:30px;font:500 26px/1 var(--mono);color:var(--sky-edge);display:flex;gap:10px;align-items:center">${K.icon('pin', 30, 'var(--sky)')}Priya · New York</div>
    </div>`, 'left:170px;top:175px;width:370px;height:740px');
  S.rv(phone, tIn, { tilt: true, dy: 60, d: .9, out: tCache - .5 });
  const $p = id => phone.querySelector('#' + id);
  K.show(S, $p('rest'), tIn + .3); K.show(S, $p('o'), tOrder - .3); K.show(S, $p('ok'), tOrder + .5);
  K.lit(S, $p('o'), tOrder - .2, tMany + .6, 'lilac');

  // ---------------------------------------------------------------- the clock and the promo
  const swarm = Array.from({ length: 84 }, (_, i) => `<div class="d" style="position:absolute;left:${40 + (i % 28) * 38}px;top:${(i / 28 | 0) * 40}px;width:18px;height:18px;border-radius:6px;background:rgba(255,255,255,.55)"></div>`).join('');
  const html = `
    ${K.kick('FRIDAY · NEW YORK', 'left:50px;top:38px')}
    <div id="c1" style="position:absolute;left:50px;top:84px;font:600 140px/1 var(--mono);letter-spacing:-.04em">17:00</div>
    <div id="ar" style="position:absolute;left:470px;top:118px"></div>
    <div id="c2" style="position:absolute;left:600px;top:84px;font:600 140px/1 var(--mono);letter-spacing:-.04em;color:var(--lilac-edge)">18:00</div>
    <div id="pr" style="position:absolute;left:604px;top:246px">${K.pill('PROMO STARTS', 'var(--lilac-edge)', 'rgba(201,139,255,.16)', 'font-size:32px;padding:10px 26px')}</div>
    <div style="position:absolute;left:50px;top:358px;width:1060px;height:6px;border-radius:3px;background:rgba(255,255,255,.12)"></div>
    <div id="tl" style="position:absolute;left:50px;top:358px;width:0;height:6px;border-radius:3px;background:var(--lilac)"></div>
    <div id="dot" style="position:absolute;left:44px;top:350px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 0 18px rgba(201,139,255,.8)"></div>
    <div id="sw" style="position:absolute;left:0;top:392px;width:1160px;height:120px">${swarm}</div>
`;
  const card = S.mk(html, 'left:640px;top:215px;width:1160px;height:610px', S.main, 'card');
  S.rv(card, Math.max(tClock - .3, tIn + .15), { tilt: true, d: .8, out: tCache - .5 });
  const $ = id => card.querySelector('#' + id);
  $('ar').innerHTML = `<svg width="90" height="40" viewBox="0 0 90 40"><path d="M4 20H80M62 6l18 14-18 14" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  K.show(S, $('c1'), tClock - .2, { dy: 24 }); K.show(S, $('ar'), tSix - .5, { dx: -14, dy: 0 }); K.show(S, $('c2'), tSix - .2, { dy: 24 }); K.show(S, $('pr'), C('dinner promo') - .1, { dy: 14 });
  const tl = $('tl'), dot = $('dot'), t0 = tClock, t1 = tCache - .6;
  S.each(t => { const k = P(t, t0, t1 - t0, ease.lin); tl.style.width = (1060 * k) + 'px'; dot.style.left = (44 + 1060 * k) + 'px'; $('c1').style.color = t > tSix ? 'var(--ink-3)' : '#fff'; });
  // very many orders; Priya's is the lilac one
  const ds = [...card.querySelectorAll('#sw .d')];
  ds.forEach((d, i) => { const at = i === 0 ? tOrder : lerp(tOrder + .3, tMany + .5, Math.pow((i - 1) / (ds.length - 1), .8)); S.each(t => { const a = P(t, at, .35, ease.o3); d.style.opacity = a.toFixed(3); d.style.transform = `scale(${lerp(.4, 1, a).toFixed(3)})`; if (i === 0) { d.style.background = 'var(--lilac)'; d.style.boxShadow = '0 0 16px rgba(201,139,255,.9)'; } }); });
  const sw = $('sw'); S.each(t => { sw.style.opacity = 1; });
  const note = S.mk(`<span style="color:var(--ink-2)">The numbers and design here are our own estimates, not Uber's.</span>`, 'left:50px;top:536px;width:1060px;padding:14px 28px;border-radius:20px;background:rgba(255,255,255,.06);border:1.5px solid rgba(255,255,255,.14);font:500 31px/1.3 var(--sans);white-space:nowrap', card);
  K.show(S, note, tNote - .1, { dy: 14 });
  K.show(S, $('sw'), tOrder - .2, { dy: 0 });
  const orderLab = S.mk('one of very many orders', 'left:50px;top:520px;font:500 28px/1 var(--mono);color:var(--ink-3)', card);
  K.show(S, orderLab, tOrder + .2, { dy: 0, out: tNote - .2 });

  // ---------------------------------------------------------------- the cache tier: four nodes, a fifth wanted
  const BW = 250, BX = i => 60 + i * 290;
  let h2 = `${K.kick('VIRGINIA · REDIS · 40 MILLION KEYS', 'left:60px;top:40px')}`;
  for (let i = 0; i < 5; i++) {
    const dots = i < 4 ? Array.from({ length: 30 }, (_, j) => `<div class="k" style="position:absolute;left:${28 + (j % 6) * 34}px;top:${104 + (j / 6 | 0) * 34}px;width:18px;height:18px;border-radius:6px;background:rgba(255,255,255,.6)"></div>`).join('') : '';
    h2 += `<div id="n${i}" style="position:absolute;left:${BX(i)}px;top:130px;width:${BW}px;height:330px;border-radius:28px;background:var(--sunken);border:2px ${i < 4 ? 'solid' : 'dashed'} rgba(255,255,255,${i < 4 ? .16 : .3})">
      <div style="position:absolute;left:28px;top:22px;font:600 56px/1 var(--sans)">${'ABCDE'[i]}</div>${dots}
      <div style="position:absolute;left:28px;top:${i < 4 ? 290 : 160}px;font:500 30px/1 var(--mono);color:var(--ink-3);white-space:nowrap">${i < 4 ? '10 M keys' : 'new node'}</div></div>`;
  }
  h2 += `<div id="big" style="position:absolute;left:60px;top:496px;font:600 64px/1 var(--mono);letter-spacing:-.03em"></div>`;
  const tier = S.mk(h2, 'left:200px;top:215px;width:1520px;height:600px', S.main, 'card');
  S.rv(tier, tCache - .1, { tilt: true, d: .8, out: tVideo - .4 });
  const $t = id => tier.querySelector('#' + id);
  [0, 1, 2, 3].forEach(i => K.show(S, $t('n' + i), lerp(tFour - .1, tMillion - .4, i / 3), { dy: 0, s: .9 }));
  const e = $t('n4'); K.show(S, e, tFifth - .1, { dy: 0, s: .9 });
  S.each(t => { const k = P(t, tEasy, .5); e.style.borderStyle = k > .5 ? 'solid' : 'dashed'; e.style.borderColor = `rgba(201,139,255,${lerp(.4, 1, k)})`; e.style.background = `linear-gradient(rgba(201,139,255,${.14 * k}),rgba(201,139,255,${.14 * k})), var(--sunken)`; e.style.boxShadow = `0 0 ${34 * k}px -6px rgba(201,139,255,${.55 * k})`; });
  const big = $t('big'); K.show(S, big, tMillion - .1, { dy: 0 }); big.innerHTML = `<span>40 million keys</span><span style="font:500 34px/1 var(--mono);color:var(--ink-3);margin-left:24px">and a node that has none yet</span>`;
  big.querySelector('span:last-child').style.opacity = 0; S.each(t => { big.querySelector('span:last-child').style.opacity = P(t, tEasy, .5).toFixed(3); });
  // the risk: the keys glow
  [...tier.querySelectorAll('.k')].forEach((d, i) => S.each(t => { const k = P(t, tRisk - .1, .5) * (.6 + .4 * Math.sin(t * 5 + i * 1.3)); d.style.background = `rgba(${lerp(255, 255, k)},${lerp(255, 138, k)},${lerp(255, 138, k)},${lerp(.6, 1, k)})`; }));
  S.each(t => { big.firstChild.style.color = P(t, tRisk, .4) > .5 ? 'var(--alert)' : '#fff'; });

  // ---------------------------------------------------------------- title
  S.dimMain(tVideo - .1);
  const tt = S.mk(`<div style="font:500 36px/1 var(--mono);color:var(--acc-edge);letter-spacing:.14em;margin-bottom:34px">CONCEPT // 06</div>
    <div style="font:600 150px/1 var(--sans);letter-spacing:-.05em">Consistent hashing</div>
    <div style="font:500 56px/1.15 var(--sans);color:var(--ink-2);letter-spacing:-.02em;margin-top:30px">adding a cache node without a miss storm</div>
    <div id="ul" style="width:520px;height:5px;margin:46px auto 0;border-radius:3px;background:linear-gradient(90deg,transparent,var(--lilac),transparent)"></div>`,
    'left:0;width:1920px;top:300px;text-align:center', S.stage, '');
  tt.style.position = 'absolute'; tt.style.zIndex = 12;
  S.rv(tt, tVideo, { d: 1, dy: 40, s: .98, tilt: true });
  const ul = tt.querySelector('#ul');
  S.each(t => { const a = P(t, tVideo + .5, 1.1, ease.o4); ul.style.transform = `scaleX(${a})`; ul.style.opacity = a; });
};

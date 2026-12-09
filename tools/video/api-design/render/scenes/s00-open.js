SCENES['s00-open'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  S.chapterHold = 0.9;
  const tOrder = C('She orders dinner'), tPrice = C('$24.90'), tNever = C('Her app never touches'), tApi = C('It only talks'), tVideo = C('This video shows');
  S.hideChapter = tVideo - .2;

  // ---------------------------------------------------------------- Priya's phone
  const phone = S.mk(`
    <div style="position:absolute;inset:0;border-radius:64px;background:#0B0B11;border:2px solid rgba(255,255,255,.13);box-shadow:var(--shadow-lg)"></div>
    <div style="position:absolute;inset:16px;border-radius:50px;background:#17161F;overflow:hidden;padding:30px 26px">
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:30px"><div style="width:44px;height:44px;border-radius:14px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><div style="font:600 40px/1 var(--sans);letter-spacing:-.03em">Uber Eats</div></div>
      <div id="rest"><div style="font:600 44px/1.05 var(--sans);letter-spacing:-.03em">Casa Verde</div>
      <div style="font:500 26px/1 var(--mono);color:var(--ink-3);margin:10px 0 26px">restaurant 42</div></div>
      <div id="i1" style="display:flex;justify-content:space-between;font:500 30px/1.2 var(--sans);color:var(--ink-2);margin-bottom:14px"><span>2 × Margherita</span></div>
      <div id="i2" style="display:flex;justify-content:space-between;font:500 30px/1.2 var(--sans);color:var(--ink-2)"><span>1 × Tiramisu</span></div>
      <div style="height:2px;background:rgba(255,255,255,.08);margin:26px 0 20px"></div>
      <div id="tot" style="display:flex;justify-content:space-between;align-items:baseline"><span style="font:500 28px/1 var(--mono);color:var(--ink-3)">TOTAL</span><span style="font:600 46px/1 var(--mono);letter-spacing:-.02em">$24.90</span></div>
      <div id="btn" style="margin-top:40px;height:84px;border-radius:24px;background:var(--lilac);color:#1A1226;display:flex;align-items:center;justify-content:center;font:600 34px/1 var(--sans);position:relative;overflow:hidden">Place order<div id="rip" style="position:absolute;width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.55);left:50%;top:50%;margin:-15px;opacity:0"></div></div>
      <div id="who" style="position:absolute;left:26px;bottom:30px;font:500 26px/1 var(--mono);color:var(--sky-edge);display:flex;gap:10px;align-items:center">${K.icon('pin', 30, 'var(--sky)')}Priya · New York</div>
    </div>`, 'left:230px;top:165px;width:370px;height:740px');
  S.rv(phone, S.LEAD + .5, { tilt: true, dy: 60, d: .9 });
  const $ = id => phone.querySelector('#' + id);
  K.show(S, $('rest'), tOrder - .2); K.show(S, $('i1'), C('two pizzas') - .1); K.show(S, $('i2'), C('tiramisu') - .1); K.show(S, $('tot'), tPrice - .25);
  const btn = $('btn'), rip = $('rip'), tap = tApi - .5;
  S.each(t => {
    btn.style.opacity = P(t, tPrice, .5);
    const pr = P(t, tap, .12, ease.lin) * (1 - P(t, tap + .12, .3, ease.o2)); btn.style.transform = `scale(${1 - .04 * pr})`;
    const rk = P(t, tap, .55, ease.o3); rip.style.opacity = rk > 0 && rk < 1 ? (1 - rk) * .9 : 0; rip.style.transform = `scale(${1 + rk * 11})`;
  });

  // ---------------------------------------------------------------- the backend behind the API
  const bx = 940, by = 230, BW = 840, BH = 600;
  const back = S.mk(`
    <div style="position:absolute;left:30px;top:24px;font:500 28px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">UBER EATS' BACKEND</div>
    ${K.box('o', 'Orders', 'service', 'left:60px;top:110px;width:300px;height:130px')}
    ${K.box('p', 'Payments', 'service', 'left:60px;top:290px;width:300px;height:130px')}
    ${K.box('d', 'Dispatch', 'service', 'left:60px;top:470px;width:300px;height:100px', 36)}
    <div id="db" style="position:absolute;left:500px;top:220px;width:280px;height:230px;border-radius:26px;background:rgba(61,220,151,.08);border:2px solid rgba(61,220,151,.45);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:var(--mint-edge)">${K.icon('db', 84)}<div style="font:600 36px/1 var(--sans);color:#fff">Database</div></div>
    <svg width="${BW}" height="${BH}" style="position:absolute;left:0;top:0;overflow:visible"><path d="M360 175 L500 280 M360 355 L500 335 M360 520 L500 410" stroke="rgba(255,255,255,.22)" stroke-width="3" fill="none"/></svg>`,
    `left:${bx}px;top:${by}px;width:${BW}px;height:${BH}px`, S.main, 'card');
  S.rv(back, tNever - .6, { d: .8, dy: 40 });
  S.each(t => { back.style.filter = `saturate(${lerp(1, .35, P(t, tApi, .6))}) brightness(${lerp(1, .7, P(t, tApi, .6))})`; });

  // the API: a lilac wall in front of the backend
  const wall = S.mk(`<div style="position:absolute;left:0;top:0;width:34px;height:600px;border-radius:17px;background:linear-gradient(180deg,var(--lilac),rgba(201,139,255,.55))"></div>
    <div style="position:absolute;left:-64px;top:-70px;width:162px;text-align:center;font:600 52px/1 var(--mono);color:var(--lilac-edge);letter-spacing:.02em">API</div>`, `left:${bx - 70}px;top:${by}px;width:34px;height:600px`);
  K.show(S, wall, tApi - .1, { dy: 0, dx: -20, d: .6 });
  S.each(t => { const g = P(t, tApi + .4, .5) * (.65 + .35 * Math.sin(t * 3)); wall.firstChild.style.boxShadow = `0 0 ${50 * g}px ${8 * g}px rgba(201,139,255,${(.45 * g).toFixed(3)})`; });

  // the request: a dot from the phone; first it seems to head for the database (crossed out), then it stops at the API
  const L = S.svgLayer();
  L.innerHTML = `<path id="bad" d="M612 495 L1440 495" stroke="var(--alert)" stroke-width="4" stroke-dasharray="10 12" fill="none" opacity="0"/>
    <g id="x" opacity="0" transform="translate(780 495)"><circle r="34" fill="#3A1B1E" stroke="var(--alert)" stroke-width="3"/><path d="M-13 -13L13 13M13 -13L-13 13" stroke="var(--alert)" stroke-width="5" stroke-linecap="round"/></g>
    <line id="req" x1="610" y1="520" x2="866" y2="520" stroke="rgba(232,210,255,.6)" stroke-width="4" stroke-dasharray="4 12" opacity="0"/>
    <circle id="dot" r="15" fill="#fff" opacity="0"/><circle id="halo" r="34" fill="rgba(201,139,255,.35)" opacity="0"/>`;
  const bad = L.querySelector('#bad'), x = L.querySelector('#x'), req = L.querySelector('#req'), dot = L.querySelector('#dot'), halo = L.querySelector('#halo');
  const len = bad.getTotalLength(); bad.style.strokeDasharray = `10 12`;
  S.each(t => {
    const a = P(t, tNever + .1, 1.0, ease.io2), out = P(t, tApi - .2, .4);
    bad.setAttribute('opacity', (a * (1 - out) * .9).toFixed(3)); bad.style.strokeDashoffset = 0;
    bad.setAttribute('stroke-dasharray', `${(len * a).toFixed(1)} ${len}`);
    const xk = P(t, tNever + 1.0, .35, ease.o4) * (1 - out); x.setAttribute('opacity', xk.toFixed(3)); x.setAttribute('transform', `translate(780 495) scale(${lerp(.6, 1, xk)})`);
    // the request to the API, repeating gently
    const r0 = tApi - .45; req.setAttribute('opacity', (P(t, r0, .4) * (1 - P(t, tVideo - .5, .4))).toFixed(3));
    if (t > r0) { const u = ((t - r0) % 1.8) / 1.8, k = ease.io2(Math.min(1, u / .7)); const cx = lerp(612, 862, k);
      const v = P(t, r0, .3) * (1 - P(t, tVideo - .5, .4)) * (u < .85 ? 1 : (1 - u) / .15);
      dot.setAttribute('cx', cx); dot.setAttribute('cy', 520); halo.setAttribute('cx', cx); halo.setAttribute('cy', 520);
      dot.setAttribute('opacity', v.toFixed(3)); halo.setAttribute('opacity', (v * (u > .7 ? 1 : .5)).toFixed(3)); halo.setAttribute('r', 22 + 14 * Math.max(0, (u - .7) / .3)); }
    else { dot.setAttribute('opacity', 0); halo.setAttribute('opacity', 0); }
  });
  const lbl = S.mk(K.pill('only through the API', 'var(--lilac-edge)', 'rgba(24,20,34,.92)', 'border:1.5px solid rgba(201,139,255,.5)'), 'left:612px;top:440px;white-space:nowrap');
  K.show(S, lbl, tApi + .5, { out: tVideo - .5 });

  // ---------------------------------------------------------------- title
  S.dimMain(tVideo - .1);
  const tt = S.mk(`<div style="font:500 36px/1 var(--mono);color:var(--acc-edge);letter-spacing:.14em;margin-bottom:34px">CONCEPT // 02</div>
    <div style="font:600 150px/1 var(--sans);letter-spacing:-.05em">API design</div>
    <div style="font:500 60px/1.15 var(--sans);color:var(--ink-2);letter-spacing:-.02em;margin-top:30px">the contract every app depends on</div>
    <div id="ul" style="width:520px;height:5px;margin:46px auto 0;border-radius:3px;background:linear-gradient(90deg,transparent,var(--lilac),transparent)"></div>`,
    'left:0;width:1920px;top:300px;text-align:center', S.stage, '');
  tt.style.position = 'absolute'; tt.style.zIndex = 12;
  S.rv(tt, tVideo, { d: 1, dy: 40, s: .98, tilt: true });
  const ul = tt.querySelector('#ul');
  S.each(t => { const a = P(t, tVideo + .5, 1.1, ease.o4); ul.style.transform = `scaleX(${a})`; ul.style.opacity = a; });
};

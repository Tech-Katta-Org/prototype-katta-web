SCENES['s00-open'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  S.chapterHold = 0.9;
  S.hideChapter = C('Priya', 0, .3);
  const tPhone = C('Priya') + .75, tMap = C('Her order') - .15, tBuzz = C('buzzes') - .1, tTap = C('taps') + .05;
  const tPage = C('the tracking page') - .25, tUS = C('URL shortener') - .15, tTitle = C('This video') - .1;
  const tReq0 = tTap + .2, tReq1 = tTap + .85, tRep0 = tTap + 1.0, tRep1 = tTap + 1.6;

  // ---------------------------------------------------------------- phone (the user's device: sky)
  const phone = S.mk(`
    <div style="position:absolute;inset:0;border-radius:66px;background:#0B0B11;border:2px solid rgba(255,255,255,.13);box-shadow:var(--shadow-lg)"></div>
    <div style="position:absolute;inset:16px;border-radius:52px;background:#17161F;overflow:hidden">
      <div id="msgs" style="position:absolute;inset:0;padding:34px 26px">
        <div style="display:flex;align-items:center;gap:16px;margin-bottom:30px"><div style="width:58px;height:58px;border-radius:50%;background:rgba(61,181,255,.18);border:2px solid var(--sky);display:flex;align-items:center;justify-content:center;font:600 30px/1 var(--sans);color:var(--sky-edge)">Z</div><div><div style="font:600 36px/1 var(--sans);letter-spacing:-.02em">Uber Eats</div><div style="font:500 28px/1.2 var(--mono);color:var(--ink-3);margin-top:6px">text message</div></div></div>
        <div id="bub" style="background:#2A2737;border-radius:30px 30px 30px 10px;padding:24px 24px 26px;position:relative">
          <div style="font:500 32px/1.3 var(--sans);color:var(--ink-2)">Leo is on his way. Track your order:</div>
          <div id="lnk" style="display:inline-block;margin-top:12px;font:500 29px/1.25 var(--mono);color:var(--sky-edge);border-bottom:2px solid rgba(61,181,255,.6);position:relative">zot.to/4fRk2QxT9mb<div id="rip" style="position:absolute;left:50%;top:50%;width:40px;height:40px;margin:-20px;border-radius:50%;background:rgba(189,230,255,.5);opacity:0"></div></div>
        </div>
        <div id="now" style="font:500 28px/1 var(--mono);color:var(--ink-3);margin:14px 0 0 8px">now</div>
        <div id="touch" style="position:absolute;width:70px;height:70px;border-radius:50%;border:3px solid rgba(255,255,255,.85);background:rgba(255,255,255,.18);left:150px;top:268px;opacity:0"></div>
      </div>
      <div id="page" style="position:absolute;inset:0;padding:30px 18px;opacity:0">
        <div style="height:56px;border-radius:18px;background:#24212F;display:flex;align-items:center;padding:0 14px;font:500 28px/1 var(--mono);color:var(--ink-3);margin-bottom:34px">ubereats.example/track/9101</div>
        <div style="font:600 34px/1 var(--sans);color:var(--ink-3);margin-bottom:14px">Uber Eats</div>
        <div style="font:600 64px/1 var(--sans);letter-spacing:-.04em;margin-bottom:22px">Order 9101</div>
        <div style="display:inline-flex;align-items:center;gap:12px;padding:10px 22px;border-radius:999px;background:rgba(61,181,255,.16);color:var(--sky-edge);font:500 30px/1 var(--mono)"><span id="pdot" style="width:14px;height:14px;border-radius:50%;background:var(--sky)"></span>on its way</div>
        <div style="margin-top:44px;font:500 32px/1.3 var(--sans);color:var(--ink-2)">Leo is on his way</div>
        <div style="position:relative;height:12px;border-radius:6px;background:rgba(255,255,255,.08);margin-top:26px"><div id="pbar" style="position:absolute;left:0;top:0;height:100%;border-radius:6px;background:var(--sky);width:40%"></div><div id="pscoot" style="position:absolute;top:-14px;width:40px;height:40px;border-radius:50%;background:#17161F;border:3px solid var(--sky);left:40%;margin-left:-20px"></div></div>
        <div style="display:flex;justify-content:space-between;margin-top:30px;font:500 28px/1 var(--mono);color:var(--ink-3)"><span>restaurant</span><span>you</span></div>
      </div>
    </div>`, 'left:150px;top:150px;width:470px;height:770px');
  S.rv(phone, tPhone, { tilt: true, dy: 60, d: .9, out: tTitle - .3, od: .6 });
  const $p = id => phone.querySelector('#' + id);
  const bub = $p('bub'), now = $p('now'), touch = $p('touch'), lnk = $p('lnk'), rip = $p('rip'), msgs = $p('msgs'), page = $p('page'), pbar = $p('pbar'), pscoot = $p('pscoot'), pdot = $p('pdot');
  S.each(t => {
    const b = P(t, tBuzz, .5, ease.o4);
    bub.style.opacity = b; bub.style.transform = `translateY(${(1 - b) * 30}px) scale(${lerp(.92, 1, b)})`; now.style.opacity = P(t, tBuzz + .3, .4);
    // the buzz: a short shake of the whole screen content
    const sh = P(t, tBuzz, .7, ease.lin); msgs.style.transform = sh > 0 && sh < 1 ? `translateX(${Math.sin(sh * Math.PI * 9) * 7 * (1 - sh)}px)` : '';
    // the tap on the link
    const tk = P(t, tTap - .45, .4, ease.io2), pr = P(t, tTap, .1, ease.lin) * (1 - P(t, tTap + .1, .3, ease.o2));
    touch.style.opacity = tk * (1 - P(t, tTap + .45, .3));
    touch.style.transform = `translate(${lerp(60, 0, tk)}px,${lerp(90, 0, tk)}px) scale(${1 - .18 * pr})`;
    lnk.style.transform = `scale(${1 - .04 * pr})`;
    const rk = P(t, tTap, .6, ease.o3); rip.style.opacity = rk > 0 && rk < 1 ? (1 - rk) * .9 : 0; rip.style.transform = `scale(${1 + rk * 7})`;
    lnk.style.background = `rgba(61,181,255,${(.22 * P(t, tTap, .15) * (1 - P(t, tPage, .4))).toFixed(3)})`;
    // the tracking page replaces the message
    const pg = P(t, tPage, .5, ease.o3);
    page.style.opacity = pg; page.style.transform = `translateX(${(1 - pg) * 60}px)`; msgs.style.opacity = 1 - pg;
    const mv = clamp(.4 + .25 * P(t, tPage + .3, 5, ease.io2));
    pbar.style.width = (mv * 100) + '%'; pscoot.style.left = (mv * 100) + '%';
    pdot.style.opacity = .55 + .45 * Math.sin(t * 5);
  });

  // ---------------------------------------------------------------- the trip: New York -> zot.to (Virginia) -> back
  const W = 1110, H = 620, NY = [200, 410], SV = [870, 330], CT = [520, 110];
  const map = S.mk(`
    <div style="position:absolute;inset:0;border-radius:28px;background:radial-gradient(rgba(237,234,245,.13) 1.6px, transparent 2px) 0 0/34px 34px"></div>
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0;overflow:visible">
      <path d="M${NY[0]} ${NY[1]} Q ${CT[0]} ${CT[1]} ${SV[0]} ${SV[1]}" fill="none" stroke="rgba(180,243,214,.4)" stroke-width="3" stroke-dasharray="3 13" stroke-linecap="round"/>
      <g id="trail"></g><circle id="halo" r="30" fill="rgba(61,220,151,.3)"/><circle id="dot" r="14" fill="#fff"/>
    </svg>
    <div style="position:absolute;left:${NY[0] - 62}px;top:${NY[1] - 62}px;width:124px;height:124px;border-radius:50%;background:rgba(61,181,255,.14);border:2px solid var(--sky);display:flex;align-items:center;justify-content:center;color:var(--sky-edge)">${K.icon('phone', 60)}</div>
    <div style="position:absolute;left:${NY[0] - 150}px;top:${NY[1] + 78}px;width:300px;text-align:center"><div style="font:600 36px/1.1 var(--sans)">Priya</div><div style="font:500 28px/1.3 var(--mono);color:var(--ink-3)">New York</div></div>
    <div id="sv" style="position:absolute;left:${SV[0] - 155}px;top:${SV[1] - 95}px;width:310px;height:190px;border-radius:28px;background:#1F2B27;border:2px solid var(--mint);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:var(--mint-edge)">${K.icon('server', 56)}<div style="font:600 42px/1 var(--mono);color:#fff;letter-spacing:-.02em">zot.to</div><div style="font:500 28px/1 var(--mono);color:var(--ink-3)">Virginia</div></div>
    <div id="us" style="position:absolute;left:${SV[0] - 200}px;top:${SV[1] - 172}px;width:400px;text-align:center">${K.pill('URL shortener', 'var(--mint-edge)', 'rgba(61,220,151,.16)', 'font-size:32px;border:1.5px solid rgba(61,220,151,.5)')}</div>
    <div id="lab" style="position:absolute;left:0;top:0;white-space:nowrap"></div>
    <div id="clk" style="position:absolute;right:40px;bottom:36px;font:500 36px/1 var(--mono);color:var(--ink-2);display:flex;align-items:center;gap:14px">${K.icon('clock', 42, 'var(--ink-3)')}<span id="clkt">0.00 s</span></div>`,
    `left:690px;top:220px;width:${W}px;height:${H}px`, S.main, 'card');
  S.rv(map, tMap, { tilt: true, dy: 50, d: .9, out: tTitle - .3, od: .6 });
  const $m = id => map.querySelector('#' + id);
  const dot = $m('dot'), halo = $m('halo'), trail = $m('trail'), lab = $m('lab'), sv = $m('sv'), us = $m('us'), clk = $m('clk'), clkt = $m('clkt');
  for (let i = 0; i < 7; i++) trail.insertAdjacentHTML('beforeend', `<circle r="${12 - i * 1.4}" fill="rgba(180,243,214,${.5 - i * .06})"/>`);
  const trailEls = [...trail.children];
  const pillReq = K.pill('GET /4fRk2QxT9mb', 'var(--ink)', 'rgba(24,22,32,.94)', 'border:1.5px solid rgba(255,255,255,.25)');
  const pillRep = K.pill('302 → ubereats.example', 'var(--mint-edge)', 'rgba(24,22,32,.94)', 'border:1.5px solid rgba(61,220,151,.55)');
  const legs = [{ t0: tReq0, t1: tReq1, a: 0, b: 1, html: pillReq }, { t0: tRep0, t1: tRep1, a: 1, b: 0, html: pillRep }];
  let lastHtml = '';
  S.each(t => {
    let k = null, l = null;
    for (const g of legs) if (t >= g.t0 && t <= g.t1) { k = lerp(g.a, g.b, ease.io2((t - g.t0) / (g.t1 - g.t0))); l = g; }
    const on = k !== null ? 1 : 0;
    dot.style.opacity = on; halo.style.opacity = on; trailEls.forEach(e => e.style.opacity = on);
    if (on) {
      const p = K.bez(NY, CT, SV, k); dot.setAttribute('cx', p[0]); dot.setAttribute('cy', p[1]); halo.setAttribute('cx', p[0]); halo.setAttribute('cy', p[1]);
      const dir = l.b > l.a ? -1 : 1;
      trailEls.forEach((e, i) => { const q = K.bez(NY, CT, SV, clamp(k + dir * (i + 1) * .022)); e.setAttribute('cx', q[0]); e.setAttribute('cy', q[1]); });
      if (lastHtml !== l.html) { lab.innerHTML = l.html; lastHtml = l.html; }
      const u = (t - l.t0) / (l.t1 - l.t0);
      lab.style.opacity = Math.min(clamp(u / .15), clamp((1 - u) / .2));
      lab.style.left = (p[0] - 140) + 'px'; lab.style.top = (p[1] - 92) + 'px';
    } else lab.style.opacity = 0;
    const hit = P(t, tReq1 - .05, .25, ease.o3) * (1 - P(t, tRep0 + .1, .5));
    const glow = P(t, tUS, .5) * (.6 + .4 * Math.sin(t * 3));
    sv.style.boxShadow = `0 0 0 ${((hit + glow * .6) * 14).toFixed(1)}px rgba(61,220,151,${((hit + glow * .5) * .22).toFixed(3)}), 0 0 ${(60 * glow).toFixed(0)}px rgba(61,220,151,${(.35 * glow).toFixed(3)})`;
    const u = P(t, tUS, .6, ease.o4); us.style.opacity = u; us.style.transform = `translateY(${(1 - u) * 18}px)`;
    // the stopwatch: runs during the trip, then reads "< 1 s"
    const run = clamp((t - tReq0) / (tRep1 + .3 - tReq0));
    clkt.textContent = t < tPage ? (run * .48).toFixed(2) + ' s' : '< 1 s';
    clk.style.color = t < tPage ? 'var(--ink-2)' : 'var(--mint-edge)';
    clk.style.opacity = P(t, tTap - .4, .4);
  });

  // ---------------------------------------------------------------- title card
  const ttl = S.mk('', 'left:0;width:1920px;top:330px;display:flex;justify-content:center;gap:36px');
  const words = ['Design', 'a', 'URL', 'shortener'];
  const wc = [C('designs') - .1, C('designs') + .1, C('one'), C('step') - .1];
  words.forEach((w, i) => { const sp = document.createElement('span'); sp.textContent = w; sp.style.cssText = 'font:600 128px/1.05 var(--sans);letter-spacing:-.045em;display:inline-block'; ttl.appendChild(sp); S.rv(sp, wc[i], { d: .9, dy: 44, s: .98 }); });
  const sub = S.mk('one tap, the right page', 'left:0;width:1920px;top:528px;text-align:center;font:500 48px/1 var(--mono);color:var(--acc-edge);letter-spacing:.01em');
  S.rv(sub, C('step by step', 0, .5), { d: .9, dy: 24 });
  const mark = S.mk(`<div style="width:50px;height:50px;border-radius:16px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 48px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`, 'left:0;width:1920px;top:690px;display:flex;justify-content:center;align-items:center;gap:20px');
  S.rv(mark, C('system design') - .2, { d: 1, dy: 20 });
  const line = S.mk('', 'left:610px;width:700px;top:496px;height:4px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--acc),transparent);transform-origin:50% 50%');
  S.each(t => {
    const a = P(t, C('step') + .2, 1.1, ease.o4); line.style.opacity = a * (.75 + .25 * Math.sin(t * 2.2)); line.style.transform = `scaleX(${a})`;
    ttl.style.transform = `scale(${1 + .012 * P(t, tTitle, 6, ease.lin)})`;
  });
};
